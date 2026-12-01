"use client";

import { useSyncExternalStore } from "react";
import { abrirPainel, fecharPainel, PAINEL_SACOLA } from "@/componentes/loja/abrir-painel";
import { adicionar, alterarQtd, lerItens, remover, type ItemSacola } from "./sacola";

const CHAVE = "lumeliz-sacola-v1";
const VAZIA: ItemSacola[] = [];

type Estado = { itens: ItemSacola[]; aberta: boolean };
const noServidor: Estado = { itens: VAZIA, aberta: false };
let estado: Estado | null = null;
const ouvintes = new Set<() => void>();

function ler(): ItemSacola[] {
  try {
    return lerItens(localStorage.getItem(CHAVE));
  } catch {
    return VAZIA; // armazenamento bloqueado: a sacola vale só nesta visita
  }
}

const atual = () => (estado ??= { itens: ler(), aberta: false });

function mudar(parte: Partial<Estado>) {
  estado = { ...atual(), ...parte };
  ouvintes.forEach((avisar) => avisar());
}

function guardar(itens: ItemSacola[]) {
  try {
    localStorage.setItem(CHAVE, JSON.stringify(itens));
  } catch {}
  mudar({ itens });
}

// Outra aba mudou a sacola.
const deOutraAba = (e: StorageEvent) => {
  if (e.key === CHAVE || e.key === null) mudar({ itens: ler() });
};

function assinar(avisar: () => void) {
  if (!ouvintes.size) window.addEventListener("storage", deOutraAba);
  ouvintes.add(avisar);
  return () => {
    ouvintes.delete(avisar);
    if (!ouvintes.size) window.removeEventListener("storage", deOutraAba);
  };
}

export const acoesSacola = {
  adicionar(novo: ItemSacola, estoque: number) {
    const r = adicionar(atual().itens, novo, estoque);
    guardar(r.itens);
    return r.limitado;
  },
  alterarQtd(variacaoId: string, qtd: number, estoque: number) {
    guardar(alterarQtd(atual().itens, variacaoId, qtd, estoque).itens);
  },
  remover(variacaoId: string) {
    guardar(remover(atual().itens, variacaoId));
  },
  abrir() {
    abrirPainel(PAINEL_SACOLA);
  },
  fechar() {
    const painel = document.getElementById(PAINEL_SACOLA) as HTMLDialogElement | null;
    if (painel?.open) void fecharPainel(painel);
  },
  /** Chamada pelo próprio painel quando abre ou fecha. */
  marcarAberta(aberta: boolean) {
    mudar({ aberta });
  },
};

export function useSacola() {
  const { itens, aberta } = useSyncExternalStore(assinar, atual, () => noServidor);
  return { ...acoesSacola, itens, aberta, quantidade: itens.reduce((soma, i) => soma + i.qtd, 0) };
}
