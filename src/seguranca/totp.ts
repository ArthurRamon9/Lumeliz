import { aleatorios, bytes, digestHex, iguais } from "./cripto";

const BASE32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
const PASSO_SEG = 30;

function paraBase32(dados: Uint8Array) {
  let bits = 0;
  let valor = 0;
  let saida = "";
  for (const byte of dados) {
    valor = ((valor << 8) | byte) & 0xfff;
    bits += 8;
    while (bits >= 5) saida += BASE32[(valor >>> (bits -= 5)) & 31];
  }
  if (bits > 0) saida += BASE32[(valor << (5 - bits)) & 31];
  return saida;
}

function deBase32(texto: string) {
  let bits = 0;
  let valor = 0;
  const saida: number[] = [];
  for (const letra of texto) {
    valor = ((valor << 5) | BASE32.indexOf(letra)) & 0xfff;
    bits += 5;
    if (bits >= 8) saida.push((valor >>> (bits -= 8)) & 255);
  }
  return new Uint8Array(saida);
}

export const gerarSegredoTotp = () => paraBase32(aleatorios(20));

export const urlOtpauth = (segredo: string, email: string) =>
  `otpauth://totp/Lumeliz:${encodeURIComponent(email)}?secret=${segredo}&issuer=Lumeliz`;

async function codigoDoPasso(chave: CryptoKey, passo: number) {
  const contador = new Uint8Array(8);
  new DataView(contador.buffer).setBigUint64(0, BigInt(passo));
  const mac = new DataView(await crypto.subtle.sign("HMAC", chave, contador));
  const inicio = mac.getUint8(19) & 15;
  return String((mac.getUint32(inicio) & 0x7fffffff) % 1_000_000).padStart(6, "0");
}

/** Devolve o passo de 30s do código (janela ±1) ou `null`. Guardar o passo impede reusar o código. */
export async function passoDoCodigo(segredo: string, codigo: string, agora: Date) {
  if (!/^\d{6}$/.test(codigo)) return null;
  const chave = await crypto.subtle.importKey(
    "raw",
    deBase32(segredo),
    { name: "HMAC", hash: "SHA-1" },
    false,
    ["sign"],
  );
  const passo = Math.floor(agora.getTime() / 1000 / PASSO_SEG);
  for (const desvio of [0, -1, 1]) {
    if (iguais(bytes(await codigoDoPasso(chave, passo + desvio)), bytes(codigo))) return passo + desvio;
  }
  return null;
}

export async function verificarTotp(segredo: string, codigo: string, agora: Date) {
  return (await passoDoCodigo(segredo, codigo, agora)) !== null;
}

// 32 símbolos sem os que se confundem (0, 1, l, o): cada byte vira um sem viés.
const SIMBOLOS = "abcdefghijkmnpqrstuvwxyz23456789";

export const hashCodigo = (codigo: string) => digestHex("SHA-256", codigo.trim().toLowerCase());

export async function gerarCodigosRecuperacao() {
  const codigos = Array.from({ length: 10 }, () => {
    const letras = Array.from(aleatorios(8), (b) => SIMBOLOS[b & 31]).join("");
    return `${letras.slice(0, 4)}-${letras.slice(4)}`;
  });
  return { codigos, hashes: await Promise.all(codigos.map(hashCodigo)) };
}
