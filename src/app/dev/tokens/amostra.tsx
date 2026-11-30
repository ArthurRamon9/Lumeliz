"use client";

import { useState } from "react";
import { Botao } from "@/componentes/ui/botao";

export function Amostra() {
  const [carregando, setCarregando] = useState(false);
  return (
    <main className="mx-auto flex max-w-3xl flex-col items-start gap-4 p-6">
      <h1>Tokens da Lumeliz</h1>
      <Botao>Adicionar à sacola</Botao>
      <Botao
        data-testid="botao-carregar"
        carregando={carregando}
        textoCarregando="Adicionando…"
        onClick={() => setCarregando(true)}
      >
        Adicionar e continuar vendo
      </Botao>
      <Botao variante="secundario" tamanho="g">Comprar agora</Botao>
      <Botao variante="discreto">Ver medidas</Botao>
      <Botao variante="whatsapp">Tirar dúvida no WhatsApp</Botao>
    </main>
  );
}
