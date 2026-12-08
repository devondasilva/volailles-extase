import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { sql } from "@/lib/db";

const schema = z.object({
  reference: z.string().max(40),
  subscription: z.object({
    endpoint: z.string().url().max(1000),
    keys: z.object({ p256dh: z.string().max(200), auth: z.string().max(100) }),
  }),
});

// Le client active les notifications depuis la page de sa commande.
export async function POST(req: NextRequest) {
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Données invalides" }, { status: 400 });
  const { reference, subscription } = parsed.data;
  const [order] = await sql<{ id: string }[]>`SELECT id FROM orders WHERE reference = ${reference}`;
  if (!order) return NextResponse.json({ error: "Commande introuvable" }, { status: 404 });
  await sql`
    INSERT INTO push_subscriptions (order_id, endpoint, p256dh, auth)
    VALUES (${order.id}, ${subscription.endpoint}, ${subscription.keys.p256dh}, ${subscription.keys.auth})
    ON CONFLICT (endpoint) DO UPDATE SET order_id = EXCLUDED.order_id, p256dh = EXCLUDED.p256dh, auth = EXCLUDED.auth`;
  return NextResponse.json({ ok: true });
}
