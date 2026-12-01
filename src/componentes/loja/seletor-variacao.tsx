"use client";

import { Plus } from "lucide-react";
import { useEffect, useId, useState } from "react";
import { useSacola } from "@/sacola/use-sacola";
import { abrirPainel } from "./abrir-painel";
import { BotaoAdicionar } from "./botao-adicionar";
import { OpcoesVariacao, primeiraDisponivel, type Opcao } from "./opcoes-variacao";
import { Painel } from "./painel";

/**
 * Compra rápida do card: com uma opção só, o "+" adiciona direto; com mais, abre um painel pequeno.
 * O painel só entra na página quando pedido.
 */
export function SeletorVariacao({ produtoId, nome, opcoes }: { produtoId: string; nome: string; opcoes: Opcao[] }) {
  const sacola = useSacola();
  const unica = opcoes.length === 1 ? opcoes[0] : null;
  const id = `escolha-${useId()}`;
  const [pedido, setPedido] = useState(0);
  const [escolhida, setEscolhida] = useState(() => primeiraDisponivel(opcoes));

  const estoque = opcoes.find((o) => o.id === escolhida)?.estoque ?? 0;

  useEffect(() => {
    if (pedido) abrirPainel(id);
  }, [pedido, id]);

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-label={unica ? `Adicionar ${nome} à sacola` : `Escolher ${nome}`}
        onClick={(e) => {
          e.currentTarget.focus();
          if (!unica) return setPedido((n) => n + 1);
          sacola.adicionar({ produtoId, variacaoId: unica.id, qtd: 1 }, unica.estoque);
          sacola.abrir();
        }}
        className="grid size-11 cursor-pointer place-items-center rounded-full bg-papel text-cafe shadow-painel transition-[scale] duration-(--dur-toque) ease-saida motion-safe:active:scale-[.97]"
      >
        <Plus aria-hidden strokeWidth={1.5} className="size-5" />
      </button>
      {pedido > 0 && (
        <Painel id={id} titulo={nome} posicao="inferior">
          <div className="mx-auto grid w-full max-w-md gap-4">
            <OpcoesVariacao opcoes={opcoes} escolhida={escolhida} aoEscolher={setEscolhida} />
            {escolhida && (
              <BotaoAdicionar key={escolhida} produtoId={produtoId} variacaoId={escolhida} qtd={1} estoque={estoque} />
            )}
          </div>
        </Painel>
      )}
    </>
  );
}
