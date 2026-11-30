import type { Metadata } from "next";
import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import QRCode from "qrcode";
import { getDb } from "@/db/client";
import { adminUsuarios } from "@/db/schema";
import { gerarSegredoTotp, urlOtpauth } from "@/seguranca/totp";
import { segredosTurnstile, sessaoAtual } from "@/servidor/autenticacao";
import { FormAtivar, FormCodigo, FormEntrar } from "@/componentes/admin/formularios-login";
import { sair } from "./acoes";

export const metadata: Metadata = { title: "Entrar · Painel Lumeliz" };

export default async function Login() {
  const sessao = await sessaoAtual();
  if (sessao?.segundoFatorOk) redirect("/admin");

  let titulo = "Painel da loja";
  let conteudo: React.ReactNode;

  if (!sessao) {
    const nonce = (await headers()).get("x-nonce") ?? undefined;
    conteudo = <FormEntrar siteKey={segredosTurnstile().siteKey} nonce={nonce} />;
  } else if (sessao.usuario.totpAtivo) {
    titulo = "Verificação em duas etapas";
    conteudo = <FormCodigo />;
  } else {
    titulo = "Proteja sua conta";
    let segredo = sessao.usuario.totpSegredo;
    if (!segredo) {
      segredo = gerarSegredoTotp();
      await getDb().update(adminUsuarios).set({ totpSegredo: segredo }).where(eq(adminUsuarios.id, sessao.usuario.id));
    }
    const svg = await QRCode.toString(urlOtpauth(segredo, sessao.usuario.email), {
      type: "svg",
      margin: 1,
      color: { dark: "#382820", light: "#ffffff" },
    });
    conteudo = <FormAtivar qr={`data:image/svg+xml;base64,${btoa(svg)}`} segredo={segredo} />;
  }

  return (
    <main className="grid min-h-dvh place-items-center bg-creme px-4 py-10">
      <div className="grid w-full max-w-sm gap-6 bg-papel p-6 shadow-painel sm:p-8">
        <header className="grid gap-1 text-center">
          <p className="font-titulo text-2xl text-cafe">Lumeliz</p>
          <h1 className="text-lg font-medium text-cafe">{titulo}</h1>
        </header>
        {conteudo}
        {sessao && (
          <form action={sair} className="text-center">
            <button type="submit" className="min-h-11 text-sm text-marrom underline underline-offset-4 hover:text-cafe">
              Entrar com outra conta
            </button>
          </form>
        )}
      </div>
    </main>
  );
}
