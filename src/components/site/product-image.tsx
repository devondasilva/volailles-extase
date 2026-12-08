export function ProductImage({ src, alt, className = "" }: { src: string | null; alt: string; className?: string }) {
  if (src) return <img src={src} alt={alt} loading="lazy" className={`w-full object-cover ${className}`} />;
  return (
    <div className={`grid w-full place-items-center bg-gradient-to-br from-brand-100 to-brand-200 ${className}`}>
      <img src="/brand/emblem.png" alt="" className="h-1/2 w-auto opacity-30" />
    </div>
  );
}
