import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { lerParametros, ListaCatalogo } from "@/componentes/loja/lista-catalogo";
import { listarCategorias } from "@/servidor/catalogo";

async function categoria(params: PageProps<"/c/[slug]">["params"]) {
  const { slug } = await params;
  return (await listarCategorias()).find((c) => c.slug === slug) ?? notFound();
}

export async function generateMetadata({ params }: PageProps<"/c/[slug]">): Promise<Metadata> {
  const c = await categoria(params);
  return {
    title: c.nome,
    description: `${c.nome} da Lumeliz Semijoias, com preço no Pix e parcelado. Enviamos para todo o Brasil.`,
    alternates: { canonical: `/c/${c.slug}` },
  };
}

export default async function PaginaCategoria({ params, searchParams }: PageProps<"/c/[slug]">) {
  const c = await categoria(params);
  const { ordem } = lerParametros(await searchParams);
  return <ListaCatalogo categoria={c} ordem={ordem} />;
}
