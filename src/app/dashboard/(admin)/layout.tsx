import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import { sql } from "@/lib/db";
import { AdminNav } from "@/components/admin/admin-nav";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Tableau de bord", robots: { index: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  const [{ n }] = await sql<{ n: number }[]>`SELECT count(*)::int AS n FROM orders WHERE status = 'EN_ATTENTE'`;
  return (
    <div className="min-h-screen bg-stone-100 lg:flex">
      <AdminNav pending={n} />
      <div className="min-w-0 flex-1">
        <div className="mx-auto max-w-6xl p-4 sm:p-6 lg:p-8">{children}</div>
      </div>
    </div>
  );
}
