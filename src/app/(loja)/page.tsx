import Link from "next/link";
import { Revelar } from "@/componentes/movimento/revelar";
import { listarCategorias } from "@/servidor/catalogo";

/** Página provisória: o início de verdade entra na Tarefa 10. */
export default async function Inicio() {
  const categorias = await listarCategorias();
  return (
    <div className="grid gap-12 py-16 text-center lg:py-24">
      <div className="grid gap-3">
        <h1>Lumeliz Semijoias</h1>
        <p className="text-marrom">Loja em construção.</p>
      </div>
      <ul className="mx-auto grid w-full max-w-md">
        {categorias.map((c, i) => (
          <li key={c.id} className="border-t border-linha">
            <Revelar ordem={i}>
              <Link href={`/c/${c.slug}`} className="flex min-h-14 items-center justify-center font-titulo text-[26px]">
                {c.nome}
              </Link>
            </Revelar>
          </li>
        ))}
      </ul>
    </div>
  );
}
