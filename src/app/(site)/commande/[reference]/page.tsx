import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { CheckCircle2, Clock, XCircle } from "lucide-react";
import { sql } from "@/lib/db";
import type { Order, OrderItem } from "@/lib/types";
import { syncOrderPayment } from "@/lib/orders";
import { getSettings } from "@/lib/settings";
import { fcfa, formatDate, ORDER_FLOW, ORDER_STATUSES, PAYMENT_METHODS } from "@/lib/format";
import { RetryPayment } from "./retry-payment";

export const metadata: Metadata = { title: "Ma commande", robots: { index: false } };

export default async function OrderPage({ params }: { params: Promise<{ reference: string }> }) {
  const { reference } = await params;
  let [o] = await sql<Order[]>`SELECT * FROM orders WHERE reference = ${reference}`;
  if (!o) notFound();
  if (o.paymentMethod === "MOBILE_MONEY" && o.paymentStatus === "EN_ATTENTE" && o.transactionId) {
    o = (await syncOrderPayment(o.id)) ?? o;
  }
  const [items, settings] = await Promise.all([
    sql<OrderItem[]>`SELECT * FROM order_items WHERE order_id = ${o.id} ORDER BY product_name`,
    getSettings(),
  ]);

  const online = o.paymentMethod === "MOBILE_MONEY";
  const paid = o.paymentStatus === "PAYEE";
  const failed = o.paymentStatus === "ECHOUEE";
  const cancelled = o.status === "ANNULEE";

  let head: { icon: React.ReactNode; title: string; text: string; tone: string };
  if (cancelled) head = { icon: <XCircle className="h-10 w-10" />, title: "Commande annulée", text: "Contactez-nous pour toute question.", tone: "bg-stone-100 text-stone-700" };
  else if (paid) head = { icon: <CheckCircle2 className="h-10 w-10" />, title: "Paiement reçu, merci !", text: "Votre commande est confirmée. Nous vous appelons pour la livraison.", tone: "bg-brand-50 text-brand-800" };
  else if (!online) head = { icon: <CheckCircle2 className="h-10 w-10" />, title: "Commande enregistrée !", text: "Nous vous appelons très vite pour confirmer. Paiement à la réception.", tone: "bg-brand-50 text-brand-800" };
  else if (failed) head = { icon: <XCircle className="h-10 w-10" />, title: "Le paiement n'a pas abouti", text: "Aucun montant n'a été débité. Vous pouvez réessayer ci-dessous.", tone: "bg-red-50 text-red-700" };
  else head = { icon: <Clock className="h-10 w-10" />, title: "Paiement en attente", text: "Validez le paiement sur votre téléphone, puis actualisez cette page.", tone: "bg-amber-50 text-amber-800" };

  const stepIndex = ORDER_FLOW.indexOf(o.status);

  return (
    <div className="container-x max-w-3xl py-10">
      <div className={`flex flex-col items-center rounded-3xl p-8 text-center ${head.tone}`}>
        {head.icon}
        <h1 className="h-display mt-3 text-4xl">{head.title}</h1>
        <p className="mt-2 max-w-md">{head.text}</p>
        <p className="mt-4 rounded-full bg-white px-4 py-1.5 font-mono text-sm font-bold text-stone-800">{o.reference}</p>
        <p className="mt-2 text-xs opacity-80">Gardez cette référence pour suivre votre commande.</p>
        {online && !paid && !cancelled && <div className="mt-5"><RetryPayment reference={o.reference} /></div>}
      </div>

      {!cancelled && (
        <ol className="mt-8 grid grid-cols-5 gap-1">
          {ORDER_FLOW.map((s, idx) => (
            <li key={s} className="text-center">
              <div className={`mx-auto h-2 rounded-full ${idx <= stepIndex ? "bg-brand-700" : "bg-stone-200"}`} />
              <span className={`mt-2 block text-[11px] font-semibold sm:text-xs ${idx <= stepIndex ? "text-brand-800" : "text-stone-400"}`}>
                {ORDER_STATUSES[s].label}
              </span>
            </li>
          ))}
        </ol>
      )}

      <div className="card mt-8 divide-y divide-stone-100">
        <div className="p-5">
          <h2 className="font-bold">Détail de la commande</h2>
          <p className="text-sm text-stone-500">Passée le {formatDate(o.createdAt)}</p>
          <ul className="mt-4 space-y-2 text-sm">
            {items.map((i) => (
              <li key={i.id} className="flex justify-between gap-3">
                <span>{i.quantity} × {i.productName}</span>
                <span className="shrink-0 font-semibold">{fcfa(i.total)}</span>
              </li>
            ))}
            <li className="flex justify-between text-stone-500"><span>Livraison</span><span>{o.deliveryFee ? fcfa(o.deliveryFee) : "Gratuit"}</span></li>
            <li className="flex justify-between border-t border-stone-100 pt-2 text-base font-extrabold text-brand-900"><span>Total</span><span>{fcfa(o.total)}</span></li>
          </ul>
        </div>
        <div className="grid gap-4 p-5 text-sm sm:grid-cols-2">
          <div>
            <p className="font-bold">{o.deliveryMode === "LIVRAISON" ? "Livraison" : "Retrait à la ferme"}</p>
            <p className="text-stone-600">{o.deliveryMode === "LIVRAISON" ? o.address : settings.address}</p>
          </div>
          <div>
            <p className="font-bold">Paiement</p>
            <p className="text-stone-600">{PAYMENT_METHODS[o.paymentMethod]}</p>
          </div>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <a
          className="btn-outline"
          href={`https://wa.me/${settings.whatsapp.replace(/\D/g, "")}?text=${encodeURIComponent(`Bonjour, je vous écris au sujet de ma commande ${o.reference}.`)}`}
          target="_blank"
          rel="noopener noreferrer"
        >
          Une question ? WhatsApp
        </a>
        <Link href="/produits" className="btn-primary">Retour à la boutique</Link>
      </div>
    </div>
  );
}
