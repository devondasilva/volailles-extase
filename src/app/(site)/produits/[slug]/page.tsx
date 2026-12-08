import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ArrowLeft, ShieldCheck, Smartphone, Truck } from "lucide-react";
import { sql } from "@/lib/db";
import type { Product } from "@/lib/types";
import { CATEGORIES, effectivePrice, fcfa } from "@/lib/format";
import { ProductImage } from "@/components/site/product-image";
import { QuantityAdd } from "@/components/site/add-to-cart-button";

type Props = { params: Promise<{ slug: string }> };

async function getProduct(slug: string) {
  const rows = await sql<Product[]>`SELECT * FROM products WHERE slug = ${slug} AND is_active`;
  return rows[0] ?? null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await getProduct((await params).slug);
  if (!p) return {};
  return {
    title: p.name,
    description: `${p.name} — ${fcfa(effectivePrice(p))}. ${p.description}`.slice(0, 160),
    ...(p.imageUrl ? { openGraph: { images: [p.imageUrl] } } : {}),
  };
}

export default async function ProductPage({ params }: Props) {
  const p = await getProduct((await params).slug);
  if (!p) notFound();
  const price = effectivePrice(p);
  const soldOut = p.stock != null && p.stock <= 0;

  return (
    <div className="container-x py-8">
      <Link href="/produits" className="inline-flex items-center gap-1 text-sm font-semibold text-stone-600 hover:text-brand-800">
        <ArrowLeft className="h-4 w-4" /> Tous les produits
      </Link>
      <div className="mt-5 grid gap-8 md:grid-cols-2">
        <div className="overflow-hidden rounded-3xl border border-stone-200 bg-white">
          <ProductImage src={p.imageUrl} alt={p.name} className="aspect-square" />
        </div>
        <div>
          <span className="badge bg-brand-100 text-brand-800">{CATEGORIES[p.category] ?? p.category}</span>
          <h1 className="h-display mt-3 text-4xl text-brand-900 sm:text-5xl">{p.name}</h1>
          <div className="mt-4 flex flex-wrap items-baseline gap-3">
            <span className="text-3xl font-extrabold text-brand-800">{fcfa(price)}</span>
            {price < p.price && <span className="text-lg text-stone-400 line-through">{fcfa(p.price)}</span>}
            <span className="text-stone-500">/ {p.unit}</span>
          </div>
          {p.description && <p className="mt-5 leading-relaxed text-stone-700">{p.description}</p>}
          {p.stock != null && p.stock > 0 && p.stock <= 10 && (
            <p className="mt-3 text-sm font-bold text-amber-700">Plus que {p.stock} disponible(s)</p>
          )}
          <div className="mt-6">
            <QuantityAdd disabled={soldOut} item={{ productId: p.id, name: p.name, price, unit: p.unit, imageUrl: p.imageUrl }} />
          </div>
          <ul className="mt-8 space-y-3 text-sm text-stone-700">
            <li className="flex gap-3"><Smartphone className="h-5 w-5 text-brand-700" /> Paiement MTN MoMo, Moov Money, Celtiis ou carte</li>
            <li className="flex gap-3"><Truck className="h-5 w-5 text-brand-700" /> Livraison ou retrait à la ferme</li>
            <li className="flex gap-3"><ShieldCheck className="h-5 w-5 text-brand-700" /> Élevage local, sain et authentique</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
