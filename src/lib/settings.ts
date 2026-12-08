import "server-only";
import { sql } from "./db";
import type { Promotion, PublicSetting, Setting } from "./types";

export async function getSettingsWithSecret(): Promise<Setting> {
  const rows = await sql<Setting[]>`SELECT * FROM settings WHERE id = 1`;
  if (rows[0]) return rows[0];
  const created = await sql<Setting[]>`INSERT INTO settings (id) VALUES (1) ON CONFLICT (id) DO UPDATE SET id = 1 RETURNING *`;
  return created[0];
}

export async function getSettings(): Promise<PublicSetting> {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { adminPasswordHash, authSecret, vapidPrivate, ...rest } = await getSettingsWithSecret();
  return rest;
}

export async function getActivePromotions(placement?: string) {
  return sql<Promotion[]>`
    SELECT * FROM promotions
    WHERE is_active
      ${placement ? sql`AND placement = ${placement}` : sql``}
      AND (starts_at IS NULL OR starts_at <= now())
      AND (ends_at IS NULL OR ends_at >= now())
    ORDER BY priority DESC, created_at DESC`;
}

export function siteUrl(fallbackOrigin?: string) {
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : undefined;
  return (process.env.NEXT_PUBLIC_SITE_URL || vercel || fallbackOrigin || "http://localhost:3000").replace(/\/$/, "");
}
