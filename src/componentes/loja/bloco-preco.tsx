import { formatarReais, parcelas, precoPix, precoVigente, type PrecoProduto } from "@/dominio/preco";
import type { ConfigPublica } from "@/servidor/catalogo";

type Props = { produto: PrecoProduto; config: ConfigPublica; tamanho?: "card" | "pagina"; agora?: Date };

export function BlocoPreco({ produto, config, tamanho = "card", agora = new Date() }: Props) {
  const { centavos, antigoCentavos } = precoVigente(produto, agora);
  const { vezes, valorCentavos } = parcelas(centavos, config.maxParcelasSemJuros, config.parcelaMinimaCentavos);
  const grande = tamanho === "pagina";
  return (
    <div className="grid tabular-nums">
      {antigoCentavos != null && (
        <p className="text-sm text-marrom">
          <span className="sr-only">De </span>
          <s>{formatarReais(antigoCentavos)}</s>
          <span className="sr-only"> por</span>
        </p>
      )}
      <p className={grande ? "text-[26px]/[32px] font-medium" : "text-lg/6 font-medium"}>{formatarReais(centavos)}</p>
      {config.descontoPixPct > 0 && (
        <p className={`text-pix ${grande ? "text-base" : "text-sm"}`}>
          {formatarReais(precoPix(centavos, config.descontoPixPct))} no Pix
          {grande && ` (${config.descontoPixPct}% off)`}
        </p>
      )}
      {vezes > 1 && (
        <p className="text-sm text-marrom">
          ou {vezes}x de {formatarReais(valorCentavos)} sem juros
        </p>
      )}
    </div>
  );
}
