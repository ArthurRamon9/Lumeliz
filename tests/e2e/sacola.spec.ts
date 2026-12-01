import { expect, test, type Page } from "@playwright/test";
import { sqlNoBanco } from "../e2e-worker/d1";

test.use({ extraHTTPHeaders: { "cache-control": "no-cache" } });
test.describe.configure({ mode: "serial", timeout: 60_000 });

const id = (n: number) => `00000000-0000-4000-8000-00000000b${String(n).padStart(3, "0")}`;
const UM = { id: id(1), variacao: id(11), slug: "sacola-colar-um", nome: "Colar Sacola Um" };
const DOIS = { id: id(2), variacao: id(12), slug: "sacola-colar-dois", nome: "Colar Sacola Dois" };
const ids = `'${UM.id}','${DOIS.id}'`;
const limpar = () =>
  sqlNoBanco(`DELETE FROM variacoes WHERE produto_id IN (${ids}); DELETE FROM produtos WHERE id IN (${ids});`);

test.beforeAll(() => {
  limpar();
  const peca = (p: typeof UM, preco: number) =>
    `('${p.id}', '${p.slug}', '${p.nome}', 'cat-colares', 1000, ${preco}, 1, '2026-11-01T00:00:00Z', '2026-11-01T00:00:00Z')`;
  sqlNoBanco(`
    INSERT INTO produtos (id, slug, nome, categoria_id, custo_centavos, preco_centavos, ativo, criado_em, atualizado_em)
      VALUES ${peca(UM, 5990)}, ${peca(DOIS, 9490)};
    INSERT INTO variacoes (id, produto_id, nome, sku, estoque, ordem) VALUES
      ('${UM.variacao}', '${UM.id}', 'Única', 'SAC-1', 3, 0),
      ('${DOIS.variacao}', '${DOIS.id}', 'Única', 'SAC-2', 1, 0);
  `);
});
test.afterAll(() => limpar());

const sacola = (p: Page) => p.getByRole("dialog", { name: "Sua sacola" });
const linha = (p: Page, nome: string) => sacola(p).getByRole("listitem").filter({ hasText: nome });
const abrir = async (p: Page, caminho: string) => {
  await p.goto(caminho);
  await p.locator("html[data-loja-pronta]").waitFor();
};
const abrirSacola = (p: Page) => p.getByRole("banner").getByRole("button", { name: /^Sacola/ }).click();
const guardar = (p: Page, itens: object[]) =>
  p.evaluate((v) => localStorage.setItem("lumeliz-sacola-v1", v), JSON.stringify(itens));

test("adiciona pela página da peça e pelo card, e continua depois de recarregar", async ({ page }) => {
  await abrir(page, `/p/${UM.slug}`);
  await page.getByRole("main").getByRole("button", { name: "Adicionar à sacola" }).first().click();
  await expect(sacola(page)).toBeVisible();
  await expect(linha(page, UM.nome)).toContainText(/R\$\s59,90/);
  await sacola(page).getByRole("button", { name: "Fechar" }).click();
  await expect(sacola(page)).toBeHidden();

  await abrir(page, "/c/colares");
  await page.getByRole("button", { name: `Adicionar ${DOIS.nome} à sacola` }).click();
  await expect(sacola(page)).toBeVisible();
  // 59,90 + 94,90 = 154,80
  await expect(sacola(page)).toContainText(/Faltam R\$\s144,20 para o frete grátis/);

  await abrir(page, "/");
  await expect(page.getByRole("banner").getByRole("button", { name: "Sacola, 2 peças" })).toBeVisible();
  await abrirSacola(page);
  await expect(linha(page, UM.nome)).toBeVisible();
  await expect(linha(page, DOIS.nome)).toBeVisible();
  await expect(sacola(page).getByRole("button", { name: /Disponível no lançamento/ })).toBeDisabled();
});

test("a quantidade para no estoque e dá para remover", async ({ page }) => {
  await abrir(page, "/");
  await guardar(page, [{ produtoId: UM.id, variacaoId: UM.variacao, qtd: 2 }]);
  await abrir(page, "/");
  await abrirSacola(page);
  const mais = linha(page, UM.nome).getByRole("button", { name: `Aumentar quantidade de ${UM.nome}` });
  await mais.click();
  await expect(sacola(page)).toContainText(/R\$\s179,70/);
  await expect(mais).toBeDisabled();
  await linha(page, UM.nome).getByRole("button", { name: `Remover ${UM.nome}` }).click();
  await expect(sacola(page)).toContainText("Sua sacola está vazia.");
  await expect(sacola(page).getByRole("link", { name: "Ver as Queridinhas" })).toBeVisible();
});

test("a sacola acompanha a outra aba", async ({ page, context }) => {
  await abrir(page, "/");
  const outra = await context.newPage();
  await abrir(outra, `/p/${UM.slug}`);
  await outra.getByRole("main").getByRole("button", { name: "Adicionar à sacola" }).first().click();
  await expect(page.getByRole("banner").getByRole("button", { name: "Sacola, 1 peça" })).toBeVisible();
});

test("peça desativada aparece como esgotada e pode ser removida", async ({ page }) => {
  await abrir(page, "/");
  await guardar(page, [{ produtoId: DOIS.id, variacaoId: DOIS.variacao, qtd: 1 }]);
  sqlNoBanco(`UPDATE produtos SET ativo = 0 WHERE id = '${DOIS.id}'`);
  await abrir(page, "/");
  await abrirSacola(page);
  await expect(linha(page, DOIS.nome)).toContainText("Esta peça esgotou");
  await expect(sacola(page)).not.toContainText("frete grátis");
  await linha(page, DOIS.nome).getByRole("button", { name: `Remover ${DOIS.nome}` }).click();
  await expect(sacola(page)).toContainText("Sua sacola está vazia.");
});

test("a API recusa pedido inválido", async ({ request }) => {
  expect((await request.post("/api/sacola/resumo", { data: { itens: [{ qtd: -1 }] } })).status()).toBe(400);
  expect((await request.post("/api/sacola/resumo", { data: "x".repeat(20_000) })).status()).toBe(400);
});
