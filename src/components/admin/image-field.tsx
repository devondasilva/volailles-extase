"use client";

import { useState } from "react";
import { ImagePlus, Loader2, X } from "lucide-react";

// Réduit la photo dans le navigateur (1400 px max, JPEG) avant l'envoi :
// les photos de téléphone passent de 4-8 Mo à ~200-400 Ko.
function resize(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const max = 1400;
      const k = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = Math.round(img.width * k);
      c.height = Math.round(img.height * k);
      c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL("image/jpeg", 0.82));
    };
    img.onerror = () => reject(new Error("Cette image ne peut pas être lue. Essayez une photo JPG ou PNG."));
    img.src = url;
  });
}

export function ImageField({ current, label = "Photo" }: { current: string | null; label?: string }) {
  const [kept, setKept] = useState<string | null>(current);
  const [data, setData] = useState<string>("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const preview = data || kept;

  return (
    <div>
      <span className="label">{label}</span>
      <input type="hidden" name="imageUrl" value={kept ?? ""} />
      <input type="hidden" name="imageData" value={data} />
      <div className="flex items-center gap-4">
        <div className="grid h-24 w-24 shrink-0 place-items-center overflow-hidden rounded-2xl border border-dashed border-stone-300 bg-stone-50">
          {busy ? <Loader2 className="h-6 w-6 animate-spin text-stone-400" /> : preview ? <img src={preview} alt="" className="h-full w-full object-cover" /> : <ImagePlus className="h-6 w-6 text-stone-400" />}
        </div>
        <div className="space-y-2">
          <label className="btn-outline btn-sm cursor-pointer">
            {preview ? "Changer l'image" : "Choisir une image"}
            <input
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                setBusy(true);
                setError(null);
                try {
                  setData(await resize(f));
                } catch (err) {
                  setError((err as Error).message);
                } finally {
                  setBusy(false);
                }
              }}
            />
          </label>
          {preview && (
            <button type="button" className="flex items-center gap-1 text-xs font-semibold text-red-600" onClick={() => { setData(""); setKept(null); }}>
              <X className="h-3 w-3" /> Retirer l&apos;image
            </button>
          )}
          <p className="text-xs text-stone-400">Photo de votre téléphone ou ordinateur</p>
          {error && <p className="text-xs font-semibold text-red-600">{error}</p>}
        </div>
      </div>
    </div>
  );
}
