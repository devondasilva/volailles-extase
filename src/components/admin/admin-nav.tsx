"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bike, ExternalLink, LayoutDashboard, LogOut, Megaphone, Package, Settings, ShoppingCart } from "lucide-react";
import { logout } from "@/app/dashboard/actions";

const NAV = [
  { href: "/dashboard", label: "Vue d'ensemble", icon: LayoutDashboard, exact: true },
  { href: "/dashboard/commandes", label: "Commandes", icon: ShoppingCart, badge: true },
  { href: "/dashboard/produits", label: "Produits & prix", icon: Package },
  { href: "/dashboard/livreurs", label: "Livreurs", icon: Bike },
  { href: "/dashboard/publicites", label: "Publicités", icon: Megaphone },
  { href: "/dashboard/parametres", label: "Paramètres", icon: Settings },
];

export function AdminNav({ pending }: { pending: number }) {
  const pathname = usePathname();
  const isActive = (href: string, exact?: boolean) => (exact ? pathname === href : pathname.startsWith(href));

  return (
    <>
      {/* Téléphone */}
      <div className="sticky top-0 z-30 bg-brand-950 text-white lg:hidden">
        <div className="flex items-center justify-between px-4 py-3">
          <img src="/brand/wordmark-white.png" alt="Volailles de l'Extase" className="h-8 w-auto" />
          <form action={logout}>
            <button className="flex items-center gap-1.5 text-sm text-brand-100"><LogOut className="h-4 w-4" /> Sortir</button>
          </form>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-3 pb-3">
          {NAV.map(({ href, label, icon: Icon, exact, badge }) => (
            <Link
              key={href}
              href={href}
              className={`flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-semibold ${isActive(href, exact) ? "bg-white text-brand-900" : "bg-white/10 text-brand-50"}`}
            >
              <Icon className="h-4 w-4" /> {label}
              {badge && pending > 0 && <span className="rounded-full bg-amber-400 px-1.5 text-[11px] font-extrabold text-brand-950">{pending}</span>}
            </Link>
          ))}
        </nav>
      </div>

      {/* Ordinateur */}
      <aside className="hidden w-64 shrink-0 bg-brand-950 text-white lg:block">
        <div className="sticky top-0 flex h-screen flex-col p-5">
          <img src="/brand/logo-white.png" alt="Volailles de l'Extase" className="mx-auto mb-8 h-24 w-auto" />
          <nav className="flex flex-1 flex-col gap-1">
            {NAV.map(({ href, label, icon: Icon, exact, badge }) => (
              <Link
                key={href}
                href={href}
                className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${isActive(href, exact) ? "bg-white text-brand-900" : "text-brand-50/85 hover:bg-white/10"}`}
              >
                <Icon className="h-5 w-5" /> <span className="flex-1">{label}</span>
                {badge && pending > 0 && <span className="rounded-full bg-amber-400 px-2 text-xs font-extrabold text-brand-950">{pending}</span>}
              </Link>
            ))}
          </nav>
          <Link href="/" target="_blank" className="flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-sm text-brand-100 hover:bg-white/10">
            <ExternalLink className="h-4 w-4" /> Voir le site
          </Link>
          <form action={logout}>
            <button className="flex w-full items-center gap-2 rounded-xl px-3.5 py-2.5 text-sm text-brand-100 hover:bg-white/10">
              <LogOut className="h-4 w-4" /> Se déconnecter
            </button>
          </form>
        </div>
      </aside>
    </>
  );
}
