import { asc, inArray } from "drizzle-orm";
import type { ValoresProduto } from "@/componentes/admin/formulario-produto";
import type { Db } from "@/db/client";
import { categorias, config, type produtos } from "@/db/schema";
import type { Taxas } from "@/dominio/margem";
import { centavosParaTexto, diaSP } from "@/dominio/produto-esquema";
import type { VariacaoSalva } from "./produtos-admin";

/** Categorias e taxas que o formulário de peça precisa. */
export async function dadosDoFormulario(db: Db) {
  const [lista, ajustes] = await Promise.all([
    db.select({ id: categorias.id, nome: categorias.nome }).from(categorias).orderBy(asc(categorias.ordem)),
    db.select().from(config).where(inArray(config.chave, ["taxas", "descontoPixPct"])),
  ]);
  const valor = (chave: string) => ajustes.find((a) => a.chave === chave)?.valor;
  const taxas = { ...(valor("taxas") as Omit<Taxas, "descontoPixPct">), descontoPixPct: Number(valor("descontoPixPct")) };
  return { categorias: lista, taxas };
}

const reais = (centavos: number | null) => (centavos === null ? "" : centavosParaTexto(centavos));
const variacaoVazia = () => ({ chave: crypto.randomUUID(), nome: "Único", sku: "", estoque: "1" });

export function valoresDoFormulario(p?: typeof produtos.$inferSelect, variacoes: VariacaoSalva[] = []): ValoresProduto {
  return {
    nome: p?.nome ?? "",
    categoriaId: p?.categoriaId ?? "",
    descricao: p?.descricao ?? "",
    materialBanho: p?.materialBanho ?? "",
    medidas: p?.medidas ?? "",
    garantia: p?.garantia ?? "",
    codigoFornecedor: p?.codigoFornecedor ?? "",
    custo: reais(p?.custoCentavos ?? null),
    preco: reais(p?.precoCentavos ?? null),
    promo: reais(p?.promoCentavos ?? null),
    promoInicio: p?.promoInicio ? diaSP(p.promoInicio) : "",
    promoFim: p?.promoFim ? diaSP(p.promoFim) : "",
    ativo: p?.ativo ?? true,
    destaque: p?.destaque ?? false,
    novo: p?.novo ?? false,
    pesoGramas: String(p?.pesoGramas ?? 50),
    embalagem: p?.embalagem ?? "P",
    seoTitulo: p?.seoTitulo ?? "",
    seoDescricao: p?.seoDescricao ?? "",
    variacoes: variacoes.length
      ? variacoes.map((v) => ({ ...v, chave: v.id, estoque: String(v.estoque) }))
      : [variacaoVazia()],
  };
}
