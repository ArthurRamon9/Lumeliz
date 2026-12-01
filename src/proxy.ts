import { NextResponse, type NextRequest } from "next/server";
import { cabecalhosSeguranca } from "@/seguranca/cabecalhos";
import { origemValida } from "@/seguranca/origem";

/**
 * Só o painel passa por aqui (CSP com nonce e checagem de origem).
 * A loja recebe os cabecalhos pelo next.config: assim a página em cache sai sem rodar o proxy.
 */
export function proxy(req: NextRequest) {
  if (req.method !== "GET" && req.method !== "HEAD" && !origemValida(req, req.nextUrl.host)) {
    return new NextResponse("Origem recusada.", { status: 403, headers: { "X-Robots-Tag": "noindex, nofollow" } });
  }
  const nonce = btoa(crypto.randomUUID());
  const cabecalhos = cabecalhosSeguranca(nonce, process.env.NODE_ENV === "development");
  // O Next lê o nonce da CSP da requisição e o aplica aos próprios scripts.
  const pedido = new Headers(req.headers);
  pedido.set("x-nonce", nonce);
  pedido.set("Content-Security-Policy", cabecalhos["Content-Security-Policy"]);
  const resposta = NextResponse.next({ request: { headers: pedido } });

  for (const [nome, valor] of Object.entries(cabecalhos)) resposta.headers.set(nome, valor);
  // O endereço do painel não sai no robots.txt (ele é público); o aviso vai na resposta.
  resposta.headers.set("X-Robots-Tag", "noindex, nofollow");
  return resposta;
}

export const config = {
  matcher: ["/gestao-ngpxkycb", "/gestao-ngpxkycb/:caminho*"],
};
