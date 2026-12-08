import { NextResponse, type NextRequest } from "next/server";
import { sql } from "@/lib/db";
import { syncOrderPayment } from "@/lib/orders";
import { verifyWebhookSignature } from "@/lib/fedapay";

// À déclarer dans FedaPay > Webhooks : https://votre-site/api/paiement/webhook
export async function POST(req: NextRequest) {
  const raw = await req.text();
  if (process.env.FEDAPAY_WEBHOOK_SECRET && !verifyWebhookSignature(raw, req.headers.get("x-fedapay-signature"))) {
    return NextResponse.json({ error: "Signature invalide" }, { status: 401 });
  }
  let event: { entity?: { id?: string | number } };
  try {
    event = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "JSON invalide" }, { status: 400 });
  }

  const txId = event?.entity?.id;
  if (txId != null) {
    const [order] = await sql<{ id: string }[]>`SELECT id FROM orders WHERE transaction_id = ${String(txId)}`;
    // Le statut est toujours relu depuis l'API FedaPay, jamais pris du message.
    if (order) await syncOrderPayment(order.id);
  }
  return NextResponse.json({ received: true });
}
