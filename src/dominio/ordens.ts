/** Na fase 1 ainda não há vendas: "vendidos" ordena por destaque e aparece como "Mais amadas". */
export const ORDENS = [
  { valor: "novidades", rotulo: "Novidades" },
  { valor: "vendidos", rotulo: "Mais amadas" },
  { valor: "menor", rotulo: "Menor preço" },
  { valor: "maior", rotulo: "Maior preço" },
] as const;

export type Ordem = (typeof ORDENS)[number]["valor"];
