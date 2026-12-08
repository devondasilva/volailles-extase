import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { randomBytes, scrypt as _scrypt, timingSafeEqual } from "crypto";
import { promisify } from "util";
import { SignJWT, jwtVerify } from "jose";
import { SESSION_COOKIE } from "./session";
import { getSettingsWithSecret } from "./settings";

const scrypt = promisify(_scrypt) as (pw: string, salt: Buffer, len: number) => Promise<Buffer>;

export const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || "admin@volaillesdelextase.bj").toLowerCase();

// Clé de signature : AUTH_SECRET si défini, sinon la clé aléatoire gardée en base.
let cachedSecret: Uint8Array | null = null;
export async function signingKey() {
  if (!cachedSecret) {
    const s = process.env.AUTH_SECRET || (await getSettingsWithSecret()).authSecret;
    cachedSecret = new TextEncoder().encode(s);
  }
  return cachedSecret;
}

export async function createSession(email: string) {
  return new SignJWT({ email }).setProtectedHeader({ alg: "HS256" }).setIssuedAt().setExpirationTime("7d").sign(await signingKey());
}

export async function verifySession(token?: string | null) {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, await signingKey());
    return payload as { email: string };
  } catch {
    return null;
  }
}

export async function getAdmin() {
  const store = await cookies();
  return verifySession(store.get(SESSION_COOKIE)?.value);
}

export async function requireAdmin() {
  const admin = await getAdmin();
  if (!admin) redirect("/dashboard/login");
  return admin;
}

export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  const hash = await scrypt(password, salt, 64);
  return `scrypt$${salt.toString("hex")}$${hash.toString("hex")}`;
}

export async function verifyPassword(password: string, stored: string) {
  const [, saltHex, hashHex] = stored.split("$");
  if (!saltHex || !hashHex) return false;
  const expected = Buffer.from(hashHex, "hex");
  const actual = await scrypt(password, Buffer.from(saltHex, "hex"), expected.length);
  return timingSafeEqual(actual, expected);
}

export function safeEqual(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}
