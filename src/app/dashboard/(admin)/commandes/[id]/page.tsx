import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Phone, Printer, RefreshCw } from "lucide-react";
import { sql } from "@/lib/db";
import type { Courier, Notification, Order, OrderItem } from "@/lib/types";
import { buildMessage, EVENT_LABELS, smsConfigured, whatsappLink, type NotifyEvent } from "@/lib/notify";
import { displayPhone, fcfa, formatDate, ORDER_FLOW, ORDER_STATUSES, PAYMENT_METHODS, PAYMENT_STATUSES } from "@/lib/format";
import { assignCourier, checkPayment, updateOrderStatus, updatePaymentStatus } from "@/app/dashboard/actions";
import { ConfirmButton, PaymentBadge, StatusBadge, SubmitButton } from "@/components/admin/ui";
import { WhatsAppIcon } from "@/components/site/whatsapp-button";

export default async function OrderDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [o] = await sql<Order[]>`SELECT * FROM orders WHERE id = ${id}`;
  if (!o) notFound();
  const [items, couriers, notes] = await Promise.all([
    sql<OrderItem[]>`SELECT * FROM order_items WHERE order_id = ${id} ORDER BY product_name`,
    sql<Courier[]>`SELECT * FROM couriers WHERE is_active OR id = ${o.courierId} ORDER BY name`,
    sql<Notification[]>`SELECT * FROM notifications WHERE order_id = ${id} ORDER BY created_at DESC LIMIT 20`,
  ]);
  const courier = couriers.find((c) => c.id === o.courierId) ?? null;
  const steps: NotifyEvent[] = o.deliveryMode === "LIVRAISON" ? ["CONFIRMEE", "RAMASSEE", "LIVREE"] : ["CONFIRMEE", "LIVREE"];

  const idx = ORDER_FLOW.indexOf(o.status);
  const next = idx >= 0 && idx < ORDER_FLOW.length - 1 ? ORDER_FLOW[idx + 1] : null;
  const wa = `https://wa.me/229${o.phone}?text=${encodeURIComponent(
    `Bonjour ${o.customerName}, ici Volailles de l'Extase au sujet de votre commande ${o.reference} (${fcfa(o.total)}).`
  )}`;

  return (
    <div className="space-y-5">
      <Link href="/dashboard/commandes" className="inline-flex items-center gap-1 text-sm font-semibold text-stone-600">
        <ArrowLeft className="h-4 w-4" /> Commandes
      </Link>

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-mono text-xl font-extrabold">{o.reference}</h1>
          <p className="text-sm text-stone-500">Passée le {formatDate(o.createdAt)}</p>
        </div>
        <div className="flex gap-2">
          <PaymentBadge status={o.paymentStatus} />
          <StatusBadge status={o.status} />
        </div>
      </div>

      <section className="card p-5">
        <h2 className="font-bold">Faire avancer la commande</h2>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {next && o.status !== "ANNULEE" && (
            <StatusForm id={o.id} status={next}>
              <SubmitButton className="btn-primary">Passer à « {ORDER_STATUSES[next].label} »</SubmitButton>
            </StatusForm>
          )}
          {ORDER_FLOW.filter((s) => s !== o.status && s !== next).map((s) => (
            <StatusForm key={s} id={o.id} status={s}>
              <SubmitButton className="btn-outline btn-sm">{ORDER_STATUSES[s].label}</SubmitButton>
            </StatusForm>
          ))}
          {o.status !== "ANNULEE" && (
            <form action={updateOrderStatus}>
              <input type="hidden" name="id" value={o.id} />
              <ConfirmButton name="status" value="ANNULEE" confirmLabel="Confirmer l'annulation" className="btn btn-sm border border-red-200 bg-white text-red-600 hover:bg-red-50">
                Annuler la commande
              </ConfirmButton>
            </form>
          )}
        </div>
        {o.status === "ANNULEE" && <p className="mt-2 text-sm text-stone-500">Commande annulée, le stock a été remis en vente. Choisissez un statut pour la réactiver.</p>}
      </section>

      <div className="grid gap-5 lg:grid-cols-[1.3fr_1fr]">
        <section className="card p-5">
          <h2 className="font-bold">Articles</h2>
          <ul className="mt-3 divide-y divide-stone-100 text-sm">
            {items.map((i) => (
              <li key={i.id} className="flex justify-between gap-3 py-2.5">
                <span><b>{i.quantity} ×</b> {i.productName} <span className="text-stone-400">({fcfa(i.unitPrice)})</span></span>
                <span className="shrink-0 font-semibold">{fcfa(i.total)}</span>
              </li>
            ))}
            <li className="flex justify-between py-2.5 text-stone-500"><span>Sous-total</span><span>{fcfa(o.subtotal)}</span></li>
            <li className="flex justify-between py-2.5 text-stone-500"><span>Livraison</span><span>{fcfa(o.deliveryFee)}</span></li>
            <li className="flex justify-between py-2.5 text-base font-extrabold"><span>Total</span><span>{fcfa(o.total)}</span></li>
          </ul>
        </section>

        <div className="space-y-5">
          <section className="card space-y-3 p-5 text-sm">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-bold">Livraison</h2>
              <Link href={`/dashboard/commandes/${o.id}/etiquette`} className="btn-outline btn-sm"><Printer className="h-4 w-4" /> Étiquette QR</Link>
            </div>
            {o.deliveryMode === "LIVRAISON" ? (
              <>
                <p>Code de remise du client : <b className="font-mono text-base tracking-widest">{o.deliveryCode}</b></p>
                <form action={assignCourier} className="flex gap-2">
                  <input type="hidden" name="id" value={o.id} />
                  <select name="courierId" defaultValue={o.courierId ?? ""} className="input" aria-label="Livreur">
                    <option value="">Le premier livreur qui scanne</option>
                    {couriers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                  <SubmitButton className="btn-outline btn-sm">OK</SubmitButton>
                </form>
                <ul className="space-y-1 text-stone-600">
                  <li>Récupérée par le livreur : {o.pickedUpAt ? formatDate(o.pickedUpAt) : "—"}{courier && o.pickedUpAt ? ` (${courier.name})` : ""}</li>
                  <li>Livrée : {o.deliveredAt ? formatDate(o.deliveredAt) : "—"}</li>
                </ul>
              </>
            ) : (
              <p className="text-stone-600">Retrait à la ferme{o.deliveredAt ? ` · remise le ${formatDate(o.deliveredAt)}` : ""}.</p>
            )}
          </section>

          <section className="card space-y-3 p-5 text-sm">
            <h2 className="font-bold">Messages au client</h2>
            <p className="text-xs text-stone-500">
              Envoyés automatiquement à chaque étape par notification{smsConfigured() ? " et SMS" : ""}.
              Les boutons WhatsApp ouvrent le message prêt à envoyer.
            </p>
            <div className="flex flex-wrap gap-2">
              {steps.map((ev) => (
                <a key={ev} href={whatsappLink(o.phone, buildMessage(ev, { order: o, courier }).body)} target="_blank" rel="noopener noreferrer" className="btn btn-sm bg-[#25D366] text-white">
                  <WhatsAppIcon className="h-3.5 w-3.5" /> {EVENT_LABELS[ev]}
                </a>
              ))}
            </div>
            {notes.length > 0 ? (
              <ul className="divide-y divide-stone-100 border-t border-stone-100">
                {notes.map((n) => (
                  <li key={n.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                    <span>{EVENT_LABELS[n.event] ?? n.event} · {n.channel === "push" ? "Notification" : n.channel.toUpperCase()}</span>
                    <span className={`badge ${n.status === "ENVOYE" ? "bg-brand-100 text-brand-800" : "bg-red-100 text-red-700"}`}>{n.status === "ENVOYE" ? "Envoyé" : "Échec"}</span>
                    <span className="w-full text-xs text-stone-400">{formatDate(n.createdAt)}{n.detail ? ` · ${n.detail}` : ""}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-stone-400">Aucun envoi automatique pour l&apos;instant (le client n&apos;a peut-être pas activé les notifications).</p>
            )}
          </section>

          <section className="card space-y-3 p-5 text-sm">
            <h2 className="font-bold">Client</h2>
            <p className="text-base font-semibold">{o.customerName}</p>
            <p className="select-all tabular-nums text-stone-600">{displayPhone(o.phone)}{o.email ? ` · ${o.email}` : ""}</p>
            <div className="flex flex-wrap gap-2">
              <a href={`tel:+229${o.phone}`} className="btn-outline btn-sm"><Phone className="h-4 w-4" /> Appeler</a>
              <a href={wa} target="_blank" rel="noopener noreferrer" className="btn btn-sm bg-[#25D366] text-white"><WhatsAppIcon className="h-4 w-4" /> WhatsApp</a>
            </div>
            <div className="border-t border-stone-100 pt-3">
              <p className="font-semibold">{o.deliveryMode === "LIVRAISON" ? "Livraison" : "Retrait à la ferme"}</p>
              {o.deliveryMode === "LIVRAISON" && <p className="text-stone-600">{o.address}</p>}
              {o.note && <p className="mt-2 rounded-lg bg-amber-50 p-2 text-amber-900">📝 {o.note}</p>}
            </div>
          </section>

          <section className="card space-y-3 p-5 text-sm">
            <h2 className="font-bold">Paiement</h2>
            <p className="flex flex-wrap items-center gap-2">{PAYMENT_METHODS[o.paymentMethod]} <PaymentBadge status={o.paymentStatus} /></p>
            {o.paidAt && <p className="text-stone-500">Payée le {formatDate(o.paidAt)}</p>}
            {o.transactionId && <p className="text-xs text-stone-400">Transaction FedaPay n° {o.transactionId}</p>}
            {o.transactionId && o.paymentStatus !== "PAYEE" && (
              <form action={checkPayment}>
                <input type="hidden" name="id" value={o.id} />
                <SubmitButton className="btn-outline btn-sm"><RefreshCw className="h-4 w-4" /> Vérifier auprès de FedaPay</SubmitButton>
              </form>
            )}
            <form action={updatePaymentStatus} className="flex gap-2 border-t border-stone-100 pt-3">
              <input type="hidden" name="id" value={o.id} />
              <select name="paymentStatus" defaultValue={o.paymentStatus} className="input" aria-label="Statut du paiement">
                {Object.entries(PAYMENT_STATUSES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
              </select>
              <SubmitButton className="btn-primary btn-sm">OK</SubmitButton>
            </form>
            <p className="text-xs text-stone-400">Paiement à la livraison : marquez « Payée » une fois l&apos;argent reçu.</p>
          </section>
        </div>
      </div>
    </div>
  );
}

function StatusForm({ id, status, children }: { id: string; status: string; children: React.ReactNode }) {
  return (
    <form action={updateOrderStatus}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="status" value={status} />
      {children}
    </form>
  );
}
