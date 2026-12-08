import { CartProvider } from "@/components/cart/cart-provider";
import { Header } from "@/components/site/header";
import { Footer } from "@/components/site/footer";
import { AnnouncementBar } from "@/components/site/announcement-bar";
import { WhatsAppButton } from "@/components/site/whatsapp-button";
import { PromoPopup } from "@/components/site/promo-popup";
import { getActivePromotions, getSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [promos, settings] = await Promise.all([getActivePromotions(), getSettings()]);
  const bar = promos.find((p) => p.placement === "BARRE");
  const popup = promos.find((p) => p.placement === "POPUP");

  return (
    <CartProvider>
      {bar && <AnnouncementBar promo={bar} />}
      <Header />
      <main className="min-h-[60vh]">{children}</main>
      <Footer settings={settings} />
      <WhatsAppButton number={settings.whatsapp} />
      {popup && <PromoPopup promo={popup} />}
    </CartProvider>
  );
}
