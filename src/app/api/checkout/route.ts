import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { sql } from "@/lib/db";
import type { Order, Product } from "@/lib/types";
import { effectivePrice, normalizeBjPhone } from "@/lib/format";
import { getSettings, siteUrl } from "@/lib/settings";
import { createPayment, isFedapayConfigured } from "@/lib/fedapay";
import { makeReference } from "@/lib/orders";

const schema = z.object({
  customerName: z.string().trim().min(2, "Indiquez votre nom").max(100),
  phone: z.string().trim().min(8, "Numéro de téléphone invalide").max(20),
  email: z.string().trim().email("E-mail invalide").max(120).optional(),
  address: z.string().trim().max(300).default(""),
  note: z.string().trim().max(300).optional(),
  deliveryMode: z.enum(["LIVRAISON", "RETRAIT"]),
  paymentMethod: z.enum(["MOBILE_MONEY", "A_LA_LIVRAISON"]),
  items: z
    .array(z.object({ productId: z.string().max(64), quantity: z.number().int().min(1).max(99) }))
    .min(1, "Votre panier est vide")
    .max(50),
});

class StockError extends Error {}

export async function POST(req: NextRequest) {
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Données invalides" }, { status: 400 });
  }
  const input = parsed.data;

  const phone = normalizeBjPhone(input.phone);
  if (!/^(\d{8}|\d{10})$/.test(phone)) {
    return NextResponse.json({ error: "Numéro béninois invalide (ex : 01 97 00 00 00)" }, { status: 400 });
  }
  if (input.deliveryMode === "LIVRAISON" && input.address.length < 5) {
    return NextResponse.json({ error: "Indiquez une adresse de livraison précise" }, { status: 400 });
  }

  const settings = await getSettings();
  if (input.paymentMethod === "MOBILE_MONEY" && !isFedapayConfigured()) {
    return NextResponse.json({ error: "Le paiement en ligne n'est pas encore activé." }, { status: 503 });
  }
  if (input.paymentMethod === "A_LA_LIVRAISON" && !settings.acceptCashOnDelivery) {
    return NextResponse.json({ error: "Le paiement à la livraison n'est pas disponible." }, { status: 400 });
  }

  // Regroupe les lignes d'un même produit et recalcule les prix côté serveur.
  const qty = new Map<string, number>();
  for (const i of input.items) qty.set(i.productId, Math.min(99, (qty.get(i.productId) ?? 0) + i.quantity));
  const ids = [...qty.keys()];
  const products = await sql<Product[]>`SELECT * FROM products WHERE id IN ${sql(ids)} AND is_active`;

  const lines: { product: Product; quantity: number; unitPrice: number; total: number }[] = [];
  for (const [id, quantity] of qty) {
    const p = products.find((x) => x.id === id);
    if (!p) return NextResponse.json({ error: "Un produit de votre panier n'est plus disponible. Retirez-le puis réessayez." }, { status: 409 });
    if (p.stock != null && p.stock < quantity) {
      return NextResponse.json({ error: `Stock insuffisant pour « ${p.name} » (reste ${p.stock}).` }, { status: 409 });
    }
    const unitPrice = effectivePrice(p);
    lines.push({ product: p, quantity, unitPrice, total: unitPrice * quantity });
  }

  const subtotal = lines.reduce((s, l) => s + l.total, 0);
  const deliveryFee = input.deliveryMode === "LIVRAISON" ? settings.deliveryFee : 0;
  const total = subtotal + deliveryFee;
  const reference = makeReference();

  let order: Order;
  try {
    order = await sql.begin(async (tx) => {
      const [created] = await tx<Order[]>`
        INSERT INTO orders ${tx({
          reference,
          customerName: input.customerName,
          phone,
          email: input.email ?? null,
          address: input.deliveryMode === "LIVRAISON" ? input.address : "",
          note: input.note ?? null,
          deliveryMode: input.deliveryMode,
          paymentMethod: input.paymentMethod,
          subtotal,
          deliveryFee,
          total,
        })} RETURNING *`;
      for (const l of lines) {
        await tx`INSERT INTO order_items ${tx({
          orderId: created.id,
          productId: l.product.id,
          productName: l.product.name,
          unitPrice: l.unitPrice,
          quantity: l.quantity,
          total: l.total,
        })}`;
        if (l.product.stock != null) {
          // Décrément atomique : échoue si quelqu'un a acheté le dernier entre-temps
          const ok = await tx`UPDATE products SET stock = stock - ${l.quantity}, updated_at = now()
                              WHERE id = ${l.product.id} AND stock >= ${l.quantity} RETURNING id`;
          if (!ok.length) throw new StockError(`« ${l.product.name} » vient d'être épuisé.`);
        }
      }
      return created;
    }) as Order;
  } catch (e) {
    if (e instanceof StockError) return NextResponse.json({ error: e.message }, { status: 409 });
    throw e;
  }

  if (input.paymentMethod === "A_LA_LIVRAISON") {
    return NextResponse.json({ url: `/commande/${reference}`, reference });
  }

  try {
    const payment = await createPayment({
      amount: total,
      description: `Commande ${reference} — Volailles de l'Extase`,
      callbackUrl: `${siteUrl(req.nextUrl.origin)}/api/paiement/retour/${reference}`,
      customer: { name: input.customerName, phone, email: input.email },
    });
    await sql`UPDATE orders SET transaction_id = ${payment.transactionId}, updated_at = now() WHERE id = ${order.id}`;
    return NextResponse.json({ url: payment.url, reference });
  } catch (e) {
    console.error(e);
    await sql`UPDATE orders SET payment_status = 'ECHOUEE', updated_at = now() WHERE id = ${order.id}`;
    // La commande existe : le client peut relancer le paiement depuis sa page.
    return NextResponse.json({ url: `/commande/${reference}`, reference });
  }
}
