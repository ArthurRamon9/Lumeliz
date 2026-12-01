"use client";

import { Pencil, Star } from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";
import { acaoEmLoteAcao, alternarCampoAcao } from "@/app/gestao-ngpxkycb/(painel)/produtos/acoes";
import { Botao } from "@/componentes/ui/botao";
import { AvisoErro } from "@/componentes/ui/campo";
import { urlFoto } from "@/dominio/foto";
import { formatarReais } from "@/dominio/preco";
import type { ProdutoLinha } from "@/servidor/produtos-admin";

function Miniatura({ produto }: { produto: ProdutoLinha }) {
  if (!produto.foto) {
    return <span className="grid size-14 shrink-0 place-items-center bg-creme text-[11px] text-marrom">sem foto</span>;
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element -- miniatura do painel, já reduzida pela rota /img
    <img src={urlFoto(produto.foto, 320)} alt="" width={56} height={56} loading="lazy" className="size-14 shrink-0 bg-creme object-cover" />
  );
}

function Preco({ produto }: { produto: ProdutoLinha }) {
  return (
    <span className="whitespace-nowrap">
      {formatarReais(produto.precoCentavos)}
      {produto.precoAntigoCentavos !== null && (
        <s className="ml-2 text-sm text-marrom">{formatarReais(produto.precoAntigoCentavos)}</s>
      )}
    </span>
  );
}

export function ListaProdutos({ produtos }: { produtos: ProdutoLinha[] }) {
  const [marcados, setMarcados] = useState<string[]>([]);
  const [desconto, setDesconto] = useState("10");
  const [erro, setErro] = useState("");
  const [aviso, setAviso] = useState("");
  const [enviando, iniciar] = useTransition();

  // Só valem as peças que continuam na lista (o filtro pode ter mudado).
  const selecionados = marcados.filter((id) => produtos.some((p) => p.id === id));
  const todos = selecionados.length === produtos.length;

  function rodar(tarefa: () => Promise<{ aviso?: string; erro?: string }>) {
    setErro("");
    setAviso("");
    iniciar(async () => {
      // O erro de uma ação do servidor chega mascarado: mostramos sempre a nossa mensagem.
      const r = await tarefa().catch(() => ({ erro: "Não consegui salvar. Tente de novo.", aviso: "" }));
      setErro(r.erro ?? "");
      setAviso(r.aviso ?? "");
    });
  }

  function alternar(p: ProdutoLinha, campo: "ativo" | "destaque") {
    rodar(async () => {
      const r = await alternarCampoAcao(p.id, campo, !p[campo]);
      return r.ok ? { aviso: `${p.nome} atualizada.` } : { erro: "Não consegui salvar. Recarregue a página." };
    });
  }

  function emLote(acao: "ativar" | "desativar" | { descontoPct: number }) {
    const pergunta = `Aplicar ${typeof acao === "string" ? "" : acao.descontoPct}% de desconto em ${selecionados.length} peça(s)? A promoção fica sem data para acabar.`;
    if (typeof acao !== "string" && !confirm(pergunta)) return;
    rodar(async () => {
      const r = await acaoEmLoteAcao(selecionados, acao);
      if (!r.ok) return { erro: r.erro };
      setMarcados([]);
      return { aviso: `${r.quantidade} peça(s) atualizada(s).` };
    });
  }

  const interruptor = (p: ProdutoLinha) => (
    <button
      type="button"
      role="switch"
      aria-checked={p.ativo}
      aria-label={`À venda: ${p.nome}`}
      disabled={enviando}
      onClick={() => alternar(p, "ativo")}
      className="group grid size-11 cursor-pointer place-items-center disabled:cursor-default"
    >
      <span className="relative h-6 w-10 rounded-full bg-linha transition-colors duration-(--dur-toque) group-aria-checked:bg-cafe">
        <span className="absolute top-1 left-1 size-4 rounded-full bg-branco transition-transform duration-(--dur-toque) group-aria-checked:translate-x-4" />
      </span>
    </button>
  );

  return (
    <div className="grid gap-3">
      {selecionados.length > 0 && (
        <div role="group" aria-label="Ações em lote" className="hidden flex-wrap items-center gap-3 border border-linha bg-creme p-3 lg:flex">
          <span className="text-sm font-medium text-cafe">{selecionados.length} selecionada(s)</span>
          <Botao variante="secundario" disabled={enviando} onClick={() => emLote("ativar")}>
            Ativar
          </Botao>
          <Botao variante="secundario" disabled={enviando} onClick={() => emLote("desativar")}>
            Desativar
          </Botao>
          <label className="flex items-center gap-2 text-sm text-cafe">
            Desconto (%)
            <input
              type="number"
              min={1}
              max={90}
              value={desconto}
              onChange={(e) => setDesconto(e.target.value)}
              className="h-12 w-20 rounded-peca border border-linha bg-branco px-3 text-base"
            />
          </label>
          <Botao variante="secundario" disabled={enviando} onClick={() => emLote({ descontoPct: Number(desconto) })}>
            Aplicar desconto
          </Botao>
        </div>
      )}

      <AvisoErro mensagem={erro} />
      <p aria-live="polite" className="text-sm text-pix empty:hidden">
        {aviso}
      </p>

      <table className="hidden w-full border border-linha bg-branco text-left lg:table">
        <thead className="border-b border-linha text-sm text-marrom">
          <tr>
            <th className="w-12 p-2">
              <label className="grid size-11 place-items-center">
                <span className="sr-only">Selecionar todas</span>
                <input
                  type="checkbox"
                  checked={todos}
                  onChange={() => setMarcados(todos ? [] : produtos.map((p) => p.id))}
                  className="size-4 accent-cafe"
                />
              </label>
            </th>
            <th className="p-2 font-medium">Peça</th>
            <th className="p-2 font-medium">Categoria</th>
            <th className="p-2 font-medium">Preço</th>
            <th className="p-2 font-medium">Estoque</th>
            <th className="p-2 font-medium">À venda</th>
            <th className="p-2 font-medium">Destaque</th>
            <th className="p-2">
              <span className="sr-only">Editar</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {produtos.map((p) => (
            <tr key={p.id} className="border-b border-linha last:border-0">
              <td className="p-2">
                <label className="grid size-11 place-items-center">
                  <span className="sr-only">Selecionar {p.nome}</span>
                  <input
                    type="checkbox"
                    checked={selecionados.includes(p.id)}
                    onChange={(e) => setMarcados(e.target.checked ? [...selecionados, p.id] : selecionados.filter((id) => id !== p.id))}
                    className="size-4 accent-cafe"
                  />
                </label>
              </td>
              <td className="p-2">
                <div className="flex items-center gap-3">
                  <Miniatura produto={p} />
                  <span className="font-medium">{p.nome}</span>
                </div>
              </td>
              <td className="p-2 text-sm">{p.categoria}</td>
              <td className="p-2">
                <Preco produto={p} />
              </td>
              <td className={`p-2 ${p.estoque === 0 ? "text-erro" : ""}`}>{p.estoque}</td>
              <td className="p-2">{interruptor(p)}</td>
              <td className="p-2">
                <button
                  type="button"
                  aria-pressed={p.destaque}
                  aria-label={`Destaque: ${p.nome}`}
                  disabled={enviando}
                  onClick={() => alternar(p, "destaque")}
                  className="grid size-11 cursor-pointer place-items-center text-marrom aria-pressed:text-ouro disabled:cursor-default"
                >
                  <Star aria-hidden size={20} strokeWidth={1.5} fill={p.destaque ? "currentColor" : "none"} />
                </button>
              </td>
              <td className="p-2">
                <Link href={`/gestao-ngpxkycb/produtos/${p.id}`} aria-label={`Editar ${p.nome}`} className="grid size-11 place-items-center text-cafe hover:bg-creme">
                  <Pencil aria-hidden size={18} strokeWidth={1.5} />
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <ul className="grid gap-2 lg:hidden">
        {produtos.map((p) => (
          <li key={p.id}>
            <Link href={`/gestao-ngpxkycb/produtos/${p.id}`} className="flex items-center gap-3 border border-linha bg-branco p-3">
              <Miniatura produto={p} />
              <span className="grid min-w-0 flex-1 gap-0.5">
                <span className="truncate font-medium">{p.nome}</span>
                <Preco produto={p} />
                <span className={`text-sm ${p.estoque === 0 ? "text-erro" : "text-marrom"}`}>
                  {p.estoque === 0 ? "Esgotada" : `${p.estoque} em estoque`}
                  {!p.ativo && " · fora da loja"}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
