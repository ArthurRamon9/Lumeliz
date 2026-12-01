/** Na fase 1 ainda não há vendas: "vendidos" ordena por destaque e aparece como "Mais amadas". */
export const ORDENS = [
  { valor: "novidades", rotulo: "Novidades" },
  { valor: "vendidos", rotulo: "Mais amadas" },
  { valor: "menor", rotulo: "Menor preço" },
  { valor: "maior", rotulo: "Maior preço" },
] as const;

export type Ordem = (typeof ORDENS)[number]["valor"];

/**
 * A ordem vai no caminho (`/c/brincos/menor`), não na query: assim cada ordem vira uma página
 * pronta em cache. "Novidades" é a ordem padrão e fica sem segmento.
 */
export function ordemDoCaminho(segmentos: string[] | undefined): Ordem | null {
  if (!segmentos?.length) return "novidades";
  const [valor, ...resto] = segmentos;
  if (resto.length || valor === "novidades") return null;
  return ORDENS.find((o) => o.valor === valor)?.valor ?? null;
}

export const caminhoComOrdem = (base: string, ordem: Ordem) => (ordem === "novidades" ? base : `${base}/${ordem}`);
