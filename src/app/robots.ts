import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { URL_SITE } from "@/dominio/site";
import { obterVitrine } from "@/servidor/catalogo";

/** Antes do lançamento, os buscadores ficam de fora. Para abrir: config `lancado` = true. */
export default async function robots(): Promise<MetadataRoute.Robots> {
  await connection();
  if (!(await obterVitrine()).lancado) return { rules: { userAgent: "*", disallow: "/" } };
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/busca"] },
    sitemap: `${URL_SITE}/sitemap.xml`,
  };
}
