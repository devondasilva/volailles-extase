"use client";

import { Loader2 } from "lucide-react";
import { courierLogin } from "../actions";
import { useFormAction } from "@/components/admin/ui";

export function CourierLoginForm({ next }: { next: string }) {
  const { state, onSubmit, pending } = useFormAction(courierLogin);
  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <input type="hidden" name="next" value={next} />
      <div>
        <label className="label" htmlFor="phone">Votre numéro de téléphone</label>
        <div className="flex">
          <span className="grid place-items-center rounded-l-xl border border-r-0 border-stone-300 bg-stone-50 px-3 text-sm font-semibold text-stone-600">+229</span>
          <input id="phone" name="phone" required inputMode="tel" autoComplete="tel-national" defaultValue={state?.phone} key={state?.phone} className="input rounded-l-none" placeholder="01 XX XX XX XX" />
        </div>
      </div>
      <div>
        <label className="label" htmlFor="pin">Code PIN</label>
        <input id="pin" name="pin" required inputMode="numeric" type="password" autoComplete="current-password" maxLength={6} className="input text-center font-mono text-xl tracking-[0.4em]" />
      </div>
      {state?.error && <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</p>}
      <button className="btn-primary w-full py-3" disabled={pending}>
        {pending && <Loader2 className="h-4 w-4 animate-spin" />} Se connecter
      </button>
    </form>
  );
}
