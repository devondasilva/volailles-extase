export const TZ = "Africa/Porto-Novo";

export function fcfa(n: number) {
  return new Intl.NumberFormat("fr-FR").format(n).replace(/[  \s]/g, ".") + " FCFA";
}

export function formatDate(d: Date | string, withTime = true) {
  return new Intl.DateTimeFormat("fr-FR", {
    timeZone: TZ,
    day: "2-digit",
    month: "short",
    year: "numeric",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
  }).format(new Date(d));
}

/** AAAA-MM-JJ à l'heure du Bénin */
export function bjDay(d: Date | number = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date(d));
}

export function slugify(s: string) {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/œ/gi, "oe")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export function effectivePrice(p: { price: number; promoPrice: number | null }) {
  return p.promoPrice != null && p.promoPrice > 0 && p.promoPrice < p.price ? p.promoPrice : p.price;
}

/** Garde les chiffres d'un numéro béninois, sans l'indicatif 229. */
export function normalizeBjPhone(raw: string) {
  let d = raw.replace(/\D/g, "");
  if (d.startsWith("00229")) d = d.slice(5);
  else if (d.startsWith("229") && d.length > 10) d = d.slice(3);
  return d;
}

export function displayPhone(d: string) {
  return "+229 " + d.replace(/(\d{2})(?=\d)/g, "$1 ");
}

export const CATEGORIES: Record<string, string> = {
  ABATTU: "Poulets abattus",
  VIVANT: "Poulets vivants",
  DINDON: "Dindons",
  CANARD: "Canards",
  OEUFS: "Œufs",
  AUTRE: "Autres",
};

export const ORDER_STATUSES: Record<string, { label: string; tone: string }> = {
  EN_ATTENTE: { label: "En attente", tone: "bg-amber-100 text-amber-800" },
  CONFIRMEE: { label: "Confirmée", tone: "bg-sky-100 text-sky-800" },
  EN_PREPARATION: { label: "En préparation", tone: "bg-violet-100 text-violet-800" },
  EN_LIVRAISON: { label: "En livraison", tone: "bg-indigo-100 text-indigo-800" },
  LIVREE: { label: "Livrée", tone: "bg-brand-100 text-brand-800" },
  ANNULEE: { label: "Annulée", tone: "bg-stone-200 text-stone-700" },
};

export const ORDER_FLOW = ["EN_ATTENTE", "CONFIRMEE", "EN_PREPARATION", "EN_LIVRAISON", "LIVREE"];

export const PAYMENT_STATUSES: Record<string, { label: string; tone: string }> = {
  EN_ATTENTE: { label: "Non payée", tone: "bg-amber-100 text-amber-800" },
  PAYEE: { label: "Payée", tone: "bg-brand-100 text-brand-800" },
  ECHOUEE: { label: "Échec", tone: "bg-red-100 text-red-700" },
  REMBOURSEE: { label: "Remboursée", tone: "bg-stone-200 text-stone-700" },
};

export const PAYMENT_METHODS: Record<string, string> = {
  MOBILE_MONEY: "Mobile Money / Carte",
  A_LA_LIVRAISON: "À la livraison",
};

export const PLACEMENTS: Record<string, { label: string; help: string }> = {
  HERO: { label: "Bannière d'accueil", help: "Grande image en haut de la page d'accueil (diaporama)." },
  BARRE: { label: "Barre d'annonce", help: "Bandeau fin tout en haut de toutes les pages." },
  POPUP: { label: "Fenêtre pop-up", help: "S'affiche une fois par visite, quelques secondes après l'arrivée." },
};
