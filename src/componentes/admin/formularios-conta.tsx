"use client";

import { useActionState } from "react";
import { novosCodigos, sairDeTodos, trocarSenha, type EstadoConta } from "@/app/gestao-ngpxkycb/(painel)/conta/acoes";
import { Botao } from "@/componentes/ui/botao";
import { AvisoErro, Campo } from "@/componentes/ui/campo";

const inicial: EstadoConta = {};

export function FormNovosCodigos() {
  const [estado, acao, enviando] = useActionState(novosCodigos, inicial);
  if (estado.codigos) {
    return (
      <div className="grid gap-3">
        <p className="text-cafe">
          Códigos novos gerados. Os antigos deixaram de valer. <strong>Guarde estes agora; eles não aparecem de novo.</strong>
        </p>
        <ul aria-label="Códigos de recuperação" className="grid max-w-sm grid-cols-2 gap-2 font-mono text-cafe">
          {estado.codigos.map((c) => (
            <li key={c} className="rounded-peca border border-linha bg-branco px-3 py-2 text-center">
              {c}
            </li>
          ))}
        </ul>
      </div>
    );
  }
  return (
    <form action={acao} className="grid max-w-sm gap-4">
      <Campo rotulo="Código atual do aplicativo" name="codigo" inputMode="numeric" autoComplete="one-time-code" required />
      <div className="grid gap-3">
        <AvisoErro mensagem={estado.erro} />
        <Botao type="submit" variante="secundario" carregando={enviando}>
          Gerar novos códigos
        </Botao>
      </div>
    </form>
  );
}

export function FormTrocarSenha() {
  const [estado, acao, enviando] = useActionState(trocarSenha, inicial);
  return (
    <form action={acao} className="grid max-w-sm gap-4">
      <Campo rotulo="Senha atual" name="atual" type="password" autoComplete="current-password" required />
      <Campo
        rotulo="Nova senha"
        name="nova"
        type="password"
        autoComplete="new-password"
        minLength={12}
        dica="Pelo menos 12 caracteres. Uma frase longa é mais fácil de lembrar."
        required
      />
      <Campo rotulo="Repita a nova senha" name="confirmacao" type="password" autoComplete="new-password" required />
      <div className="grid gap-3">
        <AvisoErro mensagem={estado.erro} />
        <Botao type="submit" variante="secundario" carregando={enviando}>
          Trocar senha
        </Botao>
      </div>
    </form>
  );
}

export function FormSairDeTodos() {
  return (
    <form action={sairDeTodos}>
      <Botao type="submit" variante="secundario">
        Sair de todos os aparelhos
      </Botao>
    </form>
  );
}
