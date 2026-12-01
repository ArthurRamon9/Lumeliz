import { asc, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import type { Db } from "@/db/client";
import { fotos, produtos, variacoes } from "@/db/schema";
import { precoVigente } from "@/dominio/preco";
import { MAXIMO_ITENS, MAXIMO_POR_ITEM, type ItemSacola } from "@/sacola/sacola";

const identificador = z.string().min(1).max(60);

export const pedidoDeResumo = z.object({
  itens: z
    .array(
      z.object({
        produtoId: identificador,
        variacaoId: identificador,
        qtd: z.number().int().min(1).max(MAXIMO_POR_ITEM),
      }),
    )
    .max(MAXIMO_ITENS),
});

/** Preço e estoque de agora, direto do banco (sem cache). Peça inativa ou sem estoque volta como esgotada. */
export async function consultarResumo(db: Db, itens: ItemSacola[], agora = new Date()) {
  const ids = itens.map((i) => i.variacaoId);
  const encontradas = ids.length
    ? await db
        .select({
          variacaoId: variacoes.id,
          variacao: variacoes.nome,
          estoque: variacoes.estoque,
          produtoId: produtos.id,
          slug: produtos.slug,
          nome: produtos.nome,
          ativo: produtos.ativo,
          precoCentavos: produtos.precoCentavos,
          promoCentavos: produtos.promoCentavos,
          promoInicio: produtos.promoInicio,
          promoFim: produtos.promoFim,
        })
        .from(variacoes)
        .innerJoin(produtos, eq(variacoes.produtoId, produtos.id))
        .where(inArray(variacoes.id, ids))
    : [];
  const produtoIds = [...new Set(encontradas.map((e) => e.produtoId))];
  const imagens = produtoIds.length
    ? await db
        .select({ produtoId: fotos.produtoId, chave: fotos.chave })
        .from(fotos)
        .where(inArray(fotos.produtoId, produtoIds))
        .orderBy(asc(fotos.ordem))
    : [];

  const linhas = itens.map((item) => {
    const v = encontradas.find((e) => e.variacaoId === item.variacaoId);
    const estoque = v?.ativo ? v.estoque : 0;
    const qtd = Math.min(item.qtd, estoque);
    const centavos = v ? precoVigente(v, agora).centavos : 0;
    return {
      variacaoId: item.variacaoId,
      nome: v?.nome ?? null,
      slug: v?.ativo ? v.slug : null,
      variacao: v?.variacao ?? null,
      foto: imagens.find((f) => f.produtoId === v?.produtoId)?.chave ?? null,
      centavos,
      estoque,
      qtd,
      subtotalCentavos: centavos * qtd,
      situacao: qtd === 0 ? ("esgotado" as const) : qtd < item.qtd ? ("ajustado" as const) : ("ok" as const),
    };
  });
  return { linhas, subtotalCentavos: linhas.reduce((soma, l) => soma + l.subtotalCentavos, 0) };
}

export type Resumo = Awaited<ReturnType<typeof consultarResumo>>;
export type LinhaResumo = Resumo["linhas"][number];
