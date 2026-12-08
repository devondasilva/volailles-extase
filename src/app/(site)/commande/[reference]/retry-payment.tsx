"use client";

import { useState } from "react";
import { Loader2, RefreshCw, Smartphone } from "lucide-react";

export function RetryPayment({ reference }: { reference: string }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function retry() {
    setLoading(true);
    setError(null);
    const res = await fetch("/api/paiement/relancer", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reference }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.url) window.location.href = data.url;
    else {
      setError(data.error || "Impossible de relancer le paiement.");
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="flex flex-wrap justify-center gap-2">
        <button onClick={retry} disabled={loading} className="btn-primary">
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Smartphone className="h-4 w-4" />} Payer maintenant
        </button>
        <button onClick={() => window.location.reload()} className="btn-outline">
          <RefreshCw className="h-4 w-4" /> Actualiser
        </button>
      </div>
      {error && <p className="text-sm text-red-700">{error}</p>}
    </div>
  );
}
