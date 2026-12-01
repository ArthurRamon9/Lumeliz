import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import r2IncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/r2-incremental-cache";
import { withRegionalCache } from "@opennextjs/cloudflare/overrides/incremental-cache/regional-cache";
import memoryQueue from "@opennextjs/cloudflare/overrides/queue/memory-queue";
import d1NextTagCache from "@opennextjs/cloudflare/overrides/tag-cache/d1-next-tag-cache";

export default defineCloudflareConfig({
  // Cópia da página no cache do datacenter na frente do R2: a visita seguinte nem lê o R2.
  incrementalCache: withRegionalCache(r2IncrementalCache, { mode: "long-lived" }),
  tagCache: d1NextTagCache,
  // Renova a página vencida pelo tempo (revalidate) chamando o próprio Worker (WORKER_SELF_REFERENCE).
  queue: memoryQueue,
  // Página já em cache sai antes de carregar o Next: poucos milissegundos de CPU.
  enableCacheInterception: true,
});
