import { describe, expect, test } from "vitest";
import { parcelas, precoPix, precoVigente } from "@/dominio/preco";

const agora = new Date("2026-11-30T03:00:00Z"); // meia-noite em São Paulo
const normal = { centavos: 8990, antigoCentavos: null, descontoPct: null };
const peca = { precoCentavos: 8990, promoCentavos: 7490 };

describe("precoVigente", () => {
  test("aplica a promoção sem datas", () => {
    expect(precoVigente(peca, agora)).toEqual({ centavos: 7490, antigoCentavos: 8990, descontoPct: 17 });
  });
  test("ignora promoção vencida na virada do dia em São Paulo", () => {
    expect(precoVigente({ ...peca, promoFim: "2026-11-30T02:59:59Z" }, agora)).toEqual(normal);
  });
  test("vale até o último instante", () => {
    expect(precoVigente({ ...peca, promoFim: agora.toISOString() }, agora).centavos).toBe(7490);
  });
  test("ignora promoção que ainda não começou", () => {
    expect(precoVigente({ ...peca, promoInicio: "2026-12-01T03:00:00Z" }, agora)).toEqual(normal);
  });
  test("ignora promoção que não é menor que o preço", () => {
    expect(precoVigente({ ...peca, promoCentavos: 8990 }, agora)).toEqual(normal);
  });
});

test("precoPix arredonda ao centavo", () => {
  expect(precoPix(6999, 5)).toBe(6649);
});

test.each([
  [10990, 3, 3663],
  [6999, 2, 3500],
  [2500, 1, 2500],
])("parcelas de %i: %ix de %i", (total, vezes, valorCentavos) => {
  expect(parcelas(total, 3, 3000)).toEqual({ vezes, valorCentavos });
});
