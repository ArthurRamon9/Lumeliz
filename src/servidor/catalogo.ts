import { and, asc, eq } from "drizzle-orm";
import { unstable_cache } from "next/cache";
import { z } from "zod";
import { getDbAsync, type Db } from "@/db/client";
import { categorias, config, fotos, produtos, variacoes } from "@/db/schema";
import type { Ordem } from "@/dominio/ordens";
import { precoVigente } from "@/dominio/preco";
import { slugify } from "@/dominio/slug";

/**
 * Leituras da loja. Nunca selecionam o custo.
 * O cache guarda os campos crus de preço: a promoção vence por data, então o preço do momento
 * é calculado depois (`precoVigente`), fora do cache.
 */

const inteiro = (padrao: number) => z.number().int().nonnegative().catch(padrao);
const configEsquema = z.object({
  descontoPixPct: inteiro(0),
  maxParcelasSemJuros: inteiro(1),
  parcelaMinimaCentavos: inteiro(0),
  freteGratisAcimaCentavos: inteiro(0),
  whatsapp: z.string().regex(/^\d{10,15}$/).catch("5551995414246"),
  cnpj: z.string().min(1).nullable().catch(null),
  razaoSocial: z.string().min(1).nullable().catch(null),
});
export type ConfigPublica = z.infer<typeof configEsquema>;

export async function consultarConfig(db: Db): Promise<ConfigPublica> {
  const linhas = await db.select().from(config);
  // O esquema descarta as chaves que não são públicas (ex.: taxas).
  return configEsquema.parse(Object.fromEntries(linhas.map((l) => [l.chave, l.valor])));
}

const texto = (padrao: string) => z.string().min(1).catch(padrao);
// Só o que é verdade hoje: banho e garantia entram quando o fornecedor confirmar.
const vitrineEsquema = z.object({
  heroOlho: texto("Coleção de lançamento"),
  heroTitulo: texto("Brilho para usar do café da manhã ao jantar"),
  heroTexto: texto("Semijoias escolhidas peça por peça pela Lumeliz, para acompanhar o seu dia."),
  editorialOlho: texto("Guia de estilo"),
  editorialTitulo: texto("Camadas que conversam entre si"),
  editorialTexto: texto("Misture correntes de comprimentos diferentes. Comece com um ponto de luz e vá subindo."),
});

/** Textos do início e a chave de lançamento (libera a loja para os buscadores). */
export async function consultarVitrine(db: Db) {
  const linhas = await db.select().from(config);
  const valores = new Map(linhas.map((l) => [l.chave, l.valor]));
  const textos = vitrineEsquema.parse(typeof valores.get("vitrine") === "object" ? (valores.get("vitrine") ?? {}) : {});
  return { ...textos, lancado: valores.get("lancado") === true };
}

export function consultarCategorias(db: Db) {
  return db.select().from(categorias).orderBy(asc(categorias.ordem), asc(categorias.nome));
}
export type Categoria = Awaited<ReturnType<typeof consultarCategorias>>[number];

const camposCartao = {
  id: produtos.id,
  slug: produtos.slug,
  nome: produtos.nome,
  categoriaSlug: categorias.slug,
  precoCentavos: produtos.precoCentavos,
  promoCentavos: produtos.promoCentavos,
  promoInicio: produtos.promoInicio,
  promoFim: produtos.promoFim,
  novo: produtos.novo,
  destaque: produtos.destaque,
  ordemDestaque: produtos.ordemDestaque,
  criadoEm: produtos.criadoEm,
};
const camposFoto = { produtoId: fotos.produtoId, chave: fotos.chave, alt: fotos.alt, largura: fotos.largura, altura: fotos.altura };

export async function consultarCartoes(db: Db) {
  const [linhas, estoques, imagens] = await Promise.all([
    db
      .select({ ...camposCartao, descricao: produtos.descricao })
      .from(produtos)
      .innerJoin(categorias, eq(produtos.categoriaId, categorias.id))
      .where(eq(produtos.ativo, true)),
    db
      .select({ id: variacoes.id, produtoId: variacoes.produtoId, nome: variacoes.nome, estoque: variacoes.estoque })
      .from(variacoes)
      .orderBy(asc(variacoes.ordem)),
    db.select(camposFoto).from(fotos).orderBy(asc(fotos.ordem)),
  ]);
  const estoque = new Map<string, number>();
  for (const v of estoques) estoque.set(v.produtoId, (estoque.get(v.produtoId) ?? 0) + v.estoque);
  const porProduto = Map.groupBy(imagens, (f) => f.produtoId);
  const opcoes = Map.groupBy(estoques, (v) => v.produtoId);
  return linhas.map(({ descricao, ...p }) => ({
    ...p,
    // Nome e descrição sem acento, para a busca.
    textoBusca: slugify(`${p.nome} ${descricao}`),
    opcoes: (opcoes.get(p.id) ?? []).map(({ id, nome, estoque }) => ({ id, nome, estoque })),
    estoque: estoque.get(p.id) ?? 0,
    esgotado: !estoque.get(p.id),
    fotos: (porProduto.get(p.id) ?? []).slice(0, 2).map(({ chave, alt, largura, altura }) => ({ chave, alt, largura, altura })),
  }));
}
export type ProdutoCard = Awaited<ReturnType<typeof consultarCartoes>>[number];

export type FiltroCatalogo = {
  categoriaSlug?: string;
  destaque?: boolean;
  busca?: string;
  ordem?: Ordem;
};

export function selecionar(cartoes: ProdutoCard[], filtro: FiltroCatalogo, agora = new Date()): ProdutoCard[] {
  const palavras = slugify(filtro.busca ?? "").split("-").filter(Boolean);
  // Busca só com símbolos não acha nada, em vez de listar tudo.
  if (filtro.busca?.trim() && !palavras.length) return [];
  const escolhidos = cartoes.filter(
    (c) =>
      (!filtro.categoriaSlug || c.categoriaSlug === filtro.categoriaSlug) &&
      (!filtro.destaque || c.destaque) &&
      palavras.every((p) => c.textoBusca.includes(p) || c.slug.includes(p)),
  );
  const recentes = (a: ProdutoCard, b: ProdutoCard) => b.criadoEm.localeCompare(a.criadoEm);
  const preco = (c: ProdutoCard) => precoVigente(c, agora).centavos;
  const posicao = (c: ProdutoCard) => c.ordemDestaque ?? Number.MAX_SAFE_INTEGER;
  const ordens = {
    novidades: recentes,
    menor: (a: ProdutoCard, b: ProdutoCard) => preco(a) - preco(b) || recentes(a, b),
    maior: (a: ProdutoCard, b: ProdutoCard) => preco(b) - preco(a) || recentes(a, b),
    vendidos: (a: ProdutoCard, b: ProdutoCard) =>
      Number(b.destaque) - Number(a.destaque) || posicao(a) - posicao(b) || recentes(a, b),
  };
  return escolhidos.sort(ordens[filtro.ordem ?? "novidades"]);
}

export async function consultarProduto(db: Db, slug: string) {
  const [produto] = await db
    .select({
      ...camposCartao,
      categoriaNome: categorias.nome,
      descricao: produtos.descricao,
      materialBanho: produtos.materialBanho,
      medidas: produtos.medidas,
      garantia: produtos.garantia,
      seoTitulo: produtos.seoTitulo,
      seoDescricao: produtos.seoDescricao,
    })
    .from(produtos)
    .innerJoin(categorias, eq(produtos.categoriaId, categorias.id))
    .where(and(eq(produtos.slug, slug), eq(produtos.ativo, true)));
  if (!produto) return null;
  const [opcoes, imagens] = await Promise.all([
    db
      .select({ id: variacoes.id, nome: variacoes.nome, sku: variacoes.sku, estoque: variacoes.estoque })
      .from(variacoes)
      .where(eq(variacoes.produtoId, produto.id))
      .orderBy(asc(variacoes.ordem)),
    db.select(camposFoto).from(fotos).where(eq(fotos.produtoId, produto.id)).orderBy(asc(fotos.ordem)),
  ]);
  const { categoriaNome, categoriaSlug, ...resto } = produto;
  const estoque = opcoes.reduce((soma, v) => soma + v.estoque, 0);
  return {
    ...resto,
    categoria: { slug: categoriaSlug, nome: categoriaNome },
    estoque,
    esgotado: estoque === 0,
    variacoes: opcoes,
    fotos: imagens.map(({ chave, alt, largura, altura }) => ({ chave, alt, largura, altura })),
  };
}
export type ProdutoCompleto = NonNullable<Awaited<ReturnType<typeof consultarProduto>>>;

// O painel renova a etiqueta "catalogo" a cada alteração; a hora cobre mudanças feitas direto no banco.
const cache = { tags: ["catalogo"], revalidate: 3600 };

/**
 * No `next build` as páginas saem vazias: o banco do build é o local, e o dado dele não pode ir ao ar.
 * O deploy termina invalidando a etiqueta "catalogo" (scripts/invalidar-catalogo.ts),
 * e a primeira visita monta a página com o banco de verdade.
 */
const db = async () => (process.env.NEXT_PHASE === "phase-production-build" ? null : getDbAsync());

export const obterConfigPublica = unstable_cache(
  async () => {
    const d = await db();
    return d ? consultarConfig(d) : configEsquema.parse({});
  },
  ["config-publica"],
  cache,
);
export const listarCategorias = unstable_cache(
  async (): Promise<Categoria[]> => {
    const d = await db();
    return d ? consultarCategorias(d) : [];
  },
  ["categorias"],
  cache,
);
const todosCartoes = unstable_cache(
  async (): Promise<ProdutoCard[]> => {
    const d = await db();
    return d ? consultarCartoes(d) : [];
  },
  ["cartoes"],
  cache,
);

/** Filtra em memória o catálogo em cache: a busca do visitante não cria entradas novas no cache. */
export async function listarProdutos(filtro: FiltroCatalogo = {}) {
  return selecionar(await todosCartoes(), filtro);
}

export const obterVitrine = unstable_cache(
  async () => {
    const d = await db();
    return d ? consultarVitrine(d) : { ...vitrineEsquema.parse({}), lancado: false };
  },
  ["vitrine"],
  cache,
);

export async function obterProduto(slug: string) {
  // Endereço inventado não cria entrada no cache.
  if (!(await todosCartoes()).some((c) => c.slug === slug)) return null;
  return unstable_cache(async () => consultarProduto(await getDbAsync(), slug), ["produto", slug], {
    ...cache,
    tags: [...cache.tags, `produto:${slug}`],
  })();
}
