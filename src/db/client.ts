import { getCloudflareContext } from "@opennextjs/cloudflare";
import { drizzle } from "drizzle-orm/d1";
import { cache } from "react";
import * as schema from "./schema";

export const getDb = cache(() => drizzle(getCloudflareContext().env.DB, { schema }));

/** Para páginas geradas no build ou revalidadas, onde o contexto só existe de forma assíncrona. */
export const getDbAsync = cache(async () =>
  drizzle((await getCloudflareContext({ async: true })).env.DB, { schema }),
);

export type Db = ReturnType<typeof getDb>;
