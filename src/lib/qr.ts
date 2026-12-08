import "server-only";
import QRCode from "qrcode";
import { siteUrl } from "./settings";

/** QR de l'étiquette du colis : ouvre la commande dans l'espace livreur (ramassage). */
export function labelQrUrl(reference: string) {
  return `${siteUrl()}/livreur/commande/${reference}`;
}

/** QR affiché sur le téléphone du client : même page, avec le code de remise (livraison). */
export function deliveryQrUrl(reference: string, code: string) {
  return `${siteUrl()}/livreur/commande/${reference}?code=${code}`;
}

export function qrSvg(text: string) {
  return QRCode.toString(text, { type: "svg", margin: 1, errorCorrectionLevel: "M", color: { dark: "#032A20", light: "#FFFFFF" } });
}
