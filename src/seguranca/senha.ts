import { aleatorios, bytes, deBase64, digestHex, iguais, paraBase64 } from "./cripto";

// 100 mil é o máximo que o PBKDF2 do Workers aceita. O número fica no hash, então dá para mudar depois.
const ITERACOES = 100_000;

async function derivar(senha: string, sal: Uint8Array<ArrayBuffer>, iteracoes: number) {
  const chave = await crypto.subtle.importKey("raw", bytes(senha), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt: sal, iterations: iteracoes },
    chave,
    256,
  );
  return new Uint8Array(bits);
}

export async function hashSenha(senha: string) {
  const sal = aleatorios(16);
  const hash = await derivar(senha, sal, ITERACOES);
  return `pbkdf2$${ITERACOES}$${paraBase64(sal)}$${paraBase64(hash)}`;
}

export async function verificarSenha(senha: string, armazenado: string) {
  const [tipo, iteracoes, sal, hash] = armazenado.split("$");
  if (tipo !== "pbkdf2" || !hash) return false;
  return iguais(deBase64(hash), await derivar(senha, deBase64(sal), Number(iteracoes)));
}

export async function senhaAceitavel(senha: string): Promise<{ ok: boolean; motivo?: string }> {
  if (senha.length < 12) return { ok: false, motivo: "Use pelo menos 12 caracteres." };
  try {
    const sha = (await digestHex("SHA-1", senha)).toUpperCase();
    // Só os 5 primeiros caracteres saem do servidor (k-anonimato).
    const resposta = await fetch(`https://api.pwnedpasswords.com/range/${sha.slice(0, 5)}`, {
      headers: { "Add-Padding": "true" },
      signal: AbortSignal.timeout(3000),
    });
    if (!resposta.ok) return { ok: true };
    const vazada = (await resposta.text()).split("\n").some((linha) => {
      const [sufixo, vezes] = linha.trim().split(":");
      return sufixo === sha.slice(5) && Number(vezes) > 0;
    });
    if (vazada) return { ok: false, motivo: "Essa senha já apareceu em vazamentos. Escolha outra." };
  } catch {
    // Serviço fora do ar não pode impedir o cadastro: vale o tamanho mínimo.
  }
  return { ok: true };
}
