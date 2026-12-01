import { CreditCard, QrCode, RotateCcw, Truck } from "lucide-react";
import type { Metadata } from "next";
import { LinkIntencao } from "@/componentes/loja/link-intencao";
import { Foto } from "@/componentes/foto";
import { DadosEstruturados } from "@/componentes/loja/dados-estruturados";
import { SemFoto } from "@/componentes/loja/estrela";
import { GradeProdutos } from "@/componentes/loja/grade-produtos";
import { Revelar } from "@/componentes/movimento/revelar";
import { formatarReais } from "@/dominio/preco";
import { INSTAGRAM, URL_SITE } from "@/dominio/site";
import { listarCategorias, listarProdutos, obterConfigPublica, obterVitrine } from "@/servidor/catalogo";

export const metadata: Metadata = {
  title: { absolute: "Lumeliz Semijoias · Brincos, colares, anéis e pulseiras" },
  description: "Semijoias escolhidas peça por peça, com desconto no Pix e parcelamento. Enviamos para todo o Brasil pelos Correios.",
  alternates: { canonical: "/" },
};

const cta =
  "inline-flex min-h-13 items-center justify-center rounded-peca px-8 text-[13px] font-medium tracking-[.12em] uppercase transition-[background-color,scale] duration-(--dur-toque) motion-safe:active:scale-[.97]";
const sobretitulo = "text-xs font-medium tracking-[.14em] text-ouro-texto uppercase";
/** Sangra a margem do conteúdo para a seção ocupar a largura toda dele. */
const sangrar = "-mx-4 md:-mx-6 lg:-mx-10";

export default async function Inicio() {
  const [vitrine, config, categorias, produtos] = await Promise.all([
    obterVitrine(),
    obterConfigPublica(),
    listarCategorias(),
    listarProdutos({ ordem: "vendidos" }),
  ]);
  const destaques = produtos.filter((p) => p.destaque).slice(0, 8);
  const escolhidas = destaques.length ? destaques : produtos.slice(0, 8);
  // As fotos do início saem das próprias peças: a de destaque no topo, um colar no editorial.
  const comFoto = produtos.filter((p) => p.fotos.length);
  const fotoTopo = comFoto[0]?.fotos[0];
  const fotoEditorial = (comFoto.find((p) => p.categoriaSlug === "colares" && p.fotos[0] !== fotoTopo) ?? comFoto[1])?.fotos[0];
  const comPecas = categorias.filter((c) => produtos.some((p) => p.categoriaSlug === c.slug));

  const confianca = [
    config.freteGratisAcimaCentavos > 0 && {
      Icone: Truck,
      titulo: "Frete grátis",
      texto: `A partir de ${formatarReais(config.freteGratisAcimaCentavos)}`,
    },
    config.descontoPixPct > 0 && { Icone: QrCode, titulo: `${config.descontoPixPct}% no Pix`, texto: "Desconto à vista" },
    config.maxParcelasSemJuros > 1 && {
      Icone: CreditCard,
      titulo: `Até ${config.maxParcelasSemJuros}x`,
      texto: "Sem juros no cartão",
    },
    { Icone: RotateCcw, titulo: "7 dias", texto: "Para desistir da compra" },
  ].filter((i) => typeof i === "object");

  return (
    <div className="grid gap-16 lg:gap-24">
      <section className={`${sangrar} grid items-stretch border-b border-linha lg:grid-cols-2`}>
        <div className="grid content-center justify-items-start gap-4 px-4 py-10 md:px-6 lg:order-1 lg:px-10 lg:py-24">
          <p className={sobretitulo}>{vitrine.heroOlho}</p>
          <h1 className="text-[44px]/[48px] lg:text-[64px]/[68px]">{vitrine.heroTitulo}</h1>
          <p className="max-w-md text-marrom">{vitrine.heroTexto}</p>
          <LinkIntencao href="/pecas" className={`${cta} bg-cafe text-branco hover:bg-cafe-2 max-md:w-full`}>
            Ver a coleção
          </LinkIntencao>
        </div>
        <div className="grid bg-creme lg:order-2">
          {fotoTopo ? (
            <Foto
              {...fotoTopo}
              prioridade
              tamanhos="(min-width: 1024px) 50vw, 100vw"
              classeImagem="aspect-square object-cover md:aspect-[16/10] lg:aspect-square"
            />
          ) : (
            <SemFoto className="aspect-square md:aspect-[16/10] lg:aspect-square" />
          )}
        </div>
      </section>

      <ul aria-label="Por que comprar na Lumeliz" className="-mt-8 grid grid-cols-2 gap-x-4 gap-y-6 lg:-mt-16 lg:grid-cols-4">
        {confianca.map(({ Icone, titulo, texto }) => (
          <li key={titulo} className="flex items-start gap-3 text-sm/5">
            <Icone aria-hidden strokeWidth={1.5} className="size-6 shrink-0 text-ouro" />
            <span className="grid">
              <b>{titulo}</b>
              <span className="text-marrom">{texto}</span>
            </span>
          </li>
        ))}
      </ul>

      <section aria-labelledby="categorias" className="grid gap-6">
        <div className="grid gap-1">
          <p className={sobretitulo}>Encontre a sua</p>
          <h2 id="categorias">Compre por categoria</h2>
        </div>
        <ul className="grid grid-cols-2 gap-3 md:grid-cols-[repeat(auto-fit,minmax(10rem,1fr))] lg:gap-6">
          {(comPecas.length ? comPecas : categorias).map((c, i) => {
            const foto = comFoto.find((p) => p.categoriaSlug === c.slug)?.fotos[0];
            return (
              <li key={c.id} className="min-w-0">
                <Revelar ordem={i}>
                  <LinkIntencao href={`/c/${c.slug}`} className="group grid gap-2">
                    {foto ? (
                      <Foto {...foto} alt="" tamanhos="(min-width: 768px) 25vw, 50vw" classeImagem="aspect-[4/5] object-cover" />
                    ) : (
                      <SemFoto className="aspect-[4/5]" />
                    )}
                    <span className="flex min-h-11 items-center justify-center font-titulo text-[22px] underline-offset-8 group-hover:underline">
                      {c.nome}
                    </span>
                  </LinkIntencao>
                </Revelar>
              </li>
            );
          })}
        </ul>
      </section>

      {escolhidas.length > 0 && (
        <section aria-labelledby="queridinhas" className="grid scroll-mt-24 gap-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="grid gap-1">
              <p className={sobretitulo}>{destaques.length ? "As mais amadas" : "Acabaram de chegar"}</p>
              <h2 id="queridinhas">{destaques.length ? "Queridinhas da Lumeliz" : "Novidades"}</h2>
            </div>
            <LinkIntencao href="/pecas" className="inline-flex min-h-11 items-center underline underline-offset-4">
              Ver todas as peças
            </LinkIntencao>
          </div>
          <GradeProdutos produtos={escolhidas} config={config} />
        </section>
      )}

      <section aria-labelledby="editorial" className={`${sangrar} grid bg-creme-2 lg:grid-cols-2`}>
        {fotoEditorial ? (
          <Foto {...fotoEditorial} tamanhos="(min-width: 1024px) 50vw, 100vw" classeImagem="aspect-[4/3.6] object-cover" />
        ) : (
          <SemFoto className="aspect-[4/3.6]" />
        )}
        <div className="grid content-center justify-items-start gap-4 px-4 py-12 md:px-6 lg:px-20">
          <p className={sobretitulo}>{vitrine.editorialOlho}</p>
          <h2 id="editorial">{vitrine.editorialTitulo}</h2>
          <p className="max-w-md text-marrom">{vitrine.editorialTexto}</p>
          <LinkIntencao href="/c/colares" className={`${cta} border border-cafe hover:bg-creme`}>
            Ver colares
          </LinkIntencao>
        </div>
      </section>

      {/* Sem avaliações reais ainda: o convite é para o Instagram. */}
      <section aria-labelledby="instagram" className="grid justify-items-center gap-3 text-center">
        <p className={sobretitulo}>Veja de pertinho</p>
        <h2 id="instagram">Acompanhe a Lumeliz no Instagram</h2>
        <p className="max-w-md text-marrom">Chegadas, combinações e as peças no dia a dia.</p>
        <a href={INSTAGRAM} target="_blank" rel="noopener noreferrer" className={`${cta} border border-cafe hover:bg-creme-2`}>
          @lumelizsemijoias
        </a>
      </section>

      <DadosEstruturados
        dados={{
          "@context": "https://schema.org",
          "@type": "Store",
          name: "Lumeliz Semijoias",
          url: URL_SITE,
          image: `${URL_SITE}/marca/logo.webp`,
          address: { "@type": "PostalAddress", addressLocality: "São Leopoldo", addressRegion: "RS", addressCountry: "BR" },
          telephone: `+${config.whatsapp}`,
          sameAs: [INSTAGRAM],
        }}
      />
    </div>
  );
}
