export function slugify(texto: string) {
  return texto
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export async function slugUnico(base: string, existe: (slug: string) => Promise<boolean>) {
  let slug = base;
  for (let n = 2; await existe(slug); n++) slug = `${base}-${n}`;
  return slug;
}
