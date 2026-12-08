"use client";

import Link from "next/link";
import { CheckCircle2, Loader2, PackageCheck, Truck } from "lucide-react";
import { deliver, pickUp } from "@/app/livreur/actions";
import { useFormAction } from "@/components/admin/ui";
import { WhatsAppIcon } from "@/components/site/whatsapp-button";

function Done({ text, whatsapp, label }: { text: string; whatsapp: string; label: string }) {
  return (
    <section className="card space-y-3 p-5 text-center">
      <CheckCircle2 className="mx-auto h-10 w-10 text-brand-700" />
      <p className="font-bold text-brand-900">{text}</p>
      <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="btn w-full bg-[#25D366] text-white">
        <WhatsAppIcon className="h-4 w-4" /> {label}
      </a>
      <p className="text-xs text-stone-500">Utile si le client n&apos;a pas activé les notifications.</p>
      <Link href="/livreur" className="btn-outline w-full">Retour à mes livraisons</Link>
    </section>
  );
}

export function PickUpForm({ reference, whatsapp }: { reference: string; whatsapp: string }) {
  const { state, onSubmit, pending } = useFormAction(pickUp);
  if (state?.ok) return <Done text={state.ok} whatsapp={whatsapp} label="Prévenir aussi par WhatsApp" />;
  return (
    <form onSubmit={onSubmit} className="space-y-2">
      <input type="hidden" name="reference" value={reference} />
      {state?.error && <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</p>}
      <button className="btn-primary w-full py-4 text-base" disabled={pending}>
        {pending ? <Loader2 className="h-5 w-5 animate-spin" /> : <Truck className="h-5 w-5" />} J&apos;ai récupéré la commande
      </button>
    </form>
  );
}

export function DeliverForm({ reference, code, unpaid, total, whatsapp }: { reference: string; code: string; unpaid: boolean; total: string; whatsapp: string }) {
  const { state, onSubmit, pending } = useFormAction(deliver);
  if (state?.ok) return <Done text={state.ok} whatsapp={whatsapp} label="Envoyer aussi la confirmation par WhatsApp" />;
  return (
    <form onSubmit={onSubmit} className="card space-y-4 p-5">
      <input type="hidden" name="reference" value={reference} />
      <div>
        <label htmlFor="code" className="label">Code de remise du client</label>
        <input
          id="code"
          name="code"
          defaultValue={code}
          inputMode="numeric"
          maxLength={4}
          required
          className="input text-center font-mono text-3xl font-extrabold tracking-[0.5em]"
          placeholder="••••"
        />
        <p className="mt-1 text-xs text-stone-500">
          {code ? "Code lu sur le téléphone du client ✓" : "Scannez le QR code sur le téléphone du client, ou demandez-lui son code à 4 chiffres."}
        </p>
      </div>
      {unpaid && (
        <label className="flex items-center gap-3 rounded-xl bg-amber-50 p-3 text-sm font-bold text-amber-900">
          <input type="checkbox" name="cash" className="h-5 w-5 accent-brand-700" /> J&apos;ai encaissé {total}
        </label>
      )}
      {state?.error && <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</p>}
      <button className="btn-primary w-full py-4 text-base" disabled={pending}>
        {pending ? <Loader2 className="h-5 w-5 animate-spin" /> : <PackageCheck className="h-5 w-5" />} Confirmer la livraison
      </button>
    </form>
  );
}
