"use client";

import { useEffect, useState } from "react";

/** Uma frase por vez, trocando a cada 4s. Para com o ponteiro em cima e com movimento reduzido. */
export function Faixa({ frases }: { frases: string[] }) {
  const [atual, setAtual] = useState(0);
  const [parada, setParada] = useState(false);

  useEffect(() => {
    if (parada || frases.length < 2) return;
    const reduzido = window.matchMedia("(prefers-reduced-motion: reduce)");
    const relogio = setInterval(() => {
      if (!reduzido.matches) setAtual((n) => (n + 1) % frases.length);
    }, 4000);
    return () => clearInterval(relogio);
  }, [parada, frases.length]);

  return (
    <div
      role="region"
      aria-label="Vantagens da loja"
      className="grid bg-creme-2 px-4 py-2 text-center text-sm"
      onPointerEnter={() => setParada(true)}
      onPointerLeave={() => setParada(false)}
    >
      {/* Todas ocupam a mesma célula: a altura não muda na troca. */}
      {frases.map((frase, i) => (
        <p
          key={frase}
          data-testid={i === atual ? "frase-atual" : undefined}
          className={`col-start-1 row-start-1 transition-[opacity,visibility] duration-(--dur-painel) ease-saida ${i === atual ? "" : "invisible opacity-0"}`}
        >
          {frase}
        </p>
      ))}
    </div>
  );
}
