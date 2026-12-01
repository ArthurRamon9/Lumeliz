import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ListaCatalogo } from "@/componentes/loja/lista-catalogo";
import { ordemDoCaminho } from "@/dominio/ordens";

type Props = PageProps<"/pecas/[[...ordem]]">;

/** Todas as peças, em cache. A busca com termo continua em /busca, que é montada a cada pedido. */
export function generateStaticParams() {
  return [];
}

async function ordem(params: Props["params"]) {
  return ordemDoCaminho((await params).ordem) ?? notFound();
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const o = await ordem(params);
  return {
    title: "Todas as peças",
    description: "Todas as semijoias da Lumeliz, com preço no Pix e parcelado.",
    alternates: { canonical: "/pecas" },
    ...(o !== "novidades" && { robots: { index: false } }),
  };
}

export default async function TodasAsPecas({ params }: Props) {
  return <ListaCatalogo ordem={await ordem(params)} />;
}
