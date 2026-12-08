"use client";

import { useEffect, useState } from "react";
import { Bell, BellRing, Loader2 } from "lucide-react";

function keyToBytes(base64: string) {
  const pad = "=".repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + pad).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

type State = "loading" | "unsupported" | "ios" | "off" | "on" | "denied" | "busy" | "error";

/** Bouton « Être prévenu » : notifications du téléphone quand le livreur part et quand c'est livré. */
export function NotifyButton({ reference, vapidPublic }: { reference: string; vapidPublic: string | null }) {
  const [state, setState] = useState<State>("loading");

  useEffect(() => {
    (async () => {
      const supported = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
      if (!supported || !vapidPublic) {
        const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
        setState(ios ? "ios" : "unsupported");
        return;
      }
      if (Notification.permission === "denied") return setState("denied");
      try {
        const reg = await navigator.serviceWorker.register("/sw.js");
        const sub = await reg.pushManager.getSubscription();
        if (sub) {
          // Rattache l'appareil à cette commande (cas d'une nouvelle commande sur le même téléphone)
          await fetch("/api/notifications/subscribe", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ reference, subscription: sub.toJSON() }),
          });
          setState("on");
        } else setState("off");
      } catch {
        setState("off");
      }
    })();
  }, [reference, vapidPublic]);

  async function enable() {
    setState("busy");
    try {
      const perm = await Notification.requestPermission();
      if (perm !== "granted") return setState(perm === "denied" ? "denied" : "off");
      const reg = await navigator.serviceWorker.register("/sw.js");
      await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyToBytes(vapidPublic!) });
      const res = await fetch("/api/notifications/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reference, subscription: sub.toJSON() }),
      });
      setState(res.ok ? "on" : "error");
    } catch {
      setState("error");
    }
  }

  if (state === "loading") return null;
  if (state === "on")
    return (
      <p className="flex items-center justify-center gap-2 rounded-xl bg-white/70 px-4 py-2 text-sm font-semibold">
        <BellRing className="h-4 w-4" /> Vous serez prévenu au départ du livreur et à la livraison.
      </p>
    );
  if (state === "ios")
    return (
      <p className="rounded-xl bg-white/70 px-4 py-2 text-xs">
        Sur iPhone : touchez <b>Partager</b> puis <b>Sur l&apos;écran d&apos;accueil</b>, rouvrez la commande depuis l&apos;icône pour activer les notifications.
        Vous recevrez aussi nos messages par WhatsApp.
      </p>
    );
  if (state === "unsupported") return null;
  if (state === "denied")
    return <p className="text-xs">Notifications bloquées sur ce navigateur. Vous recevrez nos messages par WhatsApp.</p>;
  return (
    <div className="flex flex-col items-center gap-1">
      <button onClick={enable} disabled={state === "busy"} className="btn-light border border-brand-200">
        {state === "busy" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Bell className="h-4 w-4" />} Être prévenu sur ce téléphone
      </button>
      {state === "error" && <p className="text-xs text-red-700">Activation impossible. Réessayez dans un instant.</p>}
    </div>
  );
}
