import { ChevronDown, MessageCircle } from "lucide-react";
import type { Metadata } from "next";
import { LinkIntencao } from "@/componentes/loja/link-intencao";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { Foto } from "@/componentes/foto";
import { BlocoPreco } from "@/componentes/loja/bloco-preco";
import { DadosEstruturados } from "@/componentes/loja/dados-estruturados";
import { SemFoto } from "@/componentes/loja/estrela";
import { Galeria } from "@/componentes/loja/galeria";
import { GradeProdutos } from "@/componentes/loja/grade-produtos";
import { PainelCompra } from "@/componentes/loja/painel-compra";
import { linkWhatsapp } from "@/componentes/loja/whatsapp";
import { FotoCompartilhada } from "@/componentes/movimento/foto-compartilhada";
import { urlFoto } from "@/dominio/foto";
import { precoVigente } from "@/dominio/preco";
import { URL_SITE } from "@/dominio/site";
import { listarProdutos, obterConfigPublica, obterProduto } from "@/servidor/catalogo";

type Params = PageProps<"/p/[slug]">["params"];

/** Nenhuma peça é montada no build: cada uma vira página em cache na primeira visita. */
export function generateStaticParams() {
  return [];
}

const peca = async (params: Params) => (await obterProduto((await params).slug)) ?? notFound();
const resumo = (texto: string) => (texto.length > 160 ? `${texto.slice(0, 157).trimEnd()}…` : texto);

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const p = await peca(params);
  const titulo = p.seoTitulo || p.nome;
  const descricao = resumo(p.seoDescricao || p.descricao || `${p.nome}, da Lumeliz Semijoias.`);
  const capa = p.fotos[0];
  return {
    title: titulo,
    description: descricao,
    alternates: { canonical: `/p/${p.slug}` },
    openGraph: {
      title: titulo,
      description: descricao,
      url: `/p/${p.slug}`,
      siteName: "Lumeliz Semijoias",
      locale: "pt_BR",
      ...(capa && { images: [{ url: urlFoto(capa.chave, 960), alt: capa.alt }] }),
    },
  };
}

function Recolhivel({ titulo, aberto, children }: { titulo: string; aberto?: boolean; children: ReactNode }) {
  return (
    <details open={aberto} className="group border-t border-linha">
      <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-4 text-xs font-medium tracking-[.14em] uppercase [&::-webkit-details-marker]:hidden">
        {titulo}
        <ChevronDown aria-hidden strokeWidth={1.5} className="size-5 transition-[rotate] duration-(--dur-base) group-open:rotate-180" />
      </summary>
      <div className="grid max-w-[68ch] gap-2 pb-4 text-marrom">{children}</div>
    </details>
  );
}

export default async function PaginaProduto({ params }: { params: Params }) {
  const p = await peca(params);
  const [config, daCategoria] = await Promise.all([
    obterConfigPublica(),
    listarProdutos({ categoriaSlug: p.categoria.slug, ordem: "vendidos" }),
  ]);
  // Até 4 da mesma categoria, com as disponíveis na frente.
  const combina = daCategoria
    .filter((x) => x.id !== p.id)
    .sort((a, b) => Number(a.esgotado) - Number(b.esgotado))
    .slice(0, 4);
  const url = `${URL_SITE}/p/${p.slug}`;
  const capa = p.fotos[0];

  return (
    <div className="grid gap-16 py-4 lg:py-8">
      <div className="grid gap-4">
        <nav aria-label="Você está em" className="flex flex-wrap items-center gap-x-2 text-sm text-marrom">
          <LinkIntencao href="/" className="inline-flex min-h-11 min-w-11 items-center underline-offset-4 hover:underline">
            Início
          </LinkIntencao>
          <span aria-hidden>/</span>
          <LinkIntencao href={`/c/${p.categoria.slug}`} className="inline-flex min-h-11 min-w-11 items-center underline-offset-4 hover:underline">
            {p.categoria.nome}
          </LinkIntencao>
        </nav>
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:gap-12">
          {capa ? (
            <Galeria
              fotos={p.fotos}
              primeira={
                <FotoCompartilhada produtoId={p.id}>
                  <div>
                    <Foto {...capa} prioridade tamanhos="(min-width: 1024px) 560px, 100vw" classeImagem="aspect-square object-cover" />
                  </div>
                </FotoCompartilhada>
              }
            />
          ) : (
            <FotoCompartilhada produtoId={p.id}>
              <div>
                <SemFoto />
              </div>
            </FotoCompartilhada>
          )}
          <div className="grid min-w-0 content-start gap-5">
            <div className="grid gap-2">
              {(p.esgotado || p.novo) && (
                <p className="text-xs font-medium tracking-[.14em] text-ouro-texto uppercase">{p.esgotado ? "Esgotado" : "Novo"}</p>
              )}
              <h1>{p.nome}</h1>
            </div>
            <BlocoPreco produto={p} config={config} tamanho="pagina" />
            <PainelCompra key={p.id} produtoId={p.id} opcoes={p.variacoes} />
            <a
              href={linkWhatsapp(config.whatsapp, `Olá! Tenho interesse na peça ${p.nome} (${url})`)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-13 items-center justify-center gap-2 rounded-peca border border-pix px-6 text-[13px] font-medium tracking-[.12em] text-pix uppercase transition-[background-color,scale] duration-(--dur-toque) hover:bg-creme motion-safe:active:scale-[.97]"
            >
              <MessageCircle aria-hidden strokeWidth={1.5} className="size-5" />
              Tirar dúvida no WhatsApp
            </a>
            <div>
              {(p.descricao || p.materialBanho) && (
                <Recolhivel titulo="Descrição" aberto>
                  {p.descricao && <p className="whitespace-pre-line">{p.descricao}</p>}
                  {p.materialBanho && <p>Material e banho: {p.materialBanho}</p>}
                </Recolhivel>
              )}
              {p.medidas && (
                <Recolhivel titulo="Medidas">
                  <p className="whitespace-pre-line">{p.medidas}</p>
                </Recolhivel>
              )}
              <Recolhivel titulo="Garantia e cuidados">
                {p.garantia && <p className="whitespace-pre-line">{p.garantia}</p>}
                <p>Evite perfume, cremes e água do mar. Guarde cada peça separada, longe da umidade, e limpe com uma flanela seca.</p>
                <p>Você tem 7 dias depois de receber para desistir da compra.</p>
              </Recolhivel>
            </div>
          </div>
        </div>
      </div>
      {combina.length > 0 && (
        <section aria-labelledby="combina" className="grid gap-6">
          <h2 id="combina">Combina com</h2>
          <GradeProdutos produtos={combina} config={config} />
        </section>
      )}
      <DadosEstruturados
        dados={{
          "@context": "https://schema.org",
          "@type": "Product",
          name: p.nome,
          description: p.descricao || undefined,
          image: p.fotos.map((f) => URL_SITE + urlFoto(f.chave, 960)),
          sku: p.variacoes[0]?.sku,
          brand: { "@type": "Brand", name: "Lumeliz Semijoias" },
          offers: {
            "@type": "Offer",
            url,
            priceCurrency: "BRL",
            price: (precoVigente(p, new Date()).centavos / 100).toFixed(2),
            availability: `https://schema.org/${p.esgotado ? "OutOfStock" : "InStock"}`,
            itemCondition: "https://schema.org/NewCondition",
          },
        }}
      />
    </div>
  );
}
