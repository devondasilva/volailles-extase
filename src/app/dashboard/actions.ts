"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { sql } from "@/lib/db";
import type { Order, OrderItem, Product, Promotion } from "@/lib/types";
import { ADMIN_EMAIL, createSession, hashPassword, requireAdmin, safeEqual, verifyPassword } from "@/lib/auth";
import { SESSION_COOKIE } from "@/lib/session";
import { getSettingsWithSecret } from "@/lib/settings";
import { after } from "next/server";
import { syncOrderPayment } from "@/lib/orders";
import { notifyOrder, type NotifyEvent } from "@/lib/notify";
import { deleteImageIfUnused, saveImageFromDataUrl } from "@/lib/images";
import { CATEGORIES, normalizeBjPhone, ORDER_STATUSES, PAYMENT_STATUSES, PLACEMENTS, slugify } from "@/lib/format";

export type FormState = { error?: string; ok?: string; email?: string } | undefined;

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const intOrNull = (fd: FormData, k: string) => {
  const v = str(fd, k).replace(/[^\d]/g, "");
  return v === "" ? null : Math.min(2_000_000_000, parseInt(v, 10));
};
const bool = (fd: FormData, k: string) => fd.get(k) === "on" || fd.get(k) === "true";
// Dates saisies en heure du Bénin (UTC+1, pas d'heure d'été)
const bjDate = (v: string, end = false) => (/^\d{4}-\d{2}-\d{2}$/.test(v) ? new Date(`${v}T${end ? "23:59:59" : "00:00:00"}+01:00`) : null);

function refresh() {
  revalidatePath("/", "layout");
}

/** Image du formulaire : nouvelle photo, image conservée, ou retirée. */
async function resolveImage(fd: FormData, previous: string | null) {
  const uploaded = await saveImageFromDataUrl(str(fd, "imageData") || null);
  const kept = str(fd, "imageUrl") || null;
  const next = uploaded ?? kept;
  return { next, replaced: previous && previous !== next ? previous : null };
}

/* ---------- Connexion ---------- */

export async function login(_: FormState, fd: FormData): Promise<FormState> {
  const email = str(fd, "email").toLowerCase();
  const password = String(fd.get("password") ?? "");
  const next = str(fd, "next");
  const settings = await getSettingsWithSecret();
  let ok = false;
  if (email === ADMIN_EMAIL) {
    if (settings.adminPasswordHash) ok = await verifyPassword(password, settings.adminPasswordHash);
    else if (process.env.ADMIN_PASSWORD) ok = safeEqual(password, process.env.ADMIN_PASSWORD);
  }
  if (!ok) {
    await new Promise((r) => setTimeout(r, 600)); // freine les essais en série
    return { error: "E-mail ou mot de passe incorrect.", email };
  }

  (await cookies()).set(SESSION_COOKIE, await createSession(email), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
  redirect(next.startsWith("/dashboard") ? next : "/dashboard");
}

export async function logout() {
  (await cookies()).delete(SESSION_COOKIE);
  redirect("/dashboard/login");
}

export async function changePassword(_: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const current = String(fd.get("current") ?? "");
  const next = String(fd.get("next") ?? "");
  const confirm = String(fd.get("confirm") ?? "");
  const settings = await getSettingsWithSecret();
  const valid = settings.adminPasswordHash
    ? await verifyPassword(current, settings.adminPasswordHash)
    : !!process.env.ADMIN_PASSWORD && safeEqual(current, process.env.ADMIN_PASSWORD);
  if (!valid) return { error: "Le mot de passe actuel est incorrect." };
  if (next.length < 8) return { error: "Le nouveau mot de passe doit faire au moins 8 caractères." };
  if (next !== confirm) return { error: "Les deux nouveaux mots de passe ne sont pas identiques." };
  await sql`UPDATE settings SET admin_password_hash = ${await hashPassword(next)}, updated_at = now() WHERE id = 1`;
  return { ok: "Mot de passe modifié ✔" };
}

/* ---------- Commandes ---------- */

export async function updateOrderStatus(fd: FormData) {
  await requireAdmin();
  const id = str(fd, "id");
  const status = str(fd, "status");
  if (!ORDER_STATUSES[status]) return;

  let changed = false;
  await sql.begin(async (tx) => {
    const [order] = await tx<Order[]>`SELECT * FROM orders WHERE id = ${id} FOR UPDATE`;
    if (!order || order.status === status) return;
    changed = true;
    await tx`UPDATE orders SET status = ${status}, updated_at = now(),
               picked_up_at = ${status === "EN_LIVRAISON" ? tx`COALESCE(picked_up_at, now())` : tx`picked_up_at`},
               delivered_at = ${status === "LIVREE" ? tx`COALESCE(delivered_at, now())` : tx`delivered_at`}
             WHERE id = ${id}`;
    // Annulation : le stock revient ; réactivation : il est repris.
    const delta = status === "ANNULEE" ? 1 : order.status === "ANNULEE" ? -1 : 0;
    if (delta) {
      const items = await tx<OrderItem[]>`SELECT * FROM order_items WHERE order_id = ${id} AND product_id IS NOT NULL`;
      for (const it of items) {
        await tx`UPDATE products SET stock = stock + ${delta * it.quantity}, updated_at = now()
                 WHERE id = ${it.productId} AND stock IS NOT NULL`;
      }
    }
  });
  const event = ({ CONFIRMEE: "CONFIRMEE", EN_LIVRAISON: "RAMASSEE", LIVREE: "LIVREE" } as Record<string, NotifyEvent>)[status];
  if (changed && event) after(() => notifyOrder(id, event));
  revalidatePath("/dashboard", "layout");
}

export async function assignCourier(fd: FormData) {
  await requireAdmin();
  const courierId = str(fd, "courierId") || null;
  await sql`UPDATE orders SET courier_id = ${courierId}, updated_at = now() WHERE id = ${str(fd, "id")}`;
  revalidatePath("/dashboard", "layout");
}

/* ---------- Livreurs ---------- */

export async function saveCourier(_: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const id = str(fd, "id");
  const name = str(fd, "name");
  const phone = normalizeBjPhone(str(fd, "phone"));
  const pin = str(fd, "pin");
  if (!id && name.length < 2) return { error: "Indiquez le nom du livreur." };
  if (!id && !/^(\d{8}|\d{10})$/.test(phone)) return { error: "Numéro béninois invalide (ex : 01 97 00 00 00)." };
  if ((pin || !id) && !/^\d{4,6}$/.test(pin)) return { error: "Le code PIN doit contenir 4 à 6 chiffres." };
  if (id) {
    await sql`UPDATE couriers SET pin_hash = ${await hashPassword(pin)} WHERE id = ${id}`;
    revalidatePath("/dashboard/livreurs");
    return { ok: "Nouveau code PIN enregistré ✔" };
  }
  const [taken] = await sql`SELECT 1 FROM couriers WHERE phone = ${phone}`;
  if (taken) return { error: "Un livreur utilise déjà ce numéro." };
  await sql`INSERT INTO couriers (name, phone, pin_hash) VALUES (${name}, ${phone}, ${await hashPassword(pin)})`;
  revalidatePath("/dashboard/livreurs");
  return { ok: `${name} peut maintenant se connecter à l'espace livreur ✔` };
}

export async function toggleCourier(fd: FormData) {
  await requireAdmin();
  await sql`UPDATE couriers SET is_active = NOT is_active WHERE id = ${str(fd, "id")}`;
  revalidatePath("/dashboard/livreurs");
}

export async function deleteCourier(fd: FormData) {
  await requireAdmin();
  await sql`DELETE FROM couriers WHERE id = ${str(fd, "id")}`;
  revalidatePath("/dashboard/livreurs");
}

export async function updatePaymentStatus(fd: FormData) {
  await requireAdmin();
  const paymentStatus = str(fd, "paymentStatus");
  if (!PAYMENT_STATUSES[paymentStatus]) return;
  await sql`UPDATE orders SET payment_status = ${paymentStatus},
            paid_at = ${paymentStatus === "PAYEE" ? sql`COALESCE(paid_at, now())` : null}, updated_at = now()
            WHERE id = ${str(fd, "id")}`;
  revalidatePath("/dashboard", "layout");
}

export async function checkPayment(fd: FormData) {
  await requireAdmin();
  await syncOrderPayment(str(fd, "id"));
  revalidatePath("/dashboard", "layout");
}

/* ---------- Produits ---------- */

export async function saveProduct(_: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const id = str(fd, "id");
  const name = str(fd, "name");
  const price = intOrNull(fd, "price");
  if (name.length < 2) return { error: "Donnez un nom au produit." };
  if (!price || price <= 0) return { error: "Indiquez un prix valide en FCFA." };
  const promoPrice = intOrNull(fd, "promoPrice");
  if (promoPrice != null && promoPrice >= price) return { error: "Le prix promo doit être inférieur au prix normal." };
  const category = CATEGORIES[str(fd, "category")] ? str(fd, "category") : "AUTRE";

  const [existing] = id ? await sql<Product[]>`SELECT * FROM products WHERE id = ${id}` : [];
  if (id && !existing) return { error: "Ce produit n'existe plus." };

  let image;
  try {
    image = await resolveImage(fd, existing?.imageUrl ?? null);
  } catch (e) {
    return { error: (e as Error).message };
  }

  const data = {
    name,
    description: str(fd, "description").slice(0, 2000),
    category,
    price,
    promoPrice: promoPrice || null,
    unit: str(fd, "unit") || "pièce",
    stock: intOrNull(fd, "stock"),
    imageUrl: image.next,
    isActive: bool(fd, "isActive"),
    isFeatured: bool(fd, "isFeatured"),
    sortOrder: intOrNull(fd, "sortOrder") ?? 0,
  };

  if (existing) {
    await sql`UPDATE products SET ${sql(data)}, updated_at = now() WHERE id = ${id}`;
  } else {
    let slug = slugify(name) || "produit";
    const [taken] = await sql`SELECT 1 FROM products WHERE slug = ${slug}`;
    if (taken) slug = `${slug}-${Date.now().toString(36)}`;
    await sql`INSERT INTO products ${sql({ ...data, slug })}`;
  }
  await deleteImageIfUnused(image.replaced);
  refresh();
  redirect("/dashboard/produits?ok=1");
}

export async function updateProductPrice(fd: FormData) {
  await requireAdmin();
  const price = intOrNull(fd, "price");
  const promoPrice = intOrNull(fd, "promoPrice");
  if (!price || price <= 0) return;
  await sql`UPDATE products SET price = ${price}, promo_price = ${promoPrice && promoPrice < price ? promoPrice : null}, updated_at = now()
            WHERE id = ${str(fd, "id")}`;
  refresh();
}

export async function updateProductStock(fd: FormData) {
  await requireAdmin();
  await sql`UPDATE products SET stock = ${intOrNull(fd, "stock")}, updated_at = now() WHERE id = ${str(fd, "id")}`;
  refresh();
}

export async function toggleProduct(fd: FormData) {
  await requireAdmin();
  const id = str(fd, "id");
  const field = str(fd, "field");
  if (field === "isActive") await sql`UPDATE products SET is_active = NOT is_active, updated_at = now() WHERE id = ${id}`;
  else if (field === "isFeatured") await sql`UPDATE products SET is_featured = NOT is_featured, updated_at = now() WHERE id = ${id}`;
  refresh();
}

export async function deleteProduct(fd: FormData) {
  await requireAdmin();
  const [p] = await sql<Product[]>`DELETE FROM products WHERE id = ${str(fd, "id")} RETURNING *`;
  if (p) await deleteImageIfUnused(p.imageUrl);
  refresh();
}

/* ---------- Publicités ---------- */

export async function savePromotion(_: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const id = str(fd, "id");
  const title = str(fd, "title");
  if (title.length < 3) return { error: "Le titre est obligatoire." };
  const placement = str(fd, "placement");
  if (!PLACEMENTS[placement]) return { error: "Choisissez un emplacement." };
  const startsAt = bjDate(str(fd, "startsAt"));
  const endsAt = bjDate(str(fd, "endsAt"), true);
  if (startsAt && endsAt && endsAt < startsAt) return { error: "La date de fin doit être après la date de début." };
  const ctaLink = str(fd, "ctaLink");
  if (ctaLink && !ctaLink.startsWith("/") && !/^https:\/\//.test(ctaLink)) return { error: "Le lien doit commencer par / ou https://" };

  const [existing] = id ? await sql<Promotion[]>`SELECT * FROM promotions WHERE id = ${id}` : [];
  let image;
  try {
    image = await resolveImage(fd, existing?.imageUrl ?? null);
  } catch (e) {
    return { error: (e as Error).message };
  }

  const data = {
    title,
    subtitle: str(fd, "subtitle") || null,
    ctaLabel: str(fd, "ctaLabel") || null,
    ctaLink: ctaLink || null,
    placement,
    imageUrl: placement === "BARRE" ? null : image.next,
    startsAt,
    endsAt,
    priority: intOrNull(fd, "priority") ?? 0,
    isActive: bool(fd, "isActive"),
  };
  if (existing) await sql`UPDATE promotions SET ${sql(data)}, updated_at = now() WHERE id = ${id}`;
  else await sql`INSERT INTO promotions ${sql(data)}`;
  await deleteImageIfUnused(image.replaced);
  refresh();
  redirect("/dashboard/publicites?ok=1");
}

export async function togglePromotion(fd: FormData) {
  await requireAdmin();
  await sql`UPDATE promotions SET is_active = NOT is_active, updated_at = now() WHERE id = ${str(fd, "id")}`;
  refresh();
}

export async function deletePromotion(fd: FormData) {
  await requireAdmin();
  const [p] = await sql<Promotion[]>`DELETE FROM promotions WHERE id = ${str(fd, "id")} RETURNING *`;
  if (p) await deleteImageIfUnused(p.imageUrl);
  refresh();
}

/* ---------- Paramètres ---------- */

export async function saveSettings(_: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const wa = normalizeBjPhone(str(fd, "whatsapp"));
  const data = {
    deliveryFee: intOrNull(fd, "deliveryFee") ?? 0,
    deliveryZones: str(fd, "deliveryZones"),
    phone1: str(fd, "phone1"),
    phone2: str(fd, "phone2"),
    whatsapp: wa ? "229" + wa : "",
    address: str(fd, "address"),
    acceptCashOnDelivery: bool(fd, "acceptCashOnDelivery"),
    rccm: str(fd, "rccm"),
    ifu: str(fd, "ifu"),
  };
  await sql`UPDATE settings SET ${sql(data)}, updated_at = now() WHERE id = 1`;
  refresh();
  return { ok: "Paramètres enregistrés ✔" };
}
