"use client";

import { Minus, Plus, Trash2 } from "lucide-react";
import { LinkIntencao } from "./link-intencao";
import { useEffect, useState } from "react";
import { Botao } from "@/componentes/ui/botao";
import { urlFoto } from "@/dominio/foto";
import { formatarReais } from "@/dominio/preco";
import type { ConfigPublica } from "@/servidor/catalogo";
import type { LinhaResumo, Resumo } from "@/servidor/sacola-resumo";
import { faltaParaFreteGratis } from "@/sacola/sacola";
import { useSacola } from "@/sacola/use-sacola";
import { PAINEL_SACOLA } from "./abrir-painel";
import { BlocoPreco } from "./bloco-preco";
import { SemFoto } from "./estrela";
import { Painel } from "./painel";

const passo = "grid size-11 cursor-pointer place-items-center hover:bg-creme-2 disabled:cursor-default disabled:opacity-40";

export function SacolaPainel({ config }: { config: ConfigPublica }) {
  const { aberta, marcarAberta } = useSacola();

  useEffect(() => {
    const painel = document.getElementById(PAINEL_SACOLA)!;
    const abriu = () => marcarAberta(true);
    const fechou = () => marcarAberta(false);
    painel.addEventListener("painel-aberto", abriu);
    painel.addEventListener("close", fechou);
    return () => {
      painel.removeEventListener("painel-aberto", abriu);
      painel.removeEventListener("close", fechou);
    };
  }, [marcarAberta]);

  return (
    <Painel id={PAINEL_SACOLA} titulo="Sua sacola" posicao="lateral">
      {aberta && <Conteudo config={config} />}
    </Painel>
  );
}

/** Só existe com a sacola aberta: a cada abertura o preço e o estoque são conferidos de novo. */
function Conteudo({ config }: { config: ConfigPublica }) {
  const { itens, alterarQtd, remover, fechar } = useSacola();
  const [resumo, setResumo] = useState<Resumo>();
  const [erro, setErro] = useState(false);
  const [tentativa, setTentativa] = useState(0);
  const pedido = JSON.stringify({ itens });

  useEffect(() => {
    if (!itens.length) return;
    const cancelar = new AbortController();
    fetch("/api/sacola/resumo", { method: "POST", body: pedido, signal: cancelar.signal })
      .then(async (r) => {
        if (!r.ok) throw new Error(String(r.status));
        setResumo(await r.json());
        setErro(false);
      })
      .catch(() => !cancelar.signal.aborted && setErro(true));
    return () => cancelar.abort();
    // `pedido` já representa os itens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pedido, tentativa]);

  if (!itens.length)
    return (
      <div className="grid justify-items-start gap-2">
        <p className="text-marrom">Sua sacola está vazia.</p>
        <LinkIntencao href="/#queridinhas" className="inline-flex min-h-11 items-center underline underline-offset-4">
          Ver as Queridinhas
        </LinkIntencao>
      </div>
    );

  if (erro)
    return (
      <div role="alert" className="grid justify-items-start gap-3">
        <p className="text-erro">Não deu para conferir a sacola. Verifique a conexão.</p>
        <Botao
          variante="secundario"
          onClick={() => {
            setErro(false);
            setTentativa((n) => n + 1);
          }}
        >
          Tentar de novo
        </Botao>
      </div>
    );

  // O resumo pode estar um passo atrás: mostra só o que ainda está na sacola.
  const linhas = itens.flatMap((i) => {
    const l = resumo?.linhas.find((x) => x.variacaoId === i.variacaoId);
    return l ? [{ linha: l, pedida: i.qtd }] : [];
  });
  if (!resumo || linhas.length < itens.length)
    return (
      <div role="status" aria-label="Carregando a sacola" className="grid gap-3">
        {itens.map((i) => (
          <div key={i.variacaoId} className="h-20 rounded-peca bg-creme-2 motion-safe:animate-pulse" />
        ))}
      </div>
    );

  // Quantidades da tela valem na hora; o servidor confirma em seguida.
  const calculadas = linhas.map(({ linha, pedida }) => ({ ...linha, qtd: Math.min(pedida, linha.estoque) }));
  const subtotal = calculadas.reduce((soma, l) => soma + l.centavos * l.qtd, 0);
  const falta = faltaParaFreteGratis(subtotal, config.freteGratisAcimaCentavos);

  return (
    <div className="grid gap-4">
      <ul className="grid">
        {calculadas.map((l) => (
          <Linha key={l.variacaoId} linha={l} alterar={alterarQtd} remover={remover} fechar={fechar} />
        ))}
      </ul>
      {subtotal > 0 && (
        <>
          {falta !== null && (
            <div className="grid gap-2 text-sm">
              <p role="status" className={falta === 0 ? "text-pix" : ""}>
                {falta === 0 ? "Você ganhou frete grátis." : `Faltam ${formatarReais(falta)} para o frete grátis.`}
              </p>
              <progress
                aria-label="Quanto falta para o frete grátis"
                max={config.freteGratisAcimaCentavos}
                value={subtotal}
                className="barra-frete"
              />
            </div>
          )}
          <div className="grid gap-2 border-t border-linha pt-4">
            <p className="text-xs font-medium tracking-[.14em] uppercase">Subtotal</p>
            <BlocoPreco produto={{ precoCentavos: subtotal }} config={config} tamanho="pagina" />
          </div>
          <Botao tamanho="g" disabled className="py-2">
            Finalizar compra · Disponível no lançamento
          </Botao>
        </>
      )}
    </div>
  );
}

type PropsLinha = {
  linha: LinhaResumo;
  alterar: (variacaoId: string, qtd: number, estoque: number) => void;
  remover: (variacaoId: string) => void;
  fechar: () => void;
};

function Linha({ linha: l, alterar, remover, fechar }: PropsLinha) {
  const nome = l.nome ?? "Peça indisponível";
  const esgotada = l.qtd === 0;
  return (
    <li className="grid grid-cols-[4.5rem_minmax(0,1fr)] gap-3 border-t border-linha py-3">
      {l.foto ? (
        // eslint-disable-next-line @next/next/no-img-element -- miniatura já reduzida pela rota /img
        <img src={urlFoto(l.foto, 320)} alt="" width={72} height={72} className={`aspect-square bg-creme object-cover ${esgotada ? "opacity-50" : ""}`} />
      ) : (
        <SemFoto />
      )}
      <div className="grid content-start gap-1">
        {l.slug ? (
          <LinkIntencao href={`/p/${l.slug}`} onClick={fechar} className="text-sm underline-offset-4 hover:underline">
            {nome}
          </LinkIntencao>
        ) : (
          <p className="text-sm">{nome}</p>
        )}
        {l.variacao && <p className="text-sm text-marrom">{l.variacao}</p>}
        {esgotada ? (
          <p className="text-sm text-alerta">Esta peça esgotou.</p>
        ) : (
          <p className="text-sm font-medium tabular-nums">{formatarReais(l.centavos * l.qtd)}</p>
        )}
        {l.situacao === "ajustado" && !esgotada && <p className="text-sm text-alerta">Ajustamos para o que há em estoque.</p>}
        <div className="flex items-center justify-between gap-2">
          {esgotada ? (
            <span />
          ) : (
            <div className="flex items-center rounded-peca border border-linha">
              <button type="button" aria-label={`Diminuir quantidade de ${nome}`} disabled={l.qtd <= 1} onClick={() => alterar(l.variacaoId, l.qtd - 1, l.estoque)} className={passo}>
                <Minus aria-hidden strokeWidth={1.5} className="size-4" />
              </button>
              <output aria-label={`Quantidade de ${nome}`} className="w-8 text-center text-sm tabular-nums">
                {l.qtd}
              </output>
              <button type="button" aria-label={`Aumentar quantidade de ${nome}`} disabled={l.qtd >= l.estoque} onClick={() => alterar(l.variacaoId, l.qtd + 1, l.estoque)} className={passo}>
                <Plus aria-hidden strokeWidth={1.5} className="size-4" />
              </button>
            </div>
          )}
          <button type="button" aria-label={`Remover ${nome}`} onClick={() => remover(l.variacaoId)} className={`${passo} rounded-peca`}>
            <Trash2 aria-hidden strokeWidth={1.5} className="size-5" />
          </button>
        </div>
      </div>
    </li>
  );
}
