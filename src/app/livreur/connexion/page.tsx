import type { Metadata } from "next";
import { CourierLoginForm } from "./login-form";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Espace livreur", robots: { index: false } };

export default async function CourierLoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return (
    <div className="grid min-h-screen place-items-center bg-gradient-to-br from-brand-700 via-brand-800 to-brand-950 p-4">
      <div className="w-full max-w-sm">
        <img src="/brand/logo-white.png" alt="Volailles de l'Extase" className="mx-auto mb-8 h-32 w-auto" />
        <div className="rounded-3xl bg-white p-6 shadow-2xl">
          <h1 className="text-xl font-extrabold text-stone-900">Espace livreur</h1>
          <p className="mb-5 text-sm text-stone-500">Connectez-vous avec votre numéro et le code PIN donné par la ferme.</p>
          <CourierLoginForm next={next ?? "/livreur"} />
        </div>
      </div>
    </div>
  );
}
