export const LARGURAS = [320, 480, 640, 960, 1280, 1600] as const;
export type Largura = (typeof LARGURAS)[number];

export const TIPOS_ACEITOS = ["image/jpeg", "image/png", "image/webp"] as const;
export type TipoFoto = (typeof TIPOS_ACEITOS)[number];

export const TAMANHO_MAXIMO = 8 * 1024 * 1024;
export const FOTOS_POR_PRODUTO = 12;
export const LADO_MAXIMO = 1600;

export const EXTENSAO: Record<TipoFoto, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

export function validarFoto(arquivo: { type: string; size: number }): { ok: true } | { ok: false; erro: string } {
  if (!(TIPOS_ACEITOS as readonly string[]).includes(arquivo.type))
    return { ok: false, erro: "Formato não suportado. Envie JPG, PNG ou WebP." };
  if (arquivo.size <= 0) return { ok: false, erro: "A foto está vazia." };
  if (arquivo.size > TAMANHO_MAXIMO) return { ok: false, erro: "A foto passa de 8 MB." };
  return { ok: true };
}

/** Qualquer largura fora da lista vira 640: cada largura nova seria uma transformação paga. */
export function larguraPermitida(w: string | null): Largura {
  const n = Number(w);
  return (LARGURAS as readonly number[]).includes(n) ? (n as Largura) : 640;
}

/** O tipo vem do conteúdo, não do nome nem do cabeçalho que o navegador mandou. */
export function tipoPelosBytes(b: Uint8Array): TipoFoto | null {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if ([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((v, i) => b[i] === v)) return "image/png";
  const ascii = (de: number, ate: number) => String.fromCharCode(...b.subarray(de, ate));
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return "image/webp";
  return null;
}

const UUID = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";
const CHAVE = new RegExp(`^produtos/${UUID}/${UUID}\\.(webp|jpg|png)$`);

export function chaveValida(chave: string) {
  return CHAVE.test(chave);
}

/** Onde fica guardada a versão já reduzida, para não transformar de novo. */
export function chaveVariante(chave: string, largura: Largura, formato: "avif" | "webp") {
  return `variantes/${largura}/${formato}/${chave}`;
}

export function urlFoto(chave: string, largura: Largura) {
  return `/img/${chave}?w=${largura}`;
}
