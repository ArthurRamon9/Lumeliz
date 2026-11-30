import { createHash } from "node:crypto";
import { afterEach, describe, expect, test, vi } from "vitest";
import { hashSenha, senhaAceitavel, verificarSenha } from "@/seguranca/senha";

afterEach(() => vi.unstubAllGlobals());

const sha1 = (texto: string) => createHash("sha1").update(texto).digest("hex").toUpperCase();

test("verifica a senha certa e recusa a errada", async () => {
  const hash = await hashSenha("senha-certa-123");
  expect(hash).toMatch(/^pbkdf2\$100000\$[^$]+\$[^$]+$/);
  expect(await verificarSenha("senha-certa-123", hash)).toBe(true);
  expect(await verificarSenha("senha-errada-123", hash)).toBe(false);
});

test("o sal muda a cada hash", async () => {
  expect(await hashSenha("senha-certa-123")).not.toBe(await hashSenha("senha-certa-123"));
});

test("hash em formato desconhecido nunca confere", async () => {
  expect(await verificarSenha("qualquer", "texto-puro")).toBe(false);
});

describe("senhaAceitavel", () => {
  test("recusa menos de 12 caracteres", async () => {
    expect(await senhaAceitavel("curta")).toEqual({ ok: false, motivo: "Use pelo menos 12 caracteres." });
  });

  test("recusa senha vazada, enviando só 5 caracteres do hash", async () => {
    const sha = sha1("password1234");
    const busca = vi.fn(async () => new Response(`${sha.slice(5)}:42\r\nAAAA:1`));
    vi.stubGlobal("fetch", busca);
    expect((await senhaAceitavel("password1234")).ok).toBe(false);
    expect(busca).toHaveBeenCalledWith(
      `https://api.pwnedpasswords.com/range/${sha.slice(0, 5)}`,
      expect.anything(),
    );
  });

  test("ignora linhas de preenchimento com contagem zero", async () => {
    const sha = sha1("frase bem comprida");
    vi.stubGlobal("fetch", async () => new Response(`${sha.slice(5)}:0`));
    expect((await senhaAceitavel("frase bem comprida")).ok).toBe(true);
  });

  test("se a consulta falhar, aceita pelo tamanho", async () => {
    vi.stubGlobal("fetch", async () => {
      throw new Error("sem rede");
    });
    expect((await senhaAceitavel("frase bem comprida")).ok).toBe(true);
  });
});
