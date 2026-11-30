"use server";

import { getCloudflareContext } from "@opennextjs/cloudflare";
import { z } from "zod";
import { getDb } from "@/db/client";
import { registrarAtividade } from "@/servidor/atividades";
import { exigirAdmin } from "@/servidor/autenticacao";
import { ordenarFotos, removerFoto, salvarFoto, type Foto } from "@/servidor/fotos";

export type FotoPainel = Pick<Foto, "id" | "chave" | "largura" | "altura" | "alt">;
export type ResultadoEnvio = { ok: true; foto: FotoPainel } | { ok: false; erro: string };

const uuid = z.uuid();

export async function enviarFoto(form: FormData): Promise<ResultadoEnvio> {
  const usuario = await exigirAdmin();
  const produtoId = uuid.safeParse(form.get("produtoId"));
  const arquivo = form.get("foto");
  const alt = z.string().max(200).catch("").parse(form.get("alt"));
  if (!produtoId.success || !(arquivo instanceof File)) return { ok: false, erro: "Envio inválido." };

  const db = getDb();
  const r = await salvarFoto(getCloudflareContext().env, db, produtoId.data, arquivo, alt);
  if (!r.ok) return r;
  await registrarAtividade(db, usuario.id, "foto_enviada", produtoId.data, { foto: r.foto.id });
  const { id, chave, largura, altura } = r.foto;
  return { ok: true, foto: { id, chave, largura, altura, alt: r.foto.alt } };
}

export async function excluirFoto(fotoId: string): Promise<{ ok: boolean }> {
  const usuario = await exigirAdmin();
  const id = uuid.safeParse(fotoId);
  if (!id.success) return { ok: false };
  const db = getDb();
  const foto = await removerFoto(getCloudflareContext().env, db, id.data);
  if (foto) await registrarAtividade(db, usuario.id, "foto_removida", foto.produtoId, { foto: foto.id });
  return { ok: Boolean(foto) };
}

export async function salvarOrdemFotos(produtoId: string, ids: string[]): Promise<{ ok: boolean }> {
  await exigirAdmin();
  const dados = z.object({ produtoId: uuid, ids: z.array(uuid).max(50) }).safeParse({ produtoId, ids });
  if (!dados.success) return { ok: false };
  await ordenarFotos(getDb(), dados.data.produtoId, dados.data.ids);
  return { ok: true };
}
