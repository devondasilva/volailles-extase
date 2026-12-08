"use client";

import Link from "next/link";
import { ArrowRight, ShoppingBag, Trash2 } from "lucide-react";
import { useCart } from "@/components/cart/cart-provider";
import { QtyStepper } from "@/components/site/add-to-cart-button";
import { ProductImage } from "@/components/site/product-image";
import { fcfa } from "@/lib/format";

export default function CartPage() {
  const { items, ready, subtotal, setQty, remove } = useCart();

  if (!ready) return <div className="container-x py-16" />;

  if (items.length === 0)
    return (
      <div className="container-x py-20 text-center">
        <ShoppingBag className="mx-auto h-12 w-12 text-brand-300" />
        <h1 className="h-display mt-4 text-4xl text-brand-900">Votre panier est vide</h1>
        <p className="mt-2 text-stone-600">Découvrez nos poulets, dindons et canards locaux.</p>
        <Link href="/produits" className="btn-primary mt-6">Voir les produits</Link>
      </div>
    );

  return (
    <div className="container-x py-10">
      <h1 className="h-display text-5xl text-brand-900">Mon panier</h1>
      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_340px]">
        <ul className="space-y-3">
          {items.map((i) => (
            <li key={i.productId} className="card flex items-center gap-4 p-3">
              <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl">
                <ProductImage src={i.imageUrl} alt={i.name} className="h-full" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-bold">{i.name}</p>
                <p className="text-sm text-stone-500">{fcfa(i.price)} / {i.unit}</p>
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                  <QtyStepper value={i.quantity} onChange={(n) => setQty(i.productId, n)} />
                  <span className="font-extrabold text-brand-800">{fcfa(i.price * i.quantity)}</span>
                </div>
              </div>
              <button onClick={() => remove(i.productId)} className="self-start p-2 text-stone-400 hover:text-red-600" aria-label="Retirer">
                <Trash2 className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>
        <aside className="card h-fit p-5">
          <div className="flex justify-between text-lg font-bold">
            <span>Sous-total</span>
            <span>{fcfa(subtotal)}</span>
          </div>
          <p className="mt-1 text-sm text-stone-500">Frais de livraison calculés à l&apos;étape suivante. Les prix sont confirmés à la commande.</p>
          <Link href="/commande" className="btn-primary mt-5 w-full py-3">
            Passer la commande <ArrowRight className="h-4 w-4" />
          </Link>
          <Link href="/produits" className="mt-3 block text-center text-sm font-semibold text-brand-800">Continuer mes achats</Link>
        </aside>
      </div>
    </div>
  );
}
