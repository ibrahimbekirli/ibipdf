export default function PageThumb({ src, dim = false }: { src: string | null; dim?: boolean }) {
  return (
    <div className="relative aspect-[3/4] bg-paper">
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" draggable={false} className={`h-full w-full object-contain transition-opacity ${dim ? "opacity-30" : ""}`} />
      ) : (
        <div className="absolute inset-0 animate-pulse bg-neutral-100" aria-hidden />
      )}
    </div>
  );
}
