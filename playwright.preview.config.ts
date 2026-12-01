import { defineConfig, devices } from "@playwright/test";

/**
 * Testes que precisam do Worker de verdade (D1, cookies, proxy): rodam contra `npm run preview`.
 * Com E2E_URL (+ E2E_BANCO e E2E_CONFIG), rodam contra uma cópia de teste publicada.
 */
const remoto = process.env.E2E_URL;
export default defineConfig({
  testDir: "tests/e2e-worker",
  globalSetup: "tests/e2e-worker/preparar.ts",
  timeout: 60_000,
  use: { baseURL: remoto ?? "http://localhost:8787", locale: "pt-BR" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"], channel: process.env.CI ? undefined : "msedge" } }],
  webServer: remoto
    ? undefined
    : {
        command: "npm run preview",
        url: "http://localhost:8787/gestao-ngpxkycb/login",
        timeout: 300_000,
        reuseExistingServer: !process.env.CI,
      },
});
