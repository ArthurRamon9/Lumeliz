"use client";

import { Plus } from "lucide-react";
import { useEffect, useId, useState } from "react";
import { abrirPainel } from "./abrir-painel";
import { BotaoAdicionar } from "./botao-adicionar";
import { OpcoesVariacao, primeiraDisponivel, type Opcao } from "./opcoes-variacao";
import { Painel } from "./painel";

/** Compra rápida do card: o "+" abre um painel pequeno. O painel só entra na página quando pedido. */
export function SeletorVariacao({ nome, opcoes }: { nome: string; opcoes: Opcao[] }) {
  const id = `escolha-${useId()}`;
  const [pedido, setPedido] = useState(0);
  const [escolhida, setEscolhida] = useState(() => primeiraDisponivel(opcoes));

  useEffect(() => {
    if (pedido) abrirPainel(id);
  }, [pedido, id]);

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-label={`Escolher ${nome}`}
        onClick={(e) => {
          e.currentTarget.focus();
          setPedido((n) => n + 1);
        }}
        className="grid size-11 cursor-pointer place-items-center rounded-full bg-papel text-cafe shadow-painel transition-[scale] duration-(--dur-toque) ease-saida motion-safe:active:scale-[.97]"
      >
        <Plus aria-hidden strokeWidth={1.5} className="size-5" />
      </button>
      {pedido > 0 && (
        <Painel id={id} titulo={nome} posicao="inferior">
          <div className="mx-auto grid w-full max-w-md gap-4">
            <OpcoesVariacao opcoes={opcoes} escolhida={escolhida} aoEscolher={setEscolhida} />
            <BotaoAdicionar />
          </div>
        </Painel>
      )}
    </>
  );
}
