import { and, asc, count, eq, inArray, max } from "drizzle-orm";
import type { Db } from "@/db/client";
import { fotos, produtos } from "@/db/schema";
import {
  EXTENSAO,
  FOTOS_POR_PRODUTO,
  LADO_MAXIMO,
  LARGURAS,
  chaveVariante,
  tipoPelosBytes,
  validarFoto,
} from "@/dominio/foto";

export type Foto = typeof fotos.$inferSelect;
type Env = Pick<CloudflareEnv, "FOTOS" | "IMAGES">;
type Resultado = { ok: true; foto: Foto } | { ok: false; erro: string };

/** Guarda no R2 e registra no banco. Tipo e medidas vêm do conteúdo, nunca do que o navegador disse. */
export async function salvarFoto(env: Env, db: Db, produtoId: string, arquivo: File, alt: string): Promise<Resultado> {
  const validacao = validarFoto(arquivo);
  if (!validacao.ok) return validacao;

  const bytes = new Uint8Array(await arquivo.arrayBuffer());
  const tipo = tipoPelosBytes(bytes);
  if (!tipo) return { ok: false, erro: "Formato não suportado. Envie JPG, PNG ou WebP." };

  const [produto] = await db.select({ nome: produtos.nome }).from(produtos).where(eq(produtos.id, produtoId));
  if (!produto) return { ok: false, erro: "Produto não encontrado." };

  const [{ n, ultima }] = await db
    .select({ n: count(), ultima: max(fotos.ordem) })
    .from(fotos)
    .where(eq(fotos.produtoId, produtoId));
  if (n >= FOTOS_POR_PRODUTO) return { ok: false, erro: `Cada peça pode ter até ${FOTOS_POR_PRODUTO} fotos.` };

  let largura: number;
  let altura: number;
  try {
    if (!env.IMAGES) throw new Error("sem binding IMAGES");
    const info = await env.IMAGES.info(new Blob([bytes]).stream());
    if (!("width" in info)) throw new Error("sem medidas");
    ({ width: largura, height: altura } = info);
  } catch {
    return { ok: false, erro: "Não consegui ler esta foto. Tente tirar um print ou exportar como JPG." };
  }
  if (Math.max(largura, altura) > LADO_MAXIMO * 4) return { ok: false, erro: "A foto é grande demais. Reduza e envie de novo." };

  const chave = `produtos/${produtoId}/${crypto.randomUUID()}.${EXTENSAO[tipo]}`;
  await env.FOTOS.put(chave, bytes, { httpMetadata: { contentType: tipo } });

  const [foto] = await db
    .insert(fotos)
    .values({ produtoId, chave, largura, altura, alt: alt.trim().slice(0, 200) || produto.nome, ordem: (ultima ?? -1) + 1 })
    .returning();
  return { ok: true, foto };
}

export async function removerFoto(env: Env, db: Db, fotoId: string): Promise<Foto | null> {
  const [foto] = await db.delete(fotos).where(eq(fotos.id, fotoId)).returning();
  if (!foto) return null;
  const variantes = LARGURAS.flatMap((w) => [chaveVariante(foto.chave, w, "avif"), chaveVariante(foto.chave, w, "webp")]);
  await env.FOTOS.delete([foto.chave, ...variantes]);
  return foto;
}

/** Grava a nova ordem. Ignora ids que não sejam fotos deste produto. */
export async function ordenarFotos(db: Db, produtoId: string, ids: string[]) {
  const existentes = await db
    .select({ id: fotos.id })
    .from(fotos)
    .where(and(eq(fotos.produtoId, produtoId), inArray(fotos.id, ids)));
  const validos = new Set(existentes.map((f) => f.id));
  const ordem = ids.filter((id) => validos.has(id));
  if (ordem.length === 0) return;
  const consultas = ordem.map((id, i) => db.update(fotos).set({ ordem: i }).where(eq(fotos.id, id)));
  await db.batch(consultas as [(typeof consultas)[number], ...typeof consultas]);
}

export function fotosDoProduto(db: Db, produtoId: string) {
  return db.select().from(fotos).where(eq(fotos.produtoId, produtoId)).orderBy(asc(fotos.ordem));
}
