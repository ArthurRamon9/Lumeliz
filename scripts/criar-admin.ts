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
      // Setas, colar e outras teclas especiais mandam sequências de escape: não entram no valor.
      const texto = dado.toString("utf8").replace(/\x1b(\[[0-9;?]*[ -/]*[@-~]|.)/g, "");
      for (const c of texto) {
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
        if (c < " ") continue;
        valor += c;
        process.stdout.write(oculto ? "*" : c);
      }
    };
    process.stdin.on("data", aoDigitar);
  });
}

const sql = (texto: string) => `'${texto.replace(/'/g, "''")}'`;

const main = async () => {
  const tty = process.stdin.isTTY;
  // No terminal, pergunta de novo até a resposta valer; nos testes (entrada padrão), para no primeiro erro.
  async function ate<T>(pergunta: string, validar: (v: string) => Promise<T | string>, oculto = false): Promise<T> {
    for (;;) {
      const r = await validar(await perguntar(pergunta, oculto));
      if (typeof r !== "string") return r;
      console.error(r);
      if (!tty) process.exit(1);
    }
  }
  const { email } = await ate("E-mail: ", async (v) => {
    const r = z.string().trim().toLowerCase().email().safeParse(v);
    return r.success ? { email: r.data } : "E-mail inválido. Digite de novo.";
  });
  const { nome } = await ate("Nome: ", async (v) => {
    const r = z.string().trim().min(1).max(80).safeParse(v);
    return r.success ? { nome: r.data } : "Digite um nome (até 80 letras).";
  });
  const { senha } = await ate(
    "Senha (mín. 12 caracteres): ",
    async (v) => {
      const a = await senhaAceitavel(v);
      return a.ok ? { senha: v } : `${a.motivo} Digite de novo.`;
    },
    true,
  );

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
    // Com o terminal ligado, o wrangler pode renovar o login da Cloudflare se precisar.
    { stdio: tty ? "inherit" : ["ignore", "inherit", "inherit"] },
  );
  if (resultado.status !== 0) process.exit(resultado.status ?? 1);
  console.log(`Usuário ${email} criado. No primeiro acesso, ele ativa a verificação em duas etapas.`);
};

main().catch((erro) => {
  console.error(erro instanceof Error ? erro.message : erro);
  process.exit(1);
});
