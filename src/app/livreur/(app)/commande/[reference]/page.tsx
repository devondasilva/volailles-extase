import Link from "next/link";
import { ArrowLeft, MapPin, Phone } from "lucide-react";
import { sql } from "@/lib/db";
import type { Order, OrderItem } from "@/lib/types";
import { requireCourier } from "@/lib/courier-auth";
import { buildMessage, whatsappLink } from "@/lib/notify";
import { displayPhone, fcfa, formatDate } from "@/lib/format";
import { StatusBadge } from "@/components/admin/ui";
import { WhatsAppIcon } from "@/components/site/whatsapp-button";
import { DeliverForm, PickUpForm } from "./forms";

export default async function CourierOrder({
  params,
  searchParams,
}: {
  params: Promise<{ reference: string }>;
  searchParams: Promise<{ code?: string }>;
}) {
  const me = await requireCourier();
  const { reference } = await params;
  const { code } = await searchParams;
  const [o] = await sql<Order[]>`SELECT * FROM orders WHERE reference = ${reference.toUpperCase()}`;

  if (!o)
    return (
      <div className="card space-y-3 p-6 text-center">
        <p className="font-bold">Commande introuvable</p>
        <p className="text-sm text-stone-500">Vérifiez la référence {reference}.</p>
        <Link href="/livreur/scanner" className="btn-primary">Scanner à nouveau</Link>
      </div>
    );

  const items = await sql<OrderItem[]>`SELECT * FROM order_items WHERE order_id = ${o.id} ORDER BY product_name`;
  const otherCourier = o.courierId && o.courierId !== me.id;
  const unpaid = o.paymentStatus !== "PAYEE";
  const canPickUp = o.deliveryMode === "LIVRAISON" && ["EN_ATTENTE", "CONFIRMEE", "EN_PREPARATION"].includes(o.status) && !otherCourier;
  const canDeliver = o.status === "EN_LIVRAISON" && !otherCourier;
  const ctx = { order: o, courier: me };
  const waPickup = whatsappLink(o.phone, buildMessage("RAMASSEE", ctx).body);
  const waDone = whatsappLink(o.phone, buildMessage("LIVREE", ctx).body);

  return (
    <div className="space-y-4">
      <Link href="/livreur" className="inline-flex items-center gap-1 text-sm font-semibold text-stone-600"><ArrowLeft className="h-4 w-4" /> Mes livraisons</Link>

      <section className="card space-y-3 p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="font-mono text-xs font-bold text-stone-500">{o.reference}</p>
            <h1 className="text-xl font-extrabold">{o.customerName}</h1>
          </div>
          <StatusBadge status={o.status} />
        </div>
        {o.deliveryMode === "LIVRAISON" ? (
          <p className="flex gap-2 text-stone-700"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand-700" /> {o.address}</p>
        ) : (
          <p className="rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-900">Commande à retirer à la ferme, pas de livraison.</p>
        )}
        {o.note && <p className="rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-900">📝 {o.note}</p>}
        <div className="flex flex-wrap gap-2">
          <a href={`tel:+229${o.phone}`} className="btn-outline flex-1"><Phone className="h-4 w-4" /> {displayPhone(o.phone)}</a>
          <a href={`https://wa.me/229${o.phone}`} target="_blank" rel="noopener noreferrer" className="btn flex-1 bg-[#25D366] text-white"><WhatsAppIcon className="h-4 w-4" /> WhatsApp</a>
        </div>
      </section>

      <section className="card p-5 text-sm">
        <ul className="space-y-1.5">
          {items.map((i) => (
            <li key={i.id} className="flex justify-between gap-3"><span><b>{i.quantity} ×</b> {i.productName}</span><span>{fcfa(i.total)}</span></li>
          ))}
        </ul>
        <div className="mt-3 flex items-center justify-between border-t border-stone-100 pt-3">
          <span className="font-bold">Total</span>
          <span className="text-lg font-extrabold">{fcfa(o.total)}</span>
        </div>
        <p className={`mt-2 rounded-xl px-3 py-2 font-bold ${unpaid ? "bg-amber-100 text-amber-900" : "bg-brand-50 text-brand-800"}`}>
          {unpaid ? `À encaisser à la livraison : ${fcfa(o.total)}` : "Déjà payée en ligne, rien à encaisser"}
        </p>
      </section>

      {otherCourier && <p className="card p-4 text-sm text-red-700">Cette commande est confiée à un autre livreur.</p>}
      {o.paymentMethod === "MOBILE_MONEY" && unpaid && canPickUp && (
        <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">Attention : le paiement en ligne n&apos;est pas encore reçu. Vérifiez avec la ferme avant de partir.</p>
      )}

      {canPickUp && <PickUpForm reference={o.reference} whatsapp={waPickup} />}
      {canDeliver && <DeliverForm reference={o.reference} code={code ?? ""} unpaid={unpaid} total={fcfa(o.total)} whatsapp={waDone} />}

      {o.status === "LIVREE" && (
        <section className="card space-y-3 p-5 text-center">
          <p className="font-extrabold text-brand-800">Livrée{o.deliveredAt ? ` le ${formatDate(o.deliveredAt)}` : ""} ✓</p>
          <a href={waDone} target="_blank" rel="noopener noreferrer" className="btn w-full bg-[#25D366] text-white"><WhatsAppIcon className="h-4 w-4" /> Renvoyer le message de confirmation</a>
        </section>
      )}
    </div>
  );
}
