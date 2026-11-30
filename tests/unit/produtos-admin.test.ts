import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { atividades, produtos, variacoes } from "@/db/schema";
import type { ProdutoEntrada } from "@/dominio/produto-esquema";
import { acaoEmLote, alternarCampo, listarProdutosAdmin, salvarProduto } from "@/servidor/produtos-admin";
import { bancoDeTeste } from "./banco-teste";

let banco: Awaited<ReturnType<typeof bancoDeTeste>>;
beforeAll(async () => {
  banco = await bancoDeTeste();
});
afterAll(() => banco.fechar());

const base: ProdutoEntrada = {
  nome: "Anel Coração",
  categoriaId: "cat-aneis",
  custo: "20,00",
  preco: "79,90",
  variacoes: [{ nome: "Aro 16", estoque: 3 }],
};

async function criar(extra: Partial<ProdutoEntrada> = {}) {
  const r = await salvarProduto(banco.db, { ...base, ...extra }, "u1");
  if (!r.ok) throw new Error(r.erro);
  return r;
}
const ler = async (id: string) => (await banco.db.select().from(produtos).where(eq(produtos.id, id)))[0];

describe("salvarProduto", () => {
  it("cria com slug único, código de variação e registro de atividade", async () => {
    const a = await criar();
    const b = await criar();
    expect((await ler(a.id)).slug).toBe("anel-coracao");
    expect((await ler(b.id)).slug).toBe("anel-coracao-2");
    expect(a.variacoes[0].sku).toMatch(/^LZ-/);
    const registro = await banco.db.select().from(atividades).where(eq(atividades.alvo, a.id));
    expect(registro[0].acao).toBe("produto_criado");
  });

  it("edita preço e variações, mantém o slug e registra antes e depois", async () => {
    const a = await criar({ nome: "Colar Lua" });
    const r = await salvarProduto(
      banco.db,
      {
        ...base,
        nome: "Colar Lua Cheia",
        preco: "99,90",
        id: a.id,
        atualizadoEmCarregado: a.atualizadoEm,
        variacoes: [
          { id: a.variacoes[0].id, nome: "45 cm", sku: a.variacoes[0].sku, estoque: 1 },
          { nome: "60 cm", estoque: 2 },
        ],
      },
      "u1",
    );
    expect(r.ok).toBe(true);
    expect((await ler(a.id)).slug).toBe("colar-lua");
    const vs = await banco.db.select().from(variacoes).where(eq(variacoes.produtoId, a.id));
    expect(vs.map((v) => [v.nome, v.estoque])).toEqual([
      ["45 cm", 1],
      ["60 cm", 2],
    ]);
    const edicao = (await banco.db.select().from(atividades).where(eq(atividades.alvo, a.id))).find((x) => x.acao === "produto_editado");
    expect(edicao?.detalhes).toMatchObject({ antes: { preco: 7990, estoque: 3 }, depois: { preco: 9990, estoque: 3 } });
  });

  it("recusa salvar por cima de uma versão mais nova", async () => {
    const a = await criar({ nome: "Pulseira Fio" });
    const editar = (preco: string) =>
      salvarProduto(banco.db, { ...base, preco, id: a.id, atualizadoEmCarregado: a.atualizadoEm }, "u1");
    expect((await editar("10,00")).ok).toBe(true);
    const segunda = await editar("20,00");
    expect(segunda).toEqual({
      ok: false,
      erro: "Esta peça foi alterada por outra pessoa. Recarregue para ver a versão atual.",
    });
    expect((await ler(a.id)).precoCentavos).toBe(1000);
  });

  it("recusa código de variação já usado em outra peça", async () => {
    await criar({ nome: "Brinco A", variacoes: [{ nome: "Único", sku: "REP-1", estoque: 1 }] });
    const r = await salvarProduto(banco.db, { ...base, variacoes: [{ nome: "Único", sku: "rep-1", estoque: 1 }] }, "u1");
    expect(r).toMatchObject({ ok: false, campos: { "variacoes.0.sku": "Este código já é usado em outra peça." } });
  });

  it("devolve os erros por campo", async () => {
    const r = await salvarProduto(banco.db, { ...base, preco: "x" }, "u1");
    expect(r).toMatchObject({ ok: false, campos: { preco: "Digite um valor como 74,90." } });
  });
});

describe("lista e ações", () => {
  it("filtra por busca sem acento, categoria e situação", async () => {
    const a = await criar({ nome: "Argola Pérola", categoriaId: "cat-brincos", variacoes: [{ nome: "Único", estoque: 0 }] });
    const porBusca = await listarProdutosAdmin(banco.db, { busca: "perola" });
    expect(porBusca.map((p) => p.id)).toEqual([a.id]);
    expect(porBusca[0]).toMatchObject({ categoria: "Brincos", estoque: 0 });
    const esgotados = await listarProdutosAdmin(banco.db, { status: "esgotados", categoriaId: "cat-brincos" });
    expect(esgotados.map((p) => p.id)).toContain(a.id);
  });

  it("alterna ativo e destaque e muda a versão da peça", async () => {
    const a = await criar({ nome: "Gargantilha" });
    await new Promise((r) => setTimeout(r, 5));
    await alternarCampo(banco.db, a.id, "ativo", false, "u1");
    const p = await ler(a.id);
    expect(p.ativo).toBe(false);
    expect(p.atualizadoEm).not.toBe(a.atualizadoEm);
  });

  it("aplica desconto em lote sem datas", async () => {
    const a = await criar({ nome: "Lote 1", preco: "79,90" });
    const b = await criar({ nome: "Lote 2", preco: "10,00" });
    await acaoEmLote(banco.db, [a.id, b.id], { descontoPct: 15 }, "u1");
    expect(await ler(a.id)).toMatchObject({ promoCentavos: 6792, promoInicio: null, promoFim: null });
    expect((await ler(b.id)).promoCentavos).toBe(850);
    await acaoEmLote(banco.db, [a.id, b.id], "desativar", "u1");
    expect((await ler(b.id)).ativo).toBe(false);
  });
});
