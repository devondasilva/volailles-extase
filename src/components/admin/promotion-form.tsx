"use client";

import Link from "next/link";
import { useState } from "react";
import type { Promotion } from "@/lib/types";
import { savePromotion } from "@/app/dashboard/actions";
import { bjDay, PLACEMENTS } from "@/lib/format";
import { ImageField } from "./image-field";
import { PendingButton, useFormAction } from "./ui";

export function PromotionForm({ promo, products }: { promo?: Promotion; products: { name: string; slug: string }[] }) {
  const { state: state, onSubmit: actionSubmit, pending: actionPending } = useFormAction(savePromotion);
  const [placement, setPlacement] = useState(promo?.placement ?? "HERO");
  const [link, setLink] = useState(promo?.ctaLink ?? "/produits");
  const known = link === "/produits" || products.some((p) => `/produits/${p.slug}` === link);

  return (
    <form onSubmit={actionSubmit} className="card space-y-5 p-5 sm:p-6">
      {promo && <input type="hidden" name="id" value={promo.id} />}
      <input type="hidden" name="placement" value={placement} />

      <div>
        <span className="label">Où afficher cette publicité ?</span>
        <div className="grid gap-2 sm:grid-cols-3">
          {Object.entries(PLACEMENTS).map(([k, v]) => (
            <button
              type="button"
              key={k}
              onClick={() => setPlacement(k)}
              className={`rounded-2xl border-2 p-3 text-left text-sm ${placement === k ? "border-brand-700 bg-brand-50" : "border-stone-200 bg-white"}`}
            >
              <span className="block font-bold">{v.label}</span>
              <span className="text-xs text-stone-500">{v.help}</span>
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="label" htmlFor="title">{placement === "BARRE" ? "Message du bandeau *" : "Titre *"}</label>
        <input id="title" name="title" required defaultValue={promo?.title} className="input" placeholder={placement === "BARRE" ? "Ex : -10 % sur les canards ce week-end !" : "Ex : Spécial fêtes de fin d'année"} />
      </div>
      {placement !== "BARRE" && (
        <>
          <div>
            <label className="label" htmlFor="subtitle">Texte</label>
            <textarea id="subtitle" name="subtitle" rows={2} defaultValue={promo?.subtitle ?? ""} className="input" />
          </div>
          <ImageField current={promo?.imageUrl ?? null} label="Image (recommandée)" />
        </>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="ctaLabel">Texte du bouton</label>
          <input id="ctaLabel" name="ctaLabel" defaultValue={promo?.ctaLabel ?? "Commander maintenant"} className="input" />
        </div>
        <div>
          <label className="label" htmlFor="ctaLinkSelect">Le bouton mène vers</label>
          <select id="ctaLinkSelect" value={known ? link : "custom"} onChange={(e) => e.target.value !== "custom" && setLink(e.target.value)} className="input">
            <option value="/produits">Tous les produits</option>
            {products.map((p) => <option key={p.slug} value={`/produits/${p.slug}`}>{p.name}</option>)}
            <option value="custom">Autre lien…</option>
          </select>
          <input name="ctaLink" aria-label="Lien" value={link} onChange={(e) => setLink(e.target.value)} className="input mt-2 text-xs" />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label className="label" htmlFor="startsAt">Début (facultatif)</label>
          <input id="startsAt" name="startsAt" type="date" defaultValue={promo?.startsAt ? bjDay(promo.startsAt) : ""} className="input" />
        </div>
        <div>
          <label className="label" htmlFor="endsAt">Fin (facultatif)</label>
          <input id="endsAt" name="endsAt" type="date" defaultValue={promo?.endsAt ? bjDay(promo.endsAt) : ""} className="input" />
        </div>
        <div>
          <label className="label" htmlFor="priority">Priorité</label>
          <input id="priority" name="priority" inputMode="numeric" defaultValue={promo?.priority ?? 0} className="input" />
        </div>
      </div>
      <label className="flex items-center gap-2 text-sm font-semibold">
        <input type="checkbox" name="isActive" defaultChecked={promo?.isActive ?? true} className="h-4 w-4 accent-brand-700" /> Publicité active
      </label>

      {state?.error && <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</p>}
      <div className="flex gap-2">
        <PendingButton pending={actionPending}>{promo ? "Enregistrer" : "Publier la publicité"}</PendingButton>
        <Link href="/dashboard/publicites" className="btn-outline">Annuler</Link>
      </div>
    </form>
  );
}
