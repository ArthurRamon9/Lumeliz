import { expect, test } from "@playwright/test";

test("a página usa as cores, as fontes e o botão do DESIGN.md", async ({ page }) => {
  await page.goto("/dev/tokens");
  await expect(page.locator("body")).toHaveCSS("background-color", "rgb(252, 248, 242)");
  await expect(page.locator("h1")).toHaveCSS("font-family", /Cormorant/);
  await expect(page.locator("body")).toHaveCSS("font-family", /Jost/);

  const primario = page.getByRole("button", { name: "Adicionar à sacola" });
  await expect(primario).toHaveCSS("background-color", "rgb(56, 40, 32)");
  const caixa = await primario.boundingBox();
  expect(caixa!.height).toBeGreaterThanOrEqual(48);
});

test("carregando troca o texto sem mudar a largura", async ({ page }) => {
  await page.goto("/dev/tokens");
  const botao = page.getByTestId("botao-carregar");
  const antes = (await botao.boundingBox())!.width;
  await botao.click();
  await expect(botao).toHaveAccessibleName("Adicionando…");
  await expect(botao).toBeDisabled();
  expect((await botao.boundingBox())!.width).toBeCloseTo(antes, 0);
});

test("com movimento reduzido a transição fica em até 120ms", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/dev/tokens");
  const duracoes = await page
    .getByRole("button", { name: "Adicionar à sacola" })
    .evaluate((el) => getComputedStyle(el).transitionDuration.split(",").map(parseFloat));
  expect(Math.max(...duracoes)).toBeLessThanOrEqual(0.12);
});
