import { Botao } from "@/componentes/ui/botao";

/** A sacola chega na Tarefa 11; até lá o botão aparece desligado. */
export function BotaoAdicionar() {
  return (
    <div className="grid gap-1">
      <Botao tamanho="g" disabled aria-describedby="aviso-sacola">
        Adicionar à sacola
      </Botao>
      <p id="aviso-sacola" className="text-sm text-marrom">
        A sacola está sendo montada.
      </p>
    </div>
  );
}
