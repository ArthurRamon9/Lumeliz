export type PrecoProduto = {
  precoCentavos: number;
  promoCentavos?: number | null;
  promoInicio?: string | null;
  promoFim?: string | null;
};

/** As datas chegam em UTC; quem converte o dia de São Paulo para instante é o painel. */
export function precoVigente(p: PrecoProduto, agora: Date) {
  const { precoCentavos, promoCentavos, promoInicio, promoFim } = p;
  const vale =
    promoCentavos != null &&
    promoCentavos < precoCentavos &&
    (!promoInicio || agora >= new Date(promoInicio)) &&
    (!promoFim || agora <= new Date(promoFim));

  if (!vale) return { centavos: precoCentavos, antigoCentavos: null, descontoPct: null };
  return {
    centavos: promoCentavos,
    antigoCentavos: precoCentavos,
    descontoPct: Math.round((1 - promoCentavos / precoCentavos) * 100),
  };
}

export function precoPix(centavos: number, descontoPixPct: number) {
  return Math.round((centavos * (100 - descontoPixPct)) / 100);
}

export function parcelas(totalCentavos: number, maxSemJuros: number, parcelaMinimaCentavos: number) {
  let vezes = maxSemJuros;
  while (vezes > 1 && totalCentavos / vezes < parcelaMinimaCentavos) vezes--;
  return { vezes, valorCentavos: Math.round(totalCentavos / vezes) };
}

const REAIS = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
export const formatarReais = (centavos: number) => REAIS.format(centavos / 100);
