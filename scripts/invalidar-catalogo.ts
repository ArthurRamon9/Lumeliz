/**
 * Marca a etiqueta "catalogo" como renovada no cache de etiquetas (D1) da versão recém-publicada.
 * As páginas da loja saem vazias do build (para não levar o banco local ao ar); depois disto,
 * a primeira visita monta cada página com o banco de verdade e a guarda em cache.
 *
 * Uso: npx tsx scripts/invalidar-catalogo.ts --local|--remote [--config <wrangler.jsonc>]
 * Roda sozinho no fim de `npm run deploy` e de `npm run preview`.
 */
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";

const args = process.argv.slice(2);
const alvo = args.includes("--remote") ? "--remote" : args.includes("--local") ? "--local" : null;
const config = args.includes("--config") ? args[args.indexOf("--config") + 1] : undefined;
if (!alvo) {
  console.error("Uso: npx tsx scripts/invalidar-catalogo.ts --local|--remote [--config <wrangler.jsonc>]");
  process.exit(1);
}

// O OpenNext prefixa as etiquetas com o id do build (.next/BUILD_ID).
const build = readFileSync(".next/BUILD_ID", "utf8").trim();
if (!/^[\w-]+$/.test(build)) throw new Error(`BUILD_ID inesperado: ${build}`);
const agora = Date.now();
const sql = `INSERT INTO revalidations (tag, revalidatedAt, stale, expire) VALUES ('${build}/catalogo', ${agora}, ${agora}, NULL);`;

// Chama o wrangler pelo próprio Node, sem shell: o SQL vai como um argumento só.
const r = spawnSync(
  process.execPath,
  ["node_modules/wrangler/bin/wrangler.js", "d1", "execute", "NEXT_TAG_CACHE_D1", alvo, "--command", sql, ...(config ? ["-c", config] : [])],
  { stdio: "inherit" },
);
if (r.status !== 0) process.exit(r.status ?? 1);
console.log(`Catálogo renovado no cache (${alvo.slice(2)}, build ${build}).`);
