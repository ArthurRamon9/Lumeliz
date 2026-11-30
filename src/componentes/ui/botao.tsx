import type { ComponentProps } from "react";

const variantes = {
  primario: "bg-cafe text-branco hover:bg-cafe-2",
  secundario: "border border-cafe text-cafe hover:bg-creme-2",
  discreto: "text-cafe underline underline-offset-4 hover:text-ouro-texto",
  whatsapp: "border border-pix text-pix hover:bg-creme",
};

const tamanhos = { m: "min-h-12 px-6", g: "min-h-13 px-8" };

type Props = ComponentProps<"button"> & {
  variante?: keyof typeof variantes;
  tamanho?: keyof typeof tamanhos;
  carregando?: boolean;
  textoCarregando?: string;
};

export function Botao({
  variante = "primario",
  tamanho = "m",
  carregando = false,
  textoCarregando = "Aguarde…",
  className = "",
  disabled,
  children,
  type = "button",
  ...resto
}: Props) {
  return (
    <button
      {...resto}
      type={type}
      disabled={disabled || carregando}
      aria-busy={carregando || undefined}
      className={`inline-grid cursor-pointer place-items-center rounded-peca text-[13px] font-medium tracking-[.12em] uppercase transition-[background-color,color,scale,opacity] duration-(--dur-toque) ease-saida motion-safe:active:scale-[.97] disabled:cursor-default ${carregando ? "" : "disabled:opacity-40"} ${variantes[variante]} ${tamanhos[tamanho]} ${className}`}
    >
      {/* Os dois textos ocupam a mesma célula, então a largura não muda ao carregar. */}
      <span className={`col-start-1 row-start-1 ${carregando ? "invisible" : ""}`}>{children}</span>
      <span className={`col-start-1 row-start-1 ${carregando ? "" : "invisible"}`}>{textoCarregando}</span>
    </button>
  );
}
