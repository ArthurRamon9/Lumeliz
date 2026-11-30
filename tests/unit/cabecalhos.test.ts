import { expect, test } from "vitest";
import { cabecalhosSeguranca } from "@/seguranca/cabecalhos";

const CHAVES = [
  "Content-Security-Policy",
  "Strict-Transport-Security",
  "X-Content-Type-Options",
  "Referrer-Policy",
  "Permissions-Policy",
];

test("painel: 5 cabeçalhos e CSP com nonce e Turnstile", () => {
  const c = cabecalhosSeguranca("abc123");
  expect(Object.keys(c)).toEqual(expect.arrayContaining(CHAVES));
  const csp = c["Content-Security-Policy"];
  expect(csp).toContain("frame-ancestors 'none'");
  expect(csp).toContain("'nonce-abc123'");
  expect(csp).toContain("script-src 'self' 'nonce-abc123' https://challenges.cloudflare.com");
  expect(csp).toContain("frame-src https://challenges.cloudflare.com");
  expect(csp).not.toContain("unsafe-eval");
});

test("loja (sem nonce): mesmos cabeçalhos e frame-ancestors 'none'", () => {
  const c = cabecalhosSeguranca(null);
  expect(Object.keys(c)).toEqual(expect.arrayContaining(CHAVES));
  expect(c["Content-Security-Policy"]).toContain("frame-ancestors 'none'");
  expect(c["Content-Security-Policy"]).not.toContain("nonce-");
});

test("valores fixos", () => {
  const c = cabecalhosSeguranca("x");
  expect(c["Strict-Transport-Security"]).toBe("max-age=63072000; includeSubDomains; preload");
  expect(c["X-Content-Type-Options"]).toBe("nosniff");
  expect(c["Referrer-Policy"]).toBe("strict-origin-when-cross-origin");
  expect(c["Permissions-Policy"]).toBe("camera=(self), geolocation=()");
});
