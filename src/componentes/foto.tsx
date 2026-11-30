"use client";

import { LARGURAS, urlFoto } from "@/dominio/foto";

type Props = {
  chave: string;
  alt: string;
  largura: number;
  altura: number;
  /** Atributo `sizes`: quanto da tela a foto ocupa, ex.: "(min-width: 768px) 50vw, 100vw". */
  tamanhos: string;
  prioridade?: boolean;
  /** Classes da moldura (tamanho, proporção). */
  className?: string;
  /** Classes da imagem dentro da moldura (ex.: object-cover). */
  classeImagem?: string;
};

/** Marca a foto como carregada direto no elemento: sem estado, sem nova renderização. */
function marcarPronta(img: HTMLImageElement | null) {
  if (img?.complete && img.naturalWidth > 0) img.dataset.pronta = "";
}

/**
 * Foto de produto: várias larguras, fundo creme reservado (CLS zero) e surgimento suave ao carregar.
 * A foto principal (`prioridade`) aparece sem transição, para não atrasar o LCP.
 */
export function Foto({ chave, alt, largura, altura, tamanhos, prioridade = false, className = "", classeImagem = "" }: Props) {
  const maiores = LARGURAS.filter((w) => w <= largura);
  const larguras = maiores.length ? maiores : [LARGURAS[0]];
  const surgir = prioridade ? "" : "opacity-0 transition-opacity duration-(--dur-base) ease-saida data-pronta:opacity-100";
  return (
    <span className={`block overflow-hidden bg-creme ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element -- otimização própria pela rota /img */}
      <img
        ref={marcarPronta}
        src={urlFoto(chave, 640)}
        srcSet={larguras.map((w) => `${urlFoto(chave, w)} ${w}w`).join(", ")}
        sizes={tamanhos}
        alt={alt}
        width={largura}
        height={altura}
        loading={prioridade ? "eager" : "lazy"}
        fetchPriority={prioridade ? "high" : "auto"}
        decoding="async"
        onLoad={(e) => (e.currentTarget.dataset.pronta = "")}
        className={`block h-auto w-full ${surgir} ${classeImagem}`}
      />
    </span>
  );
}
