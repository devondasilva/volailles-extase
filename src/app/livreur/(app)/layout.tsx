import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { LogOut } from "lucide-react";
import { requireCourier } from "@/lib/courier-auth";
import { courierLogout } from "../actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Espace livreur", robots: { index: false } };
export const viewport: Viewport = { themeColor: "#032A20" };

export default async function CourierLayout({ children }: { children: React.ReactNode }) {
  const me = await requireCourier();
  return (
    <div className="min-h-screen bg-stone-100">
      <header className="sticky top-0 z-30 bg-brand-950 text-white">
        <div className="mx-auto flex max-w-xl items-center justify-between gap-3 px-4 py-3">
          <Link href="/livreur" className="flex items-center gap-2">
            <img src="/brand/emblem-white.png" alt="" className="h-8 w-auto" />
            <span className="leading-tight">
              <span className="block text-sm font-extrabold">Espace livreur</span>
              <span className="block text-xs text-brand-100">{me.name}</span>
            </span>
          </Link>
          <form action={courierLogout}>
            <button className="flex items-center gap-1.5 text-sm text-brand-100"><LogOut className="h-4 w-4" /> Sortir</button>
          </form>
        </div>
      </header>
      <main className="mx-auto max-w-xl p-4 pb-16">{children}</main>
    </div>
  );
}
