import { getCloudflareContext } from "@opennextjs/cloudflare";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { getDb } from "@/db/client";
import { COOKIE_SESSAO, lerSessao, type AdminUsuario } from "@/seguranca/sessao";

export const COOKIE_APARELHO = "__Host-lumeliz_aparelho";

/** Uma leitura por requisição: `lerSessao` também renova o último uso. */
export const sessaoAtual = cache(async () => {
  const token = (await cookies()).get(COOKIE_SESSAO)?.value;
  return token ? lerSessao(getDb(), token) : null;
});

/** Para toda página e ação do painel. Sem sessão completa (senha + 2FA), volta ao login. */
export async function exigirAdmin(perfil?: AdminUsuario["perfil"]): Promise<AdminUsuario> {
  const sessao = await sessaoAtual();
  if (!sessao?.segundoFatorOk) redirect("/gestao-ngpxkycb/login");
  // "dono" pode tudo; "operacao" só o que não exige dono.
  if (perfil === "dono" && sessao.usuario.perfil !== "dono") redirect("/gestao-ngpxkycb");
  return sessao.usuario;
}

export async function ipDaRequisicao() {
  return (await headers()).get("cf-connecting-ip") ?? undefined;
}

export function segredosTurnstile() {
  const { env } = getCloudflareContext();
  return { siteKey: env.TURNSTILE_SITE_KEY ?? "", segredo: env.TURNSTILE_SECRET ?? "" };
}
