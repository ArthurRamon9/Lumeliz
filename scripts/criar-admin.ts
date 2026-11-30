/**
 * Cria um usuário do painel. Uso: npx tsx scripts/criar-admin.ts --local | --remote [--perfil operacao]
 * Pergunta e-mail, nome e senha no terminal (a senha não aparece nem vira argumento).
 * Também aceita as três linhas pela entrada padrão, para os testes automáticos.
 * Opcional: --banco <nome> e --config <wrangler.jsonc>, para um ambiente de teste.
 */
import { spawnSync } from "node:child_process";
import { createInterface } from "node:readline";
import { z } from "zod";
import { hashSenha, senhaAceitavel } from "../src/seguranca/senha";

const args = process.argv.slice(2);
const alvo = args.includes("--remote") ? "--remote" : args.includes("--local") ? "--local" : null;
const opcao = (nome: string) => (args.includes(nome) ? args[args.indexOf(nome) + 1] : undefined);
const perfil = opcao("--perfil") ?? "dono";
const banco = opcao("--banco") ?? "lumeliz";
const config = opcao("--config");
if (!alvo || !["dono", "operacao"].includes(perfil)) {
  console.error("Uso: npx tsx scripts/criar-admin.ts --local|--remote [--perfil dono|operacao]");
  process.exit(1);
}

const linhas = createInterface({ input: process.stdin, terminal: false })[Symbol.asyncIterator]();

async function perguntar(texto: string, oculto = false) {
  if (!process.stdin.isTTY) {
    const { value } = await linhas.next();
    return String(value ?? "").trim();
  }
  return new Promise<string>((resolver) => {
    process.stdout.write(texto);
    let valor = "";
    process.stdin.setRawMode(true);
    process.stdin.resume();
    const aoDigitar = (dado: Buffer) => {
      for (const c of dado.toString("utf8")) {
        if (c === "\r" || c === "\n") {
          process.stdin.setRawMode(false);
          process.stdin.pause();
          process.stdin.off("data", aoDigitar);
          process.stdout.write("\n");
          return resolver(valor.trim());
        }
        if (c === "\u0003") process.exit(1);
        if (c === "\u007f" || c === "\b") {
          if (valor) {
            valor = valor.slice(0, -1);
            if (!oculto) process.stdout.write("\b \b");
          }
          continue;
        }
        valor += c;
        process.stdout.write(oculto ? "*" : c);
      }
    };
    process.stdin.on("data", aoDigitar);
  });
}

const sql = (texto: string) => `'${texto.replace(/'/g, "''")}'`;

const main = async () => {
  const email = z.string().trim().toLowerCase().email().parse(await perguntar("E-mail: "));
  const nome = z.string().trim().min(1).max(80).parse(await perguntar("Nome: "));
  const senha = await perguntar("Senha (mín. 12 caracteres): ", true);
  const aceitavel = await senhaAceitavel(senha);
  if (!aceitavel.ok) {
    console.error(aceitavel.motivo);
    process.exit(1);
  }

  const comando = `INSERT INTO admin_usuarios (id, email, nome, senha_hash, perfil, criado_em) VALUES (${[
    crypto.randomUUID(),
    email,
    nome,
    await hashSenha(senha),
    perfil,
    new Date().toISOString(),
  ]
    .map(sql)
    .join(", ")});`;

  const resultado = spawnSync(
    process.execPath,
    [
      "node_modules/wrangler/bin/wrangler.js",
      ...["d1", "execute", banco, alvo, "--command", comando],
      ...(config ? ["-c", config] : []),
    ],
    { stdio: ["ignore", "inherit", "inherit"] },
  );
  if (resultado.status !== 0) process.exit(resultado.status ?? 1);
  console.log(`Usuário ${email} criado. No primeiro acesso, ele ativa a verificação em duas etapas.`);
};

main().catch((erro) => {
  console.error(erro instanceof Error ? erro.message : erro);
  process.exit(1);
});
