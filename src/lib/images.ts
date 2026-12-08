import "server-only";
import { sql } from "./db";

// Sur Vercel le disque n'est pas inscriptible : les photos envoyées depuis le
// tableau de bord sont réduites dans le navigateur puis rangées dans Postgres,
// et servies par la route /media/[id] (mises en cache par le CDN).
const ALLOWED = ["image/jpeg", "image/png", "image/webp"];
const MAX_BYTES = 2.5 * 1024 * 1024;

export async function saveImageFromDataUrl(dataUrl: string | null | undefined): Promise<string | null> {
  if (!dataUrl) return null;
  const m = /^data:(image\/[a-z]+);base64,(.+)$/.exec(dataUrl);
  if (!m) throw new Error("Image illisible. Réessayez avec une photo JPG ou PNG.");
  const [, mime, b64] = m;
  if (!ALLOWED.includes(mime)) throw new Error("Format d'image non accepté (JPG, PNG ou WEBP).");
  const data = Buffer.from(b64, "base64");
  if (data.length > MAX_BYTES) throw new Error("Image trop lourde, choisissez une photo plus petite.");
  const [row] = await sql<{ id: string }[]>`INSERT INTO images (mime, data) VALUES (${mime}, ${data}) RETURNING id`;
  return `/media/${row.id}`;
}

/** Supprime une image stockée en base quand elle n'est plus utilisée. */
export async function deleteImageIfUnused(url: string | null | undefined) {
  if (!url?.startsWith("/media/")) return;
  const id = url.slice("/media/".length);
  await sql`
    DELETE FROM images WHERE id = ${id}
      AND NOT EXISTS (SELECT 1 FROM products WHERE image_url = ${url})
      AND NOT EXISTS (SELECT 1 FROM promotions WHERE image_url = ${url})`;
}
