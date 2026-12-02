import { LinkIntencao } from "./link-intencao";
import type { Categoria, ConfigPublica } from "@/servidor/catalogo";
import { linkWhatsapp } from "./whatsapp";

const INSTAGRAM = "https://www.instagram.com/lumelizsemijoias/";
const link = "inline-flex min-h-11 min-w-11 items-center underline-offset-4 hover:underline";
const titulo = "text-xs font-medium tracking-[.14em] uppercase";

export function Rodape({ categorias, config }: { categorias: Categoria[]; config: ConfigPublica }) {
  return (
    // O espaço de baixo deixa o fim do rodapé livre do menu inferior e do botão do WhatsApp.
    <footer className="mt-16 bg-cafe pb-[calc(10rem+env(safe-area-inset-bottom))] text-creme lg:mt-24 lg:pb-24 [&_:focus-visible]:outline-creme">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 md:grid-cols-3 md:px-6 lg:px-10">
        <div className="grid content-start gap-2">
          <p className="font-titulo text-[26px]/[32px] font-medium">Lumeliz Semijoias</p>
          <p className="text-sm">São Leopoldo, RS. Enviamos para todo o Brasil pelos Correios.</p>
        </div>
        <nav aria-label="Rodapé" className="grid content-start justify-items-start">
          <p className={titulo}>Categorias</p>
          {categorias.map((c) => (
            <LinkIntencao key={c.id} href={`/c/${c.slug}`} className={link}>
              {c.nome}
            </LinkIntencao>
          ))}
        </nav>
        <div className="grid content-start justify-items-start">
          <p className={titulo}>Atendimento</p>
          <a href={linkWhatsapp(config.whatsapp)} target="_blank" rel="noopener noreferrer" className={link}>
            WhatsApp
          </a>
          <a href={INSTAGRAM} target="_blank" rel="noopener noreferrer" className={link}>
            Instagram @lumelizsemijoias
          </a>
          <p className="pt-2 text-sm">Pagamento por Pix ou cartão de crédito.</p>
        </div>
      </div>
      <p data-testid="fim-rodape" className="mx-auto max-w-7xl border-t border-cafe-2 px-4 pt-4 text-sm md:px-6 lg:px-10">
        {config.razaoSocial ?? "Lumeliz Semijoias"} · CNPJ {config.cnpj ?? "em breve"}
      </p>
    </footer>
  );
}
