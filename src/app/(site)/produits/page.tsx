import Link from "next/link";
import type { Metadata } from "next";
import { sql } from "@/lib/db";
import type { Product } from "@/lib/types";
import { CATEGORIES } from "@/lib/format";
import { ProductCard } from "@/components/site/product-card";

export const metadata: Metadata = { title: "Nos produits" };

export default async function ProductsPage({ searchParams }: { searchParams: Promise<{ categorie?: string }> }) {
  const { categorie } = await searchParams;
  const cat = categorie && CATEGORIES[categorie] ? categorie : undefined;
  const [products, used] = await Promise.all([
    sql<Product[]>`SELECT * FROM products WHERE is_active ${cat ? sql`AND category = ${cat}` : sql``} ORDER BY sort_order, created_at DESC`,
    sql<{ category: string }[]>`SELECT DISTINCT category FROM products WHERE is_active`,
  ]);
  const tabs = Object.entries(CATEGORIES).filter(([k]) => used.some((u) => u.category === k));

  return (
    <div className="container-x py-10">
      <h1 className="h-display text-5xl text-brand-900">Nos produits</h1>
      <p className="mt-2 text-stone-600">Poulets, dindons et canards locaux, abattus ou vivants, élevés chez nous.</p>

      <div className="mt-6 flex gap-2 overflow-x-auto pb-2">
        <Tab href="/produits" active={!cat}>Tout</Tab>
        {tabs.map(([k, label]) => (
          <Tab key={k} href={`/produits?categorie=${k}`} active={cat === k}>{label}</Tab>
        ))}
      </div>

      {products.length === 0 ? (
        <p className="card mt-6 p-8 text-center text-stone-500">Aucun produit dans cette catégorie pour le moment.</p>
      ) : (
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </div>
  );
}

function Tab({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className={`whitespace-nowrap rounded-full px-4 py-2 text-sm font-bold transition ${
        active ? "bg-brand-800 text-white" : "border border-stone-300 bg-white text-stone-700 hover:border-brand-700"
      }`}
    >
      {children}
    </Link>
  );
}
