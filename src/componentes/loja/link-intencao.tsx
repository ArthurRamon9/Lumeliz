"use client";

import Link from "next/link";
import { useState, type ComponentProps } from "react";

/**
 * Link que só pré-carrega a página quando a cliente mostra intenção (ponteiro em cima, toque ou foco),
 * em vez de pré-carregar tudo o que aparece na tela. Cada pré-carga é um pedido ao Worker.
 */
export function LinkIntencao({ onPointerEnter, onTouchStart, onFocus, ...props }: ComponentProps<typeof Link>) {
  const [ativo, setAtivo] = useState(false);
  return (
    <Link
      {...props}
      prefetch={ativo ? null : false}
      onPointerEnter={(e) => {
        setAtivo(true);
        onPointerEnter?.(e);
      }}
      onTouchStart={(e) => {
        setAtivo(true);
        onTouchStart?.(e);
      }}
      onFocus={(e) => {
        setAtivo(true);
        onFocus?.(e);
      }}
    />
  );
}
