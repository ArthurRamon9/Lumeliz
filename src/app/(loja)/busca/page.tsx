import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { lerParametros, ListaCatalogo } from "@/componentes/loja/lista-catalogo";
import { caminhoComOrdem } from "@/dominio/ordens";

export async function generateMetadata({ searchParams }: PageProps<"/busca">): Promise<Metadata> {
  const { busca } = lerParametros(await searchParams);
  return {
    title: `Busca: ${busca}`,
    alternates: { canonical: "/pecas" },
    // Resultado de busca não vai para os buscadores.
    robots: { index: false },
  };
}

/** Só a busca com termo é montada a cada pedido; sem termo, a lista em cache de /pecas. */
export default async function PaginaBusca({ searchParams }: PageProps<"/busca">) {
  const { busca, ordem } = lerParametros(await searchParams);
  if (!busca) redirect(caminhoComOrdem("/pecas", ordem));
  return <ListaCatalogo busca={busca} ordem={ordem} />;
}
