"use client";

import Link from "next/link";
import { useActionState } from "react";
import { confirmarCodigo, entrar, sair, type EstadoForm } from "@/app/gestao-ngpxkycb/login/acoes";
import { Botao } from "@/componentes/ui/botao";
import { AvisoErro, Campo } from "@/componentes/ui/campo";
import { Turnstile } from "./turnstile";

const inicial: EstadoForm = {};

/** Fica dentro do formulário do código, mas envia para `sair` (formAction próprio). */
function BotaoOutraConta() {
  return (
    <button
      type="submit"
      formAction={sair}
      formNoValidate
      className="mx-auto min-h-11 text-sm text-marrom underline underline-offset-4 hover:text-cafe"
    >
      Entrar com outra conta
    </button>
  );
}

export function FormEntrar({ siteKey, nonce }: { siteKey: string; nonce?: string }) {
  const [estado, acao, enviando] = useActionState(entrar, inicial);
  return (
    <form action={acao} className="grid gap-5">
      <Campo
        rotulo="E-mail"
        name="email"
        type="email"
        autoComplete="username"
        defaultValue={estado.email}
        required
        autoFocus={!estado.email}
      />
      <Campo
        rotulo="Senha"
        name="senha"
        type="password"
        autoComplete="current-password"
        required
        autoFocus={!!estado.email}
      />
      {/* Turnstile, erro e botão juntos: vazios, não abrem espaço antes do botão. */}
      <div className="grid gap-3">
        {/* Sem chave o widget derruba a página; a ação já recusa o login e explica. */}
        {siteKey && <Turnstile siteKey={siteKey} nonce={nonce} rodada={estado} />}
        <AvisoErro mensagem={estado.erro} />
        <Botao type="submit" carregando={enviando} textoCarregando="Entrando…">
          Entrar
        </Botao>
      </div>
    </form>
  );
}

export function FormCodigo() {
  const [estado, acao, enviando] = useActionState(confirmarCodigo, inicial);
  return (
    <form action={acao} className="grid gap-5">
      <Campo
        rotulo="Código do aplicativo autenticador"
        name="codigo"
        inputMode="numeric"
        autoComplete="one-time-code"
        dica="Perdeu o celular? Digite um dos códigos de recuperação."
        required
        autoFocus
      />
      <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm text-cafe">
        <input type="checkbox" name="lembrar" className="size-5 accent-cafe" />
        Lembrar este aparelho por 30 dias
      </label>
      <div className="grid gap-3">
        <AvisoErro mensagem={estado.erro} />
        <Botao type="submit" carregando={enviando} textoCarregando="Conferindo…">
          Confirmar
        </Botao>
      </div>
      <BotaoOutraConta />
    </form>
  );
}

export function FormAtivar({ qr, segredo }: { qr: string; segredo: string }) {
  const [estado, acao, enviando] = useActionState(confirmarCodigo, inicial);

  if (estado.codigos) {
    return (
      <div className="grid gap-5">
        <p className="text-cafe">
          Pronto, a verificação em duas etapas está ligada. Guarde estes códigos num lugar seguro (papel na gaveta
          serve). Cada um funciona uma vez, se você perder o celular. <strong>Eles não aparecem de novo.</strong>
        </p>
        <ul aria-label="Códigos de recuperação" className="grid grid-cols-2 gap-2 font-mono text-base text-cafe">
          {estado.codigos.map((c) => (
            <li key={c} className="rounded-peca border border-linha bg-branco px-3 py-2 text-center">
              {c}
            </li>
          ))}
        </ul>
        <Link
          href="/gestao-ngpxkycb"
          className="inline-grid min-h-12 place-items-center rounded-peca bg-cafe px-6 text-center text-[13px] font-medium tracking-[.12em] text-branco uppercase hover:bg-cafe-2"
        >
          Guardei, entrar no painel
        </Link>
      </div>
    );
  }

  return (
    <form action={acao} className="grid gap-5">
      <ol className="grid list-decimal gap-2 pl-5 text-cafe">
        <li>Instale um aplicativo autenticador (Google Authenticator, Microsoft Authenticator ou 2FAS).</li>
        <li>No aplicativo, toque em adicionar e aponte a câmera para o QR abaixo.</li>
        <li>Digite o código de 6 números que aparecer.</li>
      </ol>
      {/* eslint-disable-next-line @next/next/no-img-element -- SVG gerado no servidor, sem otimização */}
      <img src={qr} alt="QR para adicionar a Lumeliz no aplicativo autenticador" width={200} height={200} className="mx-auto" />
      <details className="text-sm text-marrom">
        <summary className="min-h-11 cursor-pointer content-center">Não consigo ler o QR</summary>
        <p className="mt-1">
          Digite esta chave no aplicativo: <code className="break-all text-cafe">{segredo}</code>
        </p>
      </details>
      <Campo rotulo="Código de 6 números" name="codigo" inputMode="numeric" autoComplete="one-time-code" required />
      <div className="grid gap-3">
        <AvisoErro mensagem={estado.erro} />
        <Botao type="submit" carregando={enviando} textoCarregando="Conferindo…">
          Ativar e entrar
        </Botao>
      </div>
      <BotaoOutraConta />
    </form>
  );
}
