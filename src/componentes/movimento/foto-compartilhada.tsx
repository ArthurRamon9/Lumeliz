import { ViewTransition, type ReactNode } from "react";

/** A foto do card "voa" até a foto principal da página da peça: use nas duas com o mesmo produto. */
export function FotoCompartilhada({ produtoId, children }: { produtoId: string; children: ReactNode }) {
  return (
    <ViewTransition name={`foto-${produtoId}`} share="foto-voa" default="none">
      {children}
    </ViewTransition>
  );
}
