import { expect, type Page } from "@playwright/test";
import { deflateSync } from "node:zlib";
import { codigoTotp, sqlNoBanco } from "./d1";

export async function entrar(page: Page, email: string, senhaUsada: string) {
  await page.getByLabel("E-mail").fill(email);
  await page.getByLabel("Senha").fill(senhaUsada);
  // O Turnstile (chave de teste) preenche o token sozinho; espera ele antes de enviar.
  await expect(page.locator('input[name="cf-turnstile-response"]')).not.toHaveValue("", { timeout: 15_000 });
  // Espera a resposta: mensagens iguais em seguida não provam que a tentativa nova foi processada.
  await Promise.all([
    page.waitForResponse((r) => r.request().method() === "POST" && r.url().includes("/gestao-ngpxkycb/login")),
    page.getByRole("button", { name: "Entrar" }).click(),
  ]);
}

/** Primeiro acesso completo: senha, ativação do 2FA e códigos de recuperação. Termina no painel. */
export async function primeiroAcesso(page: Page, email: string, senha: string) {
  await page.goto("/gestao-ngpxkycb/login");
  await entrar(page, email, senha);
  const [{ totp_segredo }] = sqlNoBanco<{ totp_segredo: string }>(
    `SELECT totp_segredo FROM admin_usuarios WHERE email = '${email}'`,
  );
  await page.getByLabel("Código de 6 números").fill(codigoTotp(totp_segredo));
  await page.getByRole("button", { name: "Ativar e entrar" }).click();
  await page.getByRole("link", { name: /entrar no painel/ }).click();
  await expect(page.getByRole("heading", { name: /^Olá/ })).toBeVisible();
}

/** PNG de cor sólida, gerado na hora: serve de foto sem guardar arquivo binário no repositório. */
export function pngSolido(largura: number, altura: number, [r, g, b]: [number, number, number]) {
  const crcTabela = Array.from({ length: 256 }, (_, n) => {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    return c >>> 0;
  });
  const crc = (buf: Buffer) => {
    let c = 0xffffffff;
    for (const byte of buf) c = crcTabela[(c ^ byte) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
  const bloco = (tipo: string, dados: Buffer) => {
    const tamanho = Buffer.alloc(4);
    tamanho.writeUInt32BE(dados.length);
    const corpo = Buffer.concat([Buffer.from(tipo, "ascii"), dados]);
    const soma = Buffer.alloc(4);
    soma.writeUInt32BE(crc(corpo));
    return Buffer.concat([tamanho, corpo, soma]);
  };
  const cabecalho = Buffer.alloc(13);
  cabecalho.writeUInt32BE(largura, 0);
  cabecalho.writeUInt32BE(altura, 4);
  cabecalho.set([8, 2, 0, 0, 0], 8); // 8 bits, RGB
  const linha = Buffer.alloc(1 + largura * 3);
  for (let x = 0; x < largura; x++) linha.set([r, g, b], 1 + x * 3);
  const pixels = Buffer.concat(Array.from({ length: altura }, () => linha));
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    bloco("IHDR", cabecalho),
    bloco("IDAT", deflateSync(pixels)),
    bloco("IEND", Buffer.alloc(0)),
  ]);
}
