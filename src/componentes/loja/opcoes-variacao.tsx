"use client";

import { useId } from "react";

export type Opcao = { id: string; nome: string; estoque: number };

type Props = { opcoes: Opcao[]; escolhida: string | undefined; aoEscolher: (id: string) => void };

export function OpcoesVariacao({ opcoes, escolhida, aoEscolher }: Props) {
  const grupo = useId();
  return (
    <fieldset className="grid min-w-0 gap-2">
      <legend className="mb-2 text-xs font-medium tracking-[.14em] uppercase">Opção</legend>
      <div className="flex flex-wrap gap-2">
        {opcoes.map((o) => (
          <label
            key={o.id}
            className="inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-peca border border-linha px-4 text-sm transition-colors duration-(--dur-toque) has-checked:border-cafe has-checked:bg-creme-2 has-disabled:cursor-default has-disabled:text-marrom has-disabled:line-through has-disabled:opacity-60 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-cafe"
          >
            <input
              type="radio"
              name={grupo}
              value={o.id}
              checked={o.id === escolhida}
              disabled={o.estoque === 0}
              onChange={() => aoEscolher(o.id)}
              className="sr-only"
            />
            {o.nome}
            {o.estoque === 0 && <span className="sr-only"> (esgotada)</span>}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export const primeiraDisponivel = (opcoes: Opcao[]) => opcoes.find((o) => o.estoque > 0)?.id;
