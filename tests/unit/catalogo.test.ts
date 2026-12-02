import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { fotos, produtos, variacoes } from "@/db/schema";
import { consultarCartoes, consultarConfig, consultarProduto, consultarVitrine, selecionar } from "@/servidor/catalogo";
import { bancoDeTeste } from "./banco-teste";

let db: Awaited<ReturnType<typeof bancoDeTeste>>["db"];
let fechar: () => Promise<void>;

beforeAll(async () => {
  ({ db, fechar } = await bancoDeTeste());
  const base = { categoriaId: "cat-brincos", custoCentavos: 1000, precoCentavos: 5000 };
  await db.insert(produtos).values([
    { ...base, id: "a", slug: "argola-perola", nome: "Argola Pérola", descricao: "Com zircônia.", criadoEm: "2026-11-01T00:00:00Z" },
    {
      ...base,
      id: "b",
      slug: "colar-ponto",
      nome: "Colar Ponto de Luz",
      categoriaId: "cat-colares",
      precoCentavos: 8000,
      promoCentavos: 3000,
      promoFim: "2026-12-10T00:00:00Z",
      destaque: true,
      criadoEm: "2026-11-02T00:00:00Z",
    },
    { ...base, id: "c", slug: "oculta", nome: "Peça oculta", ativo: false },
  ]);
  await db.insert(variacoes).values([
    { id: "va", produtoId: "a", nome: "Única", sku: "A", estoque: 0 },
    { id: "vb", produtoId: "b", nome: "Única", sku: "B", estoque: 2 },
  ]);
  await db.insert(fotos).values(
    [2, 0, 1].map((ordem) => ({ produtoId: "a", chave: `produtos/a/${ordem}.webp`, largura: 800, altura: 800, alt: "Argola", ordem })),
  );
});
afterAll(() => fechar());

describe("catálogo da loja", () => {
  it("lê a configuração pública", async () => {
    expect(await consultarConfig(db)).toEqual({
      descontoPixPct: 5,
      maxParcelasSemJuros: 3,
      parcelaMinimaCentavos: 3000,
      freteGratisAcimaCentavos: 29900,
      whatsapp: "5551995414246",
      cnpj: "70.416.987/0001-05",
      razaoSocial: "Lumeliz Comércio de Semijoias Ltda",
    });
  });

  it("lê os textos do início e o lançamento, sem prometer o que não foi confirmado", async () => {
    const v = await consultarVitrine(db);
    expect(v.heroTitulo).toBe("Brilho para usar do café da manhã ao jantar");
    expect(v.lancado).toBe(false);
    expect(JSON.stringify(v)).not.toMatch(/18k|garantia|hipoalerg/i);
  });

  it("não lista peça inativa nem expõe o custo", async () => {
    const cartoes = await consultarCartoes(db);
    expect(cartoes.map((c) => c.id).sort()).toEqual(["a", "b"]);
    expect(JSON.stringify(cartoes)).not.toMatch(/custo/i);
  });

  it("marca esgotado e leva as duas primeiras fotos", async () => {
    const a = (await consultarCartoes(db)).find((c) => c.id === "a")!;
    expect(a.esgotado).toBe(true);
    expect(a.fotos.map((f) => f.chave)).toEqual(["produtos/a/0.webp", "produtos/a/1.webp"]);
  });

  it("filtra por categoria, destaque e busca sem acento", async () => {
    const cartoes = await consultarCartoes(db);
    const agora = new Date("2026-12-01T00:00:00Z");
    const ids = (f: Parameters<typeof selecionar>[1]) => selecionar(cartoes, f, agora).map((c) => c.id);
    expect(ids({})).toEqual(["b", "a"]);
    expect(ids({ categoriaSlug: "brincos" })).toEqual(["a"]);
    expect(ids({ destaque: true })).toEqual(["b"]);
    expect(ids({ busca: "perola" })).toEqual(["a"]);
    expect(ids({ busca: "PÉROLA argola" })).toEqual(["a"]);
    expect(ids({ busca: "relógio" })).toEqual([]);
    // A busca também olha a descrição.
    expect(ids({ busca: "zircônia" })).toEqual(["a"]);
  });

  it("ordena pelo preço do momento: a promoção vencida não conta", async () => {
    const cartoes = await consultarCartoes(db);
    const ids = (quando: string) => selecionar(cartoes, { ordem: "menor" }, new Date(quando)).map((c) => c.id);
    expect(ids("2026-12-01T00:00:00Z")).toEqual(["b", "a"]);
    expect(ids("2026-12-11T00:00:00Z")).toEqual(["a", "b"]);
  });

  it("devolve a peça completa, ou null se inativa ou inexistente", async () => {
    const a = await consultarProduto(db, "argola-perola");
    expect(a?.fotos).toHaveLength(3);
    expect(a?.variacoes).toEqual([{ id: "va", nome: "Única", sku: "A", estoque: 0 }]);
    expect(a?.categoria).toEqual({ slug: "brincos", nome: "Brincos" });
    expect(JSON.stringify(a)).not.toMatch(/custo/i);
    expect(await consultarProduto(db, "oculta")).toBeNull();
    expect(await consultarProduto(db, "nao-existe")).toBeNull();
  });
});
