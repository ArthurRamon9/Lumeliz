"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";

/**
 * Sobe 8px com fade ao entrar na tela, só na primeira vez. `ordem` faz a cascata (40ms por item).
 * Sem JavaScript, e no que já está visível, nada é escondido.
 */
export function Revelar({ children, ordem = 0, className = "" }: { children: ReactNode; ordem?: number; className?: string }) {
  const caixa = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = caixa.current!;
    if (el.getBoundingClientRect().top < window.innerHeight) return;
    el.dataset.revelar = "esperando";
    const observador = new IntersectionObserver(([entrada]) => {
      if (!entrada.isIntersecting) return;
      el.dataset.revelar = "visto";
      observador.disconnect();
    });
    observador.observe(el);
    return () => observador.disconnect();
  }, []);

  return (
    <div ref={caixa} className={className} style={{ "--ordem": ordem } as CSSProperties}>
      {children}
    </div>
  );
}
