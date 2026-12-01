import type { Metadata } from "next";
import { MenuPainel } from "@/componentes/admin/menu-painel";
import { exigirAdmin } from "@/servidor/autenticacao";
import { sair } from "../login/acoes";

export const metadata: Metadata = { title: { template: "%s · Painel Lumeliz", default: "Painel Lumeliz" } };

export default async function LayoutPainel({ children }: LayoutProps<"/gestao-ngpxkycb">) {
  const usuario = await exigirAdmin();
  return (
    <div className="min-h-dvh bg-papel lg:flex">
      <MenuPainel
        rodape={
          <div className="grid gap-1 px-3 text-sm text-creme">
            <span className="truncate">{usuario.nome}</span>
            <form action={sair}>
              <button type="submit" className="min-h-11 underline underline-offset-4 hover:text-branco">
                Sair
              </button>
            </form>
          </div>
        }
      />
      <main className="min-w-0 flex-1 px-4 py-6 lg:px-10 lg:py-10">{children}</main>
    </div>
  );
}
