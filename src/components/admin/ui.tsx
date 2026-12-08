"use client";

import { startTransition, useActionState, useEffect, useState } from "react";
import { useFormStatus } from "react-dom";
import { Loader2 } from "lucide-react";
import { ORDER_STATUSES, PAYMENT_STATUSES } from "@/lib/format";

export function StatusBadge({ status }: { status: string }) {
  const s = ORDER_STATUSES[status] ?? { label: status, tone: "bg-stone-100" };
  return <span className={`badge ${s.tone}`}>{s.label}</span>;
}

export function PaymentBadge({ status }: { status: string }) {
  const s = PAYMENT_STATUSES[status] ?? { label: status, tone: "bg-stone-100" };
  return <span className={`badge ${s.tone}`}>{s.label}</span>;
}

export function SubmitButton({ children, className = "btn-primary" }: { children: React.ReactNode; className?: string }) {
  const { pending } = useFormStatus();
  return (
    <button className={className} disabled={pending}>
      {pending && <Loader2 className="h-4 w-4 animate-spin" />}
      {children}
    </button>
  );
}

/** Bouton d'envoi en deux temps : le premier appui demande confirmation. */
export function ConfirmButton({
  children,
  confirmLabel = "Confirmer ?",
  className,
  armedClassName = "btn btn-sm bg-red-600 text-white",
  name,
  value,
}: {
  children: React.ReactNode;
  confirmLabel?: string;
  className?: string;
  armedClassName?: string;
  name?: string;
  value?: string;
}) {
  const { pending } = useFormStatus();
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (!armed) return;
    const t = setTimeout(() => setArmed(false), 5000);
    return () => clearTimeout(t);
  }, [armed]);
  if (!armed)
    return (
      <button key="ask" type="button" className={className} onClick={() => setArmed(true)}>
        {children}
      </button>
    );
  return (
    <>
      {/* Valeur envoyée en champ caché : plus fiable que le nom du bouton */}
      {name && <input type="hidden" name={name} value={value ?? ""} />}
      <button key="go" type="submit" className={armedClassName} disabled={pending}>
        {pending && <Loader2 className="h-4 w-4 animate-spin" />}
        {confirmLabel}
      </button>
    </>
  );
}

/**
 * Formulaire d'action serveur qui garde ce qui a été saisi en cas d'erreur
 * (React vide sinon automatiquement le formulaire après chaque envoi).
 */
export function useFormAction<S>(fn: (state: S | undefined, fd: FormData) => Promise<S | undefined>) {
  const [state, dispatch, pending] = useActionState(fn, undefined);
  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    startTransition(() => dispatch(fd));
  };
  return { state, onSubmit, pending };
}

export function PendingButton({ pending, children, className = "btn-primary" }: { pending: boolean; children: React.ReactNode; className?: string }) {
  return (
    <button className={className} disabled={pending}>
      {pending && <Loader2 className="h-4 w-4 animate-spin" />}
      {children}
    </button>
  );
}
