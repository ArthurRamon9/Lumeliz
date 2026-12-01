/** Estrela de 4 pontas côncava, o motivo da marca. */
export function Estrela({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" fill="currentColor" className={className}>
      <path d="M12 0c1.2 7 5 10.800 12 12-7 1.200-10.800 5-12 12-1.200-7-5-10.800-12-12C7 10.800 10.800 7 12 0Z" />
    </svg>
  );
}

/** Lugar reservado de uma foto que ainda não existe. */
export function SemFoto({ className = "aspect-square" }: { className?: string }) {
  return (
    <span className={`grid place-items-center bg-creme ${className}`}>
      <Estrela className="size-10 text-ouro" />
    </span>
  );
}
