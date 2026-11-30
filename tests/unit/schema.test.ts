import { readdirSync, readFileSync } from "node:fs";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/d1";
import { afterAll, beforeAll, expect, test } from "vitest";
import { getPlatformProxy } from "wrangler";
import { categorias, config, produtos, variacoes } from "@/db/schema";

const pasta = "src/db/migrations";
let proxy: Awaited<ReturnType<typeof getPlatformProxy<{ DB: D1Database }>>>;
let db: ReturnType<typeof drizzle>;

beforeAll(async () => {
  proxy = await getPlatformProxy<{ DB: D1Database }>({ persist: false });
  db = drizzle(proxy.env.DB);
  for (const arquivo of readdirSync(pasta).filter((f) => f.endsWith(".sql")).sort()) {
    for (const comando of readFileSync(`${pasta}/${arquivo}`, "utf8").split("--> statement-breakpoint")) {
      if (comando.trim()) await proxy.env.DB.prepare(comando).run();
    }
  }
});

afterAll(() => proxy?.dispose());

const peca = {
  id: "p1",
  slug: "anel-coracao",
  nome: "Anel Coração",
  categoriaId: "cat-aneis",
  custoCentavos: 2000,
  precoCentavos: 7990,
};

test("o seed cria as categorias e a configuração", async () => {
  const nomes = (await db.select().from(categorias).orderBy(categorias.ordem)).map((c) => c.nome);
  expect(nomes).toEqual(["Brincos", "Colares", "Anéis", "Pulseiras"]);
  const [pix] = await db.select().from(config).where(eq(config.chave, "descontoPixPct"));
  expect(pix.valor).toBe(5);
  const [taxas] = await db.select().from(config).where(eq(config.chave, "taxas"));
  expect(taxas.valor).toMatchObject({ mpCartaoPct: 4.98, embalagemCentavos: 300 });
});

test("grava um produto com variação e lê de volta", async () => {
  await db.insert(produtos).values(peca);
  await db.insert(variacoes).values({ id: "v1", produtoId: "p1", nome: "Aro 16", sku: "LZ-1", estoque: 3 });
  const [lido] = await db
    .select()
    .from(produtos)
    .innerJoin(variacoes, eq(variacoes.produtoId, produtos.id));
  expect(lido.produtos).toMatchObject({ slug: "anel-coracao", ativo: true, destaque: false, embalagem: "P" });
  expect(lido.produtos.criadoEm).toMatch(/^\d{4}-\d{2}-\d{2}T.*Z$/);
  expect(lido.variacoes.estoque).toBe(3);
});

test("recusa slug repetido", async () => {
  await expect(db.insert(produtos).values({ ...peca, id: "p2" })).rejects.toThrow();
});

test("recusa estoque negativo", async () => {
  await expect(
    db.insert(variacoes).values({ id: "v2", produtoId: "p1", nome: "Aro 18", sku: "LZ-2", estoque: -1 }),
  ).rejects.toThrow();
});
