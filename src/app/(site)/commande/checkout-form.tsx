"use client";

import Link from "next/link";
import { useState } from "react";
import { Banknote, Loader2, Lock, Smartphone, Store, Truck } from "lucide-react";
import { useCart } from "@/components/cart/cart-provider";
import { fcfa } from "@/lib/format";

type Props = {
  deliveryFee: number;
  deliveryZones: string;
  pickupAddress: string;
  acceptCod: boolean;
  onlinePayment: boolean;
};

export function CheckoutForm({ deliveryFee, deliveryZones, pickupAddress, acceptCod, onlinePayment }: Props) {
  const { items, ready, subtotal, clear } = useCart();
  const [mode, setMode] = useState<"LIVRAISON" | "RETRAIT">("LIVRAISON");
  const [pay, setPay] = useState<"MOBILE_MONEY" | "A_LA_LIVRAISON">(onlinePayment ? "MOBILE_MONEY" : "A_LA_LIVRAISON");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fee = mode === "LIVRAISON" ? deliveryFee : 0;
  const total = subtotal + fee;

  if (!ready) return null;
  if (items.length === 0)
    return (
      <div className="card mt-6 p-8 text-center">
        <p className="text-stone-600">Votre panier est vide.</p>
        <Link href="/produits" className="btn-primary mt-4">Voir les produits</Link>
      </div>
    );

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const fd = new FormData(e.currentTarget);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: fd.get("customerName"),
          phone: fd.get("phone"),
          email: fd.get("email") || undefined,
          address: fd.get("address") || "",
          note: fd.get("note") || undefined,
          deliveryMode: mode,
          paymentMethod: pay,
          items: items.map((i) => ({ productId: i.productId, quantity: i.quantity })),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Une erreur est survenue. Réessayez.");
      clear();
      window.location.href = data.url;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Une erreur est survenue.");
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="mt-6 grid gap-6 lg:grid-cols-[1fr_360px]">
      <div className="min-w-0 space-y-6">
        <section className="card space-y-4 p-5">
          <h2 className="text-lg font-bold">Vos coordonnées</h2>
          <div>
            <label className="label" htmlFor="customerName">Nom complet *</label>
            <input id="customerName" name="customerName" required minLength={2} autoComplete="name" className="input" placeholder="Ex : Koffi Adjovi" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="phone">Téléphone (Mobile Money) *</label>
              <div className="flex">
                <span className="grid place-items-center rounded-l-xl border border-r-0 border-stone-300 bg-stone-50 px-3 text-sm font-semibold text-stone-600">+229</span>
                <input id="phone" name="phone" required inputMode="tel" autoComplete="tel-national" className="input rounded-l-none" placeholder="01 XX XX XX XX" />
              </div>
            </div>
            <div>
              <label className="label" htmlFor="email">E-mail (facultatif)</label>
              <input id="email" name="email" type="email" autoComplete="email" className="input" placeholder="vous@exemple.com" />
            </div>
          </div>
        </section>

        <section className="card space-y-4 p-5">
          <h2 className="text-lg font-bold">Réception</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <Choice active={mode === "LIVRAISON"} onClick={() => setMode("LIVRAISON")} icon={<Truck className="h-5 w-5" />} title="Livraison" text={`${fcfa(deliveryFee)} · ${deliveryZones}`} />
            <Choice active={mode === "RETRAIT"} onClick={() => setMode("RETRAIT")} icon={<Store className="h-5 w-5" />} title="Retrait à la ferme" text="Gratuit · Sékandji, Sèmè-Podji" />
          </div>
          {mode === "LIVRAISON" ? (
            <div>
              <label className="label" htmlFor="address">Adresse de livraison *</label>
              <textarea id="address" name="address" required rows={2} className="input" placeholder="Ville, quartier, repère (ex : à côté de la pharmacie…)" />
            </div>
          ) : (
            <p className="rounded-xl bg-brand-50 px-4 py-3 text-sm text-brand-900">Adresse de retrait : {pickupAddress}</p>
          )}
          <div>
            <label className="label" htmlFor="note">Précisions (facultatif)</label>
            <input id="note" name="note" className="input" placeholder="Heure souhaitée, découpe, etc." />
          </div>
        </section>

        <section className="card space-y-4 p-5">
          <h2 className="text-lg font-bold">Paiement</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {onlinePayment && (
              <Choice active={pay === "MOBILE_MONEY"} onClick={() => setPay("MOBILE_MONEY")} icon={<Smartphone className="h-5 w-5" />} title="Payer maintenant" text="MTN MoMo · Moov Money · Celtiis · Carte" />
            )}
            {acceptCod && (
              <Choice active={pay === "A_LA_LIVRAISON"} onClick={() => setPay("A_LA_LIVRAISON")} icon={<Banknote className="h-5 w-5" />} title={mode === "RETRAIT" ? "Payer au retrait" : "Payer à la livraison"} text="Espèces ou Mobile Money sur place" />
            )}
          </div>
          {!onlinePayment && !acceptCod && <p className="text-sm text-red-600">Les commandes en ligne sont momentanément indisponibles. Appelez-nous.</p>}
        </section>
      </div>

      <aside className="card h-fit space-y-3 p-5 lg:sticky lg:top-24">
        <h2 className="text-lg font-bold">Récapitulatif</h2>
        <ul className="space-y-2 text-sm">
          {items.map((i) => (
            <li key={i.productId} className="flex justify-between gap-3">
              <span className="text-stone-700">{i.quantity} × {i.name}</span>
              <span className="shrink-0 font-semibold">{fcfa(i.price * i.quantity)}</span>
            </li>
          ))}
        </ul>
        <div className="space-y-1 border-t border-stone-200 pt-3 text-sm">
          <Row label="Sous-total" value={fcfa(subtotal)} />
          <Row label="Livraison" value={fee ? fcfa(fee) : "Gratuit"} />
        </div>
        <div className="flex justify-between border-t border-stone-200 pt-3 text-lg font-extrabold text-brand-900">
          <span>Total</span>
          <span>{fcfa(total)}</span>
        </div>
        {error && <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
        <button type="submit" disabled={loading || (!onlinePayment && !acceptCod)} className="btn-primary w-full py-3 text-base">
          {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : <Lock className="h-4 w-4" />}
          {pay === "MOBILE_MONEY" ? `Payer ${fcfa(total)}` : "Confirmer la commande"}
        </button>
        {pay === "MOBILE_MONEY" && (
          <p className="text-center text-xs text-stone-500">Vous serez redirigé vers la page sécurisée FedaPay pour valider le paiement sur votre téléphone.</p>
        )}
      </aside>
    </form>
  );
}

function Choice({ active, onClick, icon, title, text }: { active: boolean; onClick: () => void; icon: React.ReactNode; title: string; text: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex items-start gap-3 rounded-2xl border-2 p-4 text-left transition ${active ? "border-brand-700 bg-brand-50" : "border-stone-200 bg-white hover:border-stone-300"}`}
    >
      <span className={active ? "text-brand-800" : "text-stone-500"}>{icon}</span>
      <span>
        <span className="block font-bold">{title}</span>
        <span className="block text-xs text-stone-600">{text}</span>
      </span>
    </button>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between text-stone-600">
      <span>{label}</span>
      <span>{value}</span>
    </div>
  );
}
