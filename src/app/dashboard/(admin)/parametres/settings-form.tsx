"use client";

import type { PublicSetting } from "@/lib/types";
import { changePassword, saveSettings } from "@/app/dashboard/actions";
import { PendingButton, useFormAction } from "@/components/admin/ui";

export function SettingsForm({ s }: { s: PublicSetting }) {
  const { state, onSubmit, pending } = useFormAction(saveSettings);
  return (
    <form onSubmit={onSubmit} className="card space-y-5 p-5 sm:p-6">
      <h2 className="font-bold">Livraison</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field name="deliveryFee" label="Frais de livraison (FCFA)" defaultValue={String(s.deliveryFee)} />
        <Field name="deliveryZones" label="Zones desservies" defaultValue={s.deliveryZones} />
      </div>
      <label className="flex items-center gap-2 text-sm font-semibold">
        <input type="checkbox" name="acceptCashOnDelivery" defaultChecked={s.acceptCashOnDelivery} className="h-4 w-4 accent-brand-700" />
        Accepter le paiement à la livraison / au retrait
      </label>

      <h2 className="border-t border-stone-100 pt-5 font-bold">Contact</h2>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field name="phone1" label="Téléphone 1" defaultValue={s.phone1} />
        <Field name="phone2" label="Téléphone 2" defaultValue={s.phone2} />
        <Field name="whatsapp" label="Numéro WhatsApp" defaultValue={s.whatsapp.replace(/^229/, "")} />
      </div>
      <Field name="address" label="Adresse de la ferme" defaultValue={s.address} />

      <h2 className="border-t border-stone-100 pt-5 font-bold">Informations légales</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field name="rccm" label="RCCM" defaultValue={s.rccm} />
        <Field name="ifu" label="IFU" defaultValue={s.ifu} />
      </div>

      {state?.ok && <p className="rounded-xl bg-brand-50 px-3 py-2 text-sm font-semibold text-brand-800">{state.ok}</p>}
      <PendingButton pending={pending}>Enregistrer</PendingButton>
    </form>
  );
}

export function PasswordForm() {
  const { state, onSubmit, pending } = useFormAction(changePassword);
  return (
    <form onSubmit={onSubmit} className="card space-y-4 p-5 sm:p-6">
      <h2 className="font-bold">Mot de passe du tableau de bord</h2>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field name="current" label="Mot de passe actuel" type="password" autoComplete="current-password" />
        <Field name="next" label="Nouveau (8 caractères min.)" type="password" autoComplete="new-password" />
        <Field name="confirm" label="Confirmer le nouveau" type="password" autoComplete="new-password" />
      </div>
      {state?.error && <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</p>}
      {state?.ok && <p className="rounded-xl bg-brand-50 px-3 py-2 text-sm font-semibold text-brand-800">{state.ok}</p>}
      <PendingButton pending={pending}>Changer le mot de passe</PendingButton>
    </form>
  );
}

function Field({ name, label, defaultValue, type = "text", autoComplete }: { name: string; label: string; defaultValue?: string; type?: string; autoComplete?: string }) {
  return (
    <div>
      <label className="label" htmlFor={name}>{label}</label>
      <input id={name} name={name} type={type} defaultValue={defaultValue} autoComplete={autoComplete} className="input" />
    </div>
  );
}
