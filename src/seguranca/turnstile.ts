export async function verificarTurnstile(token: string, ip: string | undefined, segredo: string) {
  if (!token) return false;
  const corpo = new URLSearchParams({ secret: segredo, response: token });
  if (ip) corpo.set("remoteip", ip);
  try {
    const resposta = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body: corpo,
      signal: AbortSignal.timeout(5000),
    });
    return ((await resposta.json()) as { success?: boolean }).success === true;
  } catch {
    return false;
  }
}
