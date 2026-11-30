import { expect, test, type Page } from "@playwright/test";
import { codigoTotp, sqlNoBanco } from "./d1";
import { USUARIO, USUARIO_BLOQUEIO } from "./preparar";

const senha = () => process.env.SENHA_TESTE!;

async function entrar(page: Page, email: string, senhaUsada: string) {
  await page.getByLabel("E-mail").fill(email);
  await page.getByLabel("Senha").fill(senhaUsada);
  // O Turnstile (chave de teste) preenche o token sozinho; espera ele antes de enviar.
  await expect(page.locator('input[name="cf-turnstile-response"]')).not.toHaveValue("", { timeout: 15_000 });
  // Espera a resposta: mensagens iguais em seguida não provam que a tentativa nova foi processada.
  await Promise.all([
    page.waitForResponse((r) => r.request().method() === "POST" && r.url().includes("/admin/login")),
    page.getByRole("button", { name: "Entrar" }).click(),
  ]);
}

test.describe.configure({ mode: "serial" });

test("sem sessão, o painel manda para o login", async ({ page }) => {
  await page.goto("/admin/produtos");
  await expect(page).toHaveURL(/\/admin\/login$/);
  await expect(page.getByRole("heading", { name: "Painel da loja" })).toBeVisible();
});

test("POST com Origin de outro site é recusado com 403", async ({ request }) => {
  const r = await request.post("/admin/login", { headers: { Origin: "https://evil.com" }, data: "x=1" });
  expect(r.status()).toBe(403);
});

test("cabeçalhos de segurança no painel", async ({ request }) => {
  const r = await request.get("/admin/login");
  const csp = r.headers()["content-security-policy"];
  expect(csp).toContain("frame-ancestors 'none'");
  expect(csp).toMatch(/'nonce-[^']+'/);
  expect(r.headers()["x-content-type-options"]).toBe("nosniff");
  expect(r.headers()["strict-transport-security"]).toContain("max-age=63072000");
});

test("senha errada → mensagem genérica; certa → ativar 2FA → painel", async ({ page }) => {
  await page.goto("/admin/login");
  await entrar(page, USUARIO, "senha-errada-123");
  await expect(page.getByRole("main").getByRole("alert")).toHaveText("E-mail ou senha incorretos.");

  await entrar(page, USUARIO, senha());
  await expect(page.getByRole("heading", { name: "Proteja sua conta" })).toBeVisible();
  await expect(page.getByAltText(/QR para adicionar/)).toBeVisible();

  const [{ totp_segredo }] = sqlNoBanco<{ totp_segredo: string }>(
    `SELECT totp_segredo FROM admin_usuarios WHERE email = '${USUARIO}'`,
  );
  await page.getByLabel("Código de 6 números").fill(codigoTotp(totp_segredo));
  await page.getByRole("button", { name: "Ativar e entrar" }).click();

  const codigos = page.getByRole("list", { name: "Códigos de recuperação" }).getByRole("listitem");
  await expect(codigos).toHaveCount(10);
  await page.getByRole("link", { name: /entrar no painel/ }).click();
  await expect(page.getByRole("heading", { name: "Olá, Teste" })).toBeVisible();

  await page.getByRole("link", { name: "Produtos" }).click();
  await expect(page.getByRole("heading", { name: "Produtos" })).toBeVisible();

  const cookies = await page.context().cookies();
  const sessao = cookies.find((c) => c.name === "__Host-lumeliz_sessao");
  expect(sessao).toMatchObject({ httpOnly: true, secure: true, sameSite: "Strict", path: "/" });
});

test("o mesmo código TOTP não serve duas vezes", async ({ page }) => {
  const [{ totp_segredo }] = sqlNoBanco<{ totp_segredo: string }>(
    `SELECT totp_segredo FROM admin_usuarios WHERE email = '${USUARIO}'`,
  );
  await page.goto("/admin/login");
  await entrar(page, USUARIO, senha());
  await expect(page.getByRole("heading", { name: "Verificação em duas etapas" })).toBeVisible();
  // O código da ativação (mesmo passo de 30s, ou o anterior) já foi gasto.
  await page.getByLabel("Código do aplicativo autenticador").fill(codigoTotp(totp_segredo, Date.now() - 30_000));
  await page.getByRole("button", { name: "Confirmar" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText("Código inválido");

  await page.getByRole("button", { name: "Entrar com outra conta" }).click();
  await expect(page.getByRole("heading", { name: "Painel da loja" })).toBeVisible();
});

test("5 senhas erradas bloqueiam a conta", async ({ page }) => {
  await page.goto("/admin/login");
  for (let i = 1; i <= 4; i++) {
    await entrar(page, USUARIO_BLOQUEIO, `errada-${i}-xxxxxxxx`);
    await expect(page.getByRole("main").getByRole("alert")).toHaveText("E-mail ou senha incorretos.");
  }
  await entrar(page, USUARIO_BLOQUEIO, "errada-5-xxxxxxxx");
  await expect(page.getByRole("main").getByRole("alert")).toContainText("Acesso bloqueado");
  // Nem a senha certa entra durante o bloqueio.
  await entrar(page, USUARIO_BLOQUEIO, senha());
  await expect(page.getByRole("main").getByRole("alert")).toContainText("Acesso bloqueado");
});
