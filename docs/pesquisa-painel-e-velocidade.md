# Pesquisa: painel de vendas, velocidade e compra rápida — 01/12/2026

Três frentes pedidas pelo dono. Nenhuma linha de código mudou. O plano priorizado fica em `PLANO.md`.

## Números do Lighthouse (celular, 01/12/2026)

Lighthouse 13.6 no Chrome sem janela, perfil de celular padrão (4G lento simulado e CPU 4x mais lenta). Uma rodada por loja, só a página inicial.

| Loja (plataforma) | Desempenho | Acessib. | Boas práticas | SEO | LCP | TBT | Resposta do servidor | Peso total | JS |
|---|---|---|---|---|---|---|---|---|---|
| **Lumeliz, 1ª visita** | **98** | 96 | 100 | 58* | 1,0 s | 160 ms | 830 ms | 253 KB | 154 KB (9 arquivos) |
| **Lumeliz, 2ª visita** | **82** | 96 | 100 | 58* | 1,2 s | 720 ms | 810 ms | 253 KB | 154 KB |
| **Lumeliz `/busca`** | 97 | 100 | 100 | 69* | 1,0 s | 200 ms | 760 ms | 259 KB | 154 KB |
| Evox (Shopify) | 57 | 92 | 73 | 92 | 3,5 s | 1.980 ms | 410 ms | 2,1 MB | 508 KB |
| Francisca (Nuvemshop) | 34 | 90 | 69 | 92 | 8,6 s | 4.260 ms | 730 ms | 5,9 MB | 1,8 MB |
| Rommanel (VTEX) | 30 | 79 | 73 | 100 | 6,2 s | 8.710 ms | **30 ms** | 3,4 MB | 2,5 MB |
| Mejuri (Shopify) | 28 | 82 | 54 | 92 | 8,8 s | 28.460 ms | 360 ms | 5,4 MB | 3,6 MB |

\* O SEO da Lumeliz cai só porque a loja está escondida do Google (`lancado` = `false`), como foi decidido. Além disso, a descrição da página chega tarde demais para o Lighthouse (ver causa 5).

**Atenção:** a Lumeliz ainda não tem peças nem fotos, então a comparação favorece a Lumeliz. Mesmo assim, a vantagem em JavaScript (10 a 20 vezes menos) se mantém com fotos. A diferença das fotos aparece no LCP.

Medição com `curl` da página inicial, 5 vezes seguidas: **resposta entre 0,51 s e 1,60 s**, sempre com `Cache-Control: private, no-store`.

## 1. Por que a loja parece pesada mesmo sem fotos

O que o dono sente é **espera do servidor**, não peso de arquivo. Cada clique espera de 0,5 a 1,6 s antes de a página começar a chegar. A Rommanel, com uma loja muito mais pesada, responde em 30 ms, porque o HTML dela vem pronto do cache da CDN.

Causas, da maior para a menor:

1. **Nenhuma página fica pronta em cache.**
   - O `await connection()` no layout `(loja)` faz toda página da loja ser montada no Worker a cada visita.
   - A cada visita, o Worker:
     1. lê o cache de dados no R2 (`unstable_cache`), sem cache regional na frente;
     2. consulta o cache de etiquetas no D1;
     3. monta o HTML.
   - Isso dá de 25 a 78 ms de CPU por página (medido em 01/12). No plano grátis o limite é 10 ms, e daí vêm os erros 503.
2. **Pré-carga de links.**
   - Cada `<Link>` que aparece na tela pede ao Worker uma versão da página de destino (`?_rsc=`).
   - Como as páginas são dinâmicas, nenhuma dessas respostas fica em cache.
   - Hoje, só na página inicial vazia, saem 2 pedidos desse tipo. Com peças cadastradas, foram medidas de 12 a 22 por visita, e cada uma gasta CPU como uma página inteira.
3. **Partida a frio:** de 120 a 380 ms quando o Worker estava parado. Com pouco tráfego, isso acontece quase toda vez.
4. **JavaScript para o celular montar a página: 154 KB e 1 s de CPU no celular simulado.**
   - Os maiores arquivos são o React, o roteador do Next e as transições.
   - O TBT varia de 160 a 720 ms. Isso é aceitável, mas não é o gargalo.
5. **Descrição da página chega no fim.**
   - O `generateMetadata` espera o `connection()`, e o Next manda a descrição depois do conteúdo.
   - O Google recebe a descrição a tempo, porque o Next espera por robôs conhecidos. O Lighthouse não recebe.
   - Isso se resolve junto com a causa 1.
6. **Contraste.** O sobretítulo em `ouro-texto` sobre `creme-2` tem razão 4,47, e o mínimo é 4,5. É um ajuste de um token.

### Impacto das fotos (rota `/img`)
- No `workers.dev`, **toda foto passa pelo Worker**, mesmo quando a versão reduzida já está guardada no R2:
  - foto já guardada: 10 a 18 ms de CPU;
  - primeira redução: 18 a 41 ms.
- Uma página inicial com 8 peças gera cerca de 8 chamadas de foto, mais o HTML e as pré-cargas.
- No plano grátis, isso consome o limite de 100 mil pedidos por dia e o de CPU.
- **Solução, que depende do domínio `lumeliz.com.br`:** uma Cache Rule "Cache everything" em `/img/*` e `/_next/static/*`. A CDN entrega a foto sem acordar o Worker, porque as respostas já saem `immutable`.
- **Custo do Cloudflare Images:** o grátis dá 5.000 transformações diferentes por mês, e as 73 peças usam cerca de 1.300. Passando do limite, a foto sai sem redução e sem cobrança. Não há risco de cobrança.

### Resultado da correção (01/12, numa cópia temporária com 72 peças de teste)

Feito: cache de página inteira, cache regional, interceptação de cache, pré-carga só com intenção, contraste e ordem dos títulos. As fotos ficaram de fora do teste.

| | Antes (01/12, `connection()`) | Depois |
|---|---|---|
| Pedidos cortados por CPU | 8 de 72 (ritmo lento); 20 de 20 na peça (rajada) | **0 de 224** |
| CPU mediana das páginas | 25 a 78 ms | 8 a 20 ms (busca com termo: 86 ms) |
| Resposta do servidor (Lighthouse) | 760 a 830 ms | **190 a 210 ms** |
| Lighthouse celular: desempenho / acessibilidade | 82 a 98 / 96 | **99 a 100 / 98 a 100** |

Metade dos pedidos ainda passa de 10 ms de CPU, por causa da partida a frio e da página de "todas as peças". O Workers Paid continua recomendado para o lançamento.

### O que resolve, em ordem
1. **Cache de página inteira (ISR):**
   - Tirar o `connection()` e marcar as páginas com as etiquetas `catalogo` e `produto:<slug>`, que o painel já invalida ao salvar.
   - Ligar o cache regional do OpenNext: `withRegionalCache(r2IncrementalCache, { mode: "long-lived" })`.
   - Ligar a interceptação de cache (`enableCacheInterception`), que entrega a página pronta sem carregar o Next. É aí que a CPU cai para poucos milissegundos.
   - **Cuidado conhecido:** o build não pode gravar dados do banco local. Solução proposta:
     - no build, as leituras do catálogo devolvem vazio;
     - o deploy termina invalidando a etiqueta `catalogo`;
     - a primeira visita monta a página com os dados reais.
   - Provar numa cópia temporária, medindo a CPU como foi feito em 30/11 e 01/12.
2. **Pré-carga só com intenção:**
   - `prefetch={false}` nos cards, no rodapé e no painel de categorias.
   - Pré-carga ao passar o mouse ou ao tocar (`router.prefetch` no `pointerenter`/`touchstart`).
   - Com o cache da etapa 1, cada pré-carga passa a custar quase nada.
3. **Domínio próprio + Cache Rule** em `/img/*` (e `/_next/static/*`).
4. **Workers Paid (US$ 5/mês) perto do lançamento:** continua sendo a garantia contra a partida a frio e os picos. **Custo: avisar o dono antes.**
5. **Pequenos ajustes:**
   - contraste do `ouro-texto` sobre `creme-2`;
   - conferir quais componentes precisam ser de cliente, para cortar JS.

## 2. Comparação com lojas de semijoias

Lojas abertas no navegador interno, em 375 px de largura:
- **Francisca Joias** (Nuvemshop, faixa de R$ 50 a R$ 300, a mais parecida com a Lumeliz);
- **Rommanel** (VTEX, grande marca de semijoias);
- **Evox** (Shopify);
- **Mejuri** (Shopify, referência mundial).

Não entrei em nenhum checkout, porque isso pediria dados pessoais. O que está dito sobre checkout vem da documentação das plataformas.

| Aspecto | Francisca | Rommanel | Evox | Mejuri | Lumeliz hoje |
|---|---|---|---|---|---|
| Compra no card | "Adicionar ao carrinho" em todo card | Não | — | Não | "+" de compra rápida |
| Primeira tela no celular | Faixa "Black Friday" e banner de cookies cobrindo o rodapé | **Janela pedindo CEP + banner de cookies sobre a foto** (também na página do produto) | Banner de cookies com emojis cobrindo metade da tela | Limpa | Limpa, sem banner (análise sem cookies) |
| Página do produto | Tamanhos em chips, preço com parcela, "Envio imediato", frete por CEP, botão fixo no rodapé, "Pessoas que viram este item acabaram comprando" | Preço + "10x sem juros", "Avise-me quando retornar" | — | Faixa "2 anos de garantia / troca grátis" logo abaixo da foto, nota 4,6, "Comprado 534 vezes nas últimas 24 h", um único botão "Add to bag", "Shop the look" | Preço Pix + parcelas, um botão; frete por CEP e "Comprar agora" desligados |
| Adicionar ao carrinho | **Botão girando por mais de 4 s, e o contador ficou em 0** no teste (a escolha do tamanho não ficou clara) | — | — | — | Instantâneo (`localStorage`), a sacola abre na hora |
| Foto principal | Aparece rápido | Aparece após a janela | — | **Em branco após 3 s** | Sem fotos ainda |

Observações:
- A **Evox virou atacado** (compra mínima de R$ 300). Deixou de ser referência de compra por impulso.
- As quatro lojas usam plataformas prontas, com 0,5 a 3,6 MB de JavaScript. Nenhuma passa de 57 no Lighthouse de celular.

### O que o ramo espera
- Preço com parcela sem juros sempre visível, e preço riscado com % na promoção.
- Frete por CEP na página do produto ("Calcular" ou "Informar CEP").
- Variação (tamanho do anel) em chips antes do botão, com guia de medidas.
- Botão de compra fixo no rodapé do celular na página do produto.
- "Avise-me quando chegar" em peça esgotada.
- Sugestões na página do produto ("quem viu comprou", "combine com").
- Painel da plataforma com mais vendidos, visitas por produto, conversão (vendas ÷ visitas) e **dias restantes de estoque** (Nuvemshop). A Shopify mostra também a **taxa de venda do estoque** (vendido ÷ (vendido + em estoque)) e a **curva ABC** por receita: A = 80% da receita, C = os últimos 5%.

### O que funciona
- **Confiança colada na foto** (Mejuri): garantia e troca numa faixa logo abaixo da imagem, sem precisar rolar.
- **Prova social de movimento** (Mejuri): "comprado N vezes nas últimas 24 h". Para a Lumeliz, só com números reais e quando houver volume.
- **Um único botão principal** na página do produto e botão fixo no celular (Francisca, Mejuri).
- **"Avise-me"** transforma a peça esgotada em sinal de demanda (Rommanel).
- **Dias restantes de estoque e curva ABC** como números de bolso para decidir a recompra (Nuvemshop, Shopify).

### Onde podemos nos destacar
1. **Velocidade de verdade.**
   - Mesmo depois das fotos, a Lumeliz pode ficar com nota acima de 90 e com 10 vezes menos JavaScript que as concorrentes.
   - Falta só tirar a espera do servidor (cache de página inteira).
2. **Nada na frente da peça:** sem banner de cookies, sem janela de CEP, sem pop-up. O CEP é pedido só quando a cliente quer saber o frete.
3. **Adicionar instantâneo e "Comprar agora" de um toque**, enquanto a Francisca levou mais de 4 s e falhou em silêncio no teste.
4. **Checkout de uma página com Pix pré-selecionado.**
5. **Painel que diz o que fazer**, e não só mostra gráficos: "repor estas 5", "pôr estas 3 em promoção", "esta tem muita visita e pouca venda: rever foto ou preço". Nenhum dos painéis vistos dá a ação pronta para uma loja pequena.

## 3. Painel de vendas

### Referências consultadas
- **Nuvemshop, Estatísticas:**
  - por produto: unidades vendidas, visitas e conversão (vendas ÷ visitas);
  - "dias restantes de estoque";
  - ranking dos 50 mais vendidos;
  - conversão do carrinho no plano grátis.
- **Shopify, análise de produtos:**
  - taxa de venda do estoque (sell-through);
  - dias de estoque restante = estoque no fim ÷ média de vendas por dia;
  - valor do estoque por nota ABC;
  - últimos 30 dias, com 2 dias de atraso.
- **Modelos abertos no GitHub** (spireflow, next-shadcn-dashboard-starter, TailAdmin):
  - servem de referência de layout: cartões no topo, um gráfico de linha e uma tabela;
  - trazem bibliotecas de gráfico pesadas;
  - não seguem o DESIGN.md.
  - Proposta: **não usar nenhum.** Um gráfico de linha em SVG próprio e tabelas nativas, seguindo a regra de "menos JavaScript" do painel.

### Métricas, pelo objetivo do dono (comprar o que vende, cortar o que encalha, caixa saudável)

**Já possíveis na fase 1, sem vendas:**

| Métrica | Para quê | Fonte |
|---|---|---|
| Dinheiro parado em estoque (custo × estoque), por peça e total | Quanto do caixa está nas gavetas | D1, já existe |
| Visitas por peça (7 e 30 dias) | Interesse | Eventos próprios |
| Adições à sacola e taxa visita → sacola | Peça que agrada; taxa baixa indica foto, preço ou descrição a rever | Eventos |
| Cliques no card por lista (início, categoria, busca) | Que vitrine funciona | Eventos |
| Buscas mais feitas e **buscas sem resultado** | O que comprar do fornecedor | Eventos |
| **Esgotadas com procura** (visitas + "Avise-me") | Repor primeiro | Eventos + avise-me (fase 3) |
| De onde vêm (Instagram, WhatsApp, Google, direto) | Onde investir tempo | Eventos (referer/utm) + Cloudflare Web Analytics |
| Peças sem foto, sem estoque ou desligadas | Arrumação do catálogo | D1 |

**Com vendas (fase 2 em diante):**

| Métrica | Fórmula | Uso |
|---|---|---|
| Vendas e lucro estimado (hoje, 7 e 30 dias) | Σ(preço pago − custo − taxas) | Saúde do mês |
| Ticket médio, pedidos a enviar | — | Rotina |
| Conversão por peça | vendidas ÷ visitas | "Viu muito, comprou pouco" |
| Taxa de venda do estoque | vendidas ÷ (vendidas + estoque) no período | Velocidade de giro |
| **Dias de cobertura** | estoque ÷ média de vendas por dia (30 dias) | < prazo do fornecedor = repor; > 90 dias = encalhe |
| **Curva ABC** | ordenar por receita em 90 dias: A até 80%, B até 95%, C o resto | A nunca pode faltar; C não se recompra |
| **Peças paradas** | sem venda há 45/60/90 dias desde a última entrada, com valor a custo | Liquidar ou não recomprar |
| **Sugestão de reposição** | média por dia × (prazo do fornecedor + 7 dias de folga) − estoque, arredondado para cima | Lista pronta para o próximo pedido ao fornecedor, com o custo total |
| Funil da loja | visitas → sacola → checkout → pago, e sacolas abandonadas | Onde a compra trava |

**Ação sugerida por peça** (coluna da tabela e lista "O que fazer agora" no topo):
- **Repor:** curva A ou B e cobertura abaixo do prazo do fornecedor.
- **Destacar:** boa conversão e poucas visitas. Levar para as "Queridinhas".
- **Rever foto ou preço:** muitas visitas e conversão baixa.
- **Promoção:** parada há mais de 60 dias. Sugere um % que ainda cubra o custo (o `quanto-sobra` já calcula).
- **Não recomprar:** curva C e parada há mais de 90 dias.

Para "parada" e "dias em estoque" funcionarem, é preciso registrar **entradas de estoque** com data e custo de cada lote do fornecedor. Proposta: tabela `entradas_estoque`; o pedido 9763 seria a primeira entrada.

### Rastreamento de eventos próprio (sem cookies, LGPD, barato)

**Navegador** (um módulo de cerca de 1 KB, sem biblioteca):
- Eventos:
  - `vista` (página da peça);
  - `clique` (card → peça, com a lista de origem);
  - `sacola` (adicionou, do card ou da página);
  - `comprar_agora`;
  - `busca` (termo normalizado + nº de resultados);
  - `entrada` (uma vez por visita, com a origem: só o domínio do referer ou o `utm_source`, e celular ou computador).
- Guarda os eventos em memória e manda **um único pedido por visita** com `navigator.sendBeacon('/api/e')`:
  - quando a aba fica oculta (`visibilitychange`);
  - ou quando juntar 20 eventos.
- Sem cookie, sem id persistente. Uma marca em `sessionStorage` evita contar a mesma peça duas vezes na mesma visita. Assim, "visitas" significa visitas únicas por peça.
- Respeita "Do Not Track"/GPC, se o dono quiser. Não é exigido, porque não há dado pessoal.

**Servidor** (`/api/e`):
- Fora do `proxy.ts`, de preferência atendido **antes do Next**, num Worker próprio que envolve o do OpenNext, como também vale para `/img`. Assim gasta 1 a 3 ms de CPU.
- Checa `Origin`, valida com zod (até 50 eventos) e descarta robôs pelo `User-Agent`.
- **Não guarda o IP nem eventos brutos.** Soma direto em contadores por dia, num único `db.batch`:
  - `metricas_dia(dia, produto_id, vistas, cliques, sacolas, comprar_agora)`, chave (dia, produto_id), com `INSERT … ON CONFLICT DO UPDATE SET vistas = vistas + ?`;
  - `buscas_dia(dia, termo, vezes, sem_resultado)`;
  - `visitas_dia(dia, origem, aparelho, visitas, com_sacola, com_checkout)`.
- Isso muda o documento do projeto, que previa eventos brutos por 90 dias. Só contadores é mais simples, mais barato e não tem dado pessoal para apagar. A política de privacidade explica em uma linha.
- **Vendas não passam pelo navegador:** o webhook do Mercado Pago grava o pedido, e o painel lê dos pedidos.

**Custo no plano grátis:**
- Uma visita gera 1 pedido ao Worker e de 3 a 8 linhas escritas no D1.
- O grátis dá 100 mil pedidos e 100 mil linhas escritas por dia. Com 1.000 visitas por dia, usa uns 8 mil.
- O painel lê 30 dias × ~100 peças, poucos milhares de linhas, muito abaixo dos 5 milhões por dia.
- **Plano B:** o Workers Analytics Engine (grátis: 100 mil pontos por dia, guarda 3 meses), que não escreve no D1. Pede consulta por API com um token. Só vale se o D1 apertar.

### Tela proposta (`/gestao-ngpxkycb`)
1. **Topo:** 4 números. Hoje: peças à venda, dinheiro em estoque, visitas em 7 dias e taxa visita → sacola. Na fase 2: vendas em 7 e 30 dias, lucro estimado e pedidos a enviar.
2. **"O que fazer agora":** até 6 linhas de ação, com link para a peça.
3. **Gráfico de linha** de 30 dias (visitas e, depois, vendas), em SVG próprio.
4. **Tabela de peças:**
   - colunas: visitas, sacola, vendidas, conversão, estoque, cobertura, ABC e ação;
   - ordenável e filtrável;
   - no celular, vira lista.
5. **Buscas sem resultado** e **de onde vêm.**

## 4. Compra rápida (fase 2)

Fluxo proposto, com 1 página, cerca de 9 campos e o Pix em 2 toques depois de preenchido:

1. **Página do produto:**
   - **Frete por CEP:**
     - campo "Calcular frete" com máscara;
     - o resultado mostra a opção mais barata e a mais rápida, com prazo ("Chega até qui., 11/12");
     - o CEP fica no aparelho (`localStorage`) e preenche sozinho na sacola e no checkout.
   - **Botões:** "Comprar agora", o principal, que abre o checkout só com a peça sem mexer na sacola, e "Adicionar à sacola", o secundário.
   - No celular, a barra com preço e "Comprar agora" fica fixa no rodapé.
2. **Sacola:** os itens, a linha "faltam R$ X para frete grátis" e o frete já calculado pelo CEP guardado.
3. **Checkout `/finalizar`, uma página em blocos que abrem em sequência:**
   1. **Entrega:**
      - o CEP vem preenchido; o endereço é completado pelo CEP;
      - pede só número e complemento;
      - as opções de frete aparecem na hora.
   2. **Você:** e-mail, nome, CPF e celular.
      - Usar `autocomplete` correto para o preenchimento automático do celular.
      - Oferecer "Lembrar meus dados neste aparelho", que é opcional e fica só no aparelho.
      - O e-mail é pedido primeiro, para permitir o e-mail de checkout abandonado na fase 3.
   3. **Pagamento:**
      - **Pix já marcado**, com o preço do Pix em destaque.
      - Cartão pelo **Card Payment Brick** do Mercado Pago, carregado **só quando a cliente escolhe cartão**, para não pesar o Pix. As parcelas aparecem com o valor de cada uma.
   - Turnstile invisível no envio. O servidor recalcula tudo e cria o pedido com reserva de estoque.
4. **Confirmação:**
   - **Pix:** QR e copia-e-cola com botão "Copiar", validade de 30 min, e a tela confere o status a cada 5 s (consulta barata ao D1, que o webhook atualiza).
   - **Cartão:** aprovado ou recusado, com o motivo legível e "Tentar de novo".

**Por que nessa ordem:**
- O frete é a maior surpresa de preço em compra barata. Mostrar o frete antes dos dados pessoais evita abandono.
- O Pix pré-marcado com desconto é o caminho mais curto e mais barato em taxa (0,99% contra 4,98%).

**Integrações e custos:**
- **Melhor Envio:**
  - API de cotação para PAC, SEDEX e Mini Envios, testada no ambiente de teste.
  - Guardar cotações por CEP + pacote por 24 h no D1, para poupar chamadas e CPU.
  - Limite de pedidos por IP no cálculo de frete.
  - Sem mensalidade: paga só a etiqueta.
- **Mercado Pago:**
  - Pix por API e cartão pelo Brick.
  - Webhook com assinatura conferida e idempotência.
  - Taxa só por venda. O desenvolvimento usa as credenciais de teste.
- **Endereço pelo CEP:** usar um serviço público e gratuito (BrasilAPI ou ViaCEP), sempre pelo servidor, com fallback para digitar.
- **Nada disso cobra durante o desenvolvimento.** As cobranças começam com vendas reais, com o Bling (R$ 55/mês, fase 3), com o certificado A1 e com o Workers Paid.

## Fontes
- Nuvemshop, Central de Atendimento:
  - [Painel de produtos e inventário](https://atendimento.nuvemshop.com.br/pt_BR/estatisticas/como-obter-dados-reais-das-estatisticas-para-gerenciar-meu-inventario-de-produtos)
  - [Visão geral](https://atendimento.nuvemshop.com.br/pt_BR/estatisticas/como-analisar-os-principais-indicadores-na-visao-geral-das-estatisticas)
- Shopify:
  - [Product analytics](https://help.shopify.com/en/manual/products/analytics)
  - [Inventory reports](https://help.shopify.com/manual/reports-and-analytics/shopify-reports/report-types/inventory-reports)
  - [ABC analysis](https://www.shopify.com/pk/blog/abc-analysis)
- Modelos de painel no GitHub:
  - [spireflow](https://github.com/matt765/spireflow)
  - [next-shadcn-dashboard-starter](https://github.com/Kiranism/next-shadcn-dashboard-starter)
  - [TailAdmin](https://github.com/TailAdmin/free-nextjs-admin-dashboard)
- Cloudflare:
  - [Analytics Engine, preços](https://developers.cloudflare.com/analytics/analytics-engine/pricing)
  - Cache regional e interceptação de cache do OpenNext: documentação de `@opennextjs/cloudflare` (consultada pelo Context7).
- Lojas abertas em 01/12/2026: franciscajoias.com.br, rommanel.com.br, evoxjoias.com.br, mejuri.com e lumeliz.lumelizsemijoias.workers.dev.
