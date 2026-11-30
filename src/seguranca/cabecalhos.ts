const TURNSTILE = "https://challenges.cloudflare.com";

/**
 * Com nonce (painel): só roda script com o nonce da resposta.
 * Sem nonce (loja): páginas em cache não recebem nonce, então os scripts inline do Next
 * precisam de 'unsafe-inline'. Rever na Tarefa 10 (SRI do Next ou nonce na loja).
 */
export function cabecalhosSeguranca(nonce: string | null, dev = false): Record<string, string> {
  // Em desenvolvimento o React usa eval para montar as pilhas de erro.
  const extra = dev ? " 'unsafe-eval'" : "";
  const scripts = (nonce ? `'self' 'nonce-${nonce}' ${TURNSTILE}` : `'self' 'unsafe-inline' ${TURNSTILE}`) + extra;
  const csp = [
    "default-src 'self'",
    `script-src ${scripts}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    `frame-src ${TURNSTILE}`,
    "object-src 'none'",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join("; ");
  return {
    "Content-Security-Policy": csp,
    "Strict-Transport-Security": "max-age=63072000; includeSubDomains; preload",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Permissions-Policy": "camera=(self), geolocation=()",
  };
}
