import { CircleAlert } from "lucide-react";
import { useId, type ComponentProps } from "react";

type Props = ComponentProps<"input"> & { rotulo: string; erro?: string; dica?: string };

/** Rótulo sempre visível acima, erro em `erro` abaixo com ícone (DESIGN.md). */
export function Campo({ rotulo, erro, dica, className = "", ...resto }: Props) {
  const id = useId();
  const idAjuda = `${id}-ajuda`;
  return (
    <div className="grid gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-cafe">
        {rotulo}
      </label>
      <input
        id={id}
        aria-invalid={erro ? true : undefined}
        aria-describedby={erro || dica ? idAjuda : undefined}
        className={`h-12 rounded-peca border border-linha bg-branco px-4 text-base text-cafe outline-none transition-colors duration-(--dur-toque) focus:border-cafe focus-visible:ring-2 focus-visible:ring-cafe/25 aria-invalid:border-erro ${className}`}
        {...resto}
      />
      {erro ? (
        <p id={idAjuda} className="flex items-center gap-1.5 text-sm text-erro">
          <CircleAlert aria-hidden size={16} strokeWidth={1.5} />
          {erro}
        </p>
      ) : (
        dica && (
          <p id={idAjuda} className="text-sm text-marrom">
            {dica}
          </p>
        )
      )}
    </div>
  );
}

/** Mensagem de erro do formulário inteiro, anunciada pelo leitor de tela. */
export function AvisoErro({ mensagem }: { mensagem?: string }) {
  return (
    <p role="alert" className="flex min-h-6 items-start gap-1.5 text-sm text-erro">
      {mensagem && (
        <>
          <CircleAlert aria-hidden size={16} strokeWidth={1.5} className="mt-0.5 shrink-0" />
          {mensagem}
        </>
      )}
    </p>
  );
}
