import { notFound } from "next/navigation";
import { sql } from "@/lib/db";
import type { Promotion } from "@/lib/types";
import { PromotionForm } from "@/components/admin/promotion-form";

export default async function EditPromotionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [[promo], products] = await Promise.all([
    sql<Promotion[]>`SELECT * FROM promotions WHERE id = ${id}`,
    sql<{ name: string; slug: string }[]>`SELECT name, slug FROM products WHERE is_active ORDER BY sort_order`,
  ]);
  if (!promo) notFound();
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <h1 className="text-2xl font-extrabold">Modifier la publicité</h1>
      <PromotionForm promo={promo} products={[...products]} />
    </div>
  );
}
