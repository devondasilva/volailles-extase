import "server-only";
import * as webpush from "web-push";
import { sql } from "./db";
import type { Courier, Order } from "./types";
import { getSettingsWithSecret, siteUrl } from "./settings";
import { displayPhone, fcfa } from "./format";

/**
 * Messages envoyés au client à chaque étape :
 *  - CONFIRMEE : commande confirmée (paiement reçu ou validée par la ferme)
 *  - RAMASSEE  : le livreur a récupéré la commande, elle est en route
 *  - LIVREE    : commande livrée (message de confirmation de livraison)
 *
 * Canaux :
 *  - notification push sur le téléphone du client (gratuit, s'il l'a activée sur sa page de commande)
 *  - SMS via Twilio, si TWILIO_ACCOUNT_SID / TWILIO_AUTH_TOKEN / TWILIO_FROM sont définis
 *  - WhatsApp : lien pré-rempli en un toucher pour le livreur ou la ferme (toujours disponible)
 */
export type NotifyEvent = "CONFIRMEE" | "RAMASSEE" | "LIVREE";

export const EVENT_LABELS: Record<string, string> = {
  CONFIRMEE: "Commande confirmée",
  RAMASSEE: "En route (livreur)",
  LIVREE: "Livrée",
};

type Ctx = { order: Order; courier: Courier | null };

export function buildMessage(event: NotifyEvent, { order, courier }: Ctx) {
  const first = order.customerName.split(/\s+/)[0];
  const url = `${siteUrl()}/commande/${order.reference}`;
  const pickup = order.deliveryMode === "RETRAIT";
  switch (event) {
    case "CONFIRMEE":
      return {
        title: "Commande confirmée ✅",
        body: pickup
          ? `Bonjour ${first}, votre commande ${order.reference} (${fcfa(order.total)}) est confirmée. Nous vous prévenons dès qu'elle est prête au retrait. Suivi : ${url}`
          : `Bonjour ${first}, votre commande ${order.reference} (${fcfa(order.total)}) est confirmée. Nous la préparons et vous prévenons au départ du livreur. Suivi : ${url}`,
      };
    case "RAMASSEE": {
      const who = courier ? `${courier.name} (${displayPhone(courier.phone)})` : "notre livreur";
      const cash = order.paymentStatus !== "PAYEE" ? ` Montant à régler : ${fcfa(order.total)}.` : "";
      return {
        title: "Votre commande est en route 🚚",
        body: `Bonjour ${first}, votre commande ${order.reference} est en route avec ${who}.${cash} Montrez votre code de remise ${order.deliveryCode} au livreur. Suivi : ${url}`,
      };
    }
    case "LIVREE":
      return {
        title: "Commande livrée 🎉",
        body: pickup
          ? `Bonjour ${first}, votre commande ${order.reference} vous a bien été remise. Merci de votre confiance ! Volailles de l'Extase — le vrai goût du terroir.`
          : `Bonjour ${first}, votre commande ${order.reference} a bien été livrée. Merci de votre confiance ! Volailles de l'Extase — le vrai goût du terroir.`,
      };
  }
}

export function whatsappLink(phone: string, text: string) {
  return `https://wa.me/229${phone}?text=${encodeURIComponent(text)}`;
}

async function log(orderId: string, event: string, channel: string, status: string, detail?: string) {
  await sql`INSERT INTO notifications (order_id, event, channel, status, detail)
            VALUES (${orderId}, ${event}, ${channel}, ${status}, ${detail ?? null})`.catch((e) => console.error(e));
}

async function sendPush(ctx: Ctx, event: NotifyEvent, msg: { title: string; body: string }) {
  const subs = await sql<{ id: string; endpoint: string; p256dh: string; auth: string }[]>`
    SELECT id, endpoint, p256dh, auth FROM push_subscriptions WHERE order_id = ${ctx.order.id}`;
  if (!subs.length) return;
  const s = await getSettingsWithSecret();
  if (!s.vapidPublic || !s.vapidPrivate) return;
  webpush.setVapidDetails("mailto:contact@volaillesdelextase.bj", s.vapidPublic, s.vapidPrivate);
  const payload = JSON.stringify({ ...msg, url: `/commande/${ctx.order.reference}` });
  let ok = 0;
  for (const sub of subs) {
    try {
      await webpush.sendNotification({ endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } }, payload, { TTL: 86400 });
      ok++;
    } catch (e) {
      const code = (e as { statusCode?: number }).statusCode;
      if (code === 404 || code === 410) await sql`DELETE FROM push_subscriptions WHERE id = ${sub.id}`;
      else console.error("push", e);
    }
  }
  await log(ctx.order.id, event, "push", ok ? "ENVOYE" : "ECHEC", `${ok}/${subs.length} appareil(s)`);
}

async function sendSms(ctx: Ctx, event: NotifyEvent, body: string) {
  const { TWILIO_ACCOUNT_SID: sid, TWILIO_AUTH_TOKEN: token, TWILIO_FROM: from } = process.env;
  if (!sid || !token || !from) return;
  try {
    const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
      method: "POST",
      headers: {
        Authorization: "Basic " + Buffer.from(`${sid}:${token}`).toString("base64"),
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({ To: `+229${ctx.order.phone}`, From: from, Body: body }),
    });
    await log(ctx.order.id, event, "sms", res.ok ? "ENVOYE" : "ECHEC", res.ok ? undefined : `HTTP ${res.status}`);
  } catch (e) {
    await log(ctx.order.id, event, "sms", "ECHEC", (e as Error).message);
  }
}

/** Envoie le message de l'étape au client sur tous les canaux configurés. Ne lève jamais d'erreur. */
export async function notifyOrder(orderId: string, event: NotifyEvent) {
  try {
    const [order] = await sql<Order[]>`SELECT * FROM orders WHERE id = ${orderId}`;
    if (!order) return;
    const [courier] = order.courierId ? await sql<Courier[]>`SELECT * FROM couriers WHERE id = ${order.courierId}` : [];
    const ctx = { order, courier: courier ?? null };
    const msg = buildMessage(event, ctx);
    await Promise.allSettled([sendPush(ctx, event, msg), sendSms(ctx, event, msg.body)]);
  } catch (e) {
    console.error("notifyOrder", e);
  }
}

/** Lien WhatsApp pré-rempli pour envoyer soi-même le message d'une étape. */
export async function whatsappFor(orderId: string, event: NotifyEvent) {
  const [order] = await sql<Order[]>`SELECT * FROM orders WHERE id = ${orderId}`;
  if (!order) return null;
  const [courier] = order.courierId ? await sql<Courier[]>`SELECT * FROM couriers WHERE id = ${order.courierId}` : [];
  return whatsappLink(order.phone, buildMessage(event, { order, courier: courier ?? null }).body);
}

export function smsConfigured() {
  return Boolean(process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN && process.env.TWILIO_FROM);
}
