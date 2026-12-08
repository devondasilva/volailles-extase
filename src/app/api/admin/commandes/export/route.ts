import { type NextRequest } from "next/server";
import { sql } from "@/lib/db";
import type { Order } from "@/lib/types";
import { getAdmin } from "@/lib/auth";
import { displayPhone, formatDate, ORDER_STATUSES, PAYMENT_METHODS, PAYMENT_STATUSES } from "@/lib/format";

export async function GET(req: NextRequest) {
  if (!(await getAdmin())) return new Response("Non autorisé", { status: 401 });
  const statut = req.nextUrl.searchParams.get("statut");
  const filter =
    statut === "a-traiter"
      ? sql`WHERE o.status IN ('CONFIRMEE','EN_PREPARATION','EN_LIVRAISON')`
      : statut && ORDER_STATUSES[statut]
        ? sql`WHERE o.status = ${statut}`
        : sql``;
  const orders = await sql<(Order & { lines: string | null })[]>`
    SELECT o.*, (SELECT string_agg(i.quantity || ' x ' || i.product_name, ' | ') FROM order_items i WHERE i.order_id = o.id) AS lines
    FROM orders o ${filter} ORDER BY o.created_at DESC`;

  const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const header = ["Référence", "Date", "Client", "Téléphone", "Réception", "Adresse", "Articles", "Sous-total", "Livraison", "Total", "Mode de paiement", "Paiement", "Statut"];
  const rows = orders.map((o) => [
    o.reference,
    formatDate(o.createdAt),
    o.customerName,
    displayPhone(o.phone),
    o.deliveryMode === "LIVRAISON" ? "Livraison" : "Retrait",
    o.address,
    o.lines,
    o.subtotal,
    o.deliveryFee,
    o.total,
    PAYMENT_METHODS[o.paymentMethod],
    PAYMENT_STATUSES[o.paymentStatus]?.label,
    ORDER_STATUSES[o.status]?.label,
  ]);
  // Point-virgule + BOM : s'ouvre directement dans Excel en français
  const csv = "﻿" + [header, ...rows].map((r) => r.map(esc).join(";")).join("\r\n");
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="commandes-${new Date().toISOString().slice(0, 10)}.csv"`,
    },
  });
}
