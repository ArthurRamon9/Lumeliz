"use client";

import Script from "next/script";
import { useEffect, useRef, useState } from "react";

type Api = {
  render: (el: HTMLElement, opcoes: Record<string, unknown>) => string;
  reset: (id: string) => void;
  remove: (id: string) => void;
};
declare global {
  interface Window {
    turnstile?: Api;
  }
}

/** Renderização explícita: dá para gerar um desafio novo depois de cada tentativa (`rodada`). */
export function Turnstile({ siteKey, nonce, rodada }: { siteKey: string; nonce?: string; rodada: unknown }) {
  const caixa = useRef<HTMLDivElement>(null);
  const widget = useRef<string | null>(null);
  const [pronto, setPronto] = useState(() => typeof window !== "undefined" && !!window.turnstile);

  useEffect(() => {
    if (!pronto || !caixa.current || !window.turnstile) return;
    widget.current = window.turnstile.render(caixa.current, {
      sitekey: siteKey,
      language: "pt-br",
      appearance: "interaction-only",
    });
    return () => {
      if (widget.current) window.turnstile?.remove(widget.current);
    };
  }, [pronto, siteKey]);

  useEffect(() => {
    if (widget.current) window.turnstile?.reset(widget.current);
  }, [rodada]);

  return (
    <>
      <Script
        src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
        nonce={nonce}
        onReady={() => setPronto(true)}
      />
      <div ref={caixa} />
    </>
  );
}
