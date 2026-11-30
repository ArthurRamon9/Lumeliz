import { describe, expect, it } from "vitest";
import {
  centavosParaTexto,
  diaSP,
  errosPorCampo,
  fimDoDiaSP,
  inicioDoDiaSP,
  produtoEsquema,
  reaisParaCentavos,
  type ProdutoEntrada,
} from "@/dominio/produto-esquema";

const base: ProdutoEntrada = {
  nome: "Anel Coração",
  categoriaId: "cat-aneis",
  custo: "20,00",
  preco: "79,90",
  variacoes: [{ nome: "Aro 16", estoque: 3 }],
};

const erros = (dados: unknown) => {
  const r = produtoEsquema.safeParse(dados);
  return r.success ? {} : errosPorCampo(r.error);
};

describe("reaisParaCentavos", () => {
  it("converte o jeito brasileiro de escrever", () => {
    expect(reaisParaCentavos("74,90")).toBe(7490);
    expect(reaisParaCentavos("1.299,00")).toBe(129900);
    expect(reaisParaCentavos("R$ 80")).toBe(8000);
    expect(reaisParaCentavos("74.9")).toBe(7490);
    expect(reaisParaCentavos("1.299")).toBe(129900);
  });

  it("recusa o que não é preço", () => {
    for (const t of ["abc", "", "-5", "1,2,3", "12,345"]) expect(reaisParaCentavos(t)).toBeNull();
  });

  it("volta para o texto", () => {
    expect(centavosParaTexto(129900)).toBe("1299,00");
  });
});

describe("dias de São Paulo", () => {
  it("começa e termina à meia-noite de São Paulo", () => {
    expect(inicioDoDiaSP("2026-12-01")).toBe("2026-12-01T03:00:00.000Z");
    expect(fimDoDiaSP("2026-12-01")).toBe("2026-12-02T02:59:59.999Z");
    expect(diaSP("2026-12-02T02:59:59.999Z")).toBe("2026-12-01");
  });
});

describe("produtoEsquema", () => {
  it("aceita o mínimo e converte para centavos", () => {
    const r = produtoEsquema.parse(base);
    expect(r).toMatchObject({ precoCentavos: 7990, custoCentavos: 2000, promoCentavos: null, ativo: true, embalagem: "P" });
  });

  it("recusa promoção que não é menor que o preço", () => {
    expect(erros({ ...base, promo: "79,90" }).promo).toBe("A promoção precisa ser menor que o preço.");
  });

  it("recusa fim antes do início", () => {
    const r = erros({ ...base, promo: "50", promoInicio: "2026-12-10", promoFim: "2026-12-09" });
    expect(r.promoFim).toBe("O fim da promoção precisa ser depois do início.");
  });

  it("aceita promoção de um dia só", () => {
    const r = produtoEsquema.parse({ ...base, promo: "50", promoInicio: "2026-12-10", promoFim: "2026-12-10" });
    expect(r.promoInicio! < r.promoFim!).toBe(true);
  });

  it("ignora datas quando não há preço promocional", () => {
    expect(produtoEsquema.parse({ ...base, promoInicio: "2026-12-10" }).promoInicio).toBeNull();
  });

  it("recusa produto sem variação", () => {
    expect(erros({ ...base, variacoes: [] }).variacoes).toBe("Cadastre pelo menos uma variação.");
  });

  it("recusa estoque negativo e código repetido", () => {
    expect(erros({ ...base, variacoes: [{ nome: "A", estoque: -1 }] })["variacoes.0.estoque"]).toBeTruthy();
    const repetido = [
      { nome: "A", sku: "X1", estoque: 1 },
      { nome: "B", sku: "x1", estoque: 1 },
    ];
    expect(erros({ ...base, variacoes: repetido })["variacoes.1.sku"]).toBe("Este código se repete.");
  });

  it("explica o preço inválido", () => {
    expect(erros({ ...base, preco: "abc" }).preco).toBe("Digite um valor como 74,90.");
    expect(erros({ ...base, preco: "0" }).preco).toBe("O preço precisa ser maior que zero.");
  });
});
