import { notFound } from "next/navigation";
import { sql } from "@/lib/db";
import type { Order, OrderItem } from "@/lib/types";
import { displayPhone, fcfa, formatDate } from "@/lib/format";
import { labelQrUrl, qrSvg } from "@/lib/qr";
import { PrintButton } from "./print-button";

export default async function LabelPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [o] = await sql<Order[]>`SELECT * FROM orders WHERE id = ${id}`;
  if (!o) notFound();
  const items = await sql<OrderItem[]>`SELECT * FROM order_items WHERE order_id = ${id} ORDER BY product_name`;
  const qr = await qrSvg(labelQrUrl(o.reference));
  const unpaid = o.paymentStatus !== "PAYEE";

  return (
    <div className="space-y-4">
      <style>{`@media print { body * { visibility: hidden; } #label, #label * { visibility: visible; } #label { position: absolute; inset: 0 auto auto 0; margin: 0; box-shadow: none; } }`}</style>
      <div className="flex items-center justify-between gap-3 print:hidden">
        <h1 className="text-2xl font-extrabold">Étiquette du colis</h1>
        <PrintButton />
      </div>
      <p className="text-sm text-stone-500 print:hidden">Collez-la sur le colis. Le livreur la scanne au départ : la commande passe « En livraison » et le client est prévenu.</p>

      <div id="label" className="w-[100mm] rounded-xl border-2 border-dashed border-stone-400 bg-white p-4 text-stone-900">
        <div className="flex items-center justify-between border-b border-stone-300 pb-2">
          <img src="/brand/wordmark.png" alt="Volailles de l'Extase" className="h-8 w-auto" />
          <span className="font-mono text-sm font-extrabold">{o.reference}</span>
        </div>
        <div className="mt-3 flex gap-3">
          <div className="h-32 w-32 shrink-0" dangerouslySetInnerHTML={{ __html: qr }} />
          <div className="min-w-0 space-y-1 text-sm">
            <p className="text-base font-extrabold leading-tight">{o.customerName}</p>
            <p className="font-semibold">{displayPhone(o.phone)}</p>
            <p className="leading-snug">{o.deliveryMode === "LIVRAISON" ? o.address : "RETRAIT À LA FERME"}</p>
          </div>
        </div>
        <ul className="mt-3 border-t border-stone-300 pt-2 text-xs">
          {items.map((i) => <li key={i.id}>{i.quantity} × {i.productName}</li>)}
        </ul>
        <p className={`mt-2 rounded-md px-2 py-1 text-center text-sm font-extrabold ${unpaid ? "bg-stone-900 text-white" : "border border-stone-400"}`}>
          {unpaid ? `À ENCAISSER : ${fcfa(o.total)}` : "DÉJÀ PAYÉ"}
        </p>
        {o.note && <p className="mt-2 text-xs">Note : {o.note}</p>}
        <p className="mt-2 text-[10px] text-stone-500">Commande du {formatDate(o.createdAt)}</p>
      </div>
    </div>
  );
}
