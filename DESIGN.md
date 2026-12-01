# DESIGN.md — Lumeliz Semijoias

Direção visual: **joalheria editorial e calma**. Poucas cores tiradas da arte da marca (creme, café e ouro), muito espaço em branco, serifa elegante nos títulos e fotos grandes.

A estrutura de conversão é brasileira: preço no Pix e parcelado sempre visíveis, sem poluição. Ela vem da pesquisa em `docs/pesquisa-referencias.md` (Mejuri, Evox, Francisca; Zanne como contraexemplo). Ponto de partida: o protótipo aprovado.

## Cor

| Token | Valor | Papel |
|---|---|---|
| `papel` | #FCF8F2 | Fundo principal |
| `creme` | #F8F1E8 | Fundo de seções alternadas, cards de foto |
| `creme-2` | #F1E6D6 | Faixas, chips selecionados, hover de linhas |
| `linha` | #E3D5C1 | Bordas e divisórias |
| `cafe` | #382820 | Texto principal, botão primário, cabeçalho do painel |
| `cafe-2` | #4D3A2E | Hover do botão primário |
| `marrom` | #6A5131 | Texto secundário, preço riscado |
| `ouro` | #B08850 | Só decoração: estrela da marca, linhas finas, ícones grandes. **Nunca texto pequeno** (contraste baixo) |
| `ouro-texto` | #83602E | Texto dourado pequeno: sobretítulos, links de destaque (≥ 4,5:1 até sobre `creme-2`) |
| `pix` | #3F6B4A | Linha "no Pix" e mensagens de sucesso |
| `alerta` | #8A5A0B | "Últimas unidades", avisos |
| `erro` | #A23B2E | Erros de formulário, pagamento recusado |
| `branco` | #FFFFFF | Texto sobre `cafe`, campos de formulário |

- **Contraste:** todo texto sobre `papel` ou `creme` precisa de ≥ 4,5:1, e o `ouro` puro não passa disso.
- **Botão primário:** `cafe` com texto branco.
- **Sem modo escuro na v1.**

## Tipografia
- **Títulos:** Cormorant Garamond, pesos 500 e 600. Hospedada no próprio site, com `font-display: swap`.
- **Texto e interface:** Jost, pesos 400 e 500. Combina com o "SEMIJOIAS" do logo. Números em `lining-nums` e `tabular-nums` nos preços.

| Uso | Tamanho / altura de linha |
|---|---|
| Display (hero) | 44/48 celular · 64/68 desktop, Cormorant 500 |
| H1 | 32/38 · 44/50 |
| H2 | 26/32 · 34/40 |
| H3 | 20/26, Cormorant 600 |
| Corpo | 16/26, Jost 400 |
| Pequeno | 14/20 |
| Rótulo/sobretítulo | 12/16, Jost 500, maiúsculas, `letter-spacing .14em` |
| Preço | 18/24 Jost 500 (card) · 26/32 (página do produto) |

- **Negrito:** máximo 500. Nada de negrito falso.
- **Largura de leitura:** até 68 caracteres.

## Espaçamento e grid
- **Escala base 4:** 4, 8, 12, 16, 24, 32, 48, 64, 96, 128.
- **Seções:** 64 no celular, 96 a 128 no desktop.
- **Conteúdo:** máximo 1280px, com margem lateral de 16 no celular, 24 no tablet e 40 no desktop.
- **Grade de produtos:** 2 colunas no celular (gap 12), 3 no tablet e 4 no desktop (gap 24).

## Forma e profundidade
- **Raio:** 2px em botões, campos e chips (joalheria pede linhas retas); 0 nas fotos; 12px só no topo dos painéis deslizantes no celular.
- **Sombras:**
  - `sombra-painel`: `0 12px 40px rgb(56 40 32 / .14)`, para sacola, menu e diálogos.
  - Sem sombra em cards; a separação vem do fundo `creme`.

## Movimento (o diferencial pedido)
Toda animação existe para explicar o que aconteceu. Ela nunca atrasa a compra.

| Token | Valor | Uso |
|---|---|---|
| `dur-toque` | 120ms | Botão afundando, chip, switch |
| `dur-base` | 200ms | Hover, aparecer e sumir de elementos, troca de foto |
| `dur-painel` | 320ms | Sacola, menu, diálogo, transição entre páginas |
| `ease-saida` | cubic-bezier(.2,.7,.2,1) | Tudo que entra |
| `ease-entrada` | cubic-bezier(.4,0,1,1) | Tudo que sai (sempre mais rápido: ~70% da duração de entrada) |

Padrões:
- **Toque em botão:** `scale(.97)` enquanto pressionado e volta com `dur-toque`. O foco do teclado fica visível (anel `cafe` de 2px com afastamento de 2px).
- **Troca de página:** View Transitions. A foto do card "voa" até a foto principal da página do produto, e o resto da página faz um fade curto. No voltar, ela faz o caminho inverso.
- **Adicionar à sacola:**
  1. O botão mostra "Adicionando…" e depois "Adicionado ✓" por 1,5s.
  2. O número da sacola dá um pulo leve.
  3. A sacola desliza da direita (desktop) ou de baixo (celular).
- **Imagens:** espaço reservado em `creme` com o tamanho final (sem pulo de layout) e fade-in de 200ms quando carregam.
- **Listas e vitrine:** elementos sobem 8px com fade ao entrar na tela, só na primeira vez e em cascata de 40ms. Nada de animação em loop.
- **Carregamento:** esqueleto em `creme-2` com brilho sutil, nunca spinner na página inteira.
- **`prefers-reduced-motion`:** tudo vira fade simples de 120ms ou nenhum movimento.

## Componentes
- **Botões:**
  - Primário: `cafe`, texto branco, altura 48 (52 no CTA de compra), maiúsculas 13px com `letter-spacing .12em`.
  - Secundário: borda `cafe` de 1px e fundo transparente.
  - Discreto: texto sublinhado.
  - WhatsApp: borda `pix` com ícone.
  - Estados: hover, toque, foco, desabilitado (40% de opacidade) e carregando (texto trocado, largura fixa).
- **Card de produto:**
  - Foto quadrada em fundo `creme`, que troca para a 2ª foto no hover.
  - Selos discretos no canto: Novo, −X% e Últimas.
  - Nome em Jost 14, preço, linha do Pix em `pix` e a parcela.
  - Botão "+" de compra rápida.
- **Bloco de preço:**
  - Preço riscado (se houver).
  - Preço grande.
  - "R$ X no Pix (5% off)" em `pix`.
  - "ou Nx de R$ Y sem juros".
- **Campos:**
  - Altura 48, borda `linha`, foco em `cafe`.
  - Rótulo sempre visível acima, erro em `erro` abaixo com ícone.
  - Máscaras de CPF, CEP e telefone.
- **Navegação:**
  - **Cabeçalho:** fixo, com logo centralizado, busca e sacola; esconde ao rolar para baixo e volta ao rolar para cima no celular.
  - **Menu inferior no celular:** Início, Categorias, Buscar, Sacola.
  - **Botão flutuante de WhatsApp:** acima do menu inferior.
- **Rodapé:** `cafe` com texto `creme`, contendo CNPJ, endereço comercial, políticas, formas de pagamento e Instagram.
- **Painel admin:** mesmas fontes e cores com menos ornamento.
  - Barra lateral `cafe`, tabelas densas e status em pílulas.
  - Usa os componentes do shadcn/ui com tema Lumeliz.

## Imagens e ícones
- **Ícones:** Lucide com traço de 1,5px, usados com moderação, nunca um ícone por seção.
- **Motivo da marca:** a estrela de 4 pontas côncava, usada como separador e no carregamento.
- **Fotos de produto:**
  - Fundo claro, quadradas, servidas em AVIF ou WebP pelo R2 com redimensionamento.
  - Ordem das fotos: 1ª produto, 2ª no corpo (mão, orelha ou colo), 3ª detalhe ou embalagem.
- **Fotos do fornecedor:** servem para o catálogo. Fotos próprias de uso são o diferencial e entram aos poucos.
- **Proibido:** imagem gerada por IA como foto de produto, gradientes, emojis em títulos e grades de 3 cards iguais com ícone.
