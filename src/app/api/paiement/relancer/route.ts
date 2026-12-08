import { NextResponse, type NextRequest } from "next/server";
import { sql } from "@/lib/db";
import type { Order } from "@/lib/types";
import { createPayment, isFedapayConfigured } from "@/lib/fedapay";
import { syncOrderPayment } from "@/lib/orders";
import { siteUrl } from "@/lib/settings";

export async function POST(req: NextRequest) {
  const { reference } = (await req.json().catch(() => ({}))) as { reference?: string };
  if (!reference) return NextResponse.json({ error: "Référence manquante" }, { status: 400 });
  if (!isFedapayConfigured()) return NextResponse.json({ error: "Paiement en ligne indisponible" }, { status: 503 });

  let [order] = await sql<Order[]>`SELECT * FROM orders WHERE reference = ${reference}`;
  if (!order || order.paymentMethod !== "MOBILE_MONEY") {
    return NextResponse.json({ error: "Commande introuvable" }, { status: 404 });
  }
  order = (await syncOrderPayment(order.id)) ?? order;
  if (order.paymentStatus === "PAYEE") return NextResponse.json({ url: `/commande/${reference}` });
  if (order.status === "ANNULEE") return NextResponse.json({ error: "Commande annulée" }, { status: 409 });

  try {
    const payment = await createPayment({
      amount: order.total,
      description: `Commande ${reference} — Volailles de l'Extase`,
      callbackUrl: `${siteUrl(req.nextUrl.origin)}/api/paiement/retour/${reference}`,
      customer: { name: order.customerName, phone: order.phone, email: order.email },
    });
    await sql`UPDATE orders SET transaction_id = ${payment.transactionId}, payment_status = 'EN_ATTENTE', updated_at = now() WHERE id = ${order.id}`;
    return NextResponse.json({ url: payment.url });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Le service de paiement ne répond pas. Réessayez dans un instant." }, { status: 502 });
  }
}
