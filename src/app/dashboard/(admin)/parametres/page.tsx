import { getSettings, siteUrl } from "@/lib/settings";
import { isFedapayConfigured } from "@/lib/fedapay";
import { PasswordForm, SettingsForm } from "./settings-form";

export default async function SettingsPage() {
  const s = await getSettings();
  const fedapay = isFedapayConfigured();
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <h1 className="text-2xl font-extrabold">Paramètres</h1>
      <div className={`space-y-1 rounded-2xl border p-4 text-sm ${fedapay ? "border-brand-200 bg-brand-50 text-brand-900" : "border-amber-300 bg-amber-50 text-amber-900"}`}>
        <p>
          <b>Paiement en ligne (FedaPay) :</b>{" "}
          {fedapay ? `activé — mode ${process.env.FEDAPAY_ENV === "live" ? "RÉEL" : "TEST (sandbox)"}.` : "non configuré. Ajoutez FEDAPAY_SECRET_KEY dans les variables d'environnement Vercel (voir README)."}
        </p>
        <p className="text-xs opacity-80">Adresse du webhook à déclarer dans FedaPay : {siteUrl()}/api/paiement/webhook</p>
      </div>
      <SettingsForm s={s} />
      <PasswordForm />
    </div>
  );
}
