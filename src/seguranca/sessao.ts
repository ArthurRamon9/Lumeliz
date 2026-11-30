import { eq } from "drizzle-orm";
import type { Db } from "@/db/client";
import { adminUsuarios, sessoes } from "@/db/schema";
import { aleatorios, digestHex, paraBase64 } from "./cripto";

const INATIVIDADE_MS = 12 * 60 * 60 * 1000;
const VIDA_MAXIMA_MS = 30 * 24 * 60 * 60 * 1000;

export const COOKIE_SESSAO = "__Host-lumeliz_sessao";
export const OPCOES_COOKIE = { httpOnly: true, secure: true, sameSite: "strict", path: "/" } as const;

export type AdminUsuario = typeof adminUsuarios.$inferSelect;

const hashToken = (token: string) => digestHex("SHA-256", token);

export async function criarSessao(db: Db, usuarioId: string, meta: { ip?: string; agente?: string }) {
  const token = paraBase64(aleatorios(32)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  const agora = new Date();
  const expiraEm = new Date(agora.getTime() + VIDA_MAXIMA_MS);
  await db.insert(sessoes).values({
    usuarioId,
    tokenHash: await hashToken(token),
    ultimoUsoEm: agora.toISOString(),
    expiraEm: expiraEm.toISOString(),
    ip: meta.ip,
    agente: meta.agente,
  });
  return { token, expiraEm };
}

export async function lerSessao(db: Db, token: string) {
  const [linha] = await db
    .select()
    .from(sessoes)
    .innerJoin(adminUsuarios, eq(adminUsuarios.id, sessoes.usuarioId))
    .where(eq(sessoes.tokenHash, await hashToken(token)));
  if (!linha) return null;

  const { sessoes: sessao, admin_usuarios: usuario } = linha;
  const agora = new Date();
  const parada = agora.getTime() - new Date(sessao.ultimoUsoEm).getTime();
  if (parada > INATIVIDADE_MS || agora > new Date(sessao.expiraEm)) {
    await db.delete(sessoes).where(eq(sessoes.id, sessao.id));
    return null;
  }
  await db.update(sessoes).set({ ultimoUsoEm: agora.toISOString() }).where(eq(sessoes.id, sessao.id));
  return { usuario, sessaoId: sessao.id, segundoFatorOk: sessao.segundoFatorOk };
}

export async function marcarSegundoFator(db: Db, sessaoId: string) {
  await db.update(sessoes).set({ segundoFatorOk: true }).where(eq(sessoes.id, sessaoId));
}

export async function encerrarSessao(db: Db, token: string) {
  await db.delete(sessoes).where(eq(sessoes.tokenHash, await hashToken(token)));
}

export async function encerrarTodas(db: Db, usuarioId: string) {
  await db.delete(sessoes).where(eq(sessoes.usuarioId, usuarioId));
}
