import { CircleAlert } from "lucide-react";
import { useId, type ComponentProps, type ReactNode } from "react";

type Props = ComponentProps<"input"> & { rotulo: string; erro?: string; dica?: string };

/** Rótulo sempre visível acima, erro em `erro` abaixo com ícone (DESIGN.md). */
export function Campo({ rotulo, erro, dica, className = "", ...resto }: Props) {
  const id = useId();
  const idAjuda = `${id}-ajuda`;
  return (
    <div className="grid min-w-0 content-start gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-cafe">
        {rotulo}
      </label>
      <input
        id={id}
        aria-invalid={erro ? true : undefined}
        aria-describedby={erro || dica ? idAjuda : undefined}
        className={`h-12 w-full min-w-0 rounded-peca border border-linha bg-branco px-4 text-base text-cafe outline-none transition-colors duration-(--dur-toque) focus:border-cafe focus-visible:ring-2 focus-visible:ring-cafe/25 aria-invalid:border-erro ${className}`}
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
    <p role="alert" className="flex items-start gap-1.5 text-sm text-erro">
      {mensagem && (
        <>
          <CircleAlert aria-hidden size={16} strokeWidth={1.5} className="mt-0.5 shrink-0" />
          {mensagem}
        </>
      )}
    </p>
  );
}

const CONTROLE =
  "rounded-peca border border-linha bg-branco px-4 text-base text-cafe outline-none transition-colors duration-(--dur-toque) focus:border-cafe focus-visible:ring-2 focus-visible:ring-cafe/25 aria-invalid:border-erro";

function Moldura({ id, rotulo, erro, dica, children }: { id: string; rotulo: string; erro?: string; dica?: string; children: ReactNode }) {
  return (
    <div className="grid min-w-0 content-start gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-cafe">
        {rotulo}
      </label>
      {children}
      {erro ? (
        <p id={`${id}-ajuda`} className="flex items-center gap-1.5 text-sm text-erro">
          <CircleAlert aria-hidden size={16} strokeWidth={1.5} />
          {erro}
        </p>
      ) : (
        dica && (
          <p id={`${id}-ajuda`} className="text-sm text-marrom">
            {dica}
          </p>
        )
      )}
    </div>
  );
}

export function Selecao({ rotulo, erro, dica, className = "", ...resto }: ComponentProps<"select"> & Omit<Props, keyof ComponentProps<"input">>) {
  const id = useId();
  return (
    <Moldura id={id} rotulo={rotulo} erro={erro} dica={dica}>
      <select
        id={id}
        aria-invalid={erro ? true : undefined}
        aria-describedby={erro || dica ? `${id}-ajuda` : undefined}
        className={`h-12 w-full ${CONTROLE} ${className}`}
        {...resto}
      />
    </Moldura>
  );
}

export function AreaTexto({ rotulo, erro, dica, className = "", ...resto }: ComponentProps<"textarea"> & Omit<Props, keyof ComponentProps<"input">>) {
  const id = useId();
  return (
    <Moldura id={id} rotulo={rotulo} erro={erro} dica={dica}>
      <textarea
        id={id}
        aria-invalid={erro ? true : undefined}
        aria-describedby={erro || dica ? `${id}-ajuda` : undefined}
        className={`min-h-28 w-full py-3 ${CONTROLE} ${className}`}
        {...resto}
      />
    </Moldura>
  );
}
