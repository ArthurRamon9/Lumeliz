import type { Metadata } from "next";
import { exigirAdmin } from "@/servidor/autenticacao";

export const metadata: Metadata = { title: "Produtos" };

// O cadastro de peças entra na Tarefa 8.
export default async function Produtos() {
  await exigirAdmin();
  return (
    <div className="grid max-w-3xl gap-4">
      <h1 className="font-titulo text-3xl text-cafe">Produtos</h1>
      <p className="text-marrom">O cadastro de peças chega na próxima etapa.</p>
    </div>
  );
}
