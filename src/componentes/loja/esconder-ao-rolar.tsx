"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * Cabeçalho fixo. No celular some ao rolar para baixo e volta ao rolar para cima
 * (o `data-escondido` só tem efeito abaixo de lg, no globals.css).
 */
export function EsconderAoRolar({ children }: { children: ReactNode }) {
  const topo = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = topo.current!;
    let anterior = window.scrollY;
    const rolar = () => {
      const atual = Math.max(0, window.scrollY);
      const diferenca = atual - anterior;
      // Ignora tremidas do dedo.
      if (Math.abs(diferenca) < 6) return;
      anterior = atual;
      el.toggleAttribute("data-escondido", diferenca > 0 && atual > el.offsetHeight);
    };
    window.addEventListener("scroll", rolar, { passive: true });
    return () => window.removeEventListener("scroll", rolar);
  }, []);

  return (
    <header ref={topo} className="cabecalho-loja sticky top-0 z-30 border-b border-linha bg-papel">
      {children}
    </header>
  );
}
