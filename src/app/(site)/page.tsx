import Link from "next/link";
import { ArrowRight, Leaf, MapPin, ShieldCheck, Smartphone, Truck, UtensilsCrossed } from "lucide-react";
import { sql } from "@/lib/db";
import type { Product } from "@/lib/types";
import { getActivePromotions, getSettings } from "@/lib/settings";
import { effectivePrice } from "@/lib/format";
import { Hero } from "@/components/site/hero";
import { ProductCard } from "@/components/site/product-card";

export default async function HomePage() {
  const [heroPromos, products, settings] = await Promise.all([
    getActivePromotions("HERO"),
    sql<Product[]>`SELECT * FROM products WHERE is_active ORDER BY is_featured DESC, sort_order, created_at DESC LIMIT 6`,
    getSettings(),
  ]);
  const priceFrom = products.length ? Math.min(...products.map(effectivePrice)) : null;
  const slides = heroPromos.map(({ id, title, subtitle, imageUrl, ctaLabel, ctaLink }) => ({ id, title, subtitle, imageUrl, ctaLabel, ctaLink }));

  return (
    <>
      <Hero promos={slides} priceFrom={priceFrom} />

      <section className="container-x -mt-2 grid gap-4 py-10 sm:grid-cols-3">
        {[
          { icon: Leaf, title: "Sain", text: "Élevés en plein air, nourris sainement, sans précipitation." },
          { icon: UtensilsCrossed, title: "Savoureux", text: "Une chair ferme au vrai goût des volailles locales." },
          { icon: ShieldCheck, title: "Authentique", text: "Des races locales grand gabarit, de notre ferme à votre table." },
        ].map(({ icon: Icon, title, text }) => (
          <div key={title} className="card flex gap-4 p-5">
            <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-brand-800 text-white">
              <Icon className="h-6 w-6" />
            </div>
            <div>
              <h3 className="h-display text-2xl text-brand-800">{title}</h3>
              <p className="mt-1 text-sm text-stone-600">{text}</p>
            </div>
          </div>
        ))}
      </section>

      <section className="container-x py-8">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <p className="text-sm font-bold uppercase tracking-widest text-brand-600">Disponible chez nous</p>
            <h2 className="h-display mt-1 text-4xl text-brand-900 sm:text-5xl">Nos volailles</h2>
          </div>
          <Link href="/produits" className="btn-outline hidden sm:inline-flex">
            Tout voir <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        {products.length === 0 ? (
          <p className="card p-8 text-center text-stone-500">Les produits arrivent bientôt.</p>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {products.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
        <Link href="/produits" className="btn-outline mt-6 w-full sm:hidden">Voir tous les produits</Link>
      </section>

      <section className="container-x py-12">
        <div className="overflow-hidden rounded-[2rem] bg-brand-800 p-8 text-white sm:p-12">
          <h2 className="h-display text-4xl sm:text-5xl">Commander en 3 étapes</h2>
          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {[
              { n: "1", icon: UtensilsCrossed, t: "Choisissez", d: "Ajoutez vos poulets, dindons ou canards au panier." },
              { n: "2", icon: Smartphone, t: "Payez en ligne", d: "MTN MoMo, Moov Money, Celtiis Cash ou carte bancaire, en toute sécurité." },
              { n: "3", icon: Truck, t: "Recevez", d: `Livraison (${settings.deliveryZones}) ou retrait à la ferme.` },
            ].map(({ n, icon: Icon, t, d }) => (
              <div key={n} className="rounded-2xl bg-white/10 p-5">
                <div className="flex items-center gap-3">
                  <span className="h-display grid h-10 w-10 place-items-center rounded-full bg-white text-xl text-brand-800">{n}</span>
                  <Icon className="h-5 w-5 text-brand-100" />
                </div>
                <h3 className="mt-4 text-lg font-bold">{t}</h3>
                <p className="mt-1 text-sm text-brand-50/85">{d}</p>
              </div>
            ))}
          </div>
          <Link href="/produits" className="btn-light mt-8">
            Commander maintenant <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      <section className="container-x grid gap-6 py-8 md:grid-cols-2">
        <div className="card p-6">
          <h2 className="h-display text-3xl text-brand-900">Venez nous voir</h2>
          <p className="mt-4 flex gap-2 text-stone-700">
            <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-brand-700" /> {settings.address}
          </p>
          <div className="mt-5 flex flex-wrap gap-2">
            {[settings.phone1, settings.phone2].filter(Boolean).map((p) => (
              <a key={p} href={`tel:${p.replace(/\s/g, "")}`} className="btn-outline">{p}</a>
            ))}
          </div>
        </div>
        <div className="card flex flex-col justify-center bg-brand-50 p-6">
          <p className="font-display text-3xl uppercase leading-tight text-brand-800">
            Un choix optimal pour une alimentation consciente et saine !
          </p>
        </div>
      </section>
    </>
  );
}
