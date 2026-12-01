import { House, LayoutGrid, Search } from "lucide-react";
import { LinkIntencao } from "./link-intencao";
import { PAINEL_BUSCA, PAINEL_CATEGORIAS, PAINEL_SACOLA } from "./abrir-painel";
import { BotaoPainel } from "./botao-painel";
import { IconeSacola } from "./contador-sacola";

const item = "grid min-h-16 cursor-pointer content-center justify-items-center gap-1 text-xs hover:bg-creme-2";
const botoes = [
  { painel: PAINEL_CATEGORIAS, rotulo: "Categorias", Icone: LayoutGrid },
  { painel: PAINEL_BUSCA, rotulo: "Buscar", Icone: Search },
];

export function MenuInferior() {
  return (
    <nav
      aria-label="Menu inferior"
      className="menu-inferior fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-linha bg-papel pb-[env(safe-area-inset-bottom)] lg:hidden"
    >
      <LinkIntencao href="/" className={item}>
        <House aria-hidden strokeWidth={1.5} className="size-5" />
        Início
      </LinkIntencao>
      {botoes.map(({ painel, rotulo, Icone }) => (
        <BotaoPainel key={painel} painel={painel} className={item}>
          <Icone aria-hidden strokeWidth={1.5} className="size-5" />
          {rotulo}
        </BotaoPainel>
      ))}
      <BotaoPainel painel={PAINEL_SACOLA} className={item}>
        <IconeSacola className="size-5" />
        <span aria-hidden>Sacola</span>
      </BotaoPainel>
    </nav>
  );
}
