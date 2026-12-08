"use client";

import { Loader2 } from "lucide-react";
import { login } from "../actions";
import { useFormAction } from "@/components/admin/ui";

export function LoginForm({ next }: { next: string }) {
  const { state, onSubmit, pending } = useFormAction(login);
  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <input type="hidden" name="next" value={next} />
      <div>
        <label className="label" htmlFor="email">E-mail</label>
        <input id="email" name="email" type="email" required autoComplete="username" defaultValue={state?.email} key={state?.email} className="input" />
      </div>
      <div>
        <label className="label" htmlFor="password">Mot de passe</label>
        <input id="password" name="password" type="password" required autoComplete="current-password" className="input" />
      </div>
      {state?.error && <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</p>}
      <button className="btn-primary w-full py-3" disabled={pending}>
        {pending && <Loader2 className="h-4 w-4 animate-spin" />} Se connecter
      </button>
    </form>
  );
}
