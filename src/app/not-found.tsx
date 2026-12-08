import Link from "next/link";

export default function NotFound() {
  return (
    <div className="container-x grid min-h-screen place-content-center py-24 text-center">
      <img src="/brand/emblem.png" alt="" className="mx-auto h-20 w-auto opacity-60" />
      <h1 className="h-display mt-6 text-5xl text-brand-900">Page introuvable</h1>
      <Link href="/" className="btn-primary mx-auto mt-6">Retour à l&apos;accueil</Link>
    </div>
  );
}
