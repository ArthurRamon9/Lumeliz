import { z } from "zod";

/** "74,90", "1.299,00" ou "74.9" em centavos. Devolve null se não for um valor. */
export function reaisParaCentavos(texto: string): number | null {
  let t = texto.replace(/R\$|\s/g, "");
  // Ponto seguido de três dígitos é separador de milhar; senão, é a vírgula de quem digitou com ponto.
  if (t.includes(",") || /^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, "").replace(",", ".");
  return /^\d{1,7}(\.\d{1,2})?$/.test(t) ? Math.round(Number(t) * 100) : null;
}

export function centavosParaTexto(centavos: number) {
  return (centavos / 100).toFixed(2).replace(".", ",");
}

// São Paulo não tem horário de verão desde 2019: o deslocamento é fixo.
export const inicioDoDiaSP = (dia: string) => new Date(`${dia}T00:00:00.000-03:00`).toISOString();
export const fimDoDiaSP = (dia: string) => new Date(`${dia}T23:59:59.999-03:00`).toISOString();
export const diaSP = (iso: string) => new Date(new Date(iso).getTime() - 3 * 3_600_000).toISOString().slice(0, 10);

const texto = (max: number) => z.string().trim().max(max, `Use no máximo ${max} caracteres.`).default("");
const opcional = (max: number) => texto(max).transform((v) => v || null);

const valor = z.string().transform((v, ctx) => {
  const centavos = reaisParaCentavos(v);
  if (centavos !== null) return centavos;
  ctx.addIssue({ code: "custom", message: "Digite um valor como 74,90." });
  return z.NEVER;
});

const promo = z
  .string()
  .default("")
  .transform((v, ctx) => {
    if (!v.trim()) return null;
    const centavos = reaisParaCentavos(v);
    if (centavos !== null) return centavos;
    ctx.addIssue({ code: "custom", message: "Digite um valor como 74,90." });
    return z.NEVER;
  });

const dia = z.union([z.literal(""), z.iso.date()], "Data inválida.").default("");

const variacao = z.object({
  id: z.string().max(60).optional(),
  nome: z.string().trim().min(1, "Dê um nome, como “Único” ou “Aro 16”.").max(60),
  /** Vazio: o servidor cria um código. */
  sku: texto(40),
  estoque: z.number("Informe o estoque.").int("Use um número inteiro.").min(0, "O estoque não pode ser negativo.").max(99_999),
});

export const produtoEsquema = z
  .object({
    id: z.string().max(60).optional(),
    atualizadoEmCarregado: z.string().max(40).optional(),
    nome: z.string().trim().min(2, "Dê um nome para a peça.").max(120),
    categoriaId: z.string().min(1, "Escolha a categoria.").max(60),
    descricao: texto(3000),
    materialBanho: texto(200),
    medidas: texto(200),
    garantia: texto(200),
    custo: valor,
    preco: valor.refine((v) => v > 0, "O preço precisa ser maior que zero."),
    promo,
    promoInicio: dia,
    promoFim: dia,
    ativo: z.boolean().default(true),
    destaque: z.boolean().default(false),
    novo: z.boolean().default(false),
    pesoGramas: z.number("Informe o peso.").int("Use um número inteiro.").min(1, "Informe o peso em gramas.").max(30_000).default(50),
    embalagem: z.enum(["P", "M"]).default("P"),
    codigoFornecedor: opcional(60),
    seoTitulo: opcional(70),
    seoDescricao: opcional(160),
    variacoes: z.array(variacao).min(1, "Cadastre pelo menos uma variação.").max(30),
  })
  .superRefine((p, ctx) => {
    const erro = (path: (string | number)[], message: string) => ctx.addIssue({ code: "custom", path, message });
    if (p.promo !== null) {
      if (p.promo <= 0 || p.promo >= p.preco) erro(["promo"], "A promoção precisa ser menor que o preço.");
      if (p.promoInicio && p.promoFim && p.promoFim < p.promoInicio)
        erro(["promoFim"], "O fim da promoção precisa ser depois do início.");
    }
    const vistos = new Set<string>();
    p.variacoes.forEach((v, i) => {
      const sku = v.sku.toUpperCase();
      if (sku && vistos.has(sku)) erro(["variacoes", i, "sku"], "Este código se repete.");
      vistos.add(sku);
    });
  })
  .transform(({ custo, preco, promo, promoInicio, promoFim, ...resto }) => ({
    ...resto,
    custoCentavos: custo,
    precoCentavos: preco,
    promoCentavos: promo,
    promoInicio: promo !== null && promoInicio ? inicioDoDiaSP(promoInicio) : null,
    promoFim: promo !== null && promoFim ? fimDoDiaSP(promoFim) : null,
  }));

export type ProdutoEntrada = z.input<typeof produtoEsquema>;
export type ProdutoDados = z.output<typeof produtoEsquema>;

/** Primeiro erro de cada campo, com a chave no formato "variacoes.0.sku". */
export function errosPorCampo(erro: z.ZodError) {
  const campos: Record<string, string> = {};
  for (const i of erro.issues) campos[i.path.join(".")] ??= i.message;
  return campos;
}
