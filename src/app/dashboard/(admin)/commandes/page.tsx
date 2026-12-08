import Link from "next/link";
import { Download, Search } from "lucide-react";
import { sql } from "@/lib/db";
import type { Order } from "@/lib/types";
import { fcfa, formatDate, ORDER_STATUSES, PAYMENT_METHODS, PAYMENT_STATUSES } from "@/lib/format";
import { PaymentBadge, StatusBadge } from "@/components/admin/ui";

type SP = Promise<{ statut?: string; q?: string; paiement?: string; page?: string }>;
const PER_PAGE = 25;

export default async function OrdersPage({ searchParams }: { searchParams: SP }) {
  const { statut, q, paiement, page } = await searchParams;
  const pageNum = Math.max(1, parseInt(page ?? "1", 10) || 1);

  const conds = [sql`true`];
  if (statut === "a-traiter") conds.push(sql`status IN ('CONFIRMEE','EN_PREPARATION','EN_LIVRAISON')`);
  else if (statut && ORDER_STATUSES[statut]) conds.push(sql`status = ${statut}`);
  if (paiement && PAYMENT_STATUSES[paiement]) conds.push(sql`payment_status = ${paiement}`);
  if (q?.trim()) {
    const like = `%${q.trim()}%`;
    const digits = q.replace(/\D/g, "");
    conds.push(sql`(reference ILIKE ${like} OR customer_name ILIKE ${like} ${digits ? sql`OR phone LIKE ${"%" + digits + "%"}` : sql``})`);
  }
  const where = conds.reduce((acc, c) => sql`${acc} AND ${c}`);

  const [orders, [{ total }], counts] = await Promise.all([
    sql<(Order & { itemCount: number })[]>`
      SELECT o.*, (SELECT COALESCE(SUM(quantity),0)::int FROM order_items WHERE order_id = o.id) AS item_count
      FROM orders o WHERE ${where} ORDER BY created_at DESC LIMIT ${PER_PAGE} OFFSET ${(pageNum - 1) * PER_PAGE}`,
    sql<{ total: number }[]>`SELECT count(*)::int AS total FROM orders WHERE ${where}`,
    sql<{ status: string; n: number }[]>`SELECT status, count(*)::int AS n FROM orders GROUP BY status`,
  ]);
  const countOf = (s: string) => counts.find((c) => c.status === s)?.n ?? 0;
  const all = counts.reduce((s, c) => s + c.n, 0);
  const pages = Math.max(1, Math.ceil(total / PER_PAGE));

  const qs = (over: Record<string, string | undefined>) => {
    const p = new URLSearchParams();
    Object.entries({ statut, q, paiement, ...over }).forEach(([k, v]) => v && p.set(k, v));
    const s = p.toString();
    return `/dashboard/commandes${s ? `?${s}` : ""}`;
  };

  const tabs = [
    { key: undefined, label: "Toutes", n: all },
    { key: "EN_ATTENTE", label: "En attente", n: countOf("EN_ATTENTE") },
    { key: "a-traiter", label: "À traiter", n: countOf("CONFIRMEE") + countOf("EN_PREPARATION") + countOf("EN_LIVRAISON") },
    { key: "LIVREE", label: "Livrées", n: countOf("LIVREE") },
    { key: "ANNULEE", label: "Annulées", n: countOf("ANNULEE") },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold">Commandes</h1>
        <a href={`/api/admin/commandes/export${statut ? `?statut=${statut}` : ""}`} className="btn-outline btn-sm">
          <Download className="h-4 w-4" /> Exporter (Excel)
        </a>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1">
        {tabs.map((t) => (
          <Link
            key={t.label}
            href={qs({ statut: t.key, page: undefined })}
            className={`flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-sm font-bold ${statut === t.key ? "bg-brand-800 text-white" : "bg-white text-stone-700 ring-1 ring-stone-200"}`}
          >
            {t.label} <span className={`rounded-full px-1.5 text-xs ${statut === t.key ? "bg-white/20" : "bg-stone-100"}`}>{t.n}</span>
          </Link>
        ))}
      </div>

      <form className="flex flex-wrap gap-2">
        {statut && <input type="hidden" name="statut" value={statut} />}
        <div className="relative min-w-[200px] flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
          <input name="q" defaultValue={q} className="input pl-9" placeholder="Référence, nom ou téléphone" aria-label="Rechercher" />
        </div>
        <select name="paiement" defaultValue={paiement ?? ""} className="input w-auto" aria-label="Paiement">
          <option value="">Tous paiements</option>
          <option value="PAYEE">Payées</option>
          <option value="EN_ATTENTE">Non payées</option>
          <option value="ECHOUEE">Échecs</option>
        </select>
        <button className="btn-primary">Filtrer</button>
      </form>

      <div className="card overflow-hidden">
        {orders.length === 0 ? (
          <p className="p-8 text-center text-sm text-stone-500">Aucune commande trouvée.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-sm">
              <thead className="bg-stone-50 text-left text-xs uppercase tracking-wide text-stone-500">
                <tr>
                  <th className="px-4 py-3">Référence</th>
                  <th className="px-4 py-3">Client</th>
                  <th className="px-4 py-3">Réception</th>
                  <th className="px-4 py-3 text-right">Total</th>
                  <th className="px-4 py-3">Paiement</th>
                  <th className="px-4 py-3">Statut</th>
                  <th className="px-4 py-3">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {orders.map((o) => (
                  <tr key={o.id} className="hover:bg-stone-50">
                    <td className="px-4 py-3">
                      <Link href={`/dashboard/commandes/${o.id}`} className="font-mono text-xs font-bold text-brand-800 hover:underline">{o.reference}</Link>
                    </td>
                    <td className="px-4 py-3">
                      <Link href={`/dashboard/commandes/${o.id}`} className="block">
                        <span className="font-semibold">{o.customerName}</span>
                        <span className="block text-xs text-stone-500">{o.phone}</span>
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-xs text-stone-600">{o.deliveryMode === "LIVRAISON" ? "Livraison" : "Retrait"} · {o.itemCount} art.</td>
                    <td className="px-4 py-3 text-right font-bold tabular-nums">{fcfa(o.total)}</td>
                    <td className="px-4 py-3">
                      <PaymentBadge status={o.paymentStatus} />
                      <span className="block pt-1 text-[11px] text-stone-400">{PAYMENT_METHODS[o.paymentMethod]}</span>
                    </td>
                    <td className="px-4 py-3"><StatusBadge status={o.status} /></td>
                    <td className="whitespace-nowrap px-4 py-3 text-xs text-stone-500">{formatDate(o.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {pages > 1 && (
        <div className="flex items-center justify-center gap-2 text-sm">
          {pageNum > 1 && <Link className="btn-outline btn-sm" href={qs({ page: String(pageNum - 1) })}>Précédent</Link>}
          <span className="text-stone-500">Page {pageNum} / {pages}</span>
          {pageNum < pages && <Link className="btn-outline btn-sm" href={qs({ page: String(pageNum + 1) })}>Suivant</Link>}
        </div>
      )}
    </div>
  );
}
