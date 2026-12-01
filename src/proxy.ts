import { NextResponse, type NextRequest } from "next/server";
import { cabecalhosSeguranca } from "@/seguranca/cabecalhos";
import { origemValida } from "@/seguranca/origem";

export function proxy(req: NextRequest) {
  const painel = req.nextUrl.pathname.startsWith("/gestao-ngpxkycb");
  const nonce = painel ? btoa(crypto.randomUUID()) : null;
  const cabecalhos = cabecalhosSeguranca(nonce, process.env.NODE_ENV === "development");

  let resposta: NextResponse;
  if (painel && req.method !== "GET" && req.method !== "HEAD" && !origemValida(req, req.nextUrl.host)) {
    resposta = new NextResponse("Origem recusada.", { status: 403 });
  } else if (nonce) {
    // O Next lê o nonce da CSP da requisição e o aplica aos próprios scripts.
    const pedido = new Headers(req.headers);
    pedido.set("x-nonce", nonce);
    pedido.set("Content-Security-Policy", cabecalhos["Content-Security-Policy"]);
    resposta = NextResponse.next({ request: { headers: pedido } });
  } else {
    resposta = NextResponse.next();
  }

  for (const [nome, valor] of Object.entries(cabecalhos)) resposta.headers.set(nome, valor);
  // O endereço do painel não sai no robots.txt (ele é público); o aviso vai na resposta.
  if (painel) resposta.headers.set("X-Robots-Tag", "noindex, nofollow");
  return resposta;
}

export const config = {
  // Fotos (/img) não passam pelo proxy: a rota já manda os próprios cabeçalhos e economiza CPU.
  matcher: ["/((?!_next/static|_next/image|img/|favicon.ico).*)"],
};
