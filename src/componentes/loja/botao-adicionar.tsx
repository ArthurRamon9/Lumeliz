"use client";

import { useEffect, useRef, useState } from "react";
import { Botao } from "@/componentes/ui/botao";
import { useSacola } from "@/sacola/use-sacola";
import { fecharPainel } from "./abrir-painel";

type Props = { produtoId: string; variacaoId: string; qtd: number; estoque: number };

/** "Adicionar à sacola" → "Adicionando…" → "Adicionado ✓" por 1,5s, e a sacola abre. */
export function BotaoAdicionar({ produtoId, variacaoId, qtd, estoque }: Props) {
  const sacola = useSacola();
  const [estado, setEstado] = useState<"livre" | "adicionando" | "adicionado">("livre");
  const [aviso, setAviso] = useState("");
  const relogios = useRef<number[]>([]);
  useEffect(() => () => relogios.current.forEach(clearTimeout), []);

  async function clicar(botao: HTMLButtonElement) {
    setEstado("adicionando");
    const limitado = sacola.adicionar({ produtoId, variacaoId, qtd }, estoque);
    setAviso(limitado ? "A sacola já tem todo o estoque desta opção." : "");
    // Se o botão está num painel (compra rápida), ele fecha antes de a sacola abrir.
    const painel = botao.closest("dialog");
    relogios.current.push(
      window.setTimeout(async () => {
        setEstado("adicionado");
        if (painel?.open) await fecharPainel(painel);
        botao.focus();
        sacola.abrir();
        relogios.current.push(window.setTimeout(() => setEstado("livre"), 1500));
      }, 250),
    );
  }

  return (
    <div className="grid gap-1">
      <Botao tamanho="g" aria-disabled={estado !== "livre"} onClick={(e) => estado === "livre" && void clicar(e.currentTarget)}>
        {estado === "livre" ? "Adicionar à sacola" : estado === "adicionando" ? "Adicionando…" : "Adicionado ✓"}
      </Botao>
      <p role="status" className="text-sm text-alerta empty:hidden">
        {aviso}
      </p>
    </div>
  );
}
