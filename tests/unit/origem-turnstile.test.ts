import { afterEach, expect, test, vi } from "vitest";
import { origemValida } from "@/seguranca/origem";
import { verificarTurnstile } from "@/seguranca/turnstile";

afterEach(() => vi.unstubAllGlobals());

const pedido = (origin?: string) =>
  new Request("https://loja.exemplo/admin", { method: "POST", headers: origin ? { origin } : {} });

test.each([
  ["https://loja.exemplo", true],
  ["https://evil.com", false],
  ["http://loja.exemplo", false],
  ["null", false],
  [undefined, false],
])("origem %s → %s", (origin, esperado) => {
  expect(origemValida(pedido(origin), "loja.exemplo")).toBe(esperado);
});

test("aceita http só no computador local", () => {
  expect(origemValida(pedido("http://localhost:3000"), "localhost:3000")).toBe(true);
});

test("turnstile confirma só quando a Cloudflare responde sucesso", async () => {
  vi.stubGlobal("fetch", async () => Response.json({ success: true }));
  expect(await verificarTurnstile("token", "1.2.3.4", "segredo")).toBe(true);
  vi.stubGlobal("fetch", async () => Response.json({ success: false }));
  expect(await verificarTurnstile("token", undefined, "segredo")).toBe(false);
});

test("turnstile recusa token vazio e falha de rede", async () => {
  vi.stubGlobal("fetch", async () => {
    throw new Error("sem rede");
  });
  expect(await verificarTurnstile("", undefined, "segredo")).toBe(false);
  expect(await verificarTurnstile("token", undefined, "segredo")).toBe(false);
});
