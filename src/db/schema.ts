import { sql } from "drizzle-orm";
import { check, index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

const id = () => text("id").primaryKey().$defaultFn(() => crypto.randomUUID());
const agora = () => new Date().toISOString();
const criadoEm = (coluna = "criado_em") => text(coluna).notNull().$defaultFn(agora);
const bool = (coluna: string, padrao: boolean) =>
  integer(coluna, { mode: "boolean" }).notNull().default(padrao);

export const categorias = sqliteTable("categorias", {
  id: id(),
  slug: text("slug").notNull().unique(),
  nome: text("nome").notNull(),
  ordem: integer("ordem").notNull().default(0),
  fotoChave: text("foto_chave"),
});

export const produtos = sqliteTable(
  "produtos",
  {
    id: id(),
    slug: text("slug").notNull().unique(),
    nome: text("nome").notNull(),
    categoriaId: text("categoria_id").notNull().references(() => categorias.id),
    descricao: text("descricao").notNull().default(""),
    materialBanho: text("material_banho").notNull().default(""),
    medidas: text("medidas").notNull().default(""),
    garantia: text("garantia").notNull().default(""),
    custoCentavos: integer("custo_centavos").notNull(),
    precoCentavos: integer("preco_centavos").notNull(),
    promoCentavos: integer("promo_centavos"),
    promoInicio: text("promo_inicio"),
    promoFim: text("promo_fim"),
    destaque: bool("destaque", false),
    novo: bool("novo", false),
    ativo: bool("ativo", true),
    ordemDestaque: integer("ordem_destaque"),
    pesoGramas: integer("peso_gramas").notNull().default(50),
    embalagem: text("embalagem", { enum: ["P", "M"] }).notNull().default("P"),
    codigoFornecedor: text("codigo_fornecedor"),
    seoTitulo: text("seo_titulo"),
    seoDescricao: text("seo_descricao"),
    criadoEm: criadoEm(),
    atualizadoEm: text("atualizado_em").notNull().$defaultFn(agora),
  },
  (t) => [index("produtos_categoria_idx").on(t.categoriaId)],
);

export const variacoes = sqliteTable(
  "variacoes",
  {
    id: id(),
    produtoId: text("produto_id").notNull().references(() => produtos.id, { onDelete: "cascade" }),
    nome: text("nome").notNull(),
    sku: text("sku").notNull().unique(),
    estoque: integer("estoque").notNull().default(0),
    ordem: integer("ordem").notNull().default(0),
  },
  (t) => [
    check("variacoes_estoque_nao_negativo", sql`${t.estoque} >= 0`),
    index("variacoes_produto_idx").on(t.produtoId),
  ],
);

export const fotos = sqliteTable(
  "fotos",
  {
    id: id(),
    produtoId: text("produto_id").notNull().references(() => produtos.id, { onDelete: "cascade" }),
    chave: text("chave").notNull().unique(),
    largura: integer("largura").notNull(),
    altura: integer("altura").notNull(),
    alt: text("alt").notNull(),
    ordem: integer("ordem").notNull().default(0),
  },
  (t) => [index("fotos_produto_idx").on(t.produtoId)],
);

export const config = sqliteTable("config", {
  chave: text("chave").primaryKey(),
  valor: text("valor", { mode: "json" }).notNull(),
});

export const adminUsuarios = sqliteTable("admin_usuarios", {
  id: id(),
  email: text("email").notNull().unique(),
  nome: text("nome").notNull(),
  senhaHash: text("senha_hash").notNull(),
  totpSegredo: text("totp_segredo"),
  totpAtivo: bool("totp_ativo", false),
  // Último passo de 30s aceito: o mesmo código não entra duas vezes.
  totpUltimoPasso: integer("totp_ultimo_passo"),
  codigosRecuperacao: text("codigos_recuperacao", { mode: "json" }).$type<string[]>().notNull().default([]),
  perfil: text("perfil", { enum: ["dono", "operacao"] }).notNull().default("dono"),
  tentativasFalhas: integer("tentativas_falhas").notNull().default(0),
  bloqueadoAte: text("bloqueado_ate"),
  criadoEm: criadoEm(),
});

const usuarioId = () =>
  text("usuario_id").notNull().references(() => adminUsuarios.id, { onDelete: "cascade" });

export const sessoes = sqliteTable("sessoes", {
  id: id(),
  usuarioId: usuarioId(),
  tokenHash: text("token_hash").notNull().unique(),
  criadaEm: criadoEm("criada_em"),
  ultimoUsoEm: text("ultimo_uso_em").notNull(),
  expiraEm: text("expira_em").notNull(),
  ip: text("ip"),
  agente: text("agente"),
  segundoFatorOk: bool("segundo_fator_ok", false),
});

export const aparelhosConfiaveis = sqliteTable("aparelhos_confiaveis", {
  id: id(),
  usuarioId: usuarioId(),
  tokenHash: text("token_hash").notNull().unique(),
  expiraEm: text("expira_em").notNull(),
});

export const limites = sqliteTable("limites", {
  chave: text("chave").primaryKey(),
  contagem: integer("contagem").notNull(),
  janelaInicio: text("janela_inicio").notNull(),
});

export const atividades = sqliteTable("atividades", {
  id: id(),
  // Sem referência: o registro fica mesmo se o usuário for apagado.
  usuarioId: text("usuario_id").notNull(),
  acao: text("acao").notNull(),
  alvo: text("alvo").notNull(),
  detalhes: text("detalhes", { mode: "json" }),
  criadoEm: criadoEm(),
});
