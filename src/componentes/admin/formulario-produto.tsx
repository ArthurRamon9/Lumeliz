"use client";

import { Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition, type FormEvent, type ReactNode } from "react";
import { salvarProdutoAcao } from "@/app/gestao-ngpxkycb/(painel)/produtos/acoes";
import { QuantoSobra } from "@/componentes/admin/quanto-sobra";
import { Botao } from "@/componentes/ui/botao";
import { AreaTexto, AvisoErro, Campo, Selecao } from "@/componentes/ui/campo";
import type { Taxas } from "@/dominio/margem";
import { reaisParaCentavos } from "@/dominio/produto-esquema";

export type VariacaoForm = { chave: string; id?: string; nome: string; sku: string; estoque: string };

export type ValoresProduto = {
  nome: string;
  categoriaId: string;
  descricao: string;
  materialBanho: string;
  medidas: string;
  garantia: string;
  codigoFornecedor: string;
  custo: string;
  preco: string;
  promo: string;
  promoInicio: string;
  promoFim: string;
  ativo: boolean;
  destaque: boolean;
  novo: boolean;
  pesoGramas: string;
  embalagem: "P" | "M";
  seoTitulo: string;
  seoDescricao: string;
  variacoes: VariacaoForm[];
};

/** "" vira NaN, que o servidor recusa com a mensagem do campo. */
const numero = (t: string) => (t.trim() ? Number(t) : NaN);

function Bloco({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <fieldset className="grid min-w-0 gap-4 border-t border-linha pt-4">
      <legend className="float-left mb-4 w-full font-titulo text-[26px]/[32px] font-medium text-cafe">{titulo}</legend>
      <div className="clear-left grid min-w-0 gap-4">{children}</div>
    </fieldset>
  );
}

function Marcador({ rotulo, marcado, aoMudar }: { rotulo: string; marcado: boolean; aoMudar: (v: boolean) => void }) {
  return (
    <label className="flex min-h-11 items-center gap-3 text-cafe">
      <input type="checkbox" checked={marcado} onChange={(e) => aoMudar(e.target.checked)} className="size-5 accent-cafe" />
      {rotulo}
    </label>
  );
}

export function FormularioProduto({
  id,
  atualizadoEm,
  iniciais,
  categorias,
  taxas,
  recemCriada = false,
}: {
  id?: string;
  atualizadoEm?: string;
  iniciais: ValoresProduto;
  categorias: { id: string; nome: string }[];
  taxas: Taxas;
  recemCriada?: boolean;
}) {
  const router = useRouter();
  const [v, setV] = useState(iniciais);
  const [salvo, setSalvo] = useState(() => JSON.stringify(iniciais));
  // A versão que a pessoa está editando; só muda quando ela mesma salva.
  const [versao, setVersao] = useState(atualizadoEm);
  const [erros, setErros] = useState<Record<string, string>>({});
  const [erro, setErro] = useState("");
  const [mensagem, setMensagem] = useState(recemCriada ? "Peça salva. Agora envie as fotos." : "");
  const [enviando, iniciar] = useTransition();
  const formulario = useRef<HTMLFormElement>(null);
  const alterado = JSON.stringify(v) !== salvo;

  const mudar = <K extends keyof ValoresProduto>(campo: K, valor: ValoresProduto[K]) =>
    setV((a) => ({ ...a, [campo]: valor }));
  const mudarVariacao = (chave: string, dados: Partial<VariacaoForm>) =>
    setV((a) => ({ ...a, variacoes: a.variacoes.map((x) => (x.chave === chave ? { ...x, ...dados } : x)) }));

  /** Liga um campo de texto ao estado e ao erro do servidor. */
  const texto = (campo: { [K in keyof ValoresProduto]: ValoresProduto[K] extends string ? K : never }[keyof ValoresProduto]) => ({
    value: v[campo],
    erro: erros[campo],
    onChange: (e: { target: { value: string } }) => mudar(campo, e.target.value),
  });

  useEffect(() => {
    if (!mensagem) return;
    const t = setTimeout(() => setMensagem(""), 3000);
    return () => clearTimeout(t);
  }, [mensagem]);

  useEffect(() => {
    if (!alterado) return;
    const antesDeSair = (e: BeforeUnloadEvent) => e.preventDefault();
    // Links do Next não disparam `beforeunload`: perguntamos antes de o clique chegar neles.
    const aoClicar = (e: MouseEvent) => {
      const link = (e.target as Element).closest("a[href]");
      if (!link || link.getAttribute("target") === "_blank") return;
      if (!confirm("Há alterações não salvas. Sair mesmo assim?")) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    window.addEventListener("beforeunload", antesDeSair);
    document.addEventListener("click", aoClicar, true);
    return () => {
      window.removeEventListener("beforeunload", antesDeSair);
      document.removeEventListener("click", aoClicar, true);
    };
  }, [alterado]);

  function salvar(e: FormEvent) {
    e.preventDefault();
    setErro("");
    setMensagem("");
    iniciar(async () => {
      const r = await salvarProdutoAcao({
        ...v,
        id,
        atualizadoEmCarregado: versao,
        pesoGramas: numero(v.pesoGramas),
        variacoes: v.variacoes.map(({ id, nome, sku, estoque }) => ({ id, nome, sku, estoque: numero(estoque) })),
      }).catch(() => ({ ok: false as const, erro: "Não consegui salvar. Confira a conexão e tente de novo.", campos: undefined }));

      if (!r.ok) {
        setErro(r.erro);
        setErros(r.campos ?? {});
        requestAnimationFrame(() => formulario.current?.querySelector<HTMLElement>("[aria-invalid]")?.focus());
        return;
      }
      setErros({});
      const novo = {
        ...v,
        variacoes: r.variacoes.map((x) => ({ ...x, chave: x.id, estoque: String(x.estoque) })),
      };
      setV(novo);
      setSalvo(JSON.stringify(novo));
      setVersao(r.atualizadoEm);
      if (id) setMensagem("Peça salva.");
      else router.replace(`/gestao-ngpxkycb/produtos/${r.id}?criada=1`);
    });
  }

  const promoCentavos = reaisParaCentavos(v.promo);

  return (
    <form ref={formulario} onSubmit={salvar} noValidate className="grid gap-8">
      <Bloco titulo="Informações">
        <Campo rotulo="Nome da peça" maxLength={120} required {...texto("nome")} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Selecao rotulo="Categoria" required {...texto("categoriaId")}>
            <option value="">Escolha…</option>
            {categorias.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nome}
              </option>
            ))}
          </Selecao>
          <Campo rotulo="Código do fornecedor" maxLength={60} {...texto("codigoFornecedor")} />
        </div>
        <AreaTexto rotulo="Descrição" maxLength={3000} {...texto("descricao")} />
        <div className="grid gap-4 sm:grid-cols-3">
          <Campo rotulo="Material e banho" maxLength={200} {...texto("materialBanho")} />
          <Campo rotulo="Medidas" maxLength={200} {...texto("medidas")} />
          <Campo rotulo="Garantia" maxLength={200} {...texto("garantia")} />
        </div>
        <div className="flex flex-wrap gap-x-8">
          <Marcador rotulo="À venda na loja" marcado={v.ativo} aoMudar={(x) => mudar("ativo", x)} />
          <Marcador rotulo="Destaque" marcado={v.destaque} aoMudar={(x) => mudar("destaque", x)} />
          <Marcador rotulo="Selo “novo”" marcado={v.novo} aoMudar={(x) => mudar("novo", x)} />
        </div>
      </Bloco>

      <Bloco titulo="Preço e promoção">
        <div className="grid gap-4 md:grid-cols-[1fr_18rem]">
          <div className="grid content-start gap-4 sm:grid-cols-2">
            <Campo rotulo="Preço (R$)" inputMode="decimal" required {...texto("preco")} />
            <Campo rotulo="Custo (R$)" inputMode="decimal" dica="Só aparece no painel." required {...texto("custo")} />
            <Campo rotulo="Preço promocional (R$)" inputMode="decimal" dica="Deixe vazio se não houver." {...texto("promo")} />
            <span className="hidden sm:block" />
            <Campo rotulo="Promoção começa em" type="date" dica="Vazio: já vale." {...texto("promoInicio")} />
            <Campo rotulo="Promoção termina em" type="date" dica="Vale até o fim do dia." {...texto("promoFim")} />
          </div>
          <QuantoSobra
            precoCentavos={reaisParaCentavos(v.preco)}
            promoCentavos={promoCentavos}
            custoCentavos={reaisParaCentavos(v.custo)}
            taxas={taxas}
          />
        </div>
      </Bloco>

      <Bloco titulo="Variações e estoque">
        <p className="text-sm text-marrom">Tamanho ou cor. Se a peça for única, deixe uma só, com o nome “Único”.</p>
        <ul className="grid gap-4">
          {v.variacoes.map((x, i) => (
            <li key={x.chave} className="grid grid-cols-2 items-start gap-3 border border-linha bg-branco p-3 sm:grid-cols-[minmax(0,1fr)_7rem_minmax(0,1fr)_auto]">
              <Campo rotulo="Nome" value={x.nome} erro={erros[`variacoes.${i}.nome`]} maxLength={60} onChange={(e) => mudarVariacao(x.chave, { nome: e.target.value })} />
              <Campo rotulo="Estoque" type="number" inputMode="numeric" min={0} value={x.estoque} erro={erros[`variacoes.${i}.estoque`]} onChange={(e) => mudarVariacao(x.chave, { estoque: e.target.value })} />
              <Campo rotulo="Código (SKU)" placeholder="Automático" value={x.sku} erro={erros[`variacoes.${i}.sku`]} maxLength={40} onChange={(e) => mudarVariacao(x.chave, { sku: e.target.value })} />
              <button
                type="button"
                aria-label={`Remover variação ${x.nome || i + 1}`}
                disabled={v.variacoes.length === 1}
                onClick={() => mudar("variacoes", v.variacoes.filter((y) => y.chave !== x.chave))}
                className="grid size-12 cursor-pointer place-items-center self-end justify-self-end text-marrom hover:text-erro disabled:cursor-default disabled:opacity-30"
              >
                <Trash2 aria-hidden size={18} strokeWidth={1.5} />
              </button>
            </li>
          ))}
        </ul>
        <AvisoErro mensagem={erros.variacoes} />
        <Botao
          variante="secundario"
          className="justify-self-start"
          onClick={() => mudar("variacoes", [...v.variacoes, { chave: crypto.randomUUID(), nome: "", sku: "", estoque: "0" }])}
        >
          Adicionar variação
        </Botao>
      </Bloco>

      <Bloco titulo="Envio">
        <div className="grid gap-4 sm:max-w-md sm:grid-cols-2">
          <Selecao rotulo="Embalagem" value={v.embalagem} onChange={(e) => mudar("embalagem", e.target.value as "P" | "M")}>
            <option value="P">Caixinha P</option>
            <option value="M">Caixinha M</option>
          </Selecao>
          <Campo rotulo="Peso com embalagem (g)" type="number" inputMode="numeric" min={1} {...texto("pesoGramas")} />
        </div>
      </Bloco>

      <details className="border-t border-linha pt-4" open={Boolean(erros.seoTitulo || erros.seoDescricao) || undefined}>
        <summary className="min-h-11 cursor-pointer font-titulo text-[26px]/[32px] font-medium text-cafe">Google (SEO)</summary>
        <div className="mt-4 grid gap-4">
          <Campo rotulo="Título no Google" maxLength={70} dica="Vazio: usa o nome da peça." {...texto("seoTitulo")} />
          <AreaTexto rotulo="Descrição no Google" maxLength={160} dica="Vazio: usa o começo da descrição." {...texto("seoDescricao")} />
        </div>
      </details>

      <div className="sticky bottom-0 -mx-4 grid gap-2 border-t border-linha bg-papel px-4 py-3 lg:static lg:mx-0 lg:justify-items-start lg:px-0">
        <AvisoErro mensagem={erro} />
        <p role="status" className="text-sm text-pix empty:hidden">
          {mensagem}
        </p>
        <Botao type="submit" carregando={enviando} textoCarregando="Salvando…" className="w-full lg:w-auto">
          Salvar
        </Botao>
      </div>
    </form>
  );
}
