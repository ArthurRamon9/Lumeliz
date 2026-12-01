import { expect, test, type Page } from "@playwright/test";

const busca = (p: Page) => p.getByRole("dialog", { name: "Buscar" });
const menuInferior = (p: Page) => p.getByRole("navigation", { name: "Menu inferior" });
/** Abre o início e espera a página começar a reagir a cliques e teclas. */
const abrir = async (p: Page) => {
  await p.goto("/");
  await p.locator("html[data-loja-pronta]").waitFor();
};

for (const largura of [375, 390, 768, 1280]) {
  test(`sem rolagem horizontal em ${largura}px`, async ({ page }) => {
    await page.setViewportSize({ width: largura, height: 800 });
    await abrir(page);
    const sobra = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(sobra).toBe(0);
  });
}

test("no celular o menu inferior aparece e não cobre o fim do rodapé", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await abrir(page);
  await expect(menuInferior(page)).toBeVisible();
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  const ultimo = page.getByTestId("fim-rodape");
  await expect
    .poll(async () => {
      const r = (await ultimo.boundingBox())!;
      const m = (await menuInferior(page).boundingBox())!;
      const w = (await page.getByRole("link", { name: "Falar no WhatsApp" }).boundingBox())!;
      return r.y + r.height <= Math.min(m.y, w.y);
    })
    .toBe(true);
});

test("no computador o menu inferior some e as categorias ficam no cabeçalho", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await abrir(page);
  await expect(menuInferior(page)).toBeHidden();
  await expect(page.getByRole("banner").getByRole("link", { name: "Brincos" })).toBeVisible();
});

test("a busca abre com / e com o ícone, e o Esc devolve o foco ao ícone", async ({ page }) => {
  await abrir(page);
  const icone = page.getByRole("banner").getByRole("button", { name: "Buscar" });

  await page.keyboard.press("/");
  await expect(busca(page)).toBeVisible();
  await expect(busca(page).getByRole("searchbox")).toBeFocused();
  await expect(busca(page).getByRole("searchbox")).toHaveValue("");
  await page.keyboard.press("Escape");
  await expect(busca(page)).toBeHidden();
  await expect(icone).toBeFocused();

  await icone.click();
  await expect(busca(page)).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(icone).toBeFocused();
});

test("o menu inferior abre categorias e sacola, que fecham pelo botão ou fora do painel", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await abrir(page);
  await menuInferior(page).getByRole("button", { name: "Categorias" }).click();
  const categorias = page.getByRole("dialog", { name: "Categorias" });
  await expect(categorias.getByRole("link", { name: "Colares" })).toBeVisible();
  await categorias.getByRole("button", { name: "Fechar" }).click();
  await expect(categorias).toBeHidden();

  await menuInferior(page).getByRole("button", { name: /Sacola/ }).click();
  const sacola = page.getByRole("dialog", { name: "Sua sacola" });
  await expect(sacola).toContainText("Sua sacola está vazia.");
  await page.mouse.click(180, 20);
  await expect(sacola).toBeHidden();
});

test("no celular o cabeçalho esconde ao descer e volta ao subir", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 500 });
  await abrir(page);
  const cabecalho = page.getByRole("banner");
  await page.mouse.wheel(0, 600);
  await expect(cabecalho).not.toBeInViewport();
  await page.mouse.wheel(0, -100);
  await expect(cabecalho).toBeInViewport();
});

test("o WhatsApp leva ao número da loja com mensagem pronta", async ({ page }) => {
  await abrir(page);
  const link = page.getByRole("link", { name: "Falar no WhatsApp" });
  await expect(link).toHaveAttribute("href", /^https:\/\/wa\.me\/5551995414246\?text=.+/);
});

test("a faixa troca de frase e para com movimento reduzido", async ({ page }) => {
  await page.clock.install({ time: new Date("2026-12-01T12:00:00Z") });
  await abrir(page);
  // Relógio parado: só o runFor avança, mesmo com a máquina lenta.
  await page.clock.pauseAt(new Date("2026-12-01T13:00:00Z"));
  const frase = page.getByTestId("frase-atual");
  const primeira = (await frase.textContent())!;
  await page.clock.runFor(4100);
  await expect(frase).not.toHaveText(primeira);

  await page.emulateMedia({ reducedMotion: "reduce" });
  // textContent: no primeiro quadro do fade a frase ainda é "invisível" e o innerText vem vazio.
  const parada = (await frase.textContent())!;
  await page.clock.runFor(9000);
  await expect(frase).toHaveText(parada);
});

test("os alvos de toque têm pelo menos 44px", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await abrir(page);
  const alvos = page.locator("header :is(a,button):visible, nav a:visible, nav button:visible, footer a:visible");
  expect(await alvos.count()).toBeGreaterThan(5);
  for (const alvo of await alvos.all()) {
    const c = (await alvo.boundingBox())!;
    expect(Math.min(c.width, c.height), await alvo.innerText()).toBeGreaterThanOrEqual(44);
  }
});
