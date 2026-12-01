import { Revelar } from "@/componentes/movimento/revelar";
import type { ConfigPublica, ProdutoCard } from "@/servidor/catalogo";
import { CardProduto } from "./card-produto";

export function GradeProdutos({ produtos, config }: { produtos: ProdutoCard[]; config: ConfigPublica }) {
  return (
    <ul className="grid grid-cols-2 gap-x-3 gap-y-8 md:grid-cols-3 lg:grid-cols-4 lg:gap-x-6">
      {produtos.map((p, i) => (
        <li key={p.id} className="min-w-0">
          <Revelar ordem={i % 4}>
            <CardProduto produto={p} config={config} />
          </Revelar>
        </li>
      ))}
    </ul>
  );
}
