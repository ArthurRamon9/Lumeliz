import { expect, test, type Page } from "@playwright/test";
import { limpar, semear, VITRINE } from "./semente";

// Sem isto, o servidor de desenvolvimento devolveria o catálogo em cache, sem as peças da semente.
test.use({ extraHTTPHeaders: { "cache-control": "no-cache" } });
test.describe.configure({ mode: "serial", timeout: 60_000 });

test.beforeAll(() => semear());
test.afterAll(() => limpar());

const card = (p: Page, nome: string) => p.getByRole("article").filter({ has: p.getByRole("link", { name: nome }) });
const abrir = async (p: Page, caminho: string) => {
  const resposta = await p.goto(caminho);
  await p.locator("html[data-loja-pronta]").waitFor();
  return resposta;
};

test("o card em promoção mostra o preço riscado, o Pix e a parcela", async ({ page }) => {
  await abrir(page, "/c/brincos");
  const c = card(page, VITRINE.promo.nome);
  await expect(c.locator("s")).toHaveText(/R\$\s80,00/);
  await expect(c).toContainText(/R\$\s59,90/);
  await expect(c).toContainText(/R\$\s56,91 no Pix/);
  // 59,90 não divide em 2 parcelas de 30,00: a linha da parcela some.
  await expect(c).not.toContainText("sem juros");
  await expect(c).toContainText("−25%");
});

test("o esgotado tem selo e não tem o botão +", async ({ page }) => {
  await abrir(page, "/c/brincos");
  const c = card(page, VITRINE.esgotado.nome);
  await expect(c).toContainText("Esgotado");
  await expect(c.getByRole("button")).toHaveCount(0);
  await expect(card(page, VITRINE.promo.nome).getByRole("button", { name: /Escolher/ })).toBeVisible();
});

test("o + abre a escolha de variação com a esgotada desabilitada", async ({ page }) => {
  await abrir(page, "/c/brincos");
  await card(page, VITRINE.promo.nome).getByRole("button", { name: /Escolher/ }).click();
  const painel = page.getByRole("dialog", { name: VITRINE.promo.nome });
  await expect(painel.getByRole("radio", { name: "Dourado" })).toBeChecked();
  await expect(painel.getByRole("radio", { name: /Ródio/ })).toBeDisabled();
  await painel.getByRole("button", { name: "Adicionar à sacola" }).click();
  await expect(page.getByRole("dialog", { name: "Sua sacola" })).toContainText(VITRINE.promo.nome);
  await expect(painel).toBeHidden();
});

test("peça inativa e categoria inexistente dão 404", async ({ page }) => {
  expect((await page.goto(`/p/${VITRINE.inativa.slug}`))!.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "Não encontramos esta página" })).toBeVisible();
  expect((await page.goto("/c/nao-existe"))!.status()).toBe(404);
  await abrir(page, "/busca");
  await expect(page).toHaveURL(/\/pecas$/);
  await expect(page.getByRole("link", { name: VITRINE.inativa.nome })).toHaveCount(0);
  expect((await page.goto("/c/brincos/nao-existe"))!.status()).toBe(404);
});

test("a busca encontra pelo nome e avisa quando não há resultado", async ({ page }) => {
  await abrir(page, "/");
  await page.keyboard.press("/");
  await page.getByRole("searchbox").fill("argola");
  await page.getByRole("searchbox").press("Enter");
  await expect(page).toHaveURL(/\/busca\?q=argola/);
  await expect(card(page, VITRINE.promo.nome)).toBeVisible();
  await expect(card(page, VITRINE.esgotado.nome)).toHaveCount(0);

  await abrir(page, "/busca?q=xyz");
  await expect(page.getByText("Não encontramos “xyz”.")).toBeVisible();
  await expect(page.getByRole("link", { name: "Veja as novidades" })).toBeVisible();
  expect(await page.getByRole("article").count()).toBeGreaterThan(0);
});

test("ordena por preço e mantém a categoria (a ordem vai no caminho)", async ({ page }) => {
  await abrir(page, "/c/brincos");
  await page.getByLabel("Ordenar").selectOption("maior");
  await expect(page).toHaveURL(/\/c\/brincos\/maior$/);
  const nomes = await page.getByRole("article").getByRole("link").allInnerTexts();
  expect(nomes.indexOf(VITRINE.esgotado.nome)).toBeLessThan(nomes.indexOf(VITRINE.promo.nome));
  // Trocar de categoria mantém a ordem.
  await expect(page.getByRole("link", { name: "Todas" })).toHaveAttribute("href", "/pecas/maior");
});

test("link antigo com ?ordem= vai para o caminho novo", async ({ page }) => {
  await abrir(page, "/c/brincos?ordem=menor");
  await expect(page).toHaveURL(/\/c\/brincos\/menor/);
});

test("a página da peça tem preço, variações, quantidade, WhatsApp e dados estruturados", async ({ page }) => {
  await abrir(page, `/p/${VITRINE.promo.slug}`);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(VITRINE.promo.nome);
  await expect(page).toHaveTitle(new RegExp(VITRINE.promo.nome));
  await expect(page.getByRole("main")).toContainText(/R\$\s56,91 no Pix \(5% off\)/);

  const quantidade = page.getByLabel("Quantidade", { exact: true });
  const mais = page.getByRole("button", { name: "Aumentar quantidade" });
  await mais.click();
  await expect(quantidade).toHaveText("2");
  await expect(mais).toBeDisabled(); // estoque 2
  await expect(page.getByRole("radio", { name: /Ródio/ })).toBeDisabled();
  await expect(page.getByRole("button", { name: /Disponível no lançamento/ })).toBeDisabled();

  const zap = await page.getByRole("link", { name: "Tirar dúvida no WhatsApp" }).getAttribute("href");
  expect(decodeURIComponent(zap!)).toContain(`Olá! Tenho interesse na peça ${VITRINE.promo.nome} (https://`);
  expect(decodeURIComponent(zap!)).toContain(`/p/${VITRINE.promo.slug})`);

  const dados = JSON.parse(await page.locator('script[type="application/ld+json"]').first().textContent() ?? "{}");
  expect(dados["@type"]).toBe("Product");
  expect(dados.offers).toMatchObject({ price: "59.90", priceCurrency: "BRL", availability: "https://schema.org/InStock" });
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute("content", /\/img\/produtos\//);
});

test("peça esgotada abre com o botão de compra desabilitado", async ({ page }) => {
  await abrir(page, `/p/${VITRINE.esgotado.slug}`);
  await expect(page.getByRole("button", { name: "Esgotado" })).toBeDisabled();
});

test("a foto do card voa até a foto principal da peça", async ({ page }) => {
  await page.addInitScript(() => {
    const original = document.startViewTransition?.bind(document);
    if (!original) return;
    const nomes = () =>
      [...document.querySelectorAll<HTMLElement>("*")].map((e) => e.style.viewTransitionName).filter((n) => n.startsWith("foto-"));
    const registro = ((window as unknown as { fotos: { antes: string[]; depois: string[] }[] }).fotos = []) as {
      antes: string[];
      depois: string[];
    }[];
    document.startViewTransition = ((opcoes: ViewTransitionUpdateCallback | { update: ViewTransitionUpdateCallback }) => {
      const item = { antes: nomes(), depois: [] as string[] };
      registro.push(item);
      const atualizar = typeof opcoes === "function" ? opcoes : opcoes.update;
      const novo = async () => {
        await atualizar();
        item.depois = nomes();
      };
      return original(typeof opcoes === "function" ? novo : ({ ...opcoes, update: novo } as never));
    }) as typeof document.startViewTransition;
  });
  await abrir(page, "/c/brincos");
  await card(page, VITRINE.promo.nome).getByRole("link", { name: VITRINE.promo.nome }).click();
  await expect(page).toHaveURL(new RegExp(`/p/${VITRINE.promo.slug}`));
  const nome = `foto-${VITRINE.promo.id}`;
  await expect
    .poll(() =>
      page.evaluate(
        (n) => (window as unknown as { fotos: { antes: string[]; depois: string[] }[] }).fotos.some((f) => f.antes.includes(n) && f.depois.includes(n)),
        nome,
      ),
    )
    .toBe(true);
});

for (const largura of [375, 768, 1280]) {
  test(`início, lista e peça sem rolagem horizontal em ${largura}px`, async ({ page }) => {
    await page.setViewportSize({ width: largura, height: 800 });
    for (const caminho of ["/", "/c/brincos", "/pecas", "/busca?q=xyz", `/p/${VITRINE.promo.slug}`]) {
      await abrir(page, caminho);
      const sobra = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(sobra, caminho).toBe(0);
    }
  });
}

test("robots fecha tudo antes do lançamento e o sitemap lista as peças ativas", async ({ request }) => {
  expect(await (await request.get("/robots.txt")).text()).toMatch(/Disallow: \/\s*$/m);
  const mapa = await (await request.get("/sitemap.xml")).text();
  expect(mapa).toContain(`/p/${VITRINE.promo.slug}`);
  expect(mapa).toContain("/c/brincos");
  expect(mapa).not.toContain(VITRINE.inativa.slug);
});
