export const PAINEL_BUSCA = "painel-busca";
export const PAINEL_CATEGORIAS = "painel-categorias";
export const PAINEL_SACOLA = "painel-sacola";

/** `quemAbriu` recebe o foco de volta ao fechar (o Safari não foca botões no clique). */
export function abrirPainel(id: string, quemAbriu?: HTMLElement | null) {
  const painel = document.getElementById(id) as HTMLDialogElement | null;
  if (!painel || painel.open) return;
  quemAbriu?.focus();
  painel.removeAttribute("data-fechando");
  painel.showModal();
  painel.dispatchEvent(new Event("painel-aberto"));
}

export async function fecharPainel(painel: HTMLDialogElement) {
  // Onde o CSS não anima a saída da camada superior (Safari, Firefox), anima antes de fechar.
  if (!CSS.supports("overlay", "auto")) {
    painel.dataset.fechando = "";
    await Promise.race([
      Promise.allSettled(painel.getAnimations({ subtree: true }).map((a) => a.finished)),
      new Promise((pronto) => setTimeout(pronto, 500)),
    ]);
  }
  painel.close();
  painel.removeAttribute("data-fechando");
}
