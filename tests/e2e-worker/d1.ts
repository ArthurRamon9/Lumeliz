import { createHmac } from "node:crypto";
import { spawnSync } from "node:child_process";

const WRANGLER = "node_modules/wrangler/bin/wrangler.js";

/** Padrão: D1 local. Com E2E_URL, usa o banco remoto de E2E_BANCO / E2E_CONFIG (cópia de teste). */
export const ALVO = process.env.E2E_URL
  ? ["--remote", "--banco", process.env.E2E_BANCO ?? "", "--config", process.env.E2E_CONFIG ?? ""]
  : ["--local", "--banco", "lumeliz"];
const [destino, , banco, , config] = ALVO;
const extras = config ? ["-c", config] : [];

/** Roda SQL no D1 do alvo (local: o mesmo que o `npm run preview` usa). */
export function sqlNoBanco<T = Record<string, unknown>>(comando: string): T[] {
  const r = spawnSync(process.execPath, [WRANGLER, "d1", "execute", banco, destino, "--json", "--command", comando, ...extras], {
    encoding: "utf8",
  });
  if (r.status !== 0) throw new Error(r.stderr || r.stdout);
  return (JSON.parse(r.stdout) as { results: T[] }[])[0]?.results ?? [];
}

export function criarAdmin(email: string, senha: string) {
  const r = spawnSync(process.execPath, ["node_modules/tsx/dist/cli.mjs", "scripts/criar-admin.ts", ...ALVO], {
    input: `${email}\nTeste\n${senha}\n`,
    encoding: "utf8",
  });
  if (r.status !== 0) throw new Error(r.stderr || r.stdout);
}

/** Código TOTP (SHA1, 6 dígitos, 30s), como o aplicativo autenticador faria. */
export function codigoTotp(segredoBase32: string, agora = Date.now()) {
  const alfabeto = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  let bits = "";
  for (const c of segredoBase32) bits += alfabeto.indexOf(c).toString(2).padStart(5, "0");
  const chave = Buffer.from(bits.match(/.{8}/g)!.map((b) => parseInt(b, 2)));
  const contador = Buffer.alloc(8);
  contador.writeBigUInt64BE(BigInt(Math.floor(agora / 30_000)));
  const mac = createHmac("sha1", chave).update(contador).digest();
  const inicio = mac[19] & 15;
  return String((mac.readUInt32BE(inicio) & 0x7fffffff) % 1_000_000).padStart(6, "0");
}
