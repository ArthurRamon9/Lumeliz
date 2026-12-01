/** Regras da sacola. O preço nunca é guardado: é sempre lido do catálogo no servidor. */
export type ItemSacola = { produtoId: string; variacaoId: string; qtd: number };

export const MAXIMO_ITENS = 50;
export const MAXIMO_POR_ITEM = 99;

export function remover(itens: ItemSacola[], variacaoId: string) {
  return itens.filter((i) => i.variacaoId !== variacaoId);
}

export function alterarQtd(itens: ItemSacola[], variacaoId: string, qtd: number, estoque: number) {
  const teto = Math.min(estoque, MAXIMO_POR_ITEM);
  const nova = Math.min(qtd, teto);
  const limitado = qtd > teto;
  if (nova <= 0) return { itens: remover(itens, variacaoId), limitado };
  return { itens: itens.map((i) => (i.variacaoId === variacaoId ? { ...i, qtd: nova } : i)), limitado };
}

export function adicionar(itens: ItemSacola[], novo: ItemSacola, estoque: number) {
  const atual = itens.find((i) => i.variacaoId === novo.variacaoId);
  if (atual) return alterarQtd(itens, novo.variacaoId, atual.qtd + novo.qtd, estoque);
  const qtd = Math.min(novo.qtd, estoque, MAXIMO_POR_ITEM);
  if (qtd <= 0 || itens.length >= MAXIMO_ITENS) return { itens, limitado: true };
  return { itens: [...itens, { ...novo, qtd }], limitado: qtd < novo.qtd };
}

/** O que está guardado no aparelho pode estar velho ou adulterado: só passa o que faz sentido. */
export function lerItens(guardado: string | null): ItemSacola[] {
  let dados: unknown;
  try {
    dados = JSON.parse(guardado ?? "[]");
  } catch {
    return [];
  }
  if (!Array.isArray(dados)) return [];
  const vistos = new Set<string>();
  const itens: ItemSacola[] = [];
  for (const d of dados as Partial<ItemSacola>[]) {
    if (typeof d?.produtoId !== "string" || typeof d.variacaoId !== "string") continue;
    if (!Number.isInteger(d.qtd) || d.qtd! < 1 || vistos.has(d.variacaoId)) continue;
    vistos.add(d.variacaoId);
    itens.push({ produtoId: d.produtoId, variacaoId: d.variacaoId, qtd: Math.min(d.qtd!, MAXIMO_POR_ITEM) });
  }
  return itens.slice(0, MAXIMO_ITENS);
}

/** `null` quando a loja não oferece frete grátis. */
export function faltaParaFreteGratis(subtotalCentavos: number, limiteCentavos: number) {
  return limiteCentavos > 0 ? Math.max(0, limiteCentavos - subtotalCentavos) : null;
}
