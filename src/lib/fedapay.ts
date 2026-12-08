import "server-only";
import { createHmac, timingSafeEqual } from "crypto";

/**
 * FedaPay : agrégateur béninois qui accepte MTN Mobile Money, Moov Money,
 * Celtiis Cash et les cartes bancaires sur une seule page de paiement.
 * Docs : https://docs.fedapay.com
 */
const BASE =
  process.env.FEDAPAY_ENV === "live" ? "https://api.fedapay.com/v1" : "https://sandbox-api.fedapay.com/v1";

export function isFedapayConfigured() {
  return Boolean(process.env.FEDAPAY_SECRET_KEY);
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function call<T = any>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(BASE + path, {
    ...init,
    headers: {
      Authorization: `Bearer ${process.env.FEDAPAY_SECRET_KEY}`,
      "Content-Type": "application/json",
    },
    cache: "no-store",
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = data?.errors ? JSON.stringify(data.errors) : data?.message || `HTTP ${res.status}`;
    throw new Error(`FedaPay : ${msg}`);
  }
  return data as T;
}

export async function createPayment(input: {
  amount: number;
  description: string;
  callbackUrl: string;
  customer: { name: string; phone: string; email?: string | null };
}) {
  const parts = input.customer.name.trim().split(/\s+/);
  const firstname = parts[0];
  const lastname = parts.slice(1).join(" ") || parts[0];

  const created = await call("/transactions", {
    method: "POST",
    body: JSON.stringify({
      description: input.description,
      amount: input.amount,
      currency: { iso: "XOF" },
      callback_url: input.callbackUrl,
      customer: {
        firstname,
        lastname,
        ...(input.customer.email ? { email: input.customer.email } : {}),
        phone_number: { number: `+229${input.customer.phone}`, country: "bj" },
      },
    }),
  });
  const tx = created["v1/transaction"];
  if (!tx?.id) throw new Error("FedaPay : réponse inattendue à la création de la transaction");

  const token = await call<{ token: string; url: string }>(`/transactions/${tx.id}/token`, { method: "POST" });
  return { transactionId: String(tx.id), url: token.url };
}

/** Statuts FedaPay : pending, approved, declined, canceled, refunded, transferred */
export async function getTransactionStatus(id: string): Promise<string | undefined> {
  const data = await call(`/transactions/${id}`);
  return data["v1/transaction"]?.status;
}

/** En-tête x-fedapay-signature : "t=<timestamp>,s=<hmac>" */
export function verifyWebhookSignature(rawBody: string, header: string | null) {
  const secret = process.env.FEDAPAY_WEBHOOK_SECRET;
  if (!secret || !header) return false;
  const parts = Object.fromEntries(
    header.split(",").map((p) => {
      const i = p.indexOf("=");
      return [p.slice(0, i).trim(), p.slice(i + 1).trim()];
    })
  );
  if (!parts.t || !parts.s) return false;
  const expected = createHmac("sha256", secret).update(`${parts.t}.${rawBody}`).digest("hex");
  const a = Buffer.from(expected);
  const b = Buffer.from(parts.s);
  return a.length === b.length && timingSafeEqual(a, b);
}
