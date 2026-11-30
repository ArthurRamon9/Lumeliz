import { margem, type Canal, type Taxas } from "@/dominio/margem";
import { formatarReais } from "@/dominio/preco";

const CANAIS: { canal: Canal; rotulo: string }[] = [
  { canal: "site-pix", rotulo: "Site, no Pix" },
  { canal: "site-cartao", rotulo: "Site, no cartão" },
  { canal: "ml", rotulo: "Mercado Livre" },
];

/** Lucro estimado por canal, já com taxas, imposto, embalagem e custo. */
export function QuantoSobra({
  precoCentavos,
  promoCentavos,
  custoCentavos,
  taxas,
}: {
  precoCentavos: number | null;
  promoCentavos: number | null;
  custoCentavos: number | null;
  taxas: Taxas;
}) {
  const emPromocao = promoCentavos !== null && precoCentavos !== null && promoCentavos < precoCentavos;
  const preco = emPromocao ? promoCentavos : precoCentavos;
  const completo = preco !== null && preco > 0 && custoCentavos !== null;

  return (
    <section aria-label="Quanto sobra" className="grid content-start gap-2 border border-linha bg-creme p-4">
      <h3 className="text-cafe">Quanto sobra{emPromocao && " na promoção"}</h3>
      {completo ? (
        <dl className="grid gap-1">
          {CANAIS.map(({ canal, rotulo }) => {
            const { lucroCentavos, margemPct } = margem(preco, custoCentavos, taxas, canal);
            return (
              <div key={canal} className="flex justify-between gap-3">
                <dt className="text-sm text-marrom">{rotulo}</dt>
                <dd className={`text-sm font-medium whitespace-nowrap ${lucroCentavos < 0 ? "text-erro" : "text-cafe"}`}>
                  {formatarReais(lucroCentavos)} ({margemPct.toLocaleString("pt-BR")}%)
                </dd>
              </div>
            );
          })}
        </dl>
      ) : (
        <p className="text-sm text-marrom">Preencha o preço e o custo.</p>
      )}
      <p className="text-xs text-marrom">Estimativa. No site, o frete é pago à parte pela cliente.</p>
    </section>
  );
}
