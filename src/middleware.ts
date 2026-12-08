import { NextResponse, type NextRequest } from "next/server";
import { COURIER_COOKIE, SESSION_COOKIE } from "@/lib/session";

// Filtre rapide : sans cookie de session, retour à la page de connexion.
// La signature du cookie est vérifiée côté serveur (requireAdmin / requireCourier).
export function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;

  if (pathname.startsWith("/livreur")) {
    if (pathname.startsWith("/livreur/connexion") || req.cookies.get(COURIER_COOKIE)?.value) return NextResponse.next();
    const url = new URL("/livreur/connexion", req.url);
    url.searchParams.set("next", pathname + search);
    return NextResponse.redirect(url);
  }

  if (pathname.startsWith("/dashboard/login")) return NextResponse.next();
  if (req.cookies.get(SESSION_COOKIE)?.value) return NextResponse.next();

  if (pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }
  const url = new URL("/dashboard/login", req.url);
  url.searchParams.set("next", pathname);
  return NextResponse.redirect(url);
}

export const config = { matcher: ["/dashboard/:path*", "/api/admin/:path*", "/livreur/:path*"] };
