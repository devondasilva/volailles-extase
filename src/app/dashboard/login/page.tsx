import type { Metadata } from "next";
import { LoginForm } from "./login-form";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Connexion — Tableau de bord", robots: { index: false } };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return (
    <div className="grid min-h-screen place-items-center bg-gradient-to-br from-brand-700 via-brand-800 to-brand-950 p-4">
      <div className="w-full max-w-sm">
        <img src="/brand/logo-white.png" alt="Volailles de l'Extase" className="mx-auto mb-8 h-36 w-auto" />
        <div className="rounded-3xl bg-white p-6 shadow-2xl">
          <h1 className="text-xl font-extrabold text-stone-900">Tableau de bord</h1>
          <p className="mb-5 text-sm text-stone-500">Connectez-vous pour gérer la boutique.</p>
          <LoginForm next={next ?? "/dashboard"} />
        </div>
      </div>
    </div>
  );
}
