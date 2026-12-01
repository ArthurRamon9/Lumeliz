"use client";

import type { ComponentProps } from "react";
import { abrirPainel } from "./abrir-painel";

type Props = Omit<ComponentProps<"button">, "onClick" | "type"> & { painel: string };

export function BotaoPainel({ painel, ...resto }: Props) {
  return <button {...resto} type="button" aria-haspopup="dialog" onClick={(e) => abrirPainel(painel, e.currentTarget)} />;
}
