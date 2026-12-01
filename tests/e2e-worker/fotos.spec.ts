import { expect, test, type Page } from "@playwright/test";
import { primeiroAcesso, pngSolido } from "./ajudantes";
import { sqlNoBanco } from "./d1";
import { PRODUTO_TESTE, USUARIO_FOTOS } from "./preparar";

test.describe.configure({ mode: "serial" });

// Uma página só para todos: entrar de novo exigiria outro código TOTP (o mesmo não vale duas vezes).
let page: Page;
test.beforeAll(async ({ browser }) => {
  page = await browser.newPage();
  await primeiroAcesso(page, USUARIO_FOTOS, process.env.SENHA_TESTE!);
});
test.afterAll(() => page.close());

const pagina = `/gestao-ngpxkycb/produtos/${PRODUTO_TESTE}`;
const chaves = () =>
  sqlNoBanco<{ id: string; chave: string; largura: number; altura: number }>(
    `SELECT id, chave, largura, altura FROM fotos WHERE produto_id = '${PRODUTO_TESTE}' ORDER BY ordem`,
  );

test("envia fotos, reduz no navegador e mostra a capa", async () => {
  await page.goto(pagina);
  await expect(page.getByRole("heading", { name: "Brinco Teste" })).toBeVisible();
  await expect(page.getByLabel("Descrição das fotos")).toHaveValue("Brinco Teste");

  await page.getByLabel("Escolher fotos").setInputFiles([
    { name: "vermelha.png", mimeType: "image/png", buffer: pngSolido(2400, 1800, [180, 40, 40]) },
    { name: "azul.png", mimeType: "image/png", buffer: pngSolido(800, 800, [40, 40, 180]) },
  ]);

  const fotos = page.getByRole("list", { name: "Fotos da peça" }).getByRole("listitem");
  await expect(fotos).toHaveCount(2, { timeout: 30_000 });
  await expect(fotos.first()).toContainText("Capa");

  const salvas = chaves();
  // A de 2400×1800 chegou reduzida a 1600px de lado; a de 800 ficou como estava.
  expect(salvas.map((f) => [f.largura, f.altura])).toEqual([
    [1600, 1200],
    [800, 800],
  ]);
  expect(salvas[0].chave).toMatch(new RegExp(`^produtos/${PRODUTO_TESTE}/[0-9a-f-]{36}\\.webp$`));
});

test("muda a ordem pelo teclado e a ordem fica salva", async () => {
  const [primeira, segunda] = chaves();
  await page.getByRole("button", { name: /^Foto 2 de 2/ }).press("ArrowLeft");
  await expect(page.getByText("Foto movida para a posição 1 de 2.")).toBeAttached();
  await expect.poll(() => chaves().map((f) => f.id)).toEqual([segunda.id, primeira.id]);
  await page.reload();
  await expect(page.getByRole("img", { name: "Brinco Teste" }).first()).toHaveAttribute("src", new RegExp(segunda.chave));
});

test("rota /img: formato pelo Accept, largura fora da lista vira 640 e cache longo", async ({ request }) => {
  const [foto] = chaves();
  const avif = await request.get(`/img/${foto.chave}?w=777`, { headers: { Accept: "image/avif,image/webp,*/*" } });
  expect(avif.status()).toBe(200);
  expect(avif.headers()["content-type"]).toBe("image/avif");
  expect(avif.headers()["cache-control"]).toBe("public, max-age=31536000, immutable");
  expect(avif.headers()["vary"]).toContain("Accept");

  const webp = await request.get(`/img/${foto.chave}?w=640`, { headers: { Accept: "image/webp,*/*" } });
  expect(webp.headers()["content-type"]).toBe("image/webp");

  // A segunda leitura vem da versão guardada no R2 e tem os mesmos bytes.
  const denovo = await request.get(`/img/${foto.chave}?w=640`, { headers: { Accept: "image/avif" } });
  expect(Buffer.compare(await denovo.body(), await avif.body())).toBe(0);

  expect((await request.get("/img/produtos/../segredo.webp")).status()).toBe(404);
  expect((await request.get(`/img/produtos/${PRODUTO_TESTE}/00000000-0000-4000-8000-000000000000.webp`)).status()).toBe(404);
});

test("remove uma foto do banco e do R2", async ({ request }) => {
  const [foto] = chaves();
  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "Remover foto 1" }).click();
  await expect(page.getByRole("list", { name: "Fotos da peça" }).getByRole("listitem")).toHaveCount(1);
  await expect.poll(() => chaves().length).toBe(1);
  expect((await request.get(`/img/${foto.chave}?w=640`)).status()).toBe(404);
});
