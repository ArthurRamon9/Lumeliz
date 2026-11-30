import { expect, test } from "vitest";
import { margem, type Taxas } from "@/dominio/margem";

const taxas: Taxas = {
  mpPixPct: 0.99, mpCartaoPct: 4.98, mlPct: 13, mlEnvioCentavos: 650,
  embalagemCentavos: 300, impostoPct: 4, descontoPixPct: 5,
};

test("margem no Mercado Livre", () => {
  expect(margem(6999, 1000, taxas, "ml")).toEqual({ lucroCentavos: 3859, margemPct: 55.1 });
});

test("margem no site com Pix usa o preço com desconto", () => {
  expect(margem(6999, 1000, taxas, "site-pix").lucroCentavos).toBe(5017);
});

test("margem no site com cartão", () => {
  // 6999 - 349 (4,98%) - 280 (4%) - 300 - 1000
  expect(margem(6999, 1000, taxas, "site-cartao")).toEqual({ lucroCentavos: 5070, margemPct: 72.4 });
});
