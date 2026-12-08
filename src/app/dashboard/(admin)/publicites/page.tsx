import Link from "next/link";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { sql } from "@/lib/db";
import type { Promotion } from "@/lib/types";
import { formatDate, PLACEMENTS } from "@/lib/format";
import { deletePromotion, togglePromotion } from "@/app/dashboard/actions";
import { ConfirmButton, SubmitButton } from "@/components/admin/ui";

export default async function PromotionsAdmin({ searchParams }: { searchParams: Promise<{ ok?: string }> }) {
  const { ok } = await searchParams;
  const promos = await sql<Promotion[]>`SELECT * FROM promotions ORDER BY is_active DESC, priority DESC, created_at DESC`;
  const now = new Date();

  const state = (p: Promotion) => {
    if (!p.isActive) return { label: "Désactivée", tone: "bg-stone-200 text-stone-700" };
    if (p.startsAt && p.startsAt > now) return { label: "Programmée", tone: "bg-sky-100 text-sky-800" };
    if (p.endsAt && p.endsAt < now) return { label: "Terminée", tone: "bg-stone-200 text-stone-700" };
    return { label: "En ligne", tone: "bg-brand-100 text-brand-800" };
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold">Publicités</h1>
          <p className="text-sm text-stone-500">Bannière d&apos;accueil, bandeau d&apos;annonce et pop-up promotionnel.</p>
        </div>
        <Link href="/dashboard/publicites/nouveau" className="btn-primary"><Plus className="h-4 w-4" /> Nouvelle publicité</Link>
      </div>
      {ok && <p className="rounded-xl bg-brand-50 px-4 py-3 text-sm font-semibold text-brand-800">Publicité enregistrée ✔ Elle apparaît déjà sur la boutique si elle est active.</p>}

      {promos.length === 0 ? (
        <div className="card p-10 text-center text-stone-500">Aucune publicité pour le moment.</div>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {promos.map((p) => {
            const s = state(p);
            return (
              <li key={p.id} className="card overflow-hidden">
                {p.imageUrl ? (
                  <img src={p.imageUrl} alt="" className="aspect-[16/7] w-full object-cover" />
                ) : (
                  <div className="grid aspect-[16/7] place-items-center bg-brand-900 px-6 text-center text-sm font-semibold text-white">{p.title}</div>
                )}
                <div className="space-y-2 p-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`badge ${s.tone}`}>{s.label}</span>
                    <span className="badge bg-stone-100 text-stone-700">{PLACEMENTS[p.placement]?.label}</span>
                  </div>
                  <p className="font-bold">{p.title}</p>
                  <p className="text-xs text-stone-500">
                    {p.startsAt ? `Du ${formatDate(p.startsAt, false)}` : "Dès maintenant"}
                    {p.endsAt ? ` au ${formatDate(p.endsAt, false)}` : " · sans date de fin"}
                  </p>
                  <div className="flex items-center gap-2 pt-1">
                    <form action={togglePromotion}>
                      <input type="hidden" name="id" value={p.id} />
                      <SubmitButton className="btn-outline btn-sm">{p.isActive ? "Désactiver" : "Activer"}</SubmitButton>
                    </form>
                    <Link href={`/dashboard/publicites/${p.id}`} className="btn-outline btn-sm"><Pencil className="h-3.5 w-3.5" /> Modifier</Link>
                    <form action={deletePromotion} className="ml-auto">
                      <input type="hidden" name="id" value={p.id} />
                      <ConfirmButton confirmLabel="Supprimer ?" className="grid h-9 w-9 place-items-center rounded-full text-red-500 hover:bg-red-50">
                        <Trash2 className="h-4 w-4" />
                      </ConfirmButton>
                    </form>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
