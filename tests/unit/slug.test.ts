import { expect, test } from "vitest";
import { slugify, slugUnico } from "@/dominio/slug";

test("slugify remove acento, pontuação e hífen sobrando", () => {
  expect(slugify("Anel Coração  Ródio!")).toBe("anel-coracao-rodio");
});

test("slugUnico numera até achar um livre", async () => {
  const usados = ["argola", "argola-2"];
  expect(await slugUnico("argola", async (s) => usados.includes(s))).toBe("argola-3");
});

test("slugUnico mantém a base livre", async () => {
  expect(await slugUnico("argola", async () => false)).toBe("argola");
});
