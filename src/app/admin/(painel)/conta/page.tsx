import type { Metadata } from "next";
import { FormNovosCodigos, FormSairDeTodos, FormTrocarSenha } from "@/componentes/admin/formularios-conta";
import { exigirAdmin } from "@/servidor/autenticacao";

export const metadata: Metadata = { title: "Minha conta" };

export default async function Conta() {
  const usuario = await exigirAdmin();
  return (
    <div className="grid max-w-3xl gap-10">
      <header className="grid gap-1">
        <h1 className="font-titulo text-3xl text-cafe">Minha conta</h1>
        <p className="text-marrom">{usuario.email}</p>
      </header>

      <section aria-labelledby="t-codigos" className="grid gap-3">
        <h2 id="t-codigos" className="text-lg font-medium text-cafe">
          Códigos de recuperação
        </h2>
        <p className="text-marrom">
          Restam {usuario.codigosRecuperacao.length} de 10. Gere novos se usou alguns ou perdeu o papel.
        </p>
        <FormNovosCodigos />
      </section>

      <section aria-labelledby="t-senha" className="grid gap-3">
        <h2 id="t-senha" className="text-lg font-medium text-cafe">
          Trocar senha
        </h2>
        <p className="text-marrom">Depois da troca, todos os aparelhos precisam entrar de novo.</p>
        <FormTrocarSenha />
      </section>

      <section aria-labelledby="t-sair" className="grid gap-3">
        <h2 id="t-sair" className="text-lg font-medium text-cafe">
          Aparelhos conectados
        </h2>
        <p className="text-marrom">
          Perdeu o celular ou entrou num computador que não é seu? Saia de todos e entre de novo.
        </p>
        <FormSairDeTodos />
      </section>
    </div>
  );
}
