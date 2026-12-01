import type { Metadata } from "next";
import { lerParametros, ListaCatalogo } from "@/componentes/loja/lista-catalogo";

export async function generateMetadata({ searchParams }: PageProps<"/busca">): Promise<Metadata> {
  const { busca } = lerParametros(await searchParams);
  return {
    title: busca ? `Busca: ${busca}` : "Todas as peças",
    description: "Todas as semijoias da Lumeliz, com preço no Pix e parcelado.",
    alternates: { canonical: "/busca" },
    // Resultado de busca não vai para os buscadores.
    ...(busca && { robots: { index: false } }),
  };
}

export default async function PaginaBusca({ searchParams }: PageProps<"/busca">) {
  const { busca, ordem } = lerParametros(await searchParams);
  return <ListaCatalogo busca={busca || undefined} ordem={ordem} />;
}
