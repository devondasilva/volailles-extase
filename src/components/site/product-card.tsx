import Link from "next/link";
import type { Product } from "@/lib/types";
import { CATEGORIES, effectivePrice, fcfa } from "@/lib/format";
import { AddToCartButton } from "./add-to-cart-button";
import { ProductImage } from "./product-image";

export function ProductCard({ product: p }: { product: Product }) {
  const price = effectivePrice(p);
  const onPromo = price < p.price;
  const soldOut = p.stock != null && p.stock <= 0;

  return (
    <article className="group flex flex-col overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <Link href={`/produits/${p.slug}`} className="relative block">
        <ProductImage src={p.imageUrl} alt={p.name} className="aspect-[4/3]" />
        <span className="badge absolute left-3 top-3 bg-white/95 text-brand-800">{CATEGORIES[p.category] ?? p.category}</span>
        {onPromo && <span className="badge absolute right-3 top-3 bg-amber-400 text-brand-950">Promo</span>}
      </Link>
      <div className="flex flex-1 flex-col p-4">
        <Link href={`/produits/${p.slug}`} className="font-bold text-stone-900 hover:text-brand-800">
          {p.name}
        </Link>
        <div className="mt-1.5 flex flex-wrap items-baseline gap-x-2">
          <span className="text-lg font-extrabold text-brand-800">{fcfa(price)}</span>
          {onPromo && <span className="text-sm text-stone-400 line-through">{fcfa(p.price)}</span>}
          <span className="text-xs text-stone-500">/ {p.unit}</span>
        </div>
        <div className="mt-auto pt-4">
          <AddToCartButton disabled={soldOut} item={{ productId: p.id, name: p.name, price, unit: p.unit, imageUrl: p.imageUrl }} />
        </div>
      </div>
    </article>
  );
}
