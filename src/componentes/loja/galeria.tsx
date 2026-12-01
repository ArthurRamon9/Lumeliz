"use client";

import { useRef, useState, type ReactNode } from "react";
import { Foto } from "@/componentes/foto";
import { urlFoto } from "@/dominio/foto";

type Imagem = { chave: string; alt: string; largura: number; altura: number };

/**
 * Fotos lado a lado com encaixe: no celular arrasta com o dedo, no computador há miniaturas
 * e o clique amplia seguindo o ponteiro. `primeira` vem do servidor com a transição de página.
 */
export function Galeria({ fotos, primeira }: { fotos: Imagem[]; primeira: ReactNode }) {
  const trilho = useRef<HTMLDivElement>(null);
  const [atual, setAtual] = useState(0);
  const [ampliada, setAmpliada] = useState(false);

  const ir = (n: number) => {
    const el = trilho.current!;
    setAmpliada(false);
    el.scrollTo({ left: n * el.clientWidth });
  };

  return (
    <div className="grid min-w-0 content-start gap-3 md:max-lg:mx-auto md:max-lg:w-full md:max-lg:max-w-lg lg:grid-cols-[5rem_minmax(0,1fr)]">
      <div className="relative min-w-0 lg:order-2">
        <div
          ref={trilho}
          onScroll={(e) => setAtual(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
          className="flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] motion-safe:scroll-smooth"
        >
          {fotos.map((f, i) => (
            <div
              key={f.chave}
              className={`w-full shrink-0 snap-start overflow-hidden ${ampliada ? "pointer-fine:cursor-zoom-out" : "pointer-fine:cursor-zoom-in"}`}
              onClick={(e) => {
                if (!window.matchMedia("(pointer: fine)").matches) return;
                const img = e.currentTarget.querySelector("img")!;
                // Pede a versão grande antes de ampliar.
                img.sizes = "1600px";
                setAmpliada((a) => !a);
              }}
              onPointerMove={(e) => {
                if (!ampliada) return;
                const r = e.currentTarget.getBoundingClientRect();
                e.currentTarget.style.setProperty("--x", `${((e.clientX - r.left) / r.width) * 100}%`);
                e.currentTarget.style.setProperty("--y", `${((e.clientY - r.top) / r.height) * 100}%`);
              }}
              onPointerLeave={() => setAmpliada(false)}
            >
              <div
                className={`origin-[var(--x,50%)_var(--y,50%)] transition-[scale] duration-(--dur-base) ease-saida ${ampliada && i === atual ? "scale-200" : ""}`}
              >
                {i === 0 ? (
                  primeira
                ) : (
                  <Foto {...f} tamanhos="(min-width: 1024px) 560px, 100vw" classeImagem="aspect-square object-cover" />
                )}
              </div>
            </div>
          ))}
        </div>
        {fotos.length > 1 && (
          <p aria-hidden className="absolute right-2 bottom-2 rounded-peca bg-papel px-2 py-1 text-xs tabular-nums lg:hidden">
            {atual + 1}/{fotos.length}
          </p>
        )}
      </div>
      {fotos.length > 1 && (
        <ul className="hidden content-start gap-2 lg:grid">
          {fotos.map((f, i) => (
            <li key={f.chave}>
              <button
                type="button"
                aria-label={`Ver foto ${i + 1} de ${fotos.length}`}
                aria-current={i === atual}
                onClick={() => ir(i)}
                className="block w-full cursor-pointer border border-transparent aria-[current=true]:border-cafe"
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- miniatura já reduzida pela rota /img */}
                <img src={urlFoto(f.chave, 320)} alt="" width={80} height={80} loading="lazy" className="aspect-square w-full object-cover" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
