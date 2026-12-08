import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SignJWT, jwtVerify } from "jose";
import { sql } from "./db";
import type { Courier } from "./types";
import { signingKey } from "./auth";
import { COURIER_COOKIE } from "./session";

export async function createCourierSession(courierId: string) {
  const token = await new SignJWT({ cid: courierId, role: "livreur" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("30d")
    .sign(await signingKey());
  (await cookies()).set(COURIER_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
}

export async function getCourier(): Promise<Courier | null> {
  const token = (await cookies()).get(COURIER_COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, await signingKey());
    if (payload.role !== "livreur" || typeof payload.cid !== "string") return null;
    const [c] = await sql<Courier[]>`SELECT * FROM couriers WHERE id = ${payload.cid} AND is_active`;
    return c ?? null;
  } catch {
    return null;
  }
}

export async function requireCourier() {
  const c = await getCourier();
  if (!c) redirect("/livreur/connexion");
  return c;
}
