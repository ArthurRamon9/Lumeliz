import { precoPix } from "./preco";

export type Taxas = {
  mpPixPct: number;
  mpCartaoPct: number;
  mlPct: number;
  mlEnvioCentavos: number;
  embalagemCentavos: number;
  impostoPct: number;
  descontoPixPct: number;
};

export type Canal = "site-pix" | "site-cartao" | "ml";

export function margem(precoCentavos: number, custoCentavos: number, taxas: Taxas, canal: Canal) {
  const recebido = canal === "site-pix" ? precoPix(precoCentavos, taxas.descontoPixPct) : precoCentavos;
  const pct = (p: number) => Math.round((recebido * p) / 100);
  const doCanal = {
    "site-pix": pct(taxas.mpPixPct),
    "site-cartao": pct(taxas.mpCartaoPct),
    ml: pct(taxas.mlPct) + taxas.mlEnvioCentavos,
  }[canal];

  const lucroCentavos =
    recebido - doCanal - pct(taxas.impostoPct) - taxas.embalagemCentavos - custoCentavos;
  const margemPct = recebido > 0 ? Math.round((lucroCentavos / recebido) * 1000) / 10 : 0;
  return { lucroCentavos, margemPct };
}
