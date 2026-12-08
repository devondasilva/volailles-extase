import Link from "next/link";
import { ChevronRight, MapPin, ScanLine } from "lucide-react";
import { sql } from "@/lib/db";
import type { Order } from "@/lib/types";
import { requireCourier } from "@/lib/courier-auth";
import { fcfa, formatDate, TZ } from "@/lib/format";

export default async function CourierHome() {
  const me = await requireCourier();
  const [mine, available, [{ done }]] = await Promise.all([
    sql<Order[]>`SELECT * FROM orders WHERE status = 'EN_LIVRAISON' AND courier_id = ${me.id} ORDER BY picked_up_at`,
    sql<Order[]>`SELECT * FROM orders WHERE delivery_mode = 'LIVRAISON' AND status IN ('CONFIRMEE','EN_PREPARATION')
                 AND (courier_id IS NULL OR courier_id = ${me.id}) ORDER BY created_at`,
    sql<{ done: number }[]>`SELECT count(*)::int AS done FROM orders WHERE courier_id = ${me.id} AND status = 'LIVREE'
                 AND (delivered_at AT TIME ZONE ${TZ})::date = (now() AT TIME ZONE ${TZ})::date`,
  ]);

  return (
    <div className="space-y-6">
      <Link href="/livreur/scanner" className="flex items-center justify-center gap-3 rounded-3xl bg-brand-800 px-6 py-6 text-lg font-extrabold text-white shadow-lg shadow-brand-900/20 active:scale-[.99]">
        <ScanLine className="h-7 w-7" /> Scanner un code
      </Link>
      <p className="text-center text-sm text-stone-500">{done} livraison(s) terminée(s) aujourd&apos;hui</p>

      <Section title="En route avec moi" empty="Aucune commande en cours. Scannez l'étiquette d'un colis pour le récupérer." orders={mine} cash />
      <Section title="Prêtes à partir" empty="Aucune commande en attente de livraison pour le moment." orders={available} />
    </div>
  );
}

function Section({ title, empty, orders, cash }: { title: string; empty: string; orders: Order[]; cash?: boolean }) {
  return (
    <section>
      <h2 className="mb-2 text-sm font-extrabold uppercase tracking-wide text-stone-500">{title} ({orders.length})</h2>
      {orders.length === 0 ? (
        <p className="card p-5 text-sm text-stone-500">{empty}</p>
      ) : (
        <ul className="space-y-2">
          {orders.map((o) => (
            <li key={o.id}>
              <Link href={`/livreur/commande/${o.reference}`} className="card flex items-center gap-3 p-4 active:bg-stone-50">
                <div className="min-w-0 flex-1">
                  <p className="font-bold">{o.customerName}</p>
                  <p className="flex items-start gap-1 text-sm text-stone-600"><MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {o.address}</p>
                  <p className="mt-1 font-mono text-xs text-stone-400">{o.reference} · {formatDate(o.createdAt)}</p>
                </div>
                <div className="shrink-0 text-right">
                  <p className="font-extrabold">{fcfa(o.total)}</p>
                  {cash && o.paymentStatus !== "PAYEE" && <span className="badge bg-amber-100 text-amber-800">À encaisser</span>}
                  {o.paymentStatus === "PAYEE" && <span className="badge bg-brand-100 text-brand-800">Payée</span>}
                </div>
                <ChevronRight className="h-5 w-5 shrink-0 text-stone-400" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
