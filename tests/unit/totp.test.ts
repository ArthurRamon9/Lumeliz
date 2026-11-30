import { expect, test } from "vitest";
import { gerarCodigosRecuperacao, gerarSegredoTotp, hashCodigo, urlOtpauth, verificarTotp } from "@/seguranca/totp";

// Segredo dos vetores do RFC 6238 ("12345678901234567890").
const segredo = "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ";
const em = (segundos: number) => new Date(segundos * 1000);

test.each([
  [59, "287082"],
  [1111111109, "081804"],
])("vetor do RFC 6238 em %is", async (t, codigo) => {
  expect(await verificarTotp(segredo, codigo, em(t))).toBe(true);
});

test("aceita o passo anterior e recusa o de 2 passos atrás", async () => {
  expect(await verificarTotp(segredo, "287082", em(59 + 30))).toBe(true);
  expect(await verificarTotp(segredo, "287082", em(59 + 60))).toBe(false);
});

test("recusa código fora do formato", async () => {
  expect(await verificarTotp(segredo, "28708", em(59))).toBe(false);
});

test("gera segredo de 20 bytes em base32 e a URL do autenticador", () => {
  const novo = gerarSegredoTotp();
  expect(novo).toMatch(/^[A-Z2-7]{32}$/);
  expect(urlOtpauth(novo, "mae@exemplo.com")).toBe(
    `otpauth://totp/Lumeliz:mae%40exemplo.com?secret=${novo}&issuer=Lumeliz`,
  );
});

test("gera 10 códigos de recuperação guardando só o hash", async () => {
  const { codigos, hashes } = await gerarCodigosRecuperacao();
  expect(new Set(codigos).size).toBe(10);
  expect(codigos[0]).toMatch(/^[a-z2-9]{4}-[a-z2-9]{4}$/);
  expect(hashes[0]).toBe(await hashCodigo(codigos[0]));
  expect(hashes[0]).not.toContain(codigos[0]);
});

test("passoDoCodigo devolve o passo usado, para impedir reuso", async () => {
  const { passoDoCodigo } = await import("@/seguranca/totp");
  expect(await passoDoCodigo(segredo, "287082", em(59))).toBe(1);
  expect(await passoDoCodigo(segredo, "287082", em(59 + 30))).toBe(1);
  expect(await passoDoCodigo(segredo, "000000", em(59))).toBeNull();
});
