import { LinkIntencao } from "./link-intencao";
import { z } from "zod";
import { caminhoComOrdem, ORDENS, type Ordem } from "@/dominio/ordens";
import { listarCategorias, listarProdutos, obterConfigPublica } from "@/servidor/catalogo";
import { GradeProdutos } from "./grade-produtos";
import { Ordenar } from "./ordenar";

const um = z.string().trim().max(60).catch("");
const ordemValida = z.enum(ORDENS.map((o) => o.valor) as [Ordem, ...Ordem[]]).catch("novidades");

export const lerParametros = (p: Record<string, string | string[] | undefined>) => ({
  busca: um.parse(p.q),
  ordem: ordemValida.parse(p.ordem),
});

type Props = { categoria?: { slug: string; nome: string }; busca?: string; ordem: Ordem };

/** Corpo das páginas de categoria, de todas as peças e de busca. */
export async function ListaCatalogo({ categoria, busca, ordem }: Props) {
  const [categorias, config, produtos] = await Promise.all([
    listarCategorias(),
    obterConfigPublica(),
    listarProdutos({ categoriaSlug: categoria?.slug, busca, ordem }),
  ]);
  const novidades = produtos.length ? [] : (await listarProdutos({ ordem: "novidades" })).slice(0, 4);
  const caminho = busca ? "/busca" : categoria ? `/c/${categoria.slug}` : "/pecas";
  // Trocar de categoria mantém a ordem escolhida.
  const chips = [
    { href: caminhoComOrdem("/pecas", ordem), nome: "Todas", atual: !categoria && !busca },
    ...categorias.map((c) => ({ href: caminhoComOrdem(`/c/${c.slug}`, ordem), nome: c.nome, atual: c.slug === categoria?.slug })),
  ];

  return (
    <div className="grid gap-6 py-8 lg:py-12">
      <div className="grid gap-1">
        <h1>{categoria?.nome ?? (busca ? `Busca: “${busca}”` : "Todas as peças")}</h1>
        <p role="status" className="text-sm text-marrom">
          {produtos.length} {produtos.length === 1 ? "peça" : "peças"}
        </p>
      </div>
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-4">
        <nav aria-label="Filtrar por categoria" className="flex flex-wrap gap-2">
          {chips.map((c) => (
            <LinkIntencao
              key={c.href}
              href={c.href}
              aria-current={c.atual ? "page" : undefined}
              className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-peca border border-linha px-4 text-sm transition-colors duration-(--dur-toque) hover:bg-creme aria-[current=page]:border-cafe aria-[current=page]:bg-creme-2"
            >
              {c.nome}
            </LinkIntencao>
          ))}
        </nav>
        {produtos.length > 1 && <Ordenar caminho={caminho} busca={busca} ordem={ordem} />}
      </div>
      {produtos.length > 0 ? (
        <section aria-labelledby="pecas-da-lista">
          {/* Os cards usam h3: o h2 escondido mantém a ordem dos títulos para leitores de tela. */}
          <h2 id="pecas-da-lista" className="sr-only">
            Peças
          </h2>
          <GradeProdutos produtos={produtos} config={config} />
        </section>
      ) : (
        <div className="grid gap-8">
          <div className="grid justify-items-start gap-2 border-y border-linha py-8">
            <p className="font-titulo text-[26px]/[32px]">
              {busca ? `Não encontramos “${busca}”.` : "Nenhuma peça aqui por enquanto."}
            </p>
            <LinkIntencao href="/pecas" className="inline-flex min-h-11 items-center underline underline-offset-4">
              Veja as novidades
            </LinkIntencao>
          </div>
          {novidades.length > 0 && (
            <section aria-labelledby="novidades" className="grid gap-4">
              <h2 id="novidades">Novidades</h2>
              <GradeProdutos produtos={novidades} config={config} />
            </section>
          )}
        </div>
      )}
    </div>
  );
}
