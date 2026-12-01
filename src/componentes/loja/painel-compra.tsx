"use client";

import { Minus, Plus } from "lucide-react";
import { useState } from "react";
import { Botao } from "@/componentes/ui/botao";
import { BotaoAdicionar } from "./botao-adicionar";
import { OpcoesVariacao, primeiraDisponivel, type Opcao } from "./opcoes-variacao";

const passo = "grid size-12 cursor-pointer place-items-center hover:bg-creme-2 disabled:cursor-default disabled:opacity-40";

/** Opção, quantidade (limitada ao estoque) e botões de compra. */
export function PainelCompra({ produtoId, opcoes }: { produtoId: string; opcoes: Opcao[] }) {
  const [escolhida, setEscolhida] = useState(() => primeiraDisponivel(opcoes));
  const [quantidade, setQuantidade] = useState(1);
  const estoque = opcoes.find((o) => o.id === escolhida)?.estoque ?? 0;

  if (!escolhida)
    return (
      <Botao tamanho="g" disabled>
        Esgotado
      </Botao>
    );

  return (
    <div className="grid min-w-0 gap-4">
      {opcoes.length > 1 && (
        <OpcoesVariacao
          opcoes={opcoes}
          escolhida={escolhida}
          aoEscolher={(id) => {
            setEscolhida(id);
            setQuantidade(1);
          }}
        />
      )}
      <div className="flex flex-wrap items-center gap-4">
        <div role="group" aria-label="Escolher quantidade" className="flex items-center rounded-peca border border-linha">
          <button type="button" aria-label="Diminuir quantidade" disabled={quantidade <= 1} onClick={() => setQuantidade(quantidade - 1)} className={passo}>
            <Minus aria-hidden strokeWidth={1.5} className="size-4" />
          </button>
          <output aria-label="Quantidade" className="w-10 text-center tabular-nums">
            {quantidade}
          </output>
          <button type="button" aria-label="Aumentar quantidade" disabled={quantidade >= estoque} onClick={() => setQuantidade(quantidade + 1)} className={passo}>
            <Plus aria-hidden strokeWidth={1.5} className="size-4" />
          </button>
        </div>
        {estoque <= 3 && (
          <p className="text-sm text-alerta">
            {estoque === 1 ? "Resta só 1 unidade" : `Restam só ${estoque} unidades`}
          </p>
        )}
      </div>
      <BotaoAdicionar key={escolhida} produtoId={produtoId} variacaoId={escolhida} qtd={quantidade} estoque={estoque} />
      <Botao variante="secundario" tamanho="g" disabled>
        Comprar agora · Disponível no lançamento
      </Botao>
    </div>
  );
}
