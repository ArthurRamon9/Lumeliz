import { and, asc, desc, eq, inArray, ne, or, sql, type SQL } from "drizzle-orm";
import type { Db } from "@/db/client";
import { categorias, produtos, variacoes } from "@/db/schema";
import { errosPorCampo, produtoEsquema, type ProdutoEntrada } from "@/dominio/produto-esquema";
import { precoVigente } from "@/dominio/preco";
import { slugify, slugUnico } from "@/dominio/slug";
import { registrarAtividade } from "./atividades";

export const CONFLITO = "Esta peça foi alterada por outra pessoa. Recarregue para ver a versão atual.";

export type FiltroProdutos = { busca?: string; categoriaId?: string; status?: "ativos" | "inativos" | "esgotados" };

export type ProdutoLinha = {
  id: string;
  slug: string;
  nome: string;
  categoria: string;
  precoCentavos: number;
  precoAntigoCentavos: number | null;
  estoque: number;
  ativo: boolean;
  destaque: boolean;
  foto: string | null;
};

export type VariacaoSalva = { id: string; nome: string; sku: string; estoque: number };

export type ResultadoSalvar =
  | { ok: true; id: string; slug: string; atualizadoEm: string; variacoes: VariacaoSalva[] }
  | { ok: false; erro: string; campos?: Record<string, string> };

const estoqueTotal = sql<number>`(select coalesce(sum(v.estoque), 0) from variacoes v where v.produto_id = produtos.id)`;
const capa = sql<string | null>`(select f.chave from fotos f where f.produto_id = produtos.id order by f.ordem limit 1)`;

export async function listarProdutosAdmin(db: Db, filtro: FiltroProdutos, agora = new Date()): Promise<ProdutoLinha[]> {
  const condicoes: (SQL | undefined)[] = [];
  const busca = filtro.busca?.trim();
  if (busca) {
    // O slug não tem acento: "perola" acha "Pérola".
    const semAcento = slugify(busca);
    condicoes.push(
      or(
        sql`instr(lower(${produtos.nome}), ${busca.toLowerCase()}) > 0`,
        sql`instr(lower(coalesce(${produtos.codigoFornecedor}, '')), ${busca.toLowerCase()}) > 0`,
        semAcento ? sql`instr(${produtos.slug}, ${semAcento}) > 0` : undefined,
      ),
    );
  }
  if (filtro.categoriaId) condicoes.push(eq(produtos.categoriaId, filtro.categoriaId));
  if (filtro.status === "ativos") condicoes.push(eq(produtos.ativo, true));
  if (filtro.status === "inativos") condicoes.push(eq(produtos.ativo, false));
  if (filtro.status === "esgotados") condicoes.push(sql`${estoqueTotal} = 0`);

  const linhas = await db
    .select({
      id: produtos.id,
      slug: produtos.slug,
      nome: produtos.nome,
      categoria: categorias.nome,
      precoCentavos: produtos.precoCentavos,
      promoCentavos: produtos.promoCentavos,
      promoInicio: produtos.promoInicio,
      promoFim: produtos.promoFim,
      estoque: estoqueTotal,
      ativo: produtos.ativo,
      destaque: produtos.destaque,
      foto: capa,
    })
    .from(produtos)
    .innerJoin(categorias, eq(categorias.id, produtos.categoriaId))
    .where(and(...condicoes))
    .orderBy(desc(produtos.criadoEm), asc(produtos.nome));

  return linhas.map(({ promoCentavos, promoInicio, promoFim, precoCentavos, ...linha }) => {
    const vigente = precoVigente({ precoCentavos, promoCentavos, promoInicio, promoFim }, agora);
    return { ...linha, precoCentavos: vigente.centavos, precoAntigoCentavos: vigente.antigoCentavos };
  });
}

export function variacoesDoProduto(db: Db, produtoId: string): Promise<VariacaoSalva[]> {
  return db
    .select({ id: variacoes.id, nome: variacoes.nome, sku: variacoes.sku, estoque: variacoes.estoque })
    .from(variacoes)
    .where(eq(variacoes.produtoId, produtoId))
    .orderBy(asc(variacoes.ordem));
}

const novoSku = () => `LZ-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;

export async function salvarProduto(db: Db, entrada: ProdutoEntrada, usuarioId: string): Promise<ResultadoSalvar> {
  const lido = produtoEsquema.safeParse(entrada);
  if (!lido.success) return { ok: false, erro: "Confira os campos marcados.", campos: errosPorCampo(lido.error) };
  const { id, atualizadoEmCarregado, variacoes: pedidas, ...dados } = lido.data;

  const [categoria] = await db.select({ id: categorias.id }).from(categorias).where(eq(categorias.id, dados.categoriaId));
  if (!categoria) return { ok: false, erro: "Confira os campos marcados.", campos: { categoriaId: "Escolha a categoria." } };

  const [atual] = id ? await db.select().from(produtos).where(eq(produtos.id, id)) : [];
  if (id && !atual) return { ok: false, erro: "Esta peça não existe mais." };
  if (atual && atual.atualizadoEm !== atualizadoEmCarregado) return { ok: false, erro: CONFLITO };

  const anteriores = atual ? await variacoesDoProduto(db, atual.id) : [];
  const conhecidas = new Set(anteriores.map((v) => v.id));
  const finais = pedidas.map((v, ordem) => ({
    // Id desconhecido (de outra peça, por exemplo) vira variação nova.
    id: v.id && conhecidas.has(v.id) ? v.id : crypto.randomUUID(),
    nome: v.nome,
    sku: v.sku.toUpperCase() || novoSku(),
    estoque: v.estoque,
    ordem,
  }));

  const emUso = await db
    .select({ sku: variacoes.sku })
    .from(variacoes)
    .where(
      and(
        inArray(
          variacoes.sku,
          finais.map((v) => v.sku),
        ),
        atual ? ne(variacoes.produtoId, atual.id) : undefined,
      ),
    );
  if (emUso.length) {
    const repetidos = new Set(emUso.map((v) => v.sku));
    const campos = Object.fromEntries(
      finais.flatMap((v, i) => (repetidos.has(v.sku) ? [[`variacoes.${i}.sku`, "Este código já é usado em outra peça."]] : [])),
    );
    return { ok: false, erro: "Confira os campos marcados.", campos };
  }

  const atualizadoEm = new Date().toISOString();
  const produtoId = atual?.id ?? crypto.randomUUID();
  const slug =
    atual?.slug ??
    (await slugUnico(slugify(dados.nome) || "peca", async (s) =>
      Boolean((await db.select({ id: produtos.id }).from(produtos).where(eq(produtos.slug, s)))[0]),
    ));

  const inserir = (v: (typeof finais)[number]) => db.insert(variacoes).values({ ...v, produtoId });

  if (!atual) {
    await db.batch([db.insert(produtos).values({ ...dados, id: produtoId, slug, atualizadoEm }), ...finais.map(inserir)]);
  } else {
    // Só grava se ninguém salvou entre a leitura e agora.
    const gravado = await db
      .update(produtos)
      .set({ ...dados, atualizadoEm })
      .where(and(eq(produtos.id, produtoId), eq(produtos.atualizadoEm, atual.atualizadoEm)))
      .returning({ id: produtos.id });
    if (!gravado.length) return { ok: false, erro: CONFLITO };

    const mantidas = new Set(finais.map((v) => v.id));
    const consultas = [
      ...anteriores.filter((v) => !mantidas.has(v.id)).map((v) => db.delete(variacoes).where(eq(variacoes.id, v.id))),
      ...finais.filter((v) => conhecidas.has(v.id)).map((v) => db.update(variacoes).set(v).where(eq(variacoes.id, v.id))),
      ...finais.filter((v) => !conhecidas.has(v.id)).map(inserir),
    ];
    await db.batch(consultas as [(typeof consultas)[number], ...typeof consultas]);
  }

  const resumo = (preco: number, promo: number | null, lista: { estoque: number }[]) => ({
    preco,
    promo,
    estoque: lista.reduce((soma, v) => soma + v.estoque, 0),
  });
  await registrarAtividade(db, usuarioId, atual ? "produto_editado" : "produto_criado", produtoId, {
    nome: dados.nome,
    antes: atual ? resumo(atual.precoCentavos, atual.promoCentavos, anteriores) : null,
    depois: resumo(dados.precoCentavos, dados.promoCentavos, finais),
  });

  return {
    ok: true,
    id: produtoId,
    slug,
    atualizadoEm,
    variacoes: finais.map(({ id, nome, sku, estoque }) => ({ id, nome, sku, estoque })),
  };
}

/** Devolve o slug da peça, para renovar o cache dela. */
export async function alternarCampo(
  db: Db,
  id: string,
  campo: "ativo" | "destaque",
  valor: boolean,
  usuarioId: string,
): Promise<string | null> {
  const [p] = await db
    .update(produtos)
    .set({ [campo]: valor, atualizadoEm: new Date().toISOString() })
    .where(eq(produtos.id, id))
    .returning({ slug: produtos.slug });
  if (!p) return null;
  await registrarAtividade(db, usuarioId, `produto_${campo}`, id, { valor });
  return p.slug;
}

export type AcaoLote = "ativar" | "desativar" | { descontoPct: number };

// O D1 aceita até 100 parâmetros por consulta.
const LOTE = 50;

export async function acaoEmLote(db: Db, ids: string[], acao: AcaoLote, usuarioId: string): Promise<string[]> {
  const mudanca =
    typeof acao === "string"
      ? { ativo: acao === "ativar" }
      : {
          promoCentavos: sql`cast(round(${produtos.precoCentavos} * ${100 - acao.descontoPct} / 100.0) as integer)`,
          promoInicio: null,
          promoFim: null,
        };
  const slugs: string[] = [];
  for (let i = 0; i < ids.length; i += LOTE) {
    const mudadas = await db
      .update(produtos)
      .set({ ...mudanca, atualizadoEm: new Date().toISOString() })
      .where(inArray(produtos.id, ids.slice(i, i + LOTE)))
      .returning({ slug: produtos.slug });
    slugs.push(...mudadas.map((m) => m.slug));
  }
  await registrarAtividade(db, usuarioId, "produtos_em_lote", ids.join(",").slice(0, 2000), { acao, quantidade: slugs.length });
  return slugs;
}
