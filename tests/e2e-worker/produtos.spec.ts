import { expect, test, type Page } from "@playwright/test";
import { pngSolido, primeiroAcesso } from "./ajudantes";
import { sqlNoBanco } from "./d1";
import { USUARIO_PRODUTOS } from "./preparar";

test.describe.configure({ mode: "serial" });

// Uma sessão só para o arquivo: o mesmo código TOTP não vale duas vezes.
let page: Page;
let endereco = "";
test.beforeAll(async ({ browser }) => {
  const contexto = await browser.newContext({ viewport: { width: 1280, height: 900 }, locale: "pt-BR" });
  page = await contexto.newPage();
  await primeiroAcesso(page, USUARIO_PRODUTOS, process.env.SENHA_TESTE!);
});
test.afterAll(() => page.context().close());

const salvar = (p: Page) => p.getByRole("button", { name: "Salvar" }).click();
const peca = () =>
  sqlNoBanco<{ preco_centavos: number; promo_centavos: number | null; ativo: number; destaque: number }>(
    "SELECT preco_centavos, promo_centavos, ativo, destaque FROM produtos WHERE slug = 'anel-coracao'",
  )[0];

test("mostra os erros ao lado dos campos", async () => {
  await page.goto("/gestao-ngpxkycb/produtos/novo");
  await salvar(page);
  await expect(page.getByText("Dê um nome para a peça.")).toBeVisible();
  await expect(page.getByText("Escolha a categoria.")).toBeVisible();
  await expect(page.getByText("Digite um valor como 74,90.").first()).toBeVisible();
});

test("cria a peça com margem ao vivo, envia foto e aparece na lista", async () => {
  await page.getByLabel("Nome da peça").fill("Anel Coração");
  await page.getByLabel("Categoria").selectOption({ label: "Anéis" });
  await page.getByLabel("Preço (R$)").fill("79,90");
  await page.getByLabel("Custo (R$)").fill("20,00");
  await page.getByLabel("Nome", { exact: true }).fill("Aro 16");
  await page.getByLabel("Estoque").fill("3");
  // 7590 no Pix − 75 (0,99%) − 304 (4%) − 300 − 2000
  await expect(page.getByRole("region", { name: "Quanto sobra" })).toContainText("R$ 49,12");
  await salvar(page);

  await expect(page).toHaveURL(/\/gestao-ngpxkycb\/produtos\/[0-9a-f-]{36}/);
  endereco = new URL(page.url()).pathname;
  await expect(page.getByRole("status")).toContainText("Agora envie as fotos.");
  await page
    .getByLabel("Escolher fotos")
    .setInputFiles({ name: "anel.png", mimeType: "image/png", buffer: pngSolido(900, 900, [200, 170, 120]) });
  await expect(page.getByRole("list", { name: "Fotos da peça" }).getByRole("listitem")).toHaveCount(1, { timeout: 30_000 });

  await page.goto("/gestao-ngpxkycb/produtos?busca=coracao");
  const linha = page.getByRole("row", { name: /Anel Coração/ });
  await expect(linha).toContainText("R$ 79,90");
  await expect(linha).toContainText("Anéis");
});

test("liga e desliga na lista e aplica desconto em lote", async () => {
  await page.getByRole("switch", { name: "À venda: Anel Coração" }).click();
  await expect(page.getByRole("switch", { name: "À venda: Anel Coração" })).toHaveAttribute("aria-checked", "false");
  await page.getByRole("button", { name: "Destaque: Anel Coração" }).click();
  await expect(page.getByRole("button", { name: "Destaque: Anel Coração" })).toHaveAttribute("aria-pressed", "true");
  expect(peca()).toMatchObject({ ativo: 0, destaque: 1 });

  await page.getByLabel("Selecionar Anel Coração").check();
  await page.getByLabel("Desconto (%)").fill("10");
  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "Aplicar desconto" }).click();
  await expect(page.getByRole("row", { name: /Anel Coração/ })).toContainText("R$ 71,91");
  expect(peca().promo_centavos).toBe(7191);
});

test("duas abas: a segunda a salvar recebe o aviso de conflito", async () => {
  const outra = await page.context().newPage();
  await page.goto(endereco);
  await outra.goto(endereco);

  await page.getByLabel("Preço (R$)").fill("89,90");
  await salvar(page);
  await expect(page.getByRole("status")).toHaveText("Peça salva.");

  await outra.getByLabel("Preço (R$)").fill("99,90");
  await salvar(outra);
  await expect(outra.getByRole("alert").filter({ hasText: "outra pessoa" })).toHaveText(
    "Esta peça foi alterada por outra pessoa. Recarregue para ver a versão atual.",
  );
  expect(peca().preco_centavos).toBe(8990);
  outra.on("dialog", (d) => d.accept());
  await outra.close();

  // A mesma aba pode salvar de novo sem recarregar.
  await page.getByLabel("Preço (R$)").fill("84,90");
  await salvar(page);
  await expect.poll(() => peca().preco_centavos).toBe(8490);
});

test("a loja mostra o preço novo logo depois de salvar", async () => {
  await page.goto("/gestao-ngpxkycb/produtos?busca=coracao");
  await page.getByRole("switch", { name: "À venda: Anel Coração" }).click();
  await expect.poll(() => peca().ativo).toBe(1);
  await page.goto("/p/anel-coracao");
  // Visita que deixa a página da peça no cache.
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Anel Coração");

  await page.goto(endereco);
  await page.getByLabel("Preço (R$)").fill("94,90");
  await page.getByLabel("Preço promocional (R$)").fill("");
  await salvar(page);
  await expect(page.getByRole("status")).toHaveText("Peça salva.");
  await page.goto("/p/anel-coracao");
  await expect(page.getByRole("main")).toContainText(/R\$\s94,90/);
});

test("pergunta antes de sair com alterações não salvas", async () => {
  await page.goto(endereco);
  await page.getByLabel("Medidas").fill("Aro 16");
  page.once("dialog", (d) => d.dismiss());
  await page.getByRole("link", { name: "Voltar para Produtos" }).click();
  await expect(page).toHaveURL(new RegExp(endereco));
  page.once("dialog", (d) => d.accept());
  await page.getByRole("link", { name: "Voltar para Produtos" }).click();
  await expect(page).toHaveURL(/\/gestao-ngpxkycb\/produtos$/);
});

test("no celular a lista vira cartões", async () => {
  await page.setViewportSize({ width: 375, height: 812 });
  await expect(page.getByRole("table")).toBeHidden();
  await page.getByRole("link", { name: /Anel Coração/ }).click();
  await expect(page.getByRole("heading", { name: "Anel Coração" })).toBeVisible();
});
