import { count, eq } from "drizzle-orm";
import { getDb } from "@/db/client";
import { produtos } from "@/db/schema";
import { exigirAdmin } from "@/servidor/autenticacao";

export default async function VisaoGeral() {
  const usuario = await exigirAdmin();
  const db = getDb();
  const [[total], [ativos]] = await Promise.all([
    db.select({ n: count() }).from(produtos),
    db.select({ n: count() }).from(produtos).where(eq(produtos.ativo, true)),
  ]);

  return (
    <div className="grid max-w-3xl gap-6">
      <h1 className="font-titulo text-3xl text-cafe">Olá, {usuario.nome.split(" ")[0]}</h1>
      <dl className="grid grid-cols-2 gap-4 sm:max-w-md">
        <div className="border border-linha bg-branco p-4">
          <dt className="text-sm text-marrom">Peças cadastradas</dt>
          <dd className="font-titulo text-3xl text-cafe">{total.n}</dd>
        </div>
        <div className="border border-linha bg-branco p-4">
          <dt className="text-sm text-marrom">À venda</dt>
          <dd className="font-titulo text-3xl text-cafe">{ativos.n}</dd>
        </div>
      </dl>
    </div>
  );
}
