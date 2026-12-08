// Crée les tables et les données de départ. Lancé automatiquement à chaque build
// (Vercel) et sans danger à relancer : rien n'est écrasé.
import postgres from "postgres";
import * as webpush from "web-push";

const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL || process.env.POSTGRES_URL;
if (!url) {
  console.warn("⚠  Aucune DATABASE_URL : migration ignorée (ajoutez la base Neon puis redéployez).");
  process.exit(0);
}

const sql = postgres(url, { max: 1, prepare: false, onnotice: () => {} });

const schema = [
  `CREATE TABLE IF NOT EXISTS products (
    id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
    name text NOT NULL,
    slug text NOT NULL UNIQUE,
    description text NOT NULL DEFAULT '',
    category text NOT NULL DEFAULT 'ABATTU',
    price integer NOT NULL CHECK (price > 0),
    promo_price integer,
    unit text NOT NULL DEFAULT 'pièce',
    stock integer,
    image_url text,
    is_active boolean NOT NULL DEFAULT true,
    is_featured boolean NOT NULL DEFAULT false,
    sort_order integer NOT NULL DEFAULT 0,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS orders (
    id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
    reference text NOT NULL UNIQUE,
    customer_name text NOT NULL,
    phone text NOT NULL,
    email text,
    address text NOT NULL DEFAULT '',
    delivery_mode text NOT NULL DEFAULT 'LIVRAISON',
    note text,
    subtotal integer NOT NULL,
    delivery_fee integer NOT NULL DEFAULT 0,
    total integer NOT NULL,
    status text NOT NULL DEFAULT 'EN_ATTENTE',
    payment_method text NOT NULL,
    payment_status text NOT NULL DEFAULT 'EN_ATTENTE',
    transaction_id text,
    paid_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE INDEX IF NOT EXISTS orders_status_idx ON orders (status)`,
  `CREATE INDEX IF NOT EXISTS orders_created_idx ON orders (created_at DESC)`,
  `CREATE INDEX IF NOT EXISTS orders_tx_idx ON orders (transaction_id)`,
  `CREATE TABLE IF NOT EXISTS order_items (
    id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
    order_id text NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    product_id text REFERENCES products(id) ON DELETE SET NULL,
    product_name text NOT NULL,
    unit_price integer NOT NULL,
    quantity integer NOT NULL,
    total integer NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS order_items_order_idx ON order_items (order_id)`,
  `CREATE TABLE IF NOT EXISTS promotions (
    id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
    title text NOT NULL,
    subtitle text,
    image_url text,
    cta_label text,
    cta_link text,
    placement text NOT NULL DEFAULT 'HERO',
    is_active boolean NOT NULL DEFAULT true,
    starts_at timestamptz,
    ends_at timestamptz,
    priority integer NOT NULL DEFAULT 0,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS settings (
    id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
    delivery_fee integer NOT NULL DEFAULT 1000,
    phone1 text NOT NULL DEFAULT '+229 01 48 90 90 87',
    phone2 text NOT NULL DEFAULT '+229 01 62 90 90 87',
    whatsapp text NOT NULL DEFAULT '2290148909087',
    address text NOT NULL DEFAULT 'Sékandji, Commune de Sèmè-Podji, 4e rue à droite après la maternité',
    delivery_zones text NOT NULL DEFAULT 'Sèmè-Podji, Cotonou, Porto-Novo',
    accept_cash_on_delivery boolean NOT NULL DEFAULT true,
    rccm text NOT NULL DEFAULT 'RB/PNO/25 A 112981',
    ifu text NOT NULL DEFAULT '0202539229239',
    admin_password_hash text,
    updated_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS images (
    id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
    mime text NOT NULL,
    data bytea NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
  )`,
  `INSERT INTO settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING`,
  // Clé de signature des sessions, tirée au hasard une fois pour toutes
  `ALTER TABLE settings ADD COLUMN IF NOT EXISTS auth_secret text NOT NULL
     DEFAULT (replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''))`,

  // --- Livraison : livreurs, codes, notifications ---
  `CREATE TABLE IF NOT EXISTS couriers (
    id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
    name text NOT NULL,
    phone text NOT NULL UNIQUE,
    pin_hash text NOT NULL,
    is_active boolean NOT NULL DEFAULT true,
    created_at timestamptz NOT NULL DEFAULT now()
  )`,
  `ALTER TABLE orders ADD COLUMN IF NOT EXISTS courier_id text REFERENCES couriers(id) ON DELETE SET NULL`,
  `ALTER TABLE orders ADD COLUMN IF NOT EXISTS picked_up_at timestamptz`,
  `ALTER TABLE orders ADD COLUMN IF NOT EXISTS delivered_at timestamptz`,
  // Code à 4 chiffres que le client montre (ou dicte) au livreur à la remise
  `ALTER TABLE orders ADD COLUMN IF NOT EXISTS delivery_code text NOT NULL
     DEFAULT lpad(floor(random() * 10000)::int::text, 4, '0')`,
  `CREATE INDEX IF NOT EXISTS orders_courier_idx ON orders (courier_id)`,
  `CREATE TABLE IF NOT EXISTS push_subscriptions (
    id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
    order_id text NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    endpoint text NOT NULL UNIQUE,
    p256dh text NOT NULL,
    auth text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS notifications (
    id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
    order_id text NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    event text NOT NULL,
    channel text NOT NULL,
    status text NOT NULL,
    detail text,
    created_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE INDEX IF NOT EXISTS notifications_order_idx ON notifications (order_id, created_at DESC)`,
  `ALTER TABLE settings ADD COLUMN IF NOT EXISTS vapid_public text`,
  `ALTER TABLE settings ADD COLUMN IF NOT EXISTS vapid_private text`,
];

// Mot de passe de départ du tableau de bord (haché) : à changer dans Paramètres.
// Ignoré si ADMIN_PASSWORD est défini dans les variables d'environnement.
const INITIAL_ADMIN_HASH = "scrypt$5abf7814813797856628e89b44de58f5$bcd88c143499e98d06c11f98e63260feabbaa97e1a83c82044e3b350370f10835394ff2ebca678083a9332dcb2da21830d7863cfd6f4337444d6b49d49f96822";

// Prix d'exemple : à ajuster depuis le tableau de bord.
const products = [
  ["Poulet local abattu", "poulet-local-abattu", "ABATTU", 3000, "pièce", "/seed/poulet-abattu.jpg", true, 1,
    "Poulet local élevé en plein air, abattu et nettoyé le jour de la commande. Prêt à cuisiner."],
  ["Poulet local grand gabarit abattu", "poulet-grand-gabarit-abattu", "ABATTU", 4500, "pièce", "/seed/poulet-abattu.jpg", true, 2,
    "Notre poulet grand gabarit : une chair ferme et savoureuse, idéale pour les fêtes et les grandes tablées."],
  ["Poulet local vivant", "poulet-local-vivant", "VIVANT", 3500, "pièce", "/seed/poule-vivante.jpg", true, 3,
    "Poulet local non abattu, nourri sainement, à récupérer ou à faire livrer."],
  ["Poulet grand gabarit vivant", "poulet-grand-gabarit-vivant", "VIVANT", 5000, "pièce", "/seed/poule-vivante.jpg", false, 4,
    "Le meilleur de notre élevage, vivant. Parfait pour les cérémonies."],
  ["Dindon local vivant", "dindon-local-vivant", "DINDON", 15000, "pièce", null, true, 5,
    "Dindon élevé en plein air, idéal pour les fêtes, les mariages et les grandes cérémonies."],
  ["Dindon local abattu", "dindon-local-abattu", "DINDON", 17000, "pièce", null, false, 6,
    "Dindon abattu et nettoyé le jour de la commande, prêt à cuisiner."],
  ["Canard local vivant", "canard-local-vivant", "CANARD", 5000, "pièce", null, true, 7,
    "Canard local nourri sainement, à la chair goûteuse."],
  ["Canard local abattu", "canard-local-abattu", "CANARD", 6000, "pièce", null, false, 8,
    "Canard abattu et nettoyé le jour de la commande, prêt à cuisiner."],
  ["Œufs locaux (plateau de 30)", "oeufs-locaux-plateau", "OEUFS", 3000, "plateau", null, false, 9,
    "Œufs frais de nos poules locales."],
];

try {
  for (const q of schema) await sql.unsafe(q);

  if (!process.env.ADMIN_PASSWORD) {
    await sql`UPDATE settings SET admin_password_hash = ${INITIAL_ADMIN_HASH} WHERE id = 1 AND admin_password_hash IS NULL`;
  }

  // Clés des notifications push (générées une seule fois, gardées en base)
  const [{ vapidPublic }] = await sql`SELECT vapid_public AS "vapidPublic" FROM settings WHERE id = 1`;
  if (!vapidPublic) {
    const keys = webpush.generateVAPIDKeys();
    await sql`UPDATE settings SET vapid_public = ${keys.publicKey}, vapid_private = ${keys.privateKey} WHERE id = 1`;
    console.log("✓ Clés de notification créées");
  }

  const [{ n: pc }] = await sql`SELECT count(*)::int AS n FROM products`;
  if (pc === 0) {
    for (const [name, slug, category, price, unit, image_url, is_featured, sort_order, description] of products) {
      await sql`INSERT INTO products ${sql({ name, slug, category, price, unit, image_url, is_featured, sort_order, description })}
                ON CONFLICT (slug) DO NOTHING`;
    }
    console.log("✓ Produits de départ ajoutés");
  }

  const [{ n: ac }] = await sql`SELECT count(*)::int AS n FROM promotions`;
  if (ac === 0) {
    await sql`INSERT INTO promotions ${sql([
      { title: "Le vrai goût du terroir", subtitle: "Poulets, dindons et canards locaux, abattus ou vivants. Commandez et payez par Mobile Money.",
        image_url: "/seed/hero-poules.jpg", cta_label: "Commander maintenant", cta_link: "/produits", placement: "HERO", priority: 10 },
      { title: "Poulets, dindons et canards locaux dès 3.000 FCFA — paiement MTN, Moov et Celtiis", subtitle: null,
        image_url: null, cta_label: "Voir les produits", cta_link: "/produits", placement: "BARRE", priority: 0 },
    ])}`;
    console.log("✓ Publicités de départ ajoutées");
  }
  console.log("✓ Base de données à jour");
} catch (e) {
  console.error("✗ Migration impossible :", e.message);
  process.exitCode = 1;
} finally {
  await sql.end();
}
