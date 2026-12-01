"use client";

import Form from "next/form";
import { useRouter } from "next/navigation";
import { caminhoComOrdem, ORDENS, type Ordem } from "@/dominio/ordens";

/**
 * Categoria e "todas": a ordem vai no caminho (página em cache).
 * Busca: a ordem vai na query, junto com o termo. Sem JavaScript, o formulário manda `?ordem=`
 * e o next.config redireciona para o caminho.
 */
export function Ordenar({ caminho, busca, ordem }: { caminho: string; busca?: string; ordem: Ordem }) {
  const router = useRouter();
  return (
    <Form action={caminho} scroll={false} className="flex items-center gap-2">
      {busca && <input type="hidden" name="q" value={busca} />}
      <label htmlFor="ordem" className="text-sm text-marrom">
        Ordenar
      </label>
      <select
        key={ordem}
        id="ordem"
        name="ordem"
        defaultValue={ordem}
        onChange={(e) => {
          if (busca) e.currentTarget.form!.requestSubmit();
          else router.push(caminhoComOrdem(caminho, e.currentTarget.value as Ordem), { scroll: false });
        }}
        className="h-11 cursor-pointer rounded-peca border border-linha bg-branco px-2 text-sm text-cafe focus:border-cafe"
      >
        {ORDENS.map((o) => (
          <option key={o.valor} value={o.valor}>
            {o.rotulo}
          </option>
        ))}
      </select>
      <noscript>
        <button type="submit" className="min-h-11 underline">
          Aplicar
        </button>
      </noscript>
    </Form>
  );
}
