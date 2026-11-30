import { eq, sql } from "drizzle-orm";
import type { Db } from "@/db/client";
import { adminUsuarios, limites } from "@/db/schema";

const LIVRES = 4;
const BASE_MIN = 15;
const TETO_MIN = 24 * 60;

/** O contador sobe no próprio banco, para tentativas simultâneas não se perderem. */
export async function registrarFalha(db: Db, usuarioId: string, agora: Date) {
  const [linha] = await db
    .update(adminUsuarios)
    .set({ tentativasFalhas: sql`${adminUsuarios.tentativasFalhas} + 1` })
    .where(eq(adminUsuarios.id, usuarioId))
    .returning({ falhas: adminUsuarios.tentativasFalhas });
  if (!linha || linha.falhas <= LIVRES) return { bloqueadoAte: null };

  const minutos = Math.min(BASE_MIN * 2 ** (linha.falhas - LIVRES - 1), TETO_MIN);
  const bloqueadoAte = new Date(agora.getTime() + minutos * 60_000);
  await db
    .update(adminUsuarios)
    .set({ bloqueadoAte: bloqueadoAte.toISOString() })
    .where(eq(adminUsuarios.id, usuarioId));
  return { bloqueadoAte };
}

export async function zerarFalhas(db: Db, usuarioId: string) {
  await db
    .update(adminUsuarios)
    .set({ tentativasFalhas: 0, bloqueadoAte: null })
    .where(eq(adminUsuarios.id, usuarioId));
}

/** Janela fixa por chave. Devolve `false` quando passou do máximo. */
export async function limitePorIp(db: Db, chave: string, max: number, janelaSeg: number, agora: Date) {
  const inicio = agora.toISOString();
  const corte = new Date(agora.getTime() - janelaSeg * 1000).toISOString();
  const vencida = sql`${limites.janelaInicio} <= ${corte}`;
  const [linha] = await db
    .insert(limites)
    .values({ chave, contagem: 1, janelaInicio: inicio })
    .onConflictDoUpdate({
      target: limites.chave,
      set: {
        contagem: sql`case when ${vencida} then 1 else ${limites.contagem} + 1 end`,
        janelaInicio: sql`case when ${vencida} then ${inicio} else ${limites.janelaInicio} end`,
      },
    })
    .returning({ contagem: limites.contagem });
  return linha.contagem <= max;
}
