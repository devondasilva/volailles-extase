"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { X } from "lucide-react";
import type { Promotion } from "@/lib/types";

export function PromoPopup({ promo }: { promo: Promotion }) {
  const [open, setOpen] = useState(false);
  const key = `vde_popup_${promo.id}`;

  useEffect(() => {
    let seen = false;
    try {
      seen = sessionStorage.getItem(key) === "1";
    } catch {}
    if (seen) return;
    const t = setTimeout(() => setOpen(true), 2500);
    return () => clearTimeout(t);
  }, [key]);

  function close() {
    setOpen(false);
    try {
      sessionStorage.setItem(key, "1");
    } catch {}
  }

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4" onClick={close}>
      <div className="relative w-full max-w-md overflow-hidden rounded-3xl bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <button onClick={close} className="absolute right-3 top-3 z-10 grid h-9 w-9 place-items-center rounded-full bg-white/90 text-stone-700" aria-label="Fermer">
          <X className="h-5 w-5" />
        </button>
        {promo.imageUrl && <img src={promo.imageUrl} alt="" className="aspect-[4/3] w-full object-cover" />}
        <div className="p-6 text-center">
          <h3 className="h-display text-3xl text-brand-800">{promo.title}</h3>
          {promo.subtitle && <p className="mt-3 text-stone-600">{promo.subtitle}</p>}
          {promo.ctaLink && (
            <Link href={promo.ctaLink} onClick={close} className="btn-primary mt-5 w-full">
              {promo.ctaLabel || "J'en profite"}
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
