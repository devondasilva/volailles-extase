import { sql } from "@/lib/db";
import { PromotionForm } from "@/components/admin/promotion-form";

export default async function NewPromotionPage() {
  const products = await sql<{ name: string; slug: string }[]>`SELECT name, slug FROM products WHERE is_active ORDER BY sort_order`;
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <h1 className="text-2xl font-extrabold">Nouvelle publicité</h1>
      <PromotionForm products={[...products]} />
    </div>
  );
}
