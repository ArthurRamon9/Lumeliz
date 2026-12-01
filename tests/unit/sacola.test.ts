import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { produtos, variacoes } from "@/db/schema";
import { adicionar, alterarQtd, faltaParaFreteGratis, lerItens, remover } from "@/sacola/sacola";
import { consultarResumo, pedidoDeResumo } from "@/servidor/sacola-resumo";
import { bancoDeTeste } from "./banco-teste";

const item = (variacaoId: string, qtd: number) => ({ produtoId: "p", variacaoId, qtd });

describe("regras da sacola", () => {
  it("soma as quantidades do mesmo item", () => {
    const r = adicionar([item("a", 1)], item("a", 2), 10);
    expect(r).toEqual({ itens: [item("a", 3)], limitado: false });
  });

  it("limita ao estoque e avisa", () => {
    expect(adicionar([item("a", 2)], item("a", 5), 3)).toEqual({ itens: [item("a", 3)], limitado: true });
    expect(alterarQtd([item("a", 1)], "a", 9, 4)).toEqual({ itens: [item("a", 4)], limitado: true });
    expect(adicionar([], item("a", 1), 0)).toEqual({ itens: [], limitado: true });
  });

  it("quantidade zero remove", () => {
    expect(alterarQtd([item("a", 1), item("b", 1)], "a", 0, 4).itens).toEqual([item("b", 1)]);
    expect(remover([item("a", 1)], "a")).toEqual([]);
  });

  it("ignora o que estiver estragado no aparelho", () => {
    expect(lerItens(null)).toEqual([]);
    expect(lerItens("{oi")).toEqual([]);
    expect(lerItens('{"a":1}')).toEqual([]);
    const bom = item("a", 2);
    expect(lerItens(JSON.stringify([bom, null, { variacaoId: "b" }, item("c", -1), item("d", 1.5), { ...item("a", 9) }]))).toEqual([bom]);
  });

  it("calcula quanto falta para o frete grátis", () => {
    expect(faltaParaFreteGratis(15480, 29900)).toBe(14420);
    expect(faltaParaFreteGratis(30000, 29900)).toBe(0);
    expect(faltaParaFreteGratis(100, 0)).toBeNull();
  });
});

describe("resumo da sacola no servidor", () => {
  let db: Awaited<ReturnType<typeof bancoDeTeste>>["db"];
  let fechar: () => Promise<void>;
  beforeAll(async () => {
    ({ db, fechar } = await bancoDeTeste());
    const base = { categoriaId: "cat-brincos", custoCentavos: 1000, precoCentavos: 8000 };
    await db.insert(produtos).values([
      { ...base, id: "a", slug: "a", nome: "Argola", promoCentavos: 5990, promoFim: "2026-12-10T00:00:00Z" },
      { ...base, id: "b", slug: "b", nome: "Brinco", ativo: false },
    ]);
    await db.insert(variacoes).values([
      { id: "va", produtoId: "a", nome: "Dourado", sku: "A", estoque: 2 },
      { id: "vz", produtoId: "a", nome: "Prata", sku: "Z", estoque: 0 },
      { id: "vb", produtoId: "b", nome: "Única", sku: "B", estoque: 5 },
    ]);
  });
  afterAll(() => fechar());

  const itens = [
    { produtoId: "a", variacaoId: "va", qtd: 5 },
    { produtoId: "a", variacaoId: "vz", qtd: 1 },
    { produtoId: "b", variacaoId: "vb", qtd: 1 },
    { produtoId: "a", variacaoId: "sumiu", qtd: 1 },
  ];

  it("recalcula preço e estoque, e marca o que não dá para comprar", async () => {
    const r = await consultarResumo(db, itens, new Date("2026-12-01T00:00:00Z"));
    expect(r.linhas.map((l) => [l.variacaoId, l.situacao, l.qtd, l.subtotalCentavos])).toEqual([
      ["va", "ajustado", 2, 11980],
      ["vz", "esgotado", 0, 0],
      ["vb", "esgotado", 0, 0],
      ["sumiu", "esgotado", 0, 0],
    ]);
    expect(r.subtotalCentavos).toBe(11980);
    expect(r.linhas[0]).toMatchObject({ nome: "Argola", variacao: "Dourado", centavos: 5990, estoque: 2, slug: "a" });
    expect(r.linhas[3].nome).toBeNull();
    expect(JSON.stringify(r)).not.toMatch(/custo/i);
  });

  it("usa o preço normal depois que a promoção vence", async () => {
    const r = await consultarResumo(db, [itens[0]], new Date("2026-12-11T00:00:00Z"));
    expect(r.subtotalCentavos).toBe(16000);
  });

  it("recusa pedido fora do formato", () => {
    expect(pedidoDeResumo.safeParse({ itens }).success).toBe(true);
    expect(pedidoDeResumo.safeParse({ itens: [{ produtoId: "a", variacaoId: "va", qtd: 0 }] }).success).toBe(false);
    expect(pedidoDeResumo.safeParse({ itens: Array(51).fill(itens[0]) }).success).toBe(false);
    expect(pedidoDeResumo.safeParse({}).success).toBe(false);
  });
});
