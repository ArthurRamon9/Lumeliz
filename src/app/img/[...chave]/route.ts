import { getCloudflareContext } from "@opennextjs/cloudflare";
import { chaveValida, chaveVariante, larguraPermitida } from "@/dominio/foto";

const PARA_SEMPRE = "public, max-age=31536000, immutable";

/**
 * Foto reduzida para a largura pedida, em AVIF ou WebP conforme o navegador.
 * A primeira vez transforma pelo Cloudflare Images e guarda no R2; depois só lê do R2.
 * Se a transformação falhar (limite do plano grátis, por exemplo), entrega o original.
 */
export async function GET(req: Request, { params }: { params: Promise<{ chave: string[] }> }) {
  const chave = (await params).chave.join("/");
  if (!chaveValida(chave)) return new Response("Não encontrada.", { status: 404 });

  const { env } = getCloudflareContext();
  const largura = larguraPermitida(new URL(req.url).searchParams.get("w"));
  const formato = req.headers.get("accept")?.includes("image/avif") ? "avif" : "webp";
  const cabecalhos = { "Cache-Control": PARA_SEMPRE, Vary: "Accept", "X-Content-Type-Options": "nosniff" };

  const chaveReduzida = chaveVariante(chave, largura, formato);
  const pronta = await env.FOTOS.get(chaveReduzida);
  if (pronta) return new Response(pronta.body, { headers: { ...cabecalhos, "Content-Type": `image/${formato}` } });

  const original = await env.FOTOS.get(chave);
  if (!original) return new Response("Não encontrada.", { status: 404 });
  const [paraTransformar, reserva] = original.body.tee();

  try {
    if (!env.IMAGES) throw new Error("sem binding IMAGES");
    const resultado = await env.IMAGES.input(paraTransformar)
      .transform({ width: largura, fit: "scale-down" })
      .output({ format: `image/${formato}`, quality: 80 });
    const bytes = await new Response(resultado.image()).arrayBuffer();
    await env.FOTOS.put(chaveReduzida, bytes, { httpMetadata: { contentType: resultado.contentType() } });
    await reserva.cancel();
    return new Response(bytes, { headers: { ...cabecalhos, "Content-Type": resultado.contentType() } });
  } catch (erro) {
    console.error("Falha ao reduzir foto", chave, largura, erro);
    // Cache curto: na próxima visita tenta reduzir de novo.
    return new Response(reserva, {
      headers: { ...cabecalhos, "Cache-Control": "public, max-age=3600", "Content-Type": original.httpMetadata?.contentType ?? "image/webp" },
    });
  }
}
