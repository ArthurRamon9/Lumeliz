"use client";

import { Search } from "lucide-react";
import Form from "next/form";
import { useEffect } from "react";
import { Botao } from "@/componentes/ui/botao";
import { abrirPainel, fecharPainel, PAINEL_BUSCA } from "./abrir-painel";
import { Painel } from "./painel";

/** Aperta "/" fora de um campo de texto para buscar. */
export function BuscaDialogo() {
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (e.key !== "/" || e.ctrlKey || e.metaKey || e.altKey) return;
      const alvo = e.target as HTMLElement;
      if (alvo.closest("input, textarea, select, [contenteditable]") || document.querySelector("dialog[open]")) return;
      e.preventDefault();
      abrirPainel(PAINEL_BUSCA, document.getElementById("botao-busca"));
    };
    document.addEventListener("keydown", tecla);
    // Sinal para os testes: a loja já responde a cliques e teclas.
    document.documentElement.dataset.lojaPronta = "";
    return () => document.removeEventListener("keydown", tecla);
  }, []);

  return (
    <Painel id={PAINEL_BUSCA} titulo="Buscar" posicao="topo">
      <Form
        action="/busca"
        role="search"
        className="flex gap-2"
        onSubmit={(e) => void fecharPainel(e.currentTarget.closest("dialog")!)}
      >
        <label className="relative min-w-0 flex-1">
          <span className="sr-only">O que você procura?</span>
          <Search aria-hidden strokeWidth={1.5} className="pointer-events-none absolute top-3 left-3 size-5 text-marrom" />
          <input
            autoFocus
            required
            type="search"
            name="q"
            maxLength={60}
            enterKeyHint="search"
            placeholder="Ex.: argola"
            className="h-12 w-full min-w-0 rounded-peca border border-linha bg-branco pr-3 pl-11 text-cafe placeholder:text-marrom focus:border-cafe"
          />
        </label>
        <Botao type="submit">Buscar</Botao>
      </Form>
    </Painel>
  );
}
