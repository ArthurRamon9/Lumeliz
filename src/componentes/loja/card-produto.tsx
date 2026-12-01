import { LinkIntencao } from "./link-intencao";
import { Foto } from "@/componentes/foto";
import { FotoCompartilhada } from "@/componentes/movimento/foto-compartilhada";
import { precoVigente } from "@/dominio/preco";
import type { ConfigPublica, ProdutoCard } from "@/servidor/catalogo";
import { BlocoPreco } from "./bloco-preco";
import { SemFoto } from "./estrela";
import { SeletorVariacao } from "./seletor-variacao";

const TAMANHOS = "(min-width: 1280px) 296px, (min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw";

function selos(p: ProdutoCard, agora: Date) {
  if (p.esgotado) return ["Esgotado"];
  const { descontoPct } = precoVigente(p, agora);
  return [p.novo && "Novo", descontoPct && `−${descontoPct}%`, p.estoque <= 3 && "Últimas"].filter(
    (s) => typeof s === "string",
  );
}

export function CardProduto({ produto, config }: { produto: ProdutoCard; config: ConfigPublica }) {
  const agora = new Date();
  const [capa, segunda] = produto.fotos;
  return (
    <article className="group relative grid content-start gap-2">
      <div className="relative">
        <FotoCompartilhada produtoId={produto.id}>
          <div>
            {capa ? (
              <Foto {...capa} tamanhos={TAMANHOS} classeImagem="aspect-square object-cover" />
            ) : (
              <SemFoto />
            )}
          </div>
        </FotoCompartilhada>
        {segunda && (
          // Só no computador (o celular nem baixa): a 2ª foto aparece com o ponteiro em cima.
          <div className="absolute inset-0 hidden opacity-0 transition-opacity duration-(--dur-base) ease-saida group-hover:opacity-100 lg:block">
            <Foto {...segunda} alt="" tamanhos={TAMANHOS} classeImagem="aspect-square object-cover" />
          </div>
        )}
        <ul className="absolute top-2 left-2 flex flex-wrap gap-1">
          {selos(produto, agora).map((s) => (
            <li key={s} className="rounded-peca bg-papel px-2 py-1 text-xs font-medium tracking-[.08em] uppercase">
              {s}
            </li>
          ))}
        </ul>
        {!produto.esgotado && (
          <div className="absolute right-2 bottom-2 z-10">
            <SeletorVariacao produtoId={produto.id} nome={produto.nome} opcoes={produto.opcoes} />
          </div>
        )}
      </div>
      <h3 className="font-texto text-sm/5 font-normal">
        {/* O link cobre o card inteiro; o "+" fica por cima. */}
        <LinkIntencao href={`/p/${produto.slug}`} className="line-clamp-2 underline-offset-4 group-hover:underline after:absolute after:inset-0">
          {produto.nome}
        </LinkIntencao>
      </h3>
      <BlocoPreco produto={produto} config={config} agora={agora} />
    </article>
  );
}
