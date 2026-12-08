import { notFound } from "next/navigation";
import { sql } from "@/lib/db";
import type { Product } from "@/lib/types";
import { ProductForm } from "@/components/admin/product-form";

export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [product] = await sql<Product[]>`SELECT * FROM products WHERE id = ${id}`;
  if (!product) notFound();
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <h1 className="text-2xl font-extrabold">Modifier « {product.name} »</h1>
      <ProductForm product={product} />
    </div>
  );
}
