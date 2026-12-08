import Link from "next/link";
import type { Promotion } from "@/lib/types";

export function AnnouncementBar({ promo }: { promo: Promotion }) {
  return (
    <div className="bg-brand-950 px-4 py-2 text-center text-[13px] font-medium text-white">
      <span>{promo.title}</span>
      {promo.ctaLink && (
        <Link href={promo.ctaLink} className="ml-2 font-bold text-amber-300 underline underline-offset-2">
          {promo.ctaLabel || "En savoir plus"}
        </Link>
      )}
    </div>
  );
}
