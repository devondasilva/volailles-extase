"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { sql } from "@/lib/db";
import type { Courier, Order } from "@/lib/types";
import { verifyPassword } from "@/lib/auth";
import { createCourierSession, requireCourier } from "@/lib/courier-auth";
import { COURIER_COOKIE } from "@/lib/session";
import { notifyOrder } from "@/lib/notify";
import { normalizeBjPhone } from "@/lib/format";

export type CourierState = { error?: string; ok?: string; phone?: string } | undefined;

export async function courierLogin(_: CourierState, fd: FormData): Promise<CourierState> {
  const phone = normalizeBjPhone(String(fd.get("phone") ?? ""));
  const pin = String(fd.get("pin") ?? "");
  const next = String(fd.get("next") ?? "");
  const [c] = await sql<Courier[]>`SELECT * FROM couriers WHERE phone = ${phone} AND is_active`;
  if (!c || !(await verifyPassword(pin, c.pinHash))) {
    await new Promise((r) => setTimeout(r, 700));
    return { error: "Numéro ou code PIN incorrect.", phone: String(fd.get("phone") ?? "") };
  }
  await createCourierSession(c.id);
  redirect(next.startsWith("/livreur") ? next : "/livreur");
}

export async function courierLogout() {
  (await cookies()).delete(COURIER_COOKIE);
  redirect("/livreur/connexion");
}

/** Le livreur a récupéré le colis à la ferme : en route, le client est prévenu. */
export async function pickUp(_: CourierState, fd: FormData): Promise<CourierState> {
  const me = await requireCourier();
  const reference = String(fd.get("reference") ?? "");
  const [o] = await sql<Order[]>`
    UPDATE orders SET status = 'EN_LIVRAISON', courier_id = ${me.id}, picked_up_at = now(), updated_at = now()
    WHERE reference = ${reference} AND delivery_mode = 'LIVRAISON'
      AND status IN ('EN_ATTENTE','CONFIRMEE','EN_PREPARATION')
      AND (courier_id IS NULL OR courier_id = ${me.id})
    RETURNING *`;
  if (!o) return { error: "Cette commande ne peut pas être récupérée (déjà en route, livrée, annulée ou confiée à un autre livreur)." };
  after(() => notifyOrder(o.id, "RAMASSEE"));
  return { ok: "Commande récupérée. Le client est prévenu que vous êtes en route." };
}

/** Remise au client : code de remise obligatoire (scanné sur son téléphone ou dicté). */
export async function deliver(_: CourierState, fd: FormData): Promise<CourierState> {
  const me = await requireCourier();
  const reference = String(fd.get("reference") ?? "");
  const code = String(fd.get("code") ?? "").replace(/\D/g, "");
  const cashCollected = fd.get("cash") === "on";

  const [o] = await sql<Order[]>`SELECT * FROM orders WHERE reference = ${reference}`;
  if (!o) return { error: "Commande introuvable." };
  if (o.status !== "EN_LIVRAISON") return { error: "Cette commande n'est pas en cours de livraison." };
  if (o.courierId && o.courierId !== me.id) return { error: "Cette commande est confiée à un autre livreur." };
  if (code !== o.deliveryCode) {
    await new Promise((r) => setTimeout(r, 500));
    return { error: "Code de remise incorrect. Demandez au client le code à 4 chiffres affiché sur sa commande." };
  }
  const unpaid = o.paymentStatus !== "PAYEE";
  if (unpaid && !cashCollected) return { error: `Confirmez d'abord que vous avez encaissé ${o.total} FCFA.` };

  await sql`
    UPDATE orders SET status = 'LIVREE', delivered_at = now(), courier_id = ${me.id}, updated_at = now(),
      payment_status = ${unpaid ? "PAYEE" : o.paymentStatus},
      paid_at = ${unpaid ? sql`now()` : sql`paid_at`}
    WHERE id = ${o.id}`;
  after(() => notifyOrder(o.id, "LIVREE"));
  return { ok: "Livraison confirmée. Le client a reçu le message de confirmation." };
}
