"use server";

import { and, eq, gt } from "drizzle-orm";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getDb } from "@/db/client";
import { adminUsuarios, aparelhosConfiaveis } from "@/db/schema";
import { limitePorIp, registrarFalha, zerarFalhas } from "@/seguranca/bloqueio";
import { aleatorios, digestHex, paraBase64 } from "@/seguranca/cripto";
import { verificarSenha } from "@/seguranca/senha";
import {
  COOKIE_SESSAO,
  OPCOES_COOKIE,
  criarSessao,
  encerrarSessao,
  marcarSegundoFator,
  type AdminUsuario,
} from "@/seguranca/sessao";
import { gerarCodigosRecuperacao, hashCodigo, passoDoCodigo } from "@/seguranca/totp";
import { verificarTurnstile } from "@/seguranca/turnstile";
import { registrarAtividade } from "@/servidor/atividades";
import { COOKIE_APARELHO, ipDaRequisicao, segredosTurnstile, sessaoAtual } from "@/servidor/autenticacao";

/** `email` volta no erro: o React limpa o formulário depois da ação, e ninguém quer redigitar. */
export type EstadoForm = { erro?: string; codigos?: string[]; email?: string };

const ERRO_LOGIN = "E-mail ou senha incorretos.";
const ERRO_BLOQUEIO = "Acesso bloqueado por excesso de tentativas. Tente de novo mais tarde.";
const APARELHO_MS = 30 * 24 * 60 * 60 * 1000;
// Hash de uma senha que ninguém conhece: e-mail inexistente gasta o mesmo tempo que o real.
const HASH_FICTICIO = "pbkdf2$100000$X61qwm+pzBosVfSOMMBjIA==$1924gBvDp5uNthPiFKowz2ATnH3Dh/sWl/JsOviXL/s=";

const esquemaEntrar = z.object({
  email: z.string().trim().toLowerCase().email().max(200),
  senha: z.string().min(1).max(200),
  turnstile: z.string().max(4096),
});

const bloqueado = (u: AdminUsuario, agora: Date) => !!u.bloqueadoAte && new Date(u.bloqueadoAte) > agora;
const tokenAleatorio = () => paraBase64(aleatorios(32)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

async function aparelhoConfiavel(usuarioId: string) {
  const token = (await cookies()).get(COOKIE_APARELHO)?.value;
  if (!token) return false;
  const [linha] = await getDb()
    .select({ id: aparelhosConfiaveis.id })
    .from(aparelhosConfiaveis)
    .where(
      and(
        eq(aparelhosConfiaveis.tokenHash, await digestHex("SHA-256", token)),
        eq(aparelhosConfiaveis.usuarioId, usuarioId),
        gt(aparelhosConfiaveis.expiraEm, new Date().toISOString()),
      ),
    );
  return !!linha;
}

async function concluirLogin(usuario: AdminUsuario, sessaoId: string) {
  const db = getDb();
  await marcarSegundoFator(db, sessaoId);
  await zerarFalhas(db, usuario.id);
  await registrarAtividade(db, usuario.id, "login", usuario.email, { ip: await ipDaRequisicao() });
}

export async function entrar(_: EstadoForm, form: FormData): Promise<EstadoForm> {
  const dados = esquemaEntrar.safeParse({
    email: form.get("email"),
    senha: form.get("senha"),
    turnstile: form.get("cf-turnstile-response") ?? "",
  });
  const email = String(form.get("email") ?? "").slice(0, 200);
  if (!dados.success) return { erro: ERRO_LOGIN, email };

  const db = getDb();
  const agora = new Date();
  const ip = await ipDaRequisicao();
  if (!(await limitePorIp(db, `login:${ip ?? "local"}`, 10, 15 * 60, agora))) {
    return { erro: "Muitas tentativas deste aparelho. Espere 15 minutos e tente de novo.", email };
  }

  const { siteKey, segredo } = segredosTurnstile();
  if (!siteKey || !segredo) return { erro: "A proteção contra robôs não está configurada. Avise o Arthur.", email };
  if (!(await verificarTurnstile(dados.data.turnstile, ip, segredo))) {
    return { erro: "Não deu para confirmar que você não é um robô. Tente de novo.", email };
  }

  const [usuario] = await db.select().from(adminUsuarios).where(eq(adminUsuarios.email, dados.data.email));
  if (!usuario) {
    await verificarSenha(dados.data.senha, HASH_FICTICIO);
    // Mesmo limite de uma conta real, para o bloqueio não revelar se o e-mail existe.
    const chave = `email:${await digestHex("SHA-256", dados.data.email)}`;
    const dentro = await limitePorIp(db, chave, 4, 15 * 60, agora);
    return { erro: dentro ? ERRO_LOGIN : ERRO_BLOQUEIO, email };
  }
  if (bloqueado(usuario, agora)) return { erro: ERRO_BLOQUEIO, email };

  if (!(await verificarSenha(dados.data.senha, usuario.senhaHash))) {
    const { bloqueadoAte } = await registrarFalha(db, usuario.id, agora);
    return { erro: bloqueadoAte ? ERRO_BLOQUEIO : ERRO_LOGIN, email };
  }

  const { token, expiraEm } = await criarSessao(db, usuario.id, {
    ip,
    agente: (await headers()).get("user-agent")?.slice(0, 200),
  });
  (await cookies()).set(COOKIE_SESSAO, token, { ...OPCOES_COOKIE, expires: expiraEm });

  if (usuario.totpAtivo && (await aparelhoConfiavel(usuario.id))) {
    const sessao = await sessaoAtual();
    if (sessao) await concluirLogin(usuario, sessao.sessaoId);
    redirect("/gestao-ngpxkycb");
  }
  redirect("/gestao-ngpxkycb/login");
}

const esquemaCodigo = z.object({
  codigo: z.string().trim().toLowerCase().max(20),
  lembrar: z.literal("on").optional(),
});

export async function confirmarCodigo(_: EstadoForm, form: FormData): Promise<EstadoForm> {
  const sessao = await sessaoAtual();
  if (!sessao) redirect("/gestao-ngpxkycb/login");
  if (sessao.segundoFatorOk) redirect("/gestao-ngpxkycb");

  const dados = esquemaCodigo.safeParse({ codigo: form.get("codigo"), lembrar: form.get("lembrar") ?? undefined });
  if (!dados.success) return { erro: "Digite o código de 6 números." };

  const db = getDb();
  const agora = new Date();
  const { usuario } = sessao;
  if (bloqueado(usuario, agora)) return { erro: ERRO_BLOQUEIO };

  const codigo = dados.data.codigo.replace(/\s/g, "");
  const passo = usuario.totpSegredo ? await passoDoCodigo(usuario.totpSegredo, codigo, agora) : null;
  const passoNovo = passo !== null && passo > (usuario.totpUltimoPasso ?? -1);
  const hashRecuperacao = usuario.totpAtivo && !passoNovo ? await hashCodigo(codigo) : null;
  const usouRecuperacao = !!hashRecuperacao && usuario.codigosRecuperacao.includes(hashRecuperacao);

  if (!passoNovo && !usouRecuperacao) {
    const { bloqueadoAte } = await registrarFalha(db, usuario.id, agora);
    if (bloqueadoAte) {
      const token = (await cookies()).get(COOKIE_SESSAO)?.value;
      if (token) await encerrarSessao(db, token);
      return { erro: ERRO_BLOQUEIO };
    }
    return { erro: "Código inválido. Confira no aplicativo e tente de novo." };
  }

  if (usouRecuperacao) {
    await db
      .update(adminUsuarios)
      .set({ codigosRecuperacao: usuario.codigosRecuperacao.filter((h) => h !== hashRecuperacao) })
      .where(eq(adminUsuarios.id, usuario.id));
  } else {
    await db.update(adminUsuarios).set({ totpUltimoPasso: passo }).where(eq(adminUsuarios.id, usuario.id));
  }

  if (dados.data.lembrar && usuario.totpAtivo) {
    const token = tokenAleatorio();
    const expiraEm = new Date(agora.getTime() + APARELHO_MS);
    await db.insert(aparelhosConfiaveis).values({
      usuarioId: usuario.id,
      tokenHash: await digestHex("SHA-256", token),
      expiraEm: expiraEm.toISOString(),
    });
    (await cookies()).set(COOKIE_APARELHO, token, { ...OPCOES_COOKIE, expires: expiraEm });
  }

  if (usuario.totpAtivo) {
    await concluirLogin(usuario, sessao.sessaoId);
    redirect("/gestao-ngpxkycb");
  }

  // Primeiro acesso: ativa o 2FA e mostra os códigos de recuperação uma única vez.
  const { codigos, hashes } = await gerarCodigosRecuperacao();
  await db
    .update(adminUsuarios)
    .set({ totpAtivo: true, codigosRecuperacao: hashes })
    .where(eq(adminUsuarios.id, usuario.id));
  await concluirLogin(usuario, sessao.sessaoId);
  await registrarAtividade(db, usuario.id, "ativar_2fa", usuario.email);
  return { codigos };
}

export async function sair() {
  const jar = await cookies();
  const token = jar.get(COOKIE_SESSAO)?.value;
  if (token) await encerrarSessao(getDb(), token);
  jar.delete(COOKIE_SESSAO);
  redirect("/gestao-ngpxkycb/login");
}
