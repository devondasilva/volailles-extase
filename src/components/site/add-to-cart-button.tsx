"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, Minus, Plus, ShoppingBag } from "lucide-react";
import { useCart, type CartItem } from "@/components/cart/cart-provider";

type Item = Omit<CartItem, "quantity">;

export function AddToCartButton({ item, disabled }: { item: Item; disabled?: boolean }) {
  const { add } = useCart();
  const [done, setDone] = useState(false);

  if (disabled) return <button className="btn-outline w-full" disabled>Épuisé</button>;
  return (
    <button
      className="btn-primary w-full"
      onClick={() => {
        add(item, 1);
        setDone(true);
        setTimeout(() => setDone(false), 1500);
      }}
    >
      {done ? <Check className="h-4 w-4" /> : <ShoppingBag className="h-4 w-4" />}
      {done ? "Ajouté au panier" : "Ajouter au panier"}
    </button>
  );
}

export function QuantityAdd({ item, disabled }: { item: Item; disabled?: boolean }) {
  const { add } = useCart();
  const [qty, setQty] = useState(1);
  const [done, setDone] = useState(false);

  if (disabled) return <button className="btn-outline w-full" disabled>Épuisé pour le moment</button>;
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3">
        <QtyStepper value={qty} onChange={setQty} />
        <button
          className="btn-primary flex-1 py-3"
          onClick={() => {
            add(item, qty);
            setDone(true);
          }}
        >
          <ShoppingBag className="h-4 w-4" /> Ajouter au panier
        </button>
      </div>
      {done && (
        <p className="flex items-center gap-2 rounded-xl bg-brand-50 px-4 py-3 text-sm font-semibold text-brand-800">
          <Check className="h-4 w-4" /> Ajouté !
          <Link href="/panier" className="ml-auto underline">Voir le panier</Link>
        </p>
      )}
    </div>
  );
}

export function QtyStepper({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  return (
    <div className="inline-flex items-center rounded-full border border-stone-300 bg-white">
      <button type="button" className="grid h-10 w-10 place-items-center text-stone-600" onClick={() => onChange(Math.max(1, value - 1))} aria-label="Moins">
        <Minus className="h-4 w-4" />
      </button>
      <span className="w-8 text-center font-bold">{value}</span>
      <button type="button" className="grid h-10 w-10 place-items-center text-stone-600" onClick={() => onChange(Math.min(99, value + 1))} aria-label="Plus">
        <Plus className="h-4 w-4" />
      </button>
    </div>
  );
}
