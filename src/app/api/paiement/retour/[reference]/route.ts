import { NextResponse, type NextRequest } from "next/server";
import { sql } from "@/lib/db";
import { syncOrderPayment } from "@/lib/orders";
import { siteUrl } from "@/lib/settings";

// FedaPay renvoie le client ici après le paiement (?id=...&status=...).
// On ne fait pas confiance aux paramètres : on revérifie auprès de FedaPay.
export async function GET(req: NextRequest, { params }: { params: Promise<{ reference: string }> }) {
  const { reference } = await params;
  const [order] = await sql<{ id: string }[]>`SELECT id FROM orders WHERE reference = ${reference}`;
  if (order) await syncOrderPayment(order.id);
  return NextResponse.redirect(`${siteUrl(req.nextUrl.origin)}/commande/${encodeURIComponent(reference)}`);
}
