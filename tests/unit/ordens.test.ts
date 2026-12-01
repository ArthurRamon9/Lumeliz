import { describe, expect, it } from "vitest";
import { caminhoComOrdem, ordemDoCaminho } from "@/dominio/ordens";

describe("ordem no caminho", () => {
  it("sem segmento é novidades", () => {
    expect(ordemDoCaminho(undefined)).toBe("novidades");
    expect(ordemDoCaminho([])).toBe("novidades");
  });

  it("aceita só as ordens conhecidas, uma vez", () => {
    expect(ordemDoCaminho(["menor"])).toBe("menor");
    expect(ordemDoCaminho(["vendidos"])).toBe("vendidos");
    expect(ordemDoCaminho(["xyz"])).toBeNull();
    expect(ordemDoCaminho(["menor", "maior"])).toBeNull();
  });

  it("novidades não ganha segmento (um endereço por página)", () => {
    expect(ordemDoCaminho(["novidades"])).toBeNull();
    expect(caminhoComOrdem("/c/brincos", "novidades")).toBe("/c/brincos");
    expect(caminhoComOrdem("/pecas", "maior")).toBe("/pecas/maior");
  });
});
