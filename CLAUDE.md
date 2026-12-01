# Lumeliz Semijoias — loja própria

Loja de semijoias da mãe do Arthur, em São Leopoldo (RS), empresa ME (Simples Nacional).
- **Contatos:** Instagram @lumelizsemijoias, WhatsApp 5551995414246.
- **Canais:** Mercado Livre começa já; o site é o canal principal no médio prazo.

## Leia antes de mexer
- Projeto completo: `docs/superpowers/specs/2026-11-27-loja-lumeliz-design.md`.
- Visual (tokens, movimento, componentes): `DESIGN.md`.
- Pesquisa de referências: `docs/pesquisa-referencias.md`.
- Plano atual: `docs/superpowers/plans/2026-11-27-fase-1-base-vitrine-produtos.md`.
- Próximos passos priorizados (velocidade, painel de vendas, compra rápida): `PLANO.md`, com base em `docs/pesquisa-painel-e-velocidade.md` (01/12).

## Decisões fixas
- **Stack:** Next.js + TypeScript + Tailwind + shadcn/ui (painel) + Lucide + Motion, em **Cloudflare Workers via OpenNext**.
- **Serviços:**
  - Dados e arquivos: D1 + Drizzle (dados), R2 (fotos e cache).
  - Pagamento: Mercado Pago (Pix + cartão, sem boleto).
  - Frete: Melhor Envio (Correios).
  - Nota fiscal: Bling (NF-e automática).
  - E-mail: Resend.
  - Proteção contra robôs: Turnstile.
  - Análise: Cloudflare Web Analytics + eventos próprios sem cookies.
- **Contas:**
  - Cloudflare em conta própria da Lumeliz (e-mail da empresa, 2FA).
  - Código em `ArthurRamon9/Lumeliz` (privado), branch `main`.
- **Entrega:** tudo por Correios, sem retirada ou motoboy. Lançar só com a compra 100% funcionando; até lá, `workers.dev` aberto só para quem tem o link (decisão de 01/12).
- **Princípio do dono:** automatizar o máximo. A mãe só embala, cola o PDF impresso e leva ao Correio.
- **Fora da v1:** brinde e modo escuro (v2). Prova social só real, nunca inventada.

## Regras de código
- Dinheiro em centavos inteiros. Vigência de promoções no fuso `America/Sao_Paulo`.
- Segredos só em `.dev.vars` e nos segredos do Worker. Nunca no código.
- Todo dado que chega ao servidor passa por zod. O servidor recalcula preço, frete e total.
- Visual só por tokens do DESIGN.md. Respeitar `prefers-reduced-motion`.
- Conferir a documentação atual (Context7) de OpenNext, Next, Drizzle e Motion antes de usar.

## Comandos
- `npm run dev` · `npm run preview` (build OpenNext + Worker local) · `npm run deploy`
  - `preview` e `deploy` terminam com `scripts/invalidar-catalogo.ts` (renova a etiqueta `catalogo` do build novo). Deploy feito à mão por partes precisa rodar esse script no fim, senão a loja fica com as páginas vazias do build por até 10 min.
- `npm test` · `npm run e2e` · `npm run typecheck` · `npm run lint` · `npm run cf-typegen`
- `npm run e2e:worker`: login, fotos e produtos contra o Worker local (rodar um arquivo por vez, ex.: `npm run e2e:worker -- produtos`, por causa do limite de login por IP) (`npm run preview`). Contra uma cópia publicada: `E2E_URL`, `E2E_BANCO` e `E2E_CONFIG`.
- Criar admin: `npx tsx scripts/criar-admin.ts --local|--remote [--perfil operacao]`.

## Andamento (01/12/2026, ramo `fase-1`, enviado ao GitHub)
- **Feito:** Tarefas 1 a 11.
- **No ar (01/12/2026):** https://lumeliz.lumelizsemijoias.workers.dev com a loja e o painel (Tarefas 1 a 11), sem peças ainda, escondida do Google (`lancado` = `false`). Migrações até a `0003` aplicadas no D1 remoto. Plano grátis.
- **Decisões do dono (01/12):** a loja fica aberta pelo link, sem Cloudflare Access; o Workers Paid só será assinado perto do lançamento. Até lá, algumas páginas podem falhar por limite de CPU.
- Deploy sem terminal interativo: `CI=1 npm run deploy`.
- **Turnstile (01/12):** widget "Lumeliz painel" criado pela API (o login do wrangler tem `challenge-widgets.write`), chave pública no `wrangler.jsonc`, segredo em `TURNSTILE_SECRET` no Worker. Local usa as chaves de teste em `.dev.vars`. No navegador interno do Claude o desafio não devolveu token: confirmar o login num navegador comum.
- **Tarefa 12, em parte:** publicado, Turnstile ligado. Falta o dono criar os usuários (`criar-admin.ts --remote`, a senha é dele) e testar o login no ar. Lighthouse não rodado. Imagem de compartilhamento: `src/app/(loja)/opengraph-image.jpg` (logo com "SEMIJOIAS"; fica no grupo da loja porque o `openGraph` do layout substitui o da raiz).
- Limite do plano grátis: ver medição abaixo. Se atrapalhar o uso, fazer o cache de página inteira ou antecipar o plano pago.

### Decisões tomadas durante a construção
- Sem `cacheComponents` do Next 16: o cache usa tags (`revalidateTag`) via OpenNext.
- `Taxas` (margem) inclui `descontoPixPct`; o seed de `taxas` não tem, então juntar com a config `descontoPixPct`.
- `verificarTotp` e `gerarCodigosRecuperacao` são assíncronas (WebCrypto).
- PBKDF2 com 100 mil iterações, o máximo do Workers.
- **Plano grátis (medido em 30/11 numa cópia temporária, já apagada):** os 6 testes de login passaram e nenhuma requisição foi cortada. CPU: PBKDF2 sozinho 30–40 ms; POST de login 25–52 ms; páginas do painel 7–33 ms; partida a frio 170–280 ms. O grátis promete 10 ms e hoje tolera picos, sem garantia. Se aparecer erro 1102 (CPU excedida), passar para o Workers Paid (US$ 5/mês). Perguntar ao dono antes.
- Sessão: 12h parada ou 30 dias no total.
- **Painel em `/gestao-ngpxkycb` (01/12, pedido do dono):** `/admin` dá 404. A pasta `src/app/gestao-ngpxkycb` é o endereço; o `proxy.ts` usa o mesmo prefixo. O endereço não vai no `robots.txt` (público); o painel manda `X-Robots-Tag: noindex`. Esconder o endereço só afasta robôs: a proteção real é senha, 2FA, Turnstile e limite de tentativas.
- Página de tokens em `/dev/tokens` (pasta com `_` é privada no Next). e2e local usa o Edge.
- `src/proxy.ts` (middleware do Next 16): o OpenNext aceita, em modo experimental, desde a 1.20.3. Desde 01/12 só roda no painel; os cabeçalhos da loja e das APIs vêm do `headers()` do `next.config.ts`.
- CSP com nonce só no painel. Nonce obriga a renderizar a página a cada visita (mais CPU e sem cache), então a loja usa CSP sem nonce, com `'unsafe-inline'` nos scripts. Rever na Tarefa 10 (SRI do Next).
- TOTP não aceita reuso: `totp_ultimo_passo` guarda o último passo aceito.
- Login: e-mail inexistente gasta o mesmo PBKDF2 (hash fictício) e tem limite próprio, para o bloqueio não revelar se a conta existe.
- Códigos de recuperação novos pedem um código atual do autenticador. Trocar a senha derruba todas as sessões e aparelhos confiáveis.
- **Fotos (Tarefa 7):**
  - Envio por ação de servidor (limite de 9 MB no `next.config.ts`). O navegador reduz para 1600px em WebP (JPEG onde não gera WebP). O servidor confere o tipo pelos bytes e as medidas pelo `IMAGES.info()` (grátis). Até 12 fotos por peça. Chave `produtos/<produtoId>/<uuid>.<ext>`.
  - `/img/<chave>?w=` reduz pelo Cloudflare Images e guarda a versão em `variantes/<w>/<formato>/<chave>` no mesmo bucket, para não transformar de novo. Se o Images falhar, entrega o original com cache de 1h.
  - **Custo do Images:** o grátis dá 5.000 transformações diferentes por mês (formato não conta). Passando disso, as novas falham sem cobrança. 73 peças × 3 fotos × 6 larguras ≈ 1.300.
  - `/img` fica fora do `proxy.ts` para gastar menos CPU.
  - "Tirar foto" (câmera) só aparece em tela de toque; "Escolher fotos" deixa escolher da galeria.
- **Produtos no painel (Tarefa 8):**
  - Cache: as ações chamam `updateTag('catalogo')` e `updateTag('produto:<slug>')` (no Next 16, em ação de servidor, no lugar de `revalidateTag`). A loja (Tarefa 10) precisa marcar as consultas com essas tags.
  - O e2e `produtos` confere que `/p/anel-coracao` mostra o preço novo logo após salvar, já com a página em cache (passou em 01/12).
  - O slug não muda ao renomear a peça (o link não quebra). Fotos só depois do primeiro salvamento.
  - Conflito entre duas pessoas: `atualizadoEm` muda ao salvar, ligar/desligar, destacar e em ações em lote; mexer em foto não conta. Na fase 2, a baixa de estoque por pedido também precisa mudar esse campo.
  - Painel com controles nativos e componentes próprios, sem shadcn/ui (menos JavaScript).
  - Ainda não há tela para criar categorias nem para editar as taxas da margem.
- **CPU das fotos no plano grátis (medido em 30/11 numa cópia temporária, já apagada):** os 4 testes passaram, nenhuma requisição cortada, e o Images gerou AVIF no plano grátis. `/img` já guardada: 10–18 ms; primeira redução: 18–41 ms; envio: 19–29 ms; partidas a frio: 120–360 ms. No `workers.dev` cada visita a uma foto passa pelo Worker. Na Tarefa 12, com domínio próprio, pôr o cache da Cloudflare na frente de `/img` (ou servir `/img` antes do Next) para poupar CPU.
- **Moldura da loja (Tarefa 9):**
  - Sem a biblioteca Motion: painéis (`<dialog>`, `componentes/loja/painel.tsx`), cascata e transições são CSS no `globals.css` (menos JavaScript).
  - **Cache de página inteira (01/12, substitui o `connection()`):** a loja é ISR com `revalidate = 600` no layout `(loja)`.
    - O painel renova na hora pelas etiquetas `catalogo` e `produto:<slug>`. Promoções por data podem atrasar até 10 min; o servidor recalcula o preço na sacola e no checkout.
    - `open-next.config.ts`: `withRegionalCache(r2, long-lived)`, `memoryQueue` (usa `WORKER_SELF_REFERENCE`) e `enableCacheInterception` (a página em cache sai sem carregar o Next; cabeçalho `x-opennext-cache: HIT`).
    - No build, `servidor/catalogo.ts` devolve catálogo vazio (`NEXT_PHASE`), para o banco local não ir ao ar. O deploy invalida a etiqueta depois.
    - Não usar `connection()`, `searchParams`, `cookies()` ou `headers()` nas páginas da loja: isso volta a montar a página a cada visita. Só `/busca?q=` é dinâmica.
    - Na fase 2, a baixa de estoque por pedido precisa chamar `revalidateTag` de `catalogo` e `produto:<slug>` (o selo "Últimas"/"Esgotado" sai do cache).
    - `workers.dev` não tem Cache API: lá o cache regional não age e cada visita lê o R2 + D1 de etiquetas. Com domínio próprio, fica mais rápido.
  - Leituras da loja em `servidor/catalogo.ts`: nunca selecionam o custo; o preço vigente é calculado fora do cache; a busca filtra em memória.
  - Cabeçalho usa o logo sem "SEMIJOIAS" (`public/marca/logo.webp`): no tamanho do cabeçalho o texto pequeno ficava ilegível.
  - e2e da moldura roda no `npm run e2e` (servidor de desenvolvimento) e precisa das migrações aplicadas no D1 local.
- **Páginas da loja (Tarefa 10):**
  - `/`, `/c/<slug>[/<ordem>]`, `/pecas[/<ordem>]` (todas as peças), `/busca?q=` e `/p/<slug>`; `sitemap.ts` e `robots.ts`.
  - A ordem vai no caminho (`/c/brincos/menor`; novidades sem segmento) para cada ordem ser uma página em cache. `?ordem=` antigo redireciona (`next.config.ts`). `/busca` sem termo vai para `/pecas`.
  - Links da loja usam `LinkIntencao` (`componentes/loja/link-intencao.tsx`): pré-carga só com ponteiro, toque ou foco.
  - Lançar: config `lancado` = `true` libera robots e a indexação.
  - Textos do início na config `vitrine` (migração `0003`), sem banho 18k, garantia ou "hipoalergênica" até o fornecedor confirmar.
  - Fotos do início saem das próprias peças (destaque no topo, um colar no editorial); sem foto, aparece a estrela da marca.
  - Fora por falta de material ou de fase: "Lumeliz em uso" (faltam fotos/vídeos próprios), newsletter (precisa de e-mail, cupom e política de privacidade), frete por CEP (fase 2).
  - `URL_SITE` fica em `src/dominio/site.ts`: trocar quando o domínio entrar.
  - `obterProduto` só cria cache para slug que existe. CSP da loja segue com `'unsafe-inline'` (páginas em cache não podem ter nonce).
  - Migração `0003` ainda não aplicada no D1 remoto (`npm run db:migrar:remoto` na Tarefa 12; sem ela valem os mesmos textos padrão).
  - e2e `tests/e2e/vitrine.spec.ts` semeia 3 peças no D1/R2 local e usa `cache-control: no-cache` para pular o cache em desenvolvimento.
- **Sacola (Tarefa 11):**
  - `src/sacola/sacola.ts` (regras puras) e `use-sacola.ts` (`localStorage['lumeliz-sacola-v1']`, sincroniza entre abas). Guarda só ids e quantidade.
  - `POST /api/sacola/resumo` lê preço e estoque direto do D1, sem cache; peça inativa ou sem estoque volta como esgotada. Sem cookies.
  - Com uma opção só, o "+" do card adiciona direto.
  - "Finalizar compra" e "Comprar agora" desligados até a fase 2.
- Testes no servidor local: `TaskStop`/Ctrl+C no `npm run preview` pode deixar `wrangler` e `workerd` rodando no Windows (porta 8787 presa e máquina lenta); conferir antes de uma nova rodada.
- **CPU da loja no plano grátis (medido em 01/12 numa cópia temporária com 72 peças de teste, já apagada):**
  - 20 pedidos por rota, 1 a cada 0,25s: mediana 25–36 ms nas páginas; a Cloudflare passou a cortar (`exceededCpu`, HTTP 503), com a página da peça falhando 20 de 20. A API da sacola deu 500 (`components.ComponentMod.handler is not a function`) até o Worker reiniciar; provável efeito do corte, não confirmado.
  - 12 pedidos por rota, 1 a cada 4s: 8 de 72 cortados; mediana 37–78 ms, picos de até 657 ms.
  - Cada visita ainda gera 12 a 22 pré-cargas de links (`next/link`) no Worker, fora as fotos.
  - Opções: (a) Workers Paid, US$ 5/mês (recomendado); (b) cache de página inteira (ISR, sem `connection()`, cuidando para o build não gravar dados locais) + menos pré-carga, sem garantia de caber nos 10 ms (partida a frio de 120–380 ms). Em qualquer caso, vale reduzir a pré-carga.
  - Procedimento: D1 e Worker `lumeliz-teste-temp`, config temporária, `wrangler tail --format json`. Sobraram objetos de cache em `lumeliz-cache` com o prefixo `teste-temp`.
- `npm audit`: 4 alertas moderados só na ferramenta de desenvolvimento `drizzle-kit` (esbuild antigo); nada em produção. Não usar `audit fix --force` (rebaixa a ferramenta).

- **Pesquisa de velocidade (01/12), detalhes em `docs/pesquisa-painel-e-velocidade.md`:**
  - Lighthouse no celular, sem peças: Lumeliz com desempenho de 82 a 98; Evox 57, Francisca 34, Rommanel 30, Mejuri 28.
  - O que pesa é a resposta do servidor, de 0,5 a 1,6 s em toda página, por causa do `connection()` e da falta de cache de página. JS: 154 KB.
  - Correção feita em 01/12 (P0 do `PLANO.md`): ver "Cache de página inteira" acima.
  - **Depois do cache de página inteira (medido em 01/12 numa cópia temporária com 72 peças, já apagada):**
    - 224 pedidos (12 por rota a cada 4 s + 20 por rota a cada 0,25 s): **nenhum cortado** (antes: 8 de 72 e 20 de 20).
    - CPU mediana: peça 8 ms, categoria 9–10 ms, início 12 ms, `/pecas` (72 cards) 20 ms; picos de 270–420 ms na partida a frio. `/busca?q=` continua montada a cada pedido: mediana 86 ms.
    - Lighthouse celular: 99–100 de desempenho, resposta do servidor 190–210 ms (antes 760–830 ms), acessibilidade 100.
    - Ainda passa de 10 ms em metade dos pedidos: o Workers Paid continua recomendado no lançamento.
  - `ouro-texto` escurecido para #83602E (4,63:1 sobre `creme-2`).
- **Eventos próprios (proposta de 01/12, ainda não feita):** só contadores por dia no D1 (`metricas_dia`, `buscas_dia`, `visitas_dia`), um `sendBeacon` por visita, sem IP e sem eventos brutos. Isso substitui a ideia de guardar eventos brutos por 90 dias. Plano B: Workers Analytics Engine.

### Catálogo
- Pedido 9763 do fornecedor: 73 peças em `catalogo-9763/` (fora do git, tem custos). Sem anéis.
- Sugerido: importar planilha + fotos em vez de cadastrar à mão (aguarda o dono).

## Pendências do negócio
- CNPJ previsto para 02/12/2026. Depois disso:
  - registrar lumeliz.com.br (estava livre em 27/11);
  - abrir as contas de produção do Mercado Pago, Melhor Envio e Bling no CNPJ;
  - comprar o certificado A1.
- Contador: configurar a tributação no Bling (NCM, CFOP, DIFAL) e confirmar a alíquota do Simples.
- Fornecedor: confirmar por escrito a garantia e o banho anunciados. As fotos estão autorizadas.
- Fotos do catálogo parecem geradas ou tratadas por IA: comparar com as peças físicas antes de publicar. LZ067 só tem foto no pulso.
