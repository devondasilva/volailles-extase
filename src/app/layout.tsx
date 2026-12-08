import type { Metadata, Viewport } from "next";
import "@fontsource/anton/400.css";
import "@fontsource/raleway/400.css";
import "@fontsource/raleway/500.css";
import "@fontsource/raleway/600.css";
import "@fontsource/raleway/700.css";
import "@fontsource/raleway/800.css";
import "./globals.css";
import { siteUrl } from "@/lib/settings";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: {
    default: "Volailles de l'Extase — Le vrai goût du terroir",
    template: "%s | Volailles de l'Extase",
  },
  description:
    "Poulets, dindons et canards locaux, abattus ou vivants, élevés à Sèmè-Podji. Commandez en ligne et payez par MTN MoMo, Moov Money ou Celtiis.",
  openGraph: { locale: "fr_BJ", type: "website", siteName: "Volailles de l'Extase" },
};

export const viewport: Viewport = { themeColor: "#07553F" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  );
}
