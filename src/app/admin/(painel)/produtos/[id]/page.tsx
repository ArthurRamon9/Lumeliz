import type { Metadata } from "next";
import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { z } from "zod";
import { getDb } from "@/db/client";
import { produtos } from "@/db/schema";
import { EnviarFotos } from "@/componentes/admin/enviar-fotos";
import { exigirAdmin } from "@/servidor/autenticacao";
import { fotosDoProduto } from "@/servidor/fotos";

export const metadata: Metadata = { title: "Editar peça" };

// Os outros blocos (informações, preço, estoque) entram na Tarefa 8.
export default async function EditarProduto({ params }: { params: Promise<{ id: string }> }) {
  await exigirAdmin();
  const id = z.uuid().safeParse((await params).id);
  if (!id.success) notFound();
  const db = getDb();
  const [produto] = await db.select({ id: produtos.id, nome: produtos.nome }).from(produtos).where(eq(produtos.id, id.data));
  if (!produto) notFound();
  const fotos = await fotosDoProduto(db, produto.id);

  return (
    <div className="grid max-w-3xl gap-8">
      <h1 className="text-cafe">{produto.nome}</h1>
      <section aria-labelledby="bloco-fotos" className="grid gap-4">
        <h2 id="bloco-fotos" className="text-cafe">
          Fotos
        </h2>
        <EnviarFotos
          produtoId={produto.id}
          nomeProduto={produto.nome}
          fotosIniciais={fotos.map(({ id, chave, largura, altura, alt }) => ({ id, chave, largura, altura, alt }))}
        />
      </section>
    </div>
  );
}
