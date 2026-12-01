import type { Metadata } from "next";
import Link from "next/link";
import { FormularioProduto } from "@/componentes/admin/formulario-produto";
import { getDb } from "@/db/client";
import { exigirAdmin } from "@/servidor/autenticacao";
import { dadosDoFormulario, valoresDoFormulario } from "@/servidor/produto-formulario";

export const metadata: Metadata = { title: "Nova peça" };

export default async function NovaPeca() {
  await exigirAdmin();
  const { categorias, taxas } = await dadosDoFormulario(getDb());
  return (
    <div className="grid max-w-3xl gap-6">
      <Link href="/gestao-ngpxkycb/produtos" className="justify-self-start text-sm text-marrom underline underline-offset-4">
        Voltar para Produtos
      </Link>
      <h1 className="text-cafe">Nova peça</h1>
      <p className="text-marrom">Salve a peça para depois enviar as fotos.</p>
      <FormularioProduto iniciais={valoresDoFormulario()} categorias={categorias} taxas={taxas} />
    </div>
  );
}
