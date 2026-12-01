"use client";

import { ShoppingBag } from "lucide-react";
import { useSacola } from "@/sacola/use-sacola";

/** Ícone com o número de peças. A `key` repete o pulso a cada mudança. */
export function IconeSacola({ className = "" }: { className?: string }) {
  const { quantidade } = useSacola();
  return (
    <span className="relative grid">
      <ShoppingBag aria-hidden strokeWidth={1.5} className={className} />
      {quantidade > 0 && (
        <span
          key={quantidade}
          aria-hidden
          className="pulso absolute -top-1.5 -right-2 grid h-4 min-w-4 place-items-center rounded-full bg-cafe px-1 text-[10px]/none font-medium text-branco tabular-nums"
        >
          {quantidade}
        </span>
      )}
      {/* O nome do botão sai daqui, numa frase só. */}
      <span className="sr-only">
        {quantidade ? `Sacola, ${quantidade} ${quantidade === 1 ? "peça" : "peças"}` : "Sacola"}
      </span>
    </span>
  );
}
