import Link from "next/link";
import { MapPin, Phone } from "lucide-react";
import type { PublicSetting } from "@/lib/types";

export function Footer({ settings }: { settings: PublicSetting }) {
  return (
    <footer className="mt-20 bg-brand-950 text-brand-50">
      <div className="container-x grid gap-10 py-14 md:grid-cols-[1.2fr_1fr_1fr]">
        <div>
          <img src="/brand/logo-white.png" alt="Volailles de l'Extase" className="h-28 w-auto" />
          <p className="mt-5 max-w-xs text-sm leading-relaxed text-brand-100/80">
            Un choix optimal pour une alimentation consciente et saine !
          </p>
        </div>
        <div className="space-y-3 text-sm">
          <h3 className="h-display text-lg text-white">Nous trouver</h3>
          <p className="flex gap-2 text-brand-100/90">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0" /> {settings.address}
          </p>
          {[settings.phone1, settings.phone2].filter(Boolean).map((p) => (
            <a key={p} href={`tel:${p.replace(/\s/g, "")}`} className="flex items-center gap-2 hover:text-white">
              <Phone className="h-4 w-4" /> {p}
            </a>
          ))}
        </div>
        <div className="space-y-3 text-sm">
          <h3 className="h-display text-lg text-white">Liens</h3>
          <Link href="/produits" className="block hover:text-white">Nos produits</Link>
          <Link href="/panier" className="block hover:text-white">Mon panier</Link>
          <Link href="/suivi" className="block hover:text-white">Suivre ma commande</Link>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="container-x flex flex-col gap-2 py-5 pb-24 text-xs text-brand-100/60 sm:flex-row sm:justify-between sm:pb-5">
          <span>
            © {new Date().getFullYear()} Volailles de l&apos;Extase · RCCM {settings.rccm} · IFU {settings.ifu}
          </span>
          <span>Partenaires : DAS Communication · PANAGRO</span>
        </div>
      </div>
    </footer>
  );
}
