"use server";

import { eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getDb } from "@/db/client";
import { adminUsuarios, aparelhosConfiaveis } from "@/db/schema";
import { hashSenha, senhaAceitavel, verificarSenha } from "@/seguranca/senha";
import { COOKIE_SESSAO, encerrarTodas } from "@/seguranca/sessao";
import { gerarCodigosRecuperacao, passoDoCodigo } from "@/seguranca/totp";
import { registrarAtividade } from "@/servidor/atividades";
import { COOKIE_APARELHO, exigirAdmin } from "@/servidor/autenticacao";

export type EstadoConta = { erro?: string; ok?: string; codigos?: string[] };

async function encerrarTudo(usuarioId: string) {
  const db = getDb();
  await encerrarTodas(db, usuarioId);
  await db.delete(aparelhosConfiaveis).where(eq(aparelhosConfiaveis.usuarioId, usuarioId));
  const jar = await cookies();
  jar.delete(COOKIE_SESSAO);
  jar.delete(COOKIE_APARELHO);
}

/** Pede um código atual do autenticador: quem só tem a sessão aberta não troca os códigos. */
export async function novosCodigos(_: EstadoConta, form: FormData): Promise<EstadoConta> {
  const usuario = await exigirAdmin();
  const codigo = z.string().trim().max(10).safeParse(form.get("codigo"));
  const agora = new Date();
  const passo =
    codigo.success && usuario.totpSegredo ? await passoDoCodigo(usuario.totpSegredo, codigo.data, agora) : null;
  if (passo === null || passo <= (usuario.totpUltimoPasso ?? -1)) {
    return { erro: "Código inválido. Use o código que aparece agora no aplicativo." };
  }
  const { codigos, hashes } = await gerarCodigosRecuperacao();
  const db = getDb();
  await db
    .update(adminUsuarios)
    .set({ codigosRecuperacao: hashes, totpUltimoPasso: passo })
    .where(eq(adminUsuarios.id, usuario.id));
  await registrarAtividade(db, usuario.id, "novos_codigos_recuperacao", usuario.email);
  return { codigos };
}

export async function sairDeTodos() {
  const usuario = await exigirAdmin();
  await registrarAtividade(getDb(), usuario.id, "sair_de_todos", usuario.email);
  await encerrarTudo(usuario.id);
  redirect("/gestao-ngpxkycb/login");
}

const esquemaSenha = z.object({
  atual: z.string().min(1).max(200),
  nova: z.string().max(200),
  confirmacao: z.string().max(200),
});

export async function trocarSenha(_: EstadoConta, form: FormData): Promise<EstadoConta> {
  const usuario = await exigirAdmin();
  const dados = esquemaSenha.safeParse(Object.fromEntries(form));
  if (!dados.success) return { erro: "Preencha os três campos." };
  const { atual, nova, confirmacao } = dados.data;
  if (nova !== confirmacao) return { erro: "A confirmação não é igual à nova senha." };
  if (!(await verificarSenha(atual, usuario.senhaHash))) return { erro: "A senha atual está incorreta." };
  const aceitavel = await senhaAceitavel(nova);
  if (!aceitavel.ok) return { erro: aceitavel.motivo };

  const db = getDb();
  await db.update(adminUsuarios).set({ senhaHash: await hashSenha(nova) }).where(eq(adminUsuarios.id, usuario.id));
  await registrarAtividade(db, usuario.id, "trocar_senha", usuario.email);
  // Senha nova derruba todas as sessões, inclusive as de quem possa ter descoberto a antiga.
  await encerrarTudo(usuario.id);
  redirect("/gestao-ngpxkycb/login");
}
