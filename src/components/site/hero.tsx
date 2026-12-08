"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";

export type Slide = {
  id: string;
  title: string;
  subtitle: string | null;
  imageUrl: string | null;
  ctaLabel: string | null;
  ctaLink: string | null;
};

const DEFAULT_SLIDE: Slide = {
  id: "default",
  title: "Le vrai goût du terroir",
  subtitle: "Poulets, dindons et canards locaux, abattus ou vivants. Commandez et payez par Mobile Money.",
  imageUrl: "/seed/hero-poules.jpg",
  ctaLabel: "Commander maintenant",
  ctaLink: "/produits",
};

export function Hero({ promos, priceFrom }: { promos: Slide[]; priceFrom: number | null }) {
  const slides = promos.length ? promos : [DEFAULT_SLIDE];
  const [i, setI] = useState(0);

  useEffect(() => {
    if (slides.length < 2) return;
    const t = setInterval(() => setI((v) => (v + 1) % slides.length), 6000);
    return () => clearInterval(t);
  }, [slides.length]);

  const s = slides[i % slides.length];

  return (
    <section className="relative overflow-hidden bg-gradient-to-br from-brand-700 via-brand-800 to-brand-950 text-white">
      <div className="pointer-events-none absolute -left-32 top-1/2 h-[520px] w-[520px] -translate-y-1/2 rounded-full bg-brand-400/25 blur-3xl" />
      <div className="container-x relative grid items-center gap-10 py-12 md:grid-cols-[1.05fr_1fr] md:py-20">
        <div key={s.id} className="animate-[fadeIn_.5s_ease]">
          <img src="/brand/wordmark-white.png" alt="Volailles de l'Extase" className="mb-6 h-14 w-auto opacity-95 md:h-16" />
          <h1 className="h-display text-5xl [text-wrap:balance] sm:text-6xl lg:text-7xl">{s.title}</h1>
          {s.subtitle && <p className="mt-5 max-w-lg text-lg leading-relaxed text-brand-50/90">{s.subtitle}</p>}
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link href={s.ctaLink || "/produits"} className="btn-light px-6 py-3 text-base">
              {s.ctaLabel || "Commander"} <ArrowRight className="h-4 w-4" />
            </Link>
            <span className="rounded-full border border-white/25 px-4 py-2 text-sm font-semibold">MTN · Moov · Celtiis · Carte</span>
          </div>
        </div>

        <div className="relative">
          <div className="overflow-hidden rounded-[2rem] border-4 border-white/15 shadow-2xl shadow-black/30">
            <img src={s.imageUrl || DEFAULT_SLIDE.imageUrl!} alt="" className="aspect-[4/3] w-full object-cover" />
          </div>
          {priceFrom != null && (
            <div className="absolute -bottom-5 left-4 grid h-28 w-28 place-items-center rounded-full border-4 border-dashed border-white/60 bg-brand-800 text-center shadow-xl sm:-left-6 sm:h-32 sm:w-32">
              <div className="leading-tight">
                <div className="text-[10px] font-bold uppercase tracking-wider text-brand-100">À partir de</div>
                <div className="h-display text-3xl">{new Intl.NumberFormat("fr-FR").format(priceFrom).replace(/\s/g, ".")}</div>
                <div className="text-xs font-bold">FCFA</div>
              </div>
            </div>
          )}
        </div>
      </div>

      {slides.length > 1 && (
        <div className="relative flex justify-center gap-2 pb-6">
          {slides.map((sl, idx) => (
            <button
              key={sl.id}
              onClick={() => setI(idx)}
              aria-label={`Bannière ${idx + 1}`}
              className={`h-2 rounded-full transition-all ${idx === i ? "w-8 bg-white" : "w-2 bg-white/40"}`}
            />
          ))}
        </div>
      )}
      <svg viewBox="0 0 1440 80" className="relative -mb-px block w-full text-cream" preserveAspectRatio="none" aria-hidden>
        <path fill="currentColor" d="M0 80V40c240 30 480 40 720 20S1200 0 1440 30v50z" />
      </svg>
    </section>
  );
}
