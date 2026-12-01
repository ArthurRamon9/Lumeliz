"use client";

import { Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

const LINKS = [
  { href: "/gestao-ngpxkycb", rotulo: "Visão geral" },
  { href: "/gestao-ngpxkycb/produtos", rotulo: "Produtos" },
  { href: "/gestao-ngpxkycb/conta", rotulo: "Minha conta" },
] as const;

function Links({ aoClicar }: { aoClicar?: () => void }) {
  const atual = usePathname();
  return (
    <ul className="grid gap-1">
      {LINKS.map(({ href, rotulo }) => {
        const ativo = href === "/gestao-ngpxkycb" ? atual === href : atual.startsWith(href);
        return (
          <li key={href}>
            <Link
              href={href}
              onClick={aoClicar}
              aria-current={ativo ? "page" : undefined}
              className="flex min-h-11 items-center rounded-peca px-3 text-creme hover:bg-cafe-2 aria-[current=page]:bg-cafe-2 aria-[current=page]:text-branco"
            >
              {rotulo}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/** Barra lateral no desktop; no celular, gaveta aberta pelo botão do topo. */
export function MenuPainel({ rodape }: { rodape: React.ReactNode }) {
  const [aberto, setAberto] = useState(false);

  return (
    <>
      <div className="flex items-center justify-between bg-cafe px-4 py-2 lg:hidden">
        <span className="font-titulo text-xl text-creme">Lumeliz</span>
        <button
          type="button"
          onClick={() => setAberto((v) => !v)}
          aria-expanded={aberto}
          aria-controls="gaveta-painel"
          className="grid size-11 place-items-center text-creme"
        >
          {aberto ? <X aria-hidden strokeWidth={1.5} /> : <Menu aria-hidden strokeWidth={1.5} />}
          <span className="sr-only">{aberto ? "Fechar menu" : "Abrir menu"}</span>
        </button>
      </div>
      <nav
        id="gaveta-painel"
        aria-label="Painel"
        className={`${aberto ? "flex" : "hidden"} flex-col gap-6 bg-cafe p-4 lg:sticky lg:top-0 lg:flex lg:h-dvh lg:w-60 lg:shrink-0`}
      >
        <span className="hidden px-3 pt-2 font-titulo text-2xl text-creme lg:block">Lumeliz</span>
        <Links aoClicar={() => setAberto(false)} />
        <div className="mt-auto">{rodape}</div>
      </nav>
    </>
  );
}
