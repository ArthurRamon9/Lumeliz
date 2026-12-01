# Plano — velocidade, painel de vendas e compra rápida (01/12/2026)

Base: `docs/pesquisa-painel-e-velocidade.md`. Ordem pensada para (1) a loja ficar rápida antes de entrarem as peças, (2) os dados de interesse começarem a ser coletados desde a primeira visita real e (3) a fase 2 sair com o fluxo curto. **Nada aqui gera custo, exceto onde está marcado 💲.**

## P0 — Velocidade (antes de cadastrar as peças), grátis

**Feito em 01/12 (ainda não publicado no ar):** itens 1 a 4.
- Cópia temporária: nenhum pedido cortado em 224, CPU mediana de 8 a 20 ms nas páginas.
- Lighthouse 99–100, resposta do servidor em 190–210 ms.
- Detalhes no CLAUDE.md.
- Falta publicar com `CI=1 npm run deploy`.
1. **Prova em cópia temporária (spike):**
   - Ajustes:
     - tirar o `connection()` do layout `(loja)`;
     - ISR com as etiquetas `catalogo` e `produto:<slug>`;
     - `withRegionalCache(r2IncrementalCache, { mode: "long-lived" })`;
     - `enableCacheInterception: true` no `open-next.config.ts`.
   - Build sem dados do banco local:
     - as leituras do catálogo devolvem vazio durante o `next build`;
     - o deploy invalida a etiqueta `catalogo`.
   - Conferir que o `proxy.ts` não roda nas páginas da loja, senão a interceptação perde efeito.
   - Medir com `wrangler tail` como em 01/12. **Meta:** página já em cache abaixo de 10 ms de CPU e resposta abaixo de 150 ms.
   - Conferir o e2e "preço novo logo após salvar" (pendência da Tarefa 10).
2. **Pré-carga só com intenção:**
   - `prefetch={false}` nos cards, no rodapé e no painel de categorias;
   - `router.prefetch` no `pointerenter`/`touchstart`.
3. **Ajustes miúdos:**
   - contraste do `ouro-texto` sobre `creme-2` (4,47 → ≥ 4,5);
   - meta description chegando no `<head>`, que se resolve com o item 1;
   - revisar os componentes de cliente para cortar JS.
4. **Lighthouse de novo**, com 8 peças de teste e fotos, no celular. **Meta:** ≥ 90 nas quatro notas, exceto o SEO, enquanto `lancado` = `false`.

## P1 — Rastreamento + painel v1 (sem vendas), grátis
5. **Eventos próprios:**
   - Módulo de ~1 KB no navegador:
     - eventos `entrada`, `vista`, `clique`, `sacola`, `comprar_agora` e `busca`;
     - um `sendBeacon` por visita;
     - `sessionStorage` só para não contar a mesma peça duas vezes.
   - Rota `/api/e` atendida antes do Next (Worker que envolve o do OpenNext; aproveitar para levar `/img` junto).
   - Contadores por dia no D1: `metricas_dia`, `buscas_dia`, `visitas_dia`. Sem IP, sem eventos brutos, sem cookie.
   - Uma linha na política de privacidade.
6. **Entradas de estoque:**
   - tabela `entradas_estoque` (variação, quantidade, custo, data, pedido do fornecedor);
   - importar o pedido 9763 como a primeira entrada, junto com a importação do catálogo.
7. **Painel v1** em `/gestao-ngpxkycb`:
   - números do topo: peças à venda, dinheiro em estoque a custo, visitas em 7 dias, visita → sacola;
   - gráfico de 30 dias em SVG próprio;
   - tabela de peças com visitas, sacola, estoque e ação;
   - buscas sem resultado;
   - de onde vêm;
   - lista "O que fazer agora" (rever foto ou preço, destacar).

## P2 — Fase 2: compra rápida (credenciais de teste, grátis)
8. **Frete por CEP (Melhor Envio):**
   - cotação no servidor;
   - cache de 24 h por CEP + pacote;
   - limite por IP;
   - CEP guardado no aparelho;
   - mostrado na página do produto e na sacola.
9. **"Comprar agora"** como botão principal na página do produto (só aquela peça, sem mexer na sacola), com barra fixa no celular.
10. **Checkout de uma página `/finalizar`:**
    - Ordem dos blocos: Entrega (CEP → endereço automático → frete) → Você (e-mail, nome, CPF, celular, com `autocomplete`) → Pagamento.
    - "Lembrar meus dados neste aparelho" é opcional.
    - Turnstile invisível.
    - O servidor recalcula tudo e reserva o estoque.
11. **Pagamento (Mercado Pago):**
    - Pix pré-marcado com QR, copia-e-cola e conferência de status a cada 5 s;
    - cartão pelo Card Payment Brick, carregado só ao escolher cartão;
    - webhook com assinatura e idempotência.
12. **Pedidos no painel** e e-mails básicos (Resend), como já está no projeto.

## P3 — Painel v2 com vendas (depois que houver pedidos)
13. **Novas métricas:**
    - vendas e lucro estimado;
    - conversão por peça;
    - taxa de venda do estoque;
    - dias de cobertura;
    - curva ABC (90 dias);
    - peças paradas (45/60/90 dias);
    - funil visitas → sacola → checkout → pago.
14. **Ação sugerida por peça:** Repor, Destacar, Rever foto/preço, Promoção ou Não recomprar.
15. **"Próximo pedido ao fornecedor":**
    - quantidade sugerida = média por dia × (prazo + 7) − estoque;
    - custo total do pedido;
    - exportável.

## P4 — Lançamento
16. 💲 **Domínio `lumeliz.com.br`** (cerca de R$ 40/ano) + Cache Rule "Cache everything" em `/img/*` e `/_next/static/*`.
17. 💲 **Workers Paid (US$ 5/mês)**, ao ligar o checkout real. **Perguntar ao dono antes.**
18. 💲 **Bling** (cerca de R$ 55/mês) e **certificado A1** (R$ 150 a 250/ano), na fase 3. As taxas do Mercado Pago (Pix 0,99%, cartão 4,98%) só incidem com vendas.

## Decisão pendente do dono
Quais itens construir primeiro. Recomendação: **P0 (1–4) agora**, porque é rápido, grátis e muda a sensação de loja pesada. Depois, **P1 (5–7)**, para coletar dados desde o início, e então **P2**.
