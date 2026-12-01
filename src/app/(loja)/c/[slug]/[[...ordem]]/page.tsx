import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ListaCatalogo } from "@/componentes/loja/lista-catalogo";
import { ordemDoCaminho } from "@/dominio/ordens";
import { listarCategorias } from "@/servidor/catalogo";

type Props = PageProps<"/c/[slug]/[[...ordem]]">;

/** Nada é montado no build: cada categoria e ordem vira página em cache na primeira visita. */
export function generateStaticParams() {
  return [];
}

async function ler(params: Props["params"]) {
  const { slug, ordem } = await params;
  const c = (await listarCategorias()).find((x) => x.slug === slug);
  const o = ordemDoCaminho(ordem);
  if (!c || !o) notFound();
  return { c, o };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { c, o } = await ler(params);
  return {
    title: c.nome,
    description: `${c.nome} da Lumeliz Semijoias, com preço no Pix e parcelado. Enviamos para todo o Brasil.`,
    alternates: { canonical: `/c/${c.slug}` },
    // As outras ordens repetem a mesma lista: só a padrão vai para os buscadores.
    ...(o !== "novidades" && { robots: { index: false } }),
  };
}

export default async function PaginaCategoria({ params }: Props) {
  const { c, o } = await ler(params);
  return <ListaCatalogo categoria={c} ordem={o} />;
}
