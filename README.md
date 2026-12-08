# Volailles de l'Extase

Boutique en ligne et tableau de bord de la ferme **Volailles de l'Extase** (Sékandji, Sèmè-Podji, Bénin) :
poulets, dindons et canards locaux, abattus ou vivants.

- **Next.js 15** (App Router, TypeScript, Tailwind CSS)
- **PostgreSQL sur Neon** (offre gratuite) via le pilote `postgres`
- **Hébergement Vercel** (offre gratuite Hobby)
- **Paiement FedaPay** : MTN MoMo, Moov Money, Celtiis Cash, carte bancaire, ou paiement à la livraison

## Fonctionnalités

**Boutique**
- Accueil avec bannières défilantes, bandeau d'annonce et pop-up gérés depuis le tableau de bord
- Catalogue par catégorie : poulets abattus, poulets vivants, dindons, canards, œufs, autres
- Panier, commande avec livraison ou retrait à la ferme
- Paiement Mobile Money / carte (FedaPay) ou à la livraison
- Suivi de commande par référence (`VDE-AAMMJJ-XXXXX`), relance du paiement en cas d'échec
- Bouton WhatsApp, plan du site, image de partage, icône

**Tableau de bord** (`/dashboard`)
- Vue d'ensemble : encaissé du jour et du mois, commandes en attente, graphique 7 jours, meilleures ventes, alertes de stock bas
- Commandes : onglets par statut, recherche, fiche détaillée, faire avancer (Confirmée → En préparation → En livraison → Livrée), annulation (remet le stock), appel / WhatsApp client, export Excel
- Produits & prix : prix, promo et stock modifiables directement dans la liste, ajout de produits avec photo, mise en vedette, masquer, partage WhatsApp
- Publicités : bannière d'accueil, bandeau, pop-up, avec dates de début et de fin
- Paramètres : frais et zones de livraison, téléphones, WhatsApp, adresse, RCCM / IFU, paiement à la livraison, changement du mot de passe

**Livraison et messages au client**
- Espace livreur sur `/livreur` (téléphone + code PIN, livreurs gérés dans Tableau de bord › Livreurs)
- Étiquette QR à imprimer pour chaque commande : le livreur la scanne au départ → « En livraison », le client est prévenu
- À la remise, le livreur scanne le QR affiché sur la page de commande du client (ou saisit son code à 4 chiffres) → « Livrée »,
  encaissement confirmé pour le paiement à la livraison, message de confirmation envoyé
- Messages au client à chaque étape (commande confirmée, en route, livrée) :
  notification sur son téléphone (gratuit, activée depuis sa page de commande), SMS si un compte Twilio est configuré,
  et boutons WhatsApp pré-remplis pour le livreur et la ferme. Historique des envois dans chaque commande.

Les photos envoyées depuis le tableau de bord sont réduites dans le navigateur puis stockées dans Postgres
(le disque de Vercel n'est pas inscriptible) et servies par `/media/[id]` avec un cache longue durée.

## Mise en ligne (Vercel + Neon)

1. **Projet Vercel** : importez ce dépôt GitHub dans Vercel (Framework : Next.js, rien à changer).
2. **Base Neon** : dans le projet Vercel, onglet **Storage › Create Database › Neon** (offre Free),
   puis **Connect** au projet. Vercel ajoute automatiquement `DATABASE_URL` et `DATABASE_URL_UNPOOLED`.
3. **Redéployez** (Deployments › ⋯ › Redeploy). À chaque build, `scripts/migrate.mjs` crée les tables
   si besoin et ajoute les produits d'exemple la première fois. Rien n'est jamais écrasé.
4. **Connectez-vous** sur `/dashboard` avec `admin@volaillesdelextase.bj` et le mot de passe de départ
   qui vous a été communiqué, puis **changez-le** dans Paramètres.

Aucune autre variable n'est obligatoire : la clé de signature des sessions est tirée au hasard et gardée en base.
Variables facultatives (Settings › Environment Variables) :

| Variable | Rôle |
| --- | --- |
| `ADMIN_EMAIL` | changer l'e-mail de connexion (défaut `admin@volaillesdelextase.bj`) |
| `NEXT_PUBLIC_SITE_URL` | adresse publique si vous ajoutez un nom de domaine |
| `FEDAPAY_ENV` | `sandbox` (défaut) ou `live` |
| `FEDAPAY_SECRET_KEY` | clé secrète FedaPay (`sk_sandbox_…` / `sk_live_…`) |
| `FEDAPAY_WEBHOOK_SECRET` | clé de signature du webhook FedaPay (`wh_…`) |
| `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_FROM` | envoi automatique des messages par SMS (facultatif, payant) |

Sans clé FedaPay, le site fonctionne avec le paiement à la livraison uniquement.

## Activer FedaPay

1. Créez un compte sur [fedapay.com](https://fedapay.com) et faites vérifier l'entreprise (RCCM, IFU).
2. Copiez la clé secrète dans `FEDAPAY_SECRET_KEY` (commencez en `sandbox`).
3. Dans **Webhooks**, ajoutez `https://VOTRE-SITE/api/paiement/webhook` et copiez la clé dans `FEDAPAY_WEBHOOK_SECRET`.
4. Passez `FEDAPAY_ENV` à `live` avec la clé `sk_live_…` pour encaisser pour de vrai.

Le statut d'un paiement n'est jamais pris tel quel du navigateur ou du webhook : le site le revérifie toujours
auprès de l'API FedaPay.

## Développement local

```bash
npm install
cp .env.example .env.local     # mettez l'URL d'une base Postgres (Neon ou locale)
npm run db:migrate             # crée les tables + données de départ
npm run dev                    # http://localhost:3000
```

## Structure

```
scripts/migrate.mjs        tables + données de départ (lancé à chaque build)
src/app/(site)/            boutique : accueil, produits, panier, commande, suivi
src/app/dashboard/         tableau de bord + actions serveur (actions.ts)
src/app/api/checkout       création de commande, prix recalculés côté serveur, stock atomique
src/app/api/paiement/      retour FedaPay, webhook, relance
src/app/media/[id]         photos stockées en base
src/lib/                   base de données, FedaPay, session, formats
public/brand/              logos (vert, blanc, emblème) · public/seed/ photos de départ
```
