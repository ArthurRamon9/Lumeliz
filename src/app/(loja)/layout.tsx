import type { Metadata, Viewport } from "next";
import { LinkIntencao } from "@/componentes/loja/link-intencao";
import { ViewTransition } from "react";
import { PAINEL_CATEGORIAS } from "@/componentes/loja/abrir-painel";
import { BuscaDialogo } from "@/componentes/loja/busca-dialogo";
import { Cabecalho } from "@/componentes/loja/cabecalho";
import { Faixa } from "@/componentes/loja/faixa";
import { MenuInferior } from "@/componentes/loja/menu-inferior";
import { Painel } from "@/componentes/loja/painel";
import { Rodape } from "@/componentes/loja/rodape";
import { SacolaPainel } from "@/componentes/loja/sacola-painel";
import { WhatsappFlutuante } from "@/componentes/loja/whatsapp-flutuante";
import { formatarReais } from "@/dominio/preco";
import { URL_SITE } from "@/dominio/site";
import { listarCategorias, obterConfigPublica, obterVitrine, type ConfigPublica } from "@/servidor/catalogo";

export const viewport: Viewport = { viewportFit: "cover" };

/**
 * Páginas da loja ficam prontas em cache (ISR). O painel renova na hora pelas etiquetas
 * `catalogo` e `produto:<slug>`; os 10 min cobrem promoções que começam ou acabam pela data.
 */
export const revalidate = 600;

export async function generateMetadata(): Promise<Metadata> {
  const { lancado } = await obterVitrine();
  return {
    metadataBase: new URL(URL_SITE),
    title: { template: "%s · Lumeliz Semijoias", default: "Lumeliz Semijoias" },
    openGraph: { siteName: "Lumeliz Semijoias", locale: "pt_BR", type: "website" },
    robots: { index: lancado, follow: lancado },
  };
}

/** Só promessas que saem da configuração da loja. */
function frasesDaFaixa(c: ConfigPublica) {
  return [
    c.descontoPixPct > 0 && `${c.descontoPixPct}% de desconto no Pix`,
    c.maxParcelasSemJuros > 1 && `Até ${c.maxParcelasSemJuros}x sem juros no cartão`,
    c.freteGratisAcimaCentavos > 0 && `Frete grátis a partir de ${formatarReais(c.freteGratisAcimaCentavos)}`,
    "Enviamos para todo o Brasil pelos Correios",
  ].filter((f) => typeof f === "string");
}

export default async function LayoutLoja({ children }: LayoutProps<"/">) {
  const [categorias, config] = await Promise.all([listarCategorias(), obterConfigPublica()]);
  return (
    <>
      <a
        href="#conteudo"
        className="sr-only z-50 rounded-peca bg-cafe px-4 py-3 text-branco focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        Pular para o conteúdo
      </a>
      <Faixa frases={frasesDaFaixa(config)} />
      <Cabecalho categorias={categorias} />
      <ViewTransition>
        <main id="conteudo" className="mx-auto min-h-[60dvh] max-w-7xl px-4 md:px-6 lg:px-10">
          {children}
        </main>
      </ViewTransition>
      <Rodape categorias={categorias} config={config} />
      <MenuInferior />
      <WhatsappFlutuante numero={config.whatsapp} />
      <BuscaDialogo />
      <Painel id={PAINEL_CATEGORIAS} titulo="Categorias" posicao="inferior">
        <ul className="grid">
          {categorias.map((c) => (
            <li key={c.id} className="border-t border-linha">
              <LinkIntencao href={`/c/${c.slug}`} className="flex min-h-12 items-center">
                {c.nome}
              </LinkIntencao>
            </li>
          ))}
        </ul>
      </Painel>
      <SacolaPainel config={config} />
    </>
  );
}
