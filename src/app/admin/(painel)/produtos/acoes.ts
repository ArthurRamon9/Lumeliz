"use server";

import { updateTag } from "next/cache";
import { z } from "zod";
import { getDb } from "@/db/client";
import type { ProdutoEntrada } from "@/dominio/produto-esquema";
import { exigirAdmin } from "@/servidor/autenticacao";
import { acaoEmLote, alternarCampo, salvarProduto, type ResultadoSalvar } from "@/servidor/produtos-admin";

/** Renova na loja a lista e as páginas das peças mudadas. */
function renovar(slugs: string[]) {
  updateTag("catalogo");
  for (const slug of slugs) updateTag(`produto:${slug}`);
}

export async function salvarProdutoAcao(dados: ProdutoEntrada): Promise<ResultadoSalvar> {
  const usuario = await exigirAdmin();
  // `salvarProduto` valida tudo com zod antes de usar.
  const r = await salvarProduto(getDb(), dados, usuario.id);
  if (r.ok) renovar([r.slug]);
  return r;
}

const id = z.string().min(1).max(60);

export async function alternarCampoAcao(produtoId: string, campo: "ativo" | "destaque", valor: boolean): Promise<{ ok: boolean }> {
  const usuario = await exigirAdmin();
  const lido = z
    .object({ produtoId: id, campo: z.enum(["ativo", "destaque"]), valor: z.boolean() })
    .safeParse({ produtoId, campo, valor });
  if (!lido.success) return { ok: false };
  const slug = await alternarCampo(getDb(), lido.data.produtoId, lido.data.campo, lido.data.valor, usuario.id);
  if (slug) renovar([slug]);
  return { ok: Boolean(slug) };
}

const lote = z.object({
  ids: z.array(id).min(1).max(500),
  acao: z.union([z.enum(["ativar", "desativar"]), z.object({ descontoPct: z.number().int().min(1).max(90) })]),
});

export async function acaoEmLoteAcao(
  ids: string[],
  acao: z.infer<typeof lote>["acao"],
): Promise<{ ok: true; quantidade: number } | { ok: false; erro: string }> {
  const usuario = await exigirAdmin();
  const lido = lote.safeParse({ ids, acao });
  if (!lido.success) return { ok: false, erro: "Escolha as peças e um desconto entre 1% e 90%." };
  const slugs = await acaoEmLote(getDb(), lido.data.ids, lido.data.acao, usuario.id);
  renovar(slugs);
  return { ok: true, quantidade: slugs.length };
}
