import { spawnSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { ALVO, criarAdmin, sqlNoBanco } from "./d1";

export const USUARIO = "dono@teste.lumeliz";
export const USUARIO_BLOQUEIO = "bloqueio@teste.lumeliz";

/** Banco local limpo e dois admins de teste com senha aleatória (passada aos testes por variável). */
export default function preparar() {
  const [destino, , banco, , config] = ALVO;
  const r = spawnSync(
    process.execPath,
    ["node_modules/wrangler/bin/wrangler.js", "d1", "migrations", "apply", banco, destino, ...(config ? ["-c", config] : [])],
    { encoding: "utf8", env: { ...process.env, CI: "1" } },
  );
  if (r.status !== 0) throw new Error(r.stderr || r.stdout);

  sqlNoBanco("DELETE FROM limites; DELETE FROM admin_usuarios WHERE email LIKE '%@teste.lumeliz';");
  const senha = `teste-${randomUUID()}`;
  criarAdmin(USUARIO, senha);
  criarAdmin(USUARIO_BLOQUEIO, senha);
  process.env.SENHA_TESTE = senha;
}
