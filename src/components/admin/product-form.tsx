"use client";

import Link from "next/link";
import type { Product } from "@/lib/types";
import { saveProduct } from "@/app/dashboard/actions";
import { CATEGORIES } from "@/lib/format";
import { ImageField } from "./image-field";
import { PendingButton, useFormAction } from "./ui";

export function ProductForm({ product }: { product?: Product }) {
  const { state: state, onSubmit: actionSubmit, pending: actionPending } = useFormAction(saveProduct);
  const p = product;

  return (
    <form onSubmit={actionSubmit} className="card space-y-5 p-5 sm:p-6">
      {p && <input type="hidden" name="id" value={p.id} />}
      <div>
        <label className="label" htmlFor="name">Nom du produit *</label>
        <input id="name" name="name" required defaultValue={p?.name} className="input" placeholder="Ex : Dindon local grand gabarit" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="category">Catégorie</label>
          <select id="category" name="category" defaultValue={p?.category ?? "ABATTU"} className="input">
            {Object.entries(CATEGORIES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="unit">Unité de vente</label>
          <input id="unit" name="unit" defaultValue={p?.unit ?? "pièce"} className="input" placeholder="pièce, kg, plateau…" />
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label className="label" htmlFor="price">Prix (FCFA) *</label>
          <input id="price" name="price" required inputMode="numeric" defaultValue={p?.price} className="input font-bold" placeholder="3000" />
        </div>
        <div>
          <label className="label" htmlFor="promoPrice">Prix promo (FCFA)</label>
          <input id="promoPrice" name="promoPrice" inputMode="numeric" defaultValue={p?.promoPrice ?? ""} className="input" placeholder="Facultatif" />
        </div>
        <div>
          <label className="label" htmlFor="stock">Stock disponible</label>
          <input id="stock" name="stock" inputMode="numeric" defaultValue={p?.stock ?? ""} className="input" placeholder="Vide = illimité" />
        </div>
      </div>
      <div>
        <label className="label" htmlFor="description">Description</label>
        <textarea id="description" name="description" rows={3} defaultValue={p?.description} className="input" placeholder="Poids moyen, mode d'élevage, conseils de cuisson…" />
      </div>
      <ImageField current={p?.imageUrl ?? null} />
      <div className="grid gap-4 sm:grid-cols-3">
        <label className="flex items-center gap-2 text-sm font-semibold">
          <input type="checkbox" name="isActive" defaultChecked={p?.isActive ?? true} className="h-4 w-4 accent-brand-700" /> Visible sur le site
        </label>
        <label className="flex items-center gap-2 text-sm font-semibold">
          <input type="checkbox" name="isFeatured" defaultChecked={p?.isFeatured ?? false} className="h-4 w-4 accent-brand-700" /> En vedette (accueil)
        </label>
        <label className="flex items-center gap-2 text-sm font-semibold" htmlFor="sortOrder">
          Ordre <input id="sortOrder" name="sortOrder" inputMode="numeric" defaultValue={p?.sortOrder ?? 0} className="input w-20 py-1.5" />
        </label>
      </div>
      {state?.error && <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</p>}
      <div className="flex gap-2">
        <PendingButton pending={actionPending}>{p ? "Enregistrer les modifications" : "Ajouter le produit"}</PendingButton>
        <Link href="/dashboard/produits" className="btn-outline">Annuler</Link>
      </div>
    </form>
  );
}
