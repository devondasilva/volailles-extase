// Utilisable dans le middleware (edge) comme côté serveur.
import { SignJWT, jwtVerify } from "jose";

export const SESSION_COOKIE = "vde_admin";

function secret() {
  const s = process.env.AUTH_SECRET;
  if (!s && process.env.NODE_ENV === "production") throw new Error("AUTH_SECRET manquant");
  return new TextEncoder().encode(s || "dev-secret-uniquement-en-local-0123456789");
}

export async function createSession(email: string) {
  return new SignJWT({ email })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(secret());
}

export async function verifySession(token?: string | null) {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret());
    return payload as { email: string };
  } catch {
    return null;
  }
}
