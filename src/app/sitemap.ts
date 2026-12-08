import type { MetadataRoute } from "next";
import { sql } from "@/lib/db";
import { siteUrl } from "@/lib/settings";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const products = await sql<{ slug: string; updatedAt: Date }[]>`SELECT slug, updated_at FROM products WHERE is_active`.catch(() => []);
  return [
    { url: base, changeFrequency: "weekly", priority: 1 },
    { url: `${base}/produits`, changeFrequency: "daily", priority: 0.9 },
    ...products.map((p) => ({ url: `${base}/produits/${p.slug}`, lastModified: p.updatedAt, priority: 0.8 })),
  ];
}
