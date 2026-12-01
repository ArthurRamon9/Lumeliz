import { getDb } from "@/db/client";
import { consultarResumo, pedidoDeResumo } from "@/servidor/sacola-resumo";

const MAXIMO_BYTES = 10_000;

/** Só leitura, sem cookies: devolve o preço e o estoque atuais do que está na sacola. */
export async function POST(req: Request) {
  const texto = await req.text();
  let corpo: unknown = null;
  if (texto.length <= MAXIMO_BYTES) {
    try {
      corpo = JSON.parse(texto);
    } catch {}
  }
  const pedido = pedidoDeResumo.safeParse(corpo);
  if (!pedido.success) return Response.json({ erro: "Pedido inválido." }, { status: 400 });
  return Response.json(await consultarResumo(getDb(), pedido.data.itens), { headers: { "Cache-Control": "no-store" } });
}
