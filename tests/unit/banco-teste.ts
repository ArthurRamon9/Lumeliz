import { readdirSync, readFileSync } from "node:fs";
import { drizzle } from "drizzle-orm/d1";
import { getPlatformProxy } from "wrangler";
import * as schema from "@/db/schema";

const pasta = "src/db/migrations";

/** D1 em memória com todas as migrações aplicadas. */
export async function bancoDeTeste() {
  const proxy = await getPlatformProxy<{ DB: D1Database }>({ persist: false, remoteBindings: false });
  for (const arquivo of readdirSync(pasta).filter((f) => f.endsWith(".sql")).sort()) {
    for (const comando of readFileSync(`${pasta}/${arquivo}`, "utf8").split("--> statement-breakpoint")) {
      if (comando.trim()) await proxy.env.DB.prepare(comando).run();
    }
  }
  return { db: drizzle(proxy.env.DB, { schema }), fechar: () => proxy.dispose() };
}
