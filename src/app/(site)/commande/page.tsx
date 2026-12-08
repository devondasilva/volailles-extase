import type { Metadata } from "next";
import { getSettings } from "@/lib/settings";
import { isFedapayConfigured } from "@/lib/fedapay";
import { CheckoutForm } from "./checkout-form";

export const metadata: Metadata = { title: "Finaliser ma commande" };

export default async function CheckoutPage() {
  const s = await getSettings();
  return (
    <div className="container-x py-10">
      <h1 className="h-display text-5xl text-brand-900">Finaliser ma commande</h1>
      <CheckoutForm
        deliveryFee={s.deliveryFee}
        deliveryZones={s.deliveryZones}
        pickupAddress={s.address}
        acceptCod={s.acceptCashOnDelivery}
        onlinePayment={isFedapayConfigured()}
      />
    </div>
  );
}
