import type { Metadata } from "next";
import { asc } from "drizzle-orm";
import Link from "next/link";
import { z } from "zod";
import { ListaProdutos } from "@/componentes/admin/lista-produtos";
import { Botao } from "@/componentes/ui/botao";
import { Campo, Selecao } from "@/componentes/ui/campo";
import { getDb } from "@/db/client";
import { categorias } from "@/db/schema";
import { exigirAdmin } from "@/servidor/autenticacao";
import { listarProdutosAdmin } from "@/servidor/produtos-admin";

export const metadata: Metadata = { title: "Produtos" };

const filtroEsquema = z.object({
  busca: z.string().max(80).optional().catch(undefined),
  categoriaId: z.string().max(60).optional().catch(undefined),
  status: z.enum(["ativos", "inativos", "esgotados"]).optional().catch(undefined),
});

export default async function Produtos({ searchParams }: PageProps<"/gestao-ngpxkycb/produtos">) {
  await exigirAdmin();
  const filtro = filtroEsquema.parse(await searchParams);
  const db = getDb();
  const [lista, opcoes] = await Promise.all([
    listarProdutosAdmin(db, filtro),
    db.select().from(categorias).orderBy(asc(categorias.ordem)),
  ]);
  const filtrado = Boolean(filtro.busca || filtro.categoriaId || filtro.status);

  return (
    <div className="grid max-w-5xl gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-cafe">Produtos</h1>
        <Link
          href="/gestao-ngpxkycb/produtos/novo"
          className="inline-flex min-h-12 items-center rounded-peca bg-cafe px-6 text-[13px] font-medium tracking-[.12em] text-branco uppercase hover:bg-cafe-2"
        >
          Nova peça
        </Link>
      </div>

      <form role="search" className="grid items-end gap-3 sm:grid-cols-[1fr_12rem_12rem_auto]">
        <Campo rotulo="Buscar" name="busca" type="search" defaultValue={filtro.busca} />
        <Selecao rotulo="Categoria" name="categoriaId" defaultValue={filtro.categoriaId ?? ""}>
          <option value="">Todas</option>
          {opcoes.map((c) => (
            <option key={c.id} value={c.id}>
              {c.nome}
            </option>
          ))}
        </Selecao>
        <Selecao rotulo="Situação" name="status" defaultValue={filtro.status ?? ""}>
          <option value="">Todas</option>
          <option value="ativos">À venda</option>
          <option value="inativos">Fora da loja</option>
          <option value="esgotados">Esgotadas</option>
        </Selecao>
        <Botao type="submit" variante="secundario">
          Filtrar
        </Botao>
      </form>

      {lista.length > 0 ? (
        <ListaProdutos produtos={lista} />
      ) : (
        <p className="text-marrom">
          {filtrado ? (
            <>
              Nenhuma peça com esse filtro.{" "}
              <Link href="/gestao-ngpxkycb/produtos" className="underline underline-offset-4">
                Limpar
              </Link>
            </>
          ) : (
            "Nenhuma peça cadastrada. Comece por “Nova peça”."
          )}
        </p>
      )}
    </div>
  );
}
