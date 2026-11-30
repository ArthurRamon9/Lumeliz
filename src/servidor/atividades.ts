import type { Db } from "@/db/client";
import { atividades } from "@/db/schema";

export async function registrarAtividade(db: Db, usuarioId: string, acao: string, alvo: string, detalhes?: object) {
  await db.insert(atividades).values({ usuarioId, acao, alvo, detalhes: detalhes ?? null });
}
