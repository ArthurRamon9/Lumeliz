import { describe, expect, it } from "vitest";
import { chaveValida, larguraPermitida, tipoPelosBytes, validarFoto } from "@/dominio/foto";

describe("validarFoto", () => {
  it("recusa formato não suportado", () => {
    expect(validarFoto({ type: "image/heic", size: 1000 })).toEqual({
      ok: false,
      erro: "Formato não suportado. Envie JPG, PNG ou WebP.",
    });
  });

  it("recusa foto acima de 8 MB", () => {
    expect(validarFoto({ type: "image/jpeg", size: 9 * 1024 * 1024 })).toEqual({ ok: false, erro: "A foto passa de 8 MB." });
  });

  it("aceita WebP pequeno", () => {
    expect(validarFoto({ type: "image/webp", size: 500_000 })).toEqual({ ok: true });
  });

  it("recusa arquivo vazio", () => {
    expect(validarFoto({ type: "image/png", size: 0 }).ok).toBe(false);
  });
});

describe("larguraPermitida", () => {
  it("troca larguras fora da lista por 640", () => {
    expect(larguraPermitida("777")).toBe(640);
    expect(larguraPermitida(null)).toBe(640);
    expect(larguraPermitida("abc")).toBe(640);
  });

  it("mantém larguras da lista", () => {
    for (const w of [320, 480, 640, 960, 1280, 1600]) expect(larguraPermitida(String(w))).toBe(w);
  });
});

describe("tipoPelosBytes", () => {
  it("reconhece JPEG, PNG e WebP pelos primeiros bytes", () => {
    expect(tipoPelosBytes(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))).toBe("image/jpeg");
    expect(tipoPelosBytes(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))).toBe("image/png");
    const webp = new TextEncoder().encode("RIFF\0\0\0\0WEBPVP8 ");
    expect(tipoPelosBytes(webp)).toBe("image/webp");
  });

  it("não aceita outro conteúdo com nome de imagem", () => {
    expect(tipoPelosBytes(new TextEncoder().encode("<svg onload=alert(1)>"))).toBeNull();
  });
});

describe("chaveValida", () => {
  it("aceita só chaves de fotos de produto", () => {
    expect(chaveValida("produtos/0b6d8a52-1f0e-4b3a-9c1d-2a3b4c5d6e7f/9a8b7c6d-1f0e-4b3a-9c1d-2a3b4c5d6e7f.webp")).toBe(true);
    expect(chaveValida("produtos/../segredo.webp")).toBe(false);
    expect(chaveValida("variantes/640/avif/x.webp")).toBe(false);
  });
});
