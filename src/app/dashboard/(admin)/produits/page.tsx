import Link from "next/link";
import { Eye, EyeOff, Pencil, Plus, Share2, Star, Trash2 } from "lucide-react";
import { sql } from "@/lib/db";
import type { Product } from "@/lib/types";
import { siteUrl } from "@/lib/settings";
import { CATEGORIES, effectivePrice, fcfa } from "@/lib/format";
import { deleteProduct, toggleProduct, updateProductPrice, updateProductStock } from "@/app/dashboard/actions";
import { ConfirmButton, SubmitButton } from "@/components/admin/ui";
import { ProductImage } from "@/components/site/product-image";

export default async function ProductsAdmin({ searchParams }: { searchParams: Promise<{ ok?: string; categorie?: string }> }) {
  const { ok, categorie } = await searchParams;
  const cat = categorie && CATEGORIES[categorie] ? categorie : undefined;
  const products = await sql<Product[]>`SELECT * FROM products ${cat ? sql`WHERE category = ${cat}` : sql``} ORDER BY category, sort_order, created_at DESC`;
  const base = siteUrl();

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold">Produits & prix</h1>
          <p className="text-sm text-stone-500">Changez un prix ou un stock dans la liste puis appuyez sur « Enregistrer ».</p>
        </div>
        <Link href="/dashboard/produits/nouveau" className="btn-primary"><Plus className="h-4 w-4" /> Ajouter un produit</Link>
      </div>
      {ok && <p className="rounded-xl bg-brand-50 px-4 py-3 text-sm font-semibold text-brand-800">Produit enregistré ✔</p>}

      <div className="flex gap-2 overflow-x-auto pb-1">
        <Link href="/dashboard/produits" className={`shrink-0 rounded-full px-4 py-2 text-sm font-bold ${!cat ? "bg-brand-800 text-white" : "bg-white text-stone-700 ring-1 ring-stone-200"}`}>Tous</Link>
        {Object.entries(CATEGORIES).map(([k, l]) => (
          <Link key={k} href={`/dashboard/produits?categorie=${k}`} className={`shrink-0 rounded-full px-4 py-2 text-sm font-bold ${cat === k ? "bg-brand-800 text-white" : "bg-white text-stone-700 ring-1 ring-stone-200"}`}>{l}</Link>
        ))}
      </div>

      {products.length === 0 ? (
        <div className="card p-10 text-center text-stone-500">Aucun produit ici. Ajoutez-en un !</div>
      ) : (
        <ul className="space-y-3">
          {products.map((p) => {
            const share = `https://wa.me/?text=${encodeURIComponent(
              `${p.name} à ${fcfa(effectivePrice(p))} chez Volailles de l'Extase ! Commandez et payez par Mobile Money : ${base}/produits/${p.slug}`
            )}`;
            return (
              <li key={p.id} className={`card p-4 ${p.isActive ? "" : "opacity-60"}`}>
                <div className="flex flex-col gap-4 xl:flex-row xl:items-center">
                  <div className="flex min-w-0 flex-1 items-center gap-4">
                    <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl">
                      <ProductImage src={p.imageUrl} alt={p.name} className="h-full" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate font-bold">{p.name}</p>
                      <p className="text-xs text-stone-500">{CATEGORIES[p.category] ?? p.category} · {p.unit}</p>
                      <div className="mt-1 flex flex-wrap gap-1">
                        {!p.isActive && <span className="badge bg-stone-200 text-stone-700">Masqué</span>}
                        {p.isFeatured && <span className="badge bg-amber-100 text-amber-800">En vedette</span>}
                        {p.stock != null && p.stock <= 0 && <span className="badge bg-red-100 text-red-700">Épuisé</span>}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-end gap-2">
                    <form action={updateProductPrice} className="flex items-end gap-2">
                      <input type="hidden" name="id" value={p.id} />
                      <label className="text-xs font-semibold text-stone-500">
                        Prix (FCFA)
                        <input name="price" defaultValue={p.price} inputMode="numeric" className="input mt-1 w-28 py-2 font-bold" />
                      </label>
                      <label className="text-xs font-semibold text-stone-500">
                        Promo
                        <input name="promoPrice" defaultValue={p.promoPrice ?? ""} inputMode="numeric" placeholder="—" className="input mt-1 w-24 py-2" />
                      </label>
                      <SubmitButton className="btn-primary btn-sm h-[38px]">Enregistrer</SubmitButton>
                    </form>
                    <form action={updateProductStock} className="flex items-end gap-2">
                      <input type="hidden" name="id" value={p.id} />
                      <label className="text-xs font-semibold text-stone-500">
                        Stock
                        <input name="stock" defaultValue={p.stock ?? ""} inputMode="numeric" placeholder="∞" className="input mt-1 w-20 py-2" />
                      </label>
                      <SubmitButton className="btn-outline btn-sm h-[38px]">OK</SubmitButton>
                    </form>
                  </div>

                  <div className="flex items-center gap-1">
                    <form action={toggleProduct}>
                      <input type="hidden" name="id" value={p.id} />
                      <input type="hidden" name="field" value="isFeatured" />
                      <IconBtn title={p.isFeatured ? "Retirer de la vedette" : "Mettre en vedette"}>
                        <Star className={`h-4 w-4 ${p.isFeatured ? "fill-amber-400 text-amber-500" : ""}`} />
                      </IconBtn>
                    </form>
                    <form action={toggleProduct}>
                      <input type="hidden" name="id" value={p.id} />
                      <input type="hidden" name="field" value="isActive" />
                      <IconBtn title={p.isActive ? "Masquer du site" : "Afficher sur le site"}>
                        {p.isActive ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                      </IconBtn>
                    </form>
                    <a href={share} target="_blank" rel="noopener noreferrer" title="Partager sur WhatsApp" className="grid h-9 w-9 place-items-center rounded-full text-stone-600 hover:bg-stone-100">
                      <Share2 className="h-4 w-4" />
                    </a>
                    <Link href={`/dashboard/produits/${p.id}`} title="Modifier" className="grid h-9 w-9 place-items-center rounded-full text-stone-600 hover:bg-stone-100">
                      <Pencil className="h-4 w-4" />
                    </Link>
                    <form action={deleteProduct}>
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

function IconBtn({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <button title={title} aria-label={title} className="grid h-9 w-9 place-items-center rounded-full text-stone-600 hover:bg-stone-100">
      {children}
    </button>
  );
}
