import "server-only";
import { randomInt } from "crypto";
import { sql } from "./db";
import type { Order } from "./types";
import { after } from "next/server";
import { getTransactionStatus, isFedapayConfigured } from "./fedapay";
import { notifyOrder } from "./notify";

export function makeReference() {
  const d = new Date().toISOString().slice(2, 10).replace(/-/g, "");
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let r = "";
  for (let i = 0; i < 5; i++) r += chars[randomInt(chars.length)];
  return `VDE-${d}-${r}`;
}

export async function getOrder(id: string) {
  const rows = await sql<Order[]>`SELECT * FROM orders WHERE id = ${id}`;
  return rows[0] ?? null;
}

/** Interroge FedaPay et met à jour le statut de paiement de la commande. */
export async function syncOrderPayment(orderId: string): Promise<Order | null> {
  const order = await getOrder(orderId);
  if (!order || !order.transactionId || order.paymentStatus === "PAYEE" || !isFedapayConfigured()) return order;

  let status: string | undefined;
  try {
    status = await getTransactionStatus(order.transactionId);
  } catch (e) {
    console.error(e);
    return order;
  }

  let rows: Order[] = [];
  if (status === "approved" || status === "transferred") {
    rows = await sql<Order[]>`
      UPDATE orders SET payment_status = 'PAYEE', paid_at = now(), updated_at = now(),
        status = CASE WHEN status = 'EN_ATTENTE' THEN 'CONFIRMEE' ELSE status END
      WHERE id = ${order.id} AND payment_status <> 'PAYEE' RETURNING *`;
    if (rows[0]) after(() => notifyOrder(order.id, "CONFIRMEE"));
  } else if (status === "declined" || status === "canceled") {
    rows = await sql<Order[]>`UPDATE orders SET payment_status = 'ECHOUEE', updated_at = now() WHERE id = ${order.id} RETURNING *`;
  } else if (status === "refunded") {
    rows = await sql<Order[]>`UPDATE orders SET payment_status = 'REMBOURSEE', updated_at = now() WHERE id = ${order.id} RETURNING *`;
  }
  return rows[0] ?? order;
}
