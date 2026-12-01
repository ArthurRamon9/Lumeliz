"use client";

import Form from "next/form";
import { ORDENS } from "@/dominio/ordens";

export function Ordenar({ caminho, busca, ordem }: { caminho: string; busca?: string; ordem: string }) {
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
        onChange={(e) => e.currentTarget.form!.requestSubmit()}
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
