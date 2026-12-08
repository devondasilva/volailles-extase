import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Volailles de l'Extase",
    short_name: "Volailles",
    description: "Poulets, dindons et canards locaux — commande et suivi de livraison.",
    start_url: "/",
    display: "standalone",
    background_color: "#F5F3EC",
    theme_color: "#07553F",
    lang: "fr",
    icons: [{ src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" }],
  };
}
