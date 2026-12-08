import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Search } from "lucide-react";
import { sql } from "@/lib/db";

export const metadata: Metadata = { title: "Suivre ma commande" };

export default async function TrackPage({ searchParams }: { searchParams: Promise<{ ref?: string }> }) {
  const { ref } = await searchParams;
  let notFoundMsg = false;
  if (ref) {
    const reference = ref.trim().toUpperCase();
    const [order] = await sql<{ reference: string }[]>`SELECT reference FROM orders WHERE reference = ${reference}`;
    if (order) redirect(`/commande/${order.reference}`);
    notFoundMsg = true;
  }

  return (
    <div className="container-x max-w-xl py-16">
      <h1 className="h-display text-5xl text-brand-900">Suivre ma commande</h1>
      <p className="mt-2 text-stone-600">Saisissez la référence reçue après votre commande (ex : VDE-261030-AB12C).</p>
      <form method="GET" className="mt-6 flex gap-2">
        <input name="ref" defaultValue={ref} required className="input font-mono uppercase" placeholder="VDE-…" aria-label="Référence de commande" />
        <button className="btn-primary"><Search className="h-4 w-4" /> Suivre</button>
      </form>
      {notFoundMsg && <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">Aucune commande trouvée avec cette référence. Vérifiez les lettres et les chiffres.</p>}
    </div>
  );
}
