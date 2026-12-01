import type { Metadata } from "next";
import { eq } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { EnviarFotos } from "@/componentes/admin/enviar-fotos";
import { FormularioProduto } from "@/componentes/admin/formulario-produto";
import { getDb } from "@/db/client";
import { produtos } from "@/db/schema";
import { exigirAdmin } from "@/servidor/autenticacao";
import { fotosDoProduto } from "@/servidor/fotos";
import { dadosDoFormulario, valoresDoFormulario } from "@/servidor/produto-formulario";
import { variacoesDoProduto } from "@/servidor/produtos-admin";

export const metadata: Metadata = { title: "Editar peça" };

export default async function EditarProduto({ params, searchParams }: PageProps<"/gestao-ngpxkycb/produtos/[id]">) {
  await exigirAdmin();
  const id = z.string().min(1).max(60).parse((await params).id);
  const db = getDb();
  const [produto] = await db.select().from(produtos).where(eq(produtos.id, id));
  if (!produto) notFound();
  const [variacoes, fotos, { categorias, taxas }] = await Promise.all([
    variacoesDoProduto(db, produto.id),
    fotosDoProduto(db, produto.id),
    dadosDoFormulario(db),
  ]);

  return (
    <div className="grid max-w-3xl gap-6">
      <Link href="/gestao-ngpxkycb/produtos" className="justify-self-start text-sm text-marrom underline underline-offset-4">
        Voltar para Produtos
      </Link>
      <h1 className="text-cafe">{produto.nome}</h1>
      <section aria-labelledby="bloco-fotos" className="grid gap-4 border-t border-linha pt-4">
        <h2 id="bloco-fotos" className="text-cafe">
          Fotos
        </h2>
        <EnviarFotos
          produtoId={produto.id}
          nomeProduto={produto.nome}
          fotosIniciais={fotos.map(({ id, chave, largura, altura, alt }) => ({ id, chave, largura, altura, alt }))}
        />
      </section>
      <FormularioProduto
        key={produto.id}
        id={produto.id}
        atualizadoEm={produto.atualizadoEm}
        iniciais={valoresDoFormulario(produto, variacoes)}
        categorias={categorias}
        taxas={taxas}
        recemCriada={(await searchParams).criada === "1"}
      />
    </div>
  );
}
