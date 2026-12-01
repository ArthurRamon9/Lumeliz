import { Search, ShoppingBag } from "lucide-react";
import Link from "next/link";
import type { Categoria } from "@/servidor/catalogo";
import { PAINEL_BUSCA, PAINEL_SACOLA } from "./abrir-painel";
import { BotaoPainel } from "./botao-painel";
import { EsconderAoRolar } from "./esconder-ao-rolar";

const botao = "grid size-11 cursor-pointer place-items-center rounded-peca hover:bg-creme-2";

export function Cabecalho({ categorias }: { categorias: Categoria[] }) {
  return (
    <EsconderAoRolar>
      <div className="mx-auto grid h-16 max-w-7xl grid-cols-[1fr_auto_1fr] items-center gap-4 px-4 md:px-6 lg:h-20 lg:px-10">
        <nav aria-label="Categorias" className="hidden min-w-0 flex-wrap gap-x-5 lg:flex">
          {categorias.map((c) => (
            <Link
              key={c.id}
              href={`/c/${c.slug}`}
              className="inline-flex min-h-11 min-w-11 items-center justify-center text-sm underline-offset-8 hover:underline"
            >
              {c.nome}
            </Link>
          ))}
        </nav>
        <Link href="/" className="col-start-2 grid min-h-11 place-items-center">
          {/* eslint-disable-next-line @next/next/no-img-element -- logo pequeno e já otimizado */}
          <img src="/marca/logo.webp" alt="Lumeliz Semijoias" width={393} height={90} className="h-7 w-auto lg:h-8" />
        </Link>
        <div className="col-start-3 -mr-2 flex justify-end">
          <BotaoPainel id="botao-busca" painel={PAINEL_BUSCA} aria-label="Buscar" aria-keyshortcuts="/" className={botao}>
            <Search aria-hidden strokeWidth={1.5} />
          </BotaoPainel>
          {/* A contagem de itens entra com a sacola (Tarefa 11). */}
          <BotaoPainel painel={PAINEL_SACOLA} aria-label="Sacola" className={botao}>
            <ShoppingBag aria-hidden strokeWidth={1.5} />
          </BotaoPainel>
        </div>
      </div>
    </EsconderAoRolar>
  );
}
