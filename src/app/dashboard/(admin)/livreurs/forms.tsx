"use client";

import { saveCourier } from "@/app/dashboard/actions";
import { PendingButton, useFormAction } from "@/components/admin/ui";

export function CourierForm() {
  const { state, onSubmit, pending } = useFormAction(saveCourier);
  return (
    <form onSubmit={onSubmit} className="card space-y-4 p-5" key={state?.ok}>
      <h2 className="font-bold">Ajouter un livreur</h2>
      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label className="label" htmlFor="c-name">Nom</label>
          <input id="c-name" name="name" required className="input" placeholder="Ex : Rodrigue" />
        </div>
        <div>
          <label className="label" htmlFor="c-phone">Téléphone</label>
          <input id="c-phone" name="phone" required inputMode="tel" className="input" placeholder="01 97 00 00 00" />
        </div>
        <div>
          <label className="label" htmlFor="c-pin">Code PIN (4 à 6 chiffres)</label>
          <input id="c-pin" name="pin" required inputMode="numeric" maxLength={6} className="input font-mono tracking-widest" placeholder="••••" />
        </div>
      </div>
      {state?.error && <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</p>}
      {state?.ok && <p className="rounded-xl bg-brand-50 px-3 py-2 text-sm font-semibold text-brand-800">{state.ok} Donnez-lui son code PIN de vive voix.</p>}
      <PendingButton pending={pending}>Ajouter le livreur</PendingButton>
    </form>
  );
}

export function ResetPinForm({ id }: { id: string }) {
  const { state, onSubmit, pending } = useFormAction(saveCourier);
  return (
    <form onSubmit={onSubmit} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="id" value={id} />
      <input name="pin" inputMode="numeric" maxLength={6} aria-label="Nouveau code PIN" placeholder="Nouveau PIN" className="input w-32 py-1.5 font-mono" />
      <PendingButton pending={pending} className="btn-outline btn-sm">Changer le PIN</PendingButton>
      {state?.error && <span className="w-full text-xs text-red-600">{state.error}</span>}
      {state?.ok && <span className="w-full text-xs font-semibold text-brand-700">{state.ok}</span>}
    </form>
  );
}
