"use client";

import { X } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";
import { fecharPainel } from "./abrir-painel";

const posicoes = {
  topo: "painel-topo",
  lateral: "painel-lateral",
  inferior: "painel-inferior",
};

type Props = {
  id: string;
  titulo: string;
  posicao: keyof typeof posicoes;
  children: ReactNode;
};

/**
 * Painel deslizante sobre <dialog>: o navegador cuida do foco preso, do Esc e de devolver o foco.
 * O movimento está no globals.css (entra em --dur-painel, sai em 70% do tempo).
 */
export function Painel({ id, titulo, posicao, children }: Props) {
  const painel = useRef<HTMLDialogElement>(null);
  const apertouFora = useRef(false);
  const fora = (e: React.PointerEvent) => {
    const r = painel.current!.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };

  // O Esc passa pela mesma função de fechar, para a saída animar em todos os navegadores.
  useEffect(() => {
    const d = painel.current!;
    const cancelar = (e: Event) => {
      e.preventDefault();
      void fecharPainel(d);
    };
    d.addEventListener("cancel", cancelar);
    return () => d.removeEventListener("cancel", cancelar);
  }, []);

  return (
    <dialog
      ref={painel}
      id={id}
      aria-labelledby={`${id}-titulo`}
      className={`painel ${posicoes[posicao]} bg-papel text-cafe shadow-painel`}
      // Fecha ao clicar fora só se o clique começou e terminou fora (arrastar uma seleção não fecha).
      onPointerDown={(e) => (apertouFora.current = fora(e))}
      onPointerUp={(e) => {
        if (apertouFora.current && fora(e)) void fecharPainel(painel.current!);
      }}
      // Escolher um destino fecha o painel.
      onClick={(e) => {
        if ((e.target as Element).closest("a[href]")) void fecharPainel(painel.current!);
      }}
    >
      <div className="grid gap-4 p-4 lg:p-6">
        <div className="flex items-center justify-between gap-4">
          <h2 id={`${id}-titulo`} className="text-cafe">
            {titulo}
          </h2>
          <button
            type="button"
            aria-label="Fechar"
            onClick={() => void fecharPainel(painel.current!)}
            className="-mr-2 grid size-11 cursor-pointer place-items-center rounded-peca hover:bg-creme-2"
          >
            <X aria-hidden strokeWidth={1.5} />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
