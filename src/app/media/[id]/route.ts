import { sql } from "@/lib/db";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return new Response("Introuvable", { status: 404 });
  const rows = await sql<{ mime: string; data: Buffer }[]>`SELECT mime, data FROM images WHERE id = ${id}`;
  if (!rows[0]) return new Response("Introuvable", { status: 404 });
  return new Response(new Uint8Array(rows[0].data), {
    headers: {
      "Content-Type": rows[0].mime,
      // Une image ne change jamais (nouvel envoi = nouvel identifiant)
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
