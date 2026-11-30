import { spawnSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { ALVO, criarAdmin, sqlNoBanco } from "./d1";

export const USUARIO = "dono@teste.lumeliz";
export const USUARIO_BLOQUEIO = "bloqueio@teste.lumeliz";
export const USUARIO_FOTOS = "fotos@teste.lumeliz";
export const USUARIO_PRODUTOS = "produtos@teste.lumeliz";
export const PRODUTO_TESTE = "00000000-0000-4000-8000-00000000f070";

/** Banco local limpo e dois admins de teste com senha aleatória (passada aos testes por variável). */
export default function preparar() {
  const [destino, , banco, , config] = ALVO;
  const r = spawnSync(
    process.execPath,
    ["node_modules/wrangler/bin/wrangler.js", "d1", "migrations", "apply", banco, destino, ...(config ? ["-c", config] : [])],
    { encoding: "utf8", env: { ...process.env, CI: "1" } },
  );
  if (r.status !== 0) throw new Error(r.stderr || r.stdout);

  sqlNoBanco(`
    DELETE FROM limites;
    DELETE FROM atividades WHERE usuario_id IN (SELECT id FROM admin_usuarios WHERE email LIKE '%@teste.lumeliz');
    DELETE FROM admin_usuarios WHERE email LIKE '%@teste.lumeliz';
    DELETE FROM produtos WHERE id = '${PRODUTO_TESTE}' OR slug LIKE 'anel-coracao%';
    INSERT OR IGNORE INTO categorias (id, slug, nome) VALUES ('00000000-0000-4000-8000-0000000c0070', 'teste-e2e', 'Teste e2e');
    INSERT INTO produtos (id, slug, nome, categoria_id, custo_centavos, preco_centavos, ativo, criado_em, atualizado_em)
      VALUES ('${PRODUTO_TESTE}', 'teste-fotos', 'Brinco Teste', '00000000-0000-4000-8000-0000000c0070', 1000, 4990, 0, datetime('now'), datetime('now'));
  `);
  const senha = `teste-${randomUUID()}`;
  criarAdmin(USUARIO, senha);
  criarAdmin(USUARIO_BLOQUEIO, senha);
  criarAdmin(USUARIO_FOTOS, senha);
  criarAdmin(USUARIO_PRODUTOS, senha);
  process.env.SENHA_TESTE = senha;
}
