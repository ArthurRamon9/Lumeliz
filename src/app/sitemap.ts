import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { URL_SITE } from "@/dominio/site";
import { listarCategorias, listarProdutos } from "@/servidor/catalogo";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection();
  const [categorias, produtos] = await Promise.all([listarCategorias(), listarProdutos()]);
  return [
    { url: URL_SITE },
    { url: `${URL_SITE}/pecas` },
    ...categorias.map((c) => ({ url: `${URL_SITE}/c/${c.slug}` })),
    ...produtos.map((p) => ({ url: `${URL_SITE}/p/${p.slug}` })),
  ];
}
