import { sql } from "@/lib/db";
import type { Courier } from "@/lib/types";
import { siteUrl } from "@/lib/settings";
import { displayPhone, TZ } from "@/lib/format";
import { deleteCourier, toggleCourier } from "@/app/dashboard/actions";
import { ConfirmButton, SubmitButton } from "@/components/admin/ui";
import { WhatsAppIcon } from "@/components/site/whatsapp-button";
import { CourierForm, ResetPinForm } from "./forms";

export default async function CouriersPage() {
  const couriers = await sql<(Courier & { enRoute: number; today: number; total: number })[]>`
    SELECT c.*,
      (SELECT count(*)::int FROM orders o WHERE o.courier_id = c.id AND o.status = 'EN_LIVRAISON') AS en_route,
      (SELECT count(*)::int FROM orders o WHERE o.courier_id = c.id AND o.status = 'LIVREE'
         AND (o.delivered_at AT TIME ZONE ${TZ})::date = (now() AT TIME ZONE ${TZ})::date) AS today,
      (SELECT count(*)::int FROM orders o WHERE o.courier_id = c.id AND o.status = 'LIVREE') AS total
    FROM couriers c ORDER BY c.is_active DESC, c.name`;
  const link = `${siteUrl()}/livreur`;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold">Livreurs</h1>
        <p className="text-sm text-stone-500">
          Chaque livreur se connecte sur <b className="select-all">{link}</b> avec son numéro et son code PIN, scanne l&apos;étiquette du colis au départ,
          puis le QR code du client à la remise. Le client est prévenu à chaque étape.
        </p>
      </div>

      <CourierForm />

      {couriers.length === 0 ? (
        <div className="card p-8 text-center text-sm text-stone-500">Aucun livreur pour l&apos;instant. Ajoutez le premier ci-dessus.</div>
      ) : (
        <ul className="space-y-3">
          {couriers.map((c) => {
            const invite = `https://wa.me/229${c.phone}?text=${encodeURIComponent(
              `Bonjour ${c.name}, voici ton espace livreur Volailles de l'Extase : ${link}\nConnecte-toi avec ton numéro et le code PIN que je t'ai donné.`
            )}`;
            return (
              <li key={c.id} className={`card p-4 ${c.isActive ? "" : "opacity-60"}`}>
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
                  <div className="min-w-0 flex-1">
                    <p className="font-bold">{c.name} {!c.isActive && <span className="badge ml-1 bg-stone-200 text-stone-700">Désactivé</span>}</p>
                    <p className="text-sm tabular-nums text-stone-500">{displayPhone(c.phone)}</p>
                    <p className="mt-1 text-xs text-stone-500">
                      {c.enRoute} en route · {c.today} livrée(s) aujourd&apos;hui · {c.total} au total
                    </p>
                  </div>
                  <ResetPinForm id={c.id} />
                  <div className="flex flex-wrap items-center gap-2">
                    <a href={invite} target="_blank" rel="noopener noreferrer" className="btn btn-sm bg-[#25D366] text-white"><WhatsAppIcon className="h-4 w-4" /> Envoyer le lien</a>
                    <form action={toggleCourier}>
                      <input type="hidden" name="id" value={c.id} />
                      <SubmitButton className="btn-outline btn-sm">{c.isActive ? "Désactiver" : "Réactiver"}</SubmitButton>
                    </form>
                    <form action={deleteCourier}>
                      <input type="hidden" name="id" value={c.id} />
                      <ConfirmButton confirmLabel="Supprimer ?" className="btn btn-sm border border-red-200 bg-white text-red-600">Supprimer</ConfirmButton>
                    </form>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
