const codificador = new TextEncoder();

export const bytes = (texto: string) => codificador.encode(texto);
export const paraBase64 = (dados: Uint8Array) => btoa(String.fromCharCode(...dados));
export const deBase64 = (texto: string) => Uint8Array.from(atob(texto), (c) => c.charCodeAt(0));
export const aleatorios = (n: number) => crypto.getRandomValues(new Uint8Array(n));

export async function digestHex(algoritmo: "SHA-1" | "SHA-256", texto: string) {
  const hash = await crypto.subtle.digest(algoritmo, bytes(texto));
  return Array.from(new Uint8Array(hash), (b) => b.toString(16).padStart(2, "0")).join("");
}

/** Compara sem revelar, pelo tempo, onde está a primeira diferença. */
export function iguais(a: Uint8Array, b: Uint8Array) {
  let diferenca = a.length ^ b.length;
  for (let i = 0; i < a.length; i++) diferenca |= a[i] ^ (b[i] ?? 0);
  return diferenca === 0;
}
