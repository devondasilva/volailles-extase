import Link from "next/link";
import { AlertTriangle, ArrowRight, Clock, Package, TrendingUp, Wallet } from "lucide-react";
import { sql } from "@/lib/db";
import type { Order, Product } from "@/lib/types";
import { bjDay, fcfa, formatDate, TZ } from "@/lib/format";
import { isFedapayConfigured } from "@/lib/fedapay";
import { PaymentBadge, StatusBadge } from "@/components/admin/ui";

export default async function DashboardHome() {
  const local = sql`(created_at AT TIME ZONE ${TZ})`;
  const nowLocal = sql`(now() AT TIME ZONE ${TZ})`;
  const paid = sql`payment_status = 'PAYEE' AND status <> 'ANNULEE'`;

  const [[stats], days, top, recent, lowStock] = await Promise.all([
    sql<{ today: number; month: number; monthCount: number; pending: number; toDeliver: number }[]>`
      SELECT
        COALESCE(SUM(total) FILTER (WHERE ${paid} AND ${local}::date = ${nowLocal}::date), 0)::int AS today,
        COALESCE(SUM(total) FILTER (WHERE ${paid} AND date_trunc('month', ${local}) = date_trunc('month', ${nowLocal})), 0)::int AS month,
        COUNT(*) FILTER (WHERE status <> 'ANNULEE' AND date_trunc('month', ${local}) = date_trunc('month', ${nowLocal}))::int AS month_count,
        COUNT(*) FILTER (WHERE status = 'EN_ATTENTE')::int AS pending,
        COUNT(*) FILTER (WHERE status IN ('CONFIRMEE','EN_PREPARATION','EN_LIVRAISON'))::int AS to_deliver
      FROM orders`,
    sql<{ day: string; total: number }[]>`
      SELECT to_char(${local}::date, 'YYYY-MM-DD') AS day, SUM(total)::int AS total
      FROM orders WHERE ${paid} AND created_at >= now() - interval '8 days' GROUP BY 1`,
    sql<{ productName: string; qty: number }[]>`
      SELECT i.product_name, SUM(i.quantity)::int AS qty
      FROM order_items i JOIN orders o ON o.id = i.order_id
      WHERE o.status <> 'ANNULEE' AND date_trunc('month', o.created_at AT TIME ZONE ${TZ}) = date_trunc('month', ${nowLocal})
      GROUP BY 1 ORDER BY 2 DESC LIMIT 5`,
    sql<Order[]>`SELECT * FROM orders ORDER BY created_at DESC LIMIT 8`,
    sql<Product[]>`SELECT * FROM products WHERE is_active AND stock IS NOT NULL AND stock <= 5 ORDER BY stock`,
  ]);

  const chart = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(Date.now() - (6 - i) * 86400_000);
    const key = bjDay(d);
    return {
      key,
      label: new Intl.DateTimeFormat("fr-FR", { weekday: "short", timeZone: TZ }).format(d),
      total: days.find((x) => x.day === key)?.total ?? 0,
    };
  });
  const max = Math.max(1, ...chart.map((d) => d.total));

  const tiles = [
    { label: "Encaissé aujourd'hui", value: fcfa(stats.today), icon: Wallet },
    { label: "Encaissé ce mois", value: fcfa(stats.month), icon: TrendingUp },
    { label: "Commandes en attente", value: String(stats.pending), icon: Clock, href: "/dashboard/commandes?statut=EN_ATTENTE", alert: stats.pending > 0 },
    { label: "À préparer / livrer", value: String(stats.toDeliver), icon: Package, href: "/dashboard/commandes?statut=a-traiter" },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-stone-900">Bonjour 👋</h1>
        <p className="text-sm text-stone-500">{stats.monthCount} commande(s) ce mois-ci.</p>
      </div>

      {!isFedapayConfigured() && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
          <b>Paiement en ligne désactivé.</b> Les clients peuvent commander et payer à la livraison. Ajoutez la clé{" "}
          <code>FEDAPAY_SECRET_KEY</code> dans Vercel pour accepter MTN MoMo, Moov Money et Celtiis.
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {tiles.map(({ label, value, icon: Icon, href, alert }) => {
          const inner = (
            <div className={`card h-full p-4 ${alert ? "border-amber-300 bg-amber-50" : ""}`}>
              <Icon className={`h-5 w-5 ${alert ? "text-amber-600" : "text-brand-700"}`} />
              <p className="mt-3 text-xl font-extrabold tabular-nums text-stone-900 sm:text-2xl">{value}</p>
              <p className="text-xs font-medium text-stone-500">{label}</p>
            </div>
          );
          return href ? <Link key={label} href={href}>{inner}</Link> : <div key={label}>{inner}</div>;
        })}
      </div>

      {lowStock.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
          <AlertTriangle className="h-4 w-4" /> <b>Stock bas :</b>
          {lowStock.map((p) => (
            <Link key={p.id} href={`/dashboard/produits/${p.id}`} className="badge bg-white text-amber-900 underline-offset-2 hover:underline">
              {p.name} ({p.stock})
            </Link>
          ))}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <section className="card p-5">
          <h2 className="font-bold">Encaissements des 7 derniers jours</h2>
          <div className="mt-5 flex items-end gap-2">
            {chart.map((d) => (
              <div key={d.key} className="flex flex-1 flex-col items-center gap-1.5">
                <span className="text-[10px] font-bold text-stone-500">{d.total ? `${Math.round(d.total / 1000)}k` : ""}</span>
                <div
                  className="w-full rounded-t-lg bg-brand-600"
                  style={{ height: `${Math.max(4, Math.round((d.total / max) * 140))}px`, opacity: d.total ? 1 : 0.2 }}
                  title={fcfa(d.total)}
                />
                <span className="text-[11px] font-semibold capitalize text-stone-500">{d.label}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="card p-5">
          <h2 className="font-bold">Meilleures ventes du mois</h2>
          {top.length === 0 ? (
            <p className="mt-4 text-sm text-stone-500">Pas encore de ventes ce mois-ci.</p>
          ) : (
            <ul className="mt-4 space-y-3">
              {top.map((t) => (
                <li key={t.productName} className="flex items-center justify-between gap-3 text-sm">
                  <span className="truncate">{t.productName}</span>
                  <span className="shrink-0 font-bold tabular-nums">{t.qty} vendu{t.qty > 1 ? "s" : ""}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="card">
        <div className="flex items-center justify-between p-5 pb-3">
          <h2 className="font-bold">Dernières commandes</h2>
          <Link href="/dashboard/commandes" className="flex items-center gap-1 text-sm font-semibold text-brand-700">
            Tout voir <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        {recent.length === 0 ? (
          <p className="px-5 pb-5 text-sm text-stone-500">Aucune commande pour l&apos;instant. Elles apparaîtront ici dès qu&apos;un client commande.</p>
        ) : (
          <ul className="divide-y divide-stone-100">
            {recent.map((o) => (
              <li key={o.id}>
                <Link href={`/dashboard/commandes/${o.id}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-3 hover:bg-stone-50">
                  <span className="font-mono text-xs font-bold text-stone-500">{o.reference}</span>
                  <span className="min-w-0 flex-1 truncate font-semibold">{o.customerName}</span>
                  <span className="font-bold tabular-nums">{fcfa(o.total)}</span>
                  <PaymentBadge status={o.paymentStatus} />
                  <StatusBadge status={o.status} />
                  <span className="w-full text-xs text-stone-400 sm:w-auto">{formatDate(o.createdAt)}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
