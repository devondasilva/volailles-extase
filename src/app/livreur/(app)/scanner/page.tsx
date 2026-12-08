"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import jsQR from "jsqr";
import { Camera, Keyboard } from "lucide-react";

/** Lit un QR (étiquette du colis ou téléphone du client) avec la caméra arrière. */
function targetFrom(text: string): string | null {
  const m = /\/livreur\/commande\/(VDE-[A-Z0-9-]+)(\?code=(\d{4}))?/i.exec(text);
  if (m) return `/livreur/commande/${m[1].toUpperCase()}${m[3] ? `?code=${m[3]}` : ""}`;
  const r = /^(VDE-[A-Z0-9]+-[A-Z0-9]+)$/i.exec(text.trim());
  return r ? `/livreur/commande/${r[1].toUpperCase()}` : null;
}

export default function ScannerPage() {
  const router = useRouter();
  const video = useRef<HTMLVideoElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [status, setStatus] = useState<"starting" | "scanning" | "denied" | "found">("starting");
  const [manual, setManual] = useState("");
  const [hint, setHint] = useState<string | null>(null);

  useEffect(() => {
    let stream: MediaStream | null = null;
    let raf = 0;
    let stopped = false;

    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false });
        if (stopped) return;
        const v = video.current!;
        v.srcObject = stream;
        await v.play();
        setStatus("scanning");
        const ctx = canvas.current!.getContext("2d", { willReadFrequently: true })!;
        const tick = () => {
          if (stopped) return;
          if (v.readyState === v.HAVE_ENOUGH_DATA) {
            const w = 480;
            const h = Math.round((v.videoHeight / v.videoWidth) * w) || 360;
            canvas.current!.width = w;
            canvas.current!.height = h;
            ctx.drawImage(v, 0, 0, w, h);
            const code = jsQR(ctx.getImageData(0, 0, w, h).data, w, h, { inversionAttempts: "dontInvert" });
            if (code?.data) {
              const t = targetFrom(code.data);
              if (t) {
                setStatus("found");
                navigator.vibrate?.(80);
                router.push(t);
                return;
              }
              setHint("Ce QR code n'est pas une commande Volailles de l'Extase.");
            }
          }
          raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
      } catch {
        setStatus("denied");
      }
    })();

    return () => {
      stopped = true;
      cancelAnimationFrame(raf);
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [router]);

  return (
    <div className="space-y-5">
      <div className="relative overflow-hidden rounded-3xl bg-black">
        <video ref={video} playsInline muted className="aspect-[3/4] w-full object-cover" />
        <canvas ref={canvas} className="hidden" />
        <div className="pointer-events-none absolute inset-0 grid place-items-center">
          <div className="h-56 w-56 rounded-3xl border-4 border-white/80 shadow-[0_0_0_9999px_rgba(0,0,0,0.35)]" />
        </div>
        <p className="absolute inset-x-0 bottom-3 text-center text-sm font-semibold text-white">
          {status === "starting" && "Ouverture de la caméra…"}
          {status === "scanning" && "Visez le QR code de l'étiquette ou du client"}
          {status === "found" && "Code lu ✓"}
        </p>
        {status === "denied" && (
          <div className="absolute inset-0 grid place-items-center bg-stone-900 p-6 text-center text-sm text-white">
            <div className="space-y-2">
              <Camera className="mx-auto h-8 w-8" />
              <p>La caméra n&apos;est pas accessible. Autorisez-la dans les réglages du navigateur, ou saisissez la référence ci-dessous.</p>
            </div>
          </div>
        )}
      </div>
      {hint && <p className="rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-800">{hint}</p>}

      <form
        className="card space-y-3 p-4"
        onSubmit={(e) => {
          e.preventDefault();
          const t = targetFrom(manual.trim().toUpperCase());
          if (t) router.push(t);
          else setHint("Référence invalide. Exemple : VDE-261207-AB12C");
        }}
      >
        <label htmlFor="ref" className="label flex items-center gap-2"><Keyboard className="h-4 w-4" /> Ou saisir la référence</label>
        <div className="flex gap-2">
          <input id="ref" value={manual} onChange={(e) => setManual(e.target.value)} className="input font-mono uppercase" placeholder="VDE-…" />
          <button className="btn-primary">Ouvrir</button>
        </div>
      </form>
    </div>
  );
}
