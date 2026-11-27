# Loja Lumeliz Semijoias — documento do projeto

Data: 27/11/2026 · Visual: `DESIGN.md` · Pesquisa: `docs/pesquisa-referencias.md` · Protótipo de referência (descartável): pasta `prototipo/` no OneDrive do projeto.

## 1. Intenção
A Lumeliz é a loja de semijoias da mãe do Arthur, em São Leopoldo (RS). O CNPJ sai por volta de 02/12/2026.

**Canais de venda:**
- **Mercado Livre:** começa já. Traz cliente nova e valida peças e preços, mas a taxa fica perto de 20% do preço.
- **Site próprio:** é o canal principal no médio prazo, porque a margem é maior e a cliente passa a ser da Lumeliz.
- **Instagram e WhatsApp:** trazem a cliente para o site.

Público: principalmente mulheres, comprando pelo celular, que querem **comprar rápido**. Preço de venda de 3 a 4 vezes o custo da peça, na faixa de R$ 60 a R$ 200.

**Sucesso:**
- A cliente sai do Instagram, encontra a peça e paga no Pix ou no cartão em menos de 2 minutos, sem criar conta.
- A mãe cadastra uma peça nova em poucos minutos, do computador ou do celular, e despacha pedidos sem ajuda.

## 2. Metas, não-metas e anti-metas
**Metas:**
- Loja rápida (Lighthouse ≥ 90 nas 4 notas no celular), bonita e com transições suaves (ver DESIGN.md › Movimento).
- Checkout sem cadastro, com Pix e cartão em até N parcelas sem juros (N configurável).
- Frete real dos Correios com etiqueta gerada pelo painel.
- Painel admin completo para produtos, estoque, pedidos, promoções, cupons e vitrine, com segurança forte.
- Custo fixo baixo: uns US$ 5/mês de Cloudflare mais o domínio.

**Princípio do dono:** o site deve ser simples e fazer **o máximo possível sozinho**. Sobra para a mãe só embalar, colar o que foi impresso e levar ao Correio. Toda tarefa repetitiva que dá para automatizar, automatiza (ver §8.1).

**Não-metas (fora da v1):**
- Conta de cliente com senha.
- Lista de desejos sincronizada.
- Sincronização de estoque com o Mercado Livre: vai para a fase 5, via Bling. Na v1 é à mão.
- Boleto.
- Avaliações de produto no site: na v1 só pedimos avaliação **no Google**.
- Brinde por valor de compra: v2.
- Modo escuro: v2, e as cores já ficam em variáveis para facilitar.
- Retirada e motoboy (decisão do dono: tudo por Correios; casos locais combinados pelo WhatsApp, fora do site).

**Anti-metas (mesmo funcionando, seria fracasso):**
- Parecer loja de saldão: faixas piscando, cronômetro, pop-ups ou emojis (ver Zanne na pesquisa).
- Prometer garantia, banho ou "hipoalergênica" que o fornecedor não confirma por escrito.
- Avaliação ou número de vendas inventado.
- Senha ou chave no código.
- Os dados de uma cliente aparecerem para outra.
- Painel que só o Arthur consegue usar.

## 3. Restrições
- **Hospedagem toda na Cloudflare,** na conta nova da Lumeliz (e-mail da empresa, verificação em duas etapas ativa).
- **Código** no GitHub em `ArthurRamon9/Lumeliz`, privado, com cópia local em `C:\dev\lumeliz`.
- **Stack padrão do Arthur:** Next.js + TypeScript + Tailwind + shadcn/ui + Lucide + Motion.
- **Lançamento:** o site só vai ao público quando a compra estiver 100% funcionando. Até lá ele roda em endereço `*.workers.dev` trancado.
- **Legislação:**
  - CDC: direito de arrependimento de 7 dias nas compras online, e CNPJ, endereço e contato visíveis.
  - LGPD: coletar só o necessário, política de privacidade e nada de rastreamento sem consentimento.
- **Fotos:** a mãe recebe cerca de 50 fotos do fornecedor na segunda (30/11). Os custos das peças chegam no fim de semana.

## 4. Abordagens consideradas
1. **Loja própria em Next.js na Cloudflare: escolhida.** Controle total do visual, das transições, do checkout e do painel, com custo mínimo e velocidade no Brasil todo. O preço é mais trabalho de construção.
2. **Next.js com motor pronto (Medusa ou Saleor):** já vem com painel, mas o motor precisa de um servidor sempre ligado e de Postgres. Ele não roda na Cloudflare, custa mais, dá mais manutenção e o painel é genérico.
3. **Shopify ou Nuvemshop com tema próprio:** lança mais rápido, mas tem mensalidade e taxa por venda, e limita as transições e o painel. O dono quer a loja "do nosso jeitinho".

O dono escolheu a 1 em 27/11: "mais lucro, menos custo, porém mais trabalho".

## 5. Arquitetura (decidida)

| Parte | Tecnologia |
|---|---|
| Site e painel | Next.js (App Router) em Cloudflare Workers via OpenNext |
| Banco | Cloudflare D1 (SQLite) |
| Fotos | Cloudflare R2 + transformação de imagens da Cloudflare (AVIF/WebP no tamanho certo) |
| Pagamento | Mercado Pago, checkout transparente: o cartão é digitado num componente do próprio Mercado Pago dentro da página e vira um token, então o número nunca passa pelo nosso servidor. Pix por API com QR Code e copia-e-cola. Confirmação por webhook com verificação de assinatura |
| Frete | Melhor Envio (API): cotação de PAC, SEDEX e Mini Envios na página do produto e no checkout; compra da etiqueta no painel, pagando com o saldo da conta Melhor Envio; rastreio |
| Nota fiscal | **Bling** (ERP, a partir de uns R$ 55/mês) por API. Quando o pagamento é confirmado, o site cria o pedido no Bling e ele emite a NF-e sozinho, com o certificado digital A1 da empresa (uns R$ 150 a 250/ano). O site guarda a chave e o PDF da nota (DANFE). O contador configura a tributação no Bling (Simples Nacional; NCM, CFOP e DIFAL). O Bling foi escolhido em vez de uma API só de nota (Focus NFe, NFE.io) porque também integra com o Mercado Livre: notas das vendas do ML e, na fase 5, estoque único site + ML |
| E-mail | Resend, com remetente no domínio próprio |
| Análise | Cloudflare Web Analytics, que não usa cookies e por isso dispensa banner de cookies |
| Proteção contra robôs | Cloudflare Turnstile no checkout e no login |
| Ambientes | `preview` (workers.dev com Cloudflare Access, só a família entra) e `produção` (lumeliz.com.br, depois do lançamento) |

As chaves (Mercado Pago, Melhor Envio, Resend, segredo de sessão) ficam em segredos do Worker e em `.dev.vars` local, fora do git.

## 6. Loja (lado da cliente)
O protótipo define as páginas e a ordem das seções, e o DESIGN.md define o visual. Mudanças em relação ao protótipo estão marcadas com **(novo)**.

- **Início:**
  - Faixa curta (uma frase por vez).
  - Hero com 1 CTA.
  - Barra de confiança: garantia, frete, Pix e parcelas.
  - Categorias.
  - "Queridinhas": produtos marcados como destaque.
  - Bloco editorial.
  - "Lumeliz em uso": fotos ou vídeos curtos de uso.
  - Prova social: só real. Até ter avaliações, fica um bloco com o Instagram.
  - Newsletter: cupom de primeira compra entregue por e-mail.
    - O código é único por e-mail e uso único.
    - "Primeira compra" é checada por CPF e por e-mail nos pedidos pagos.
    - O formulário tem consentimento explícito, com link para a política de privacidade, e descadastro em um clique.
- **Categoria / busca:**
  - Chips de categoria e ordenação (novidades, menor preço, maior preço, mais vendidos).
  - Busca por nome e descrição.
  - Grade 2/3/4 colunas.
  - Card com compra rápida: abre a escolha de variação se o produto tiver mais de uma.
- **Produto:**
  - Galeria com arrastar no celular e zoom no desktop.
  - Variações (banho, aro), com estoque por variação.
  - Bloco de preço (Pix + parcelas).
  - Quantidade.
  - **"Comprar agora" (novo):** vai direto ao checkout só com esta peça.
  - "Adicionar à sacola".
  - Cálculo de frete por CEP.
  - Garantia e cuidados.
  - Medidas.
  - "Combina com": produtos da mesma coleção ou categoria.
  - Botão "Tirar dúvida no WhatsApp", que abre a conversa já com o nome da peça.
- **Sacola** (painel deslizante):
  - Itens, barra "faltam R$ X para frete grátis", cupom, subtotal e botão para o checkout.
  - A sacola fica guardada no aparelho, sem conta.
- **Checkout** (uma página, três blocos que se abrem em sequência):
  1. **Contato:** e-mail, nome, CPF e celular.
  2. **Entrega:**
     - CEP preenche o endereço automaticamente.
     - Opções de frete com prazo.
  3. **Pagamento:**
     - Pix (com desconto) ou cartão, com parcelas mostrando o valor de cada uma.
     - Turnstile invisível e aceite das políticas em texto (sem caixa obrigatória extra, se o jurídico permitir).
- **Confirmação:**
  - Pix: QR e copia-e-cola, com contador de validade de 30 min. A tela atualiza sozinha quando o pagamento cai.
  - Cartão: aprovado ou recusado com motivo legível e opção de tentar de novo.
- **Acompanhar pedido:**
  - Link mágico no e-mail, ou número do pedido + e-mail.
  - Mostra status e rastreio.
  - Sem senha.
- **Páginas fixas:** Sobre, Trocas e devoluções (7 dias + garantia), Política de privacidade, Termos, Cuidados com semijoias, Contato.
- **SEO:**
  - Title e description por página, Open Graph com a foto.
  - Dados estruturados `Product` (preço e estoque) e `Organization`/`LocalBusiness`.
  - `sitemap.xml` e URLs limpas `/p/argola-torcida` e `/c/brincos`.

## 7. Painel admin
O painel foi feito para o computador e precisa funcionar bem no celular: no celular, pelo menos ver e despachar pedidos, mudar preço e estoque, e cadastrar peça com foto da câmera.

- **Visão geral:**
  - Vendas de hoje, 7 e 30 dias.
  - Pedidos esperando ação ("pagos para enviar").
  - Estoque baixo.
  - Lucro estimado do período (preço − custo − taxas).
- **Pedidos:**
  - Lista com filtros por status.
  - Detalhe com itens, cliente, endereço e pagamento.
  - Ações:
    - Gerar etiqueta: compra no Melhor Envio e baixa o PDF.
    - Marcar enviado: envia e-mail com rastreio.
    - Cancelar ou reembolsar: reembolso pelo Mercado Pago com confirmação e estoque devolvido.
  - Botão "Falar com a cliente" (WhatsApp).
  - Status da NF-e: emitida, com link do DANFE, ou rejeitada com o motivo e o botão "tentar de novo".
  - O normal é tudo acontecer sozinho (§8.1). As ações manuais existem para exceções.
- **Produtos:**
  - Lista com busca, foto, preço, estoque, ativo e destaque.
  - Cadastro e edição com:
    - nome, slug automático, categoria e coleção;
    - descrição, material/banho, medidas e garantia;
    - **custo** (só no painel);
    - preço e preço promocional, com datas opcionais de início e fim;
    - variações com estoque e SKU próprios;
    - peso e dimensões da embalagem para o frete;
    - fotos: arrastar para ordenar, upload em lote, câmera no celular e redução automática;
    - código do fornecedor e campos de SEO.
  - Ao lado do preço, mostra **margem e lucro estimado no site e no ML** (usa as taxas configuradas).
  - Ações em lote: ativar, desativar e aplicar % de desconto.
- **Promoções e cupons:**
  - Cupons:
    - tipos: %, valor fixo ou frete grátis;
    - limites: mínimo da compra, validade, limite de usos total e por CPF;
    - opção "só primeira compra".
  - Desconto % por categoria ou coleção com datas.
- **Vitrine:**
  - Textos do hero e da faixa.
  - Foto do hero.
  - Ordem das "Queridinhas".
  - Valor do frete grátis.
  - % do Pix e máximo de parcelas sem juros.
- **Inteligência:** o que as clientes querem comprar.
  - **Mais vistos e mais vendidos** no período.
  - **Viu muito, comprou pouco:** lista por taxa de conversão (visitas → sacola → compra). Indica peça cara, foto fraca ou descrição ruim.
  - **Buscas:** termos mais buscados e **buscas sem resultado** (o que procuram e vocês não têm).
  - **Esgotados com procura:** visitas a peças sem estoque e pedidos de "Avise-me quando chegar".
  - **Funil da loja:** visitas → sacola → checkout iniciado → pago, mais sacolas abandonadas.
  - **De onde vêm:** Instagram, Google, WhatsApp, direto (pelo referer e pelos parâmetros utm dos links).
  - **Como os dados são coletados:**
    - Eventos próprios gravados no D1, sem cookies e sem dado pessoal: id anônimo da visita em `sessionStorage` e IP nunca salvo.
    - Os eventos são agregados por dia e os brutos são apagados após 90 dias.
    - A política de privacidade explica isso.
- **Clientes:** lista derivada dos pedidos (nome, e-mail, cidade, nº de pedidos, total gasto) e exportação CSV.
- **Configurações:**
  - Dados da empresa (CNPJ, endereço, que aparecem no rodapé).
  - Endereço de remetente.
  - Status das integrações.
  - Taxas de referência para o cálculo de margem.
  - Usuários do painel.
  - Registro de atividades.

## 8. Regras de pedido e estoque
- **Status:** `aguardando_pagamento` → `pago` → `em_separacao` → `enviado` → `entregue`. Saídas: `cancelado` e `reembolsado`.
- **Reserva de estoque:** o pedido reserva o estoque na criação. Pix não pago em 30 min e cartão recusado liberam a reserva. A confirmação vale só pelo webhook do Mercado Pago, nunca pela tela da cliente.
- **Preço e frete:** o servidor recalcula tudo (preço, promoção, cupom, frete e total) e nunca confia em valores vindos do navegador.
- **Parcelamento:** as parcelas sem juros aparecem só a partir de um valor mínimo configurável (ex.: parcela mínima de R$ 30).
- **Número do pedido:** sequencial legível para a cliente (ex.: #1047), mais um identificador aleatório nos links.
- **Ordem do cálculo** (minha escolha):
  1. Preço do produto, ou promocional se vigente, ou desconto de categoria (vale o menor; nunca acumulam entre si).
  2. Cupom sobre o subtotal dos produtos.
  3. Desconto do Pix sobre o resultado.
  4. Frete por último (o desconto do Pix não incide no frete).
  - Cupom de frete grátis zera só o frete.
  - Tudo coberto por testes unitários.
- **Frete grátis acima de R$ X:** a loja paga a opção mais barata (PAC ou Mini Envios) para todo o Brasil, sem restrição regional na v1. A cliente pode pagar a diferença para o SEDEX.
- **Pacote:**
  - Peso e dimensões ficam no produto, e a variação herda.
  - O painel oferece embalagens prontas (caixinha P e M) para não digitar medidas.
  - Vários itens vão em um pacote só; a cotação manda os itens e o Melhor Envio calcula.
- **Correios:** pelo contrato do próprio Melhor Envio, sem contrato próprio na v1.
- **Estoque com o Mercado Livre:**
  - O estoque físico é um só e é ajustado à mão nos dois canais.
  - Se vender a mesma última peça nos dois, o painel cancela e reembolsa com um modelo de e-mail pronto.
  - Todo ajuste manual de estoque fica no registro de atividades.
- **Sacola sem reserva:** a sacola não reserva estoque; a reserva acontece só ao criar o pedido, e o checkout avisa se a peça acabou.
- **"Comprar agora":** abre o checkout só com aquela peça, sem mexer na sacola.
- **Margem no painel:** usa taxas de referência editáveis em Configurações. Valores iniciais:
  - Mercado Pago: Pix 0,99% e cartão 4,98% (recebimento na hora), mais a taxa de parcelamento absorvida pela loja.
  - Mercado Livre: tarifa de 13% + custo de envio.
  - Embalagem: R$ 3.
  - Imposto do Simples Nacional: 4% (o contador confirma a alíquota).

## 8.1 Automações (o que acontece sem ninguém mexer)
1. **Pagamento confirmado:** o webhook do Mercado Pago marca o pedido como pago.
2. **Nota fiscal:** o Bling emite a NF-e e o site salva a chave e o DANFE. Se a nota for rejeitada, o pedido fica com alerta vermelho no painel e o motivo, e o resto não trava.
3. **Etiqueta:** com a nota emitida, o site compra a etiqueta no Melhor Envio usando a chave da NF-e.
   - Pode ser ligado e desligado em Configurações. Vem ligado.
   - Se o saldo do Melhor Envio não der, o painel avisa e manda e-mail ao dono.
4. **E-mails para a cliente:**
   - "Pedido recebido" (Pix pendente com QR).
   - "Pagamento aprovado".
   - "Pedido enviado" com rastreio.
   - "Saiu para entrega" e "Entregue", pelo rastreio que o Melhor Envio informa.
5. **Avaliação no Google:** 3 dias depois de "entregue", e-mail curto pedindo avaliação no Perfil da Empresa no Google, com link direto.
   - Sem oferecer nada em troca (regra do Google).
   - Um e-mail por cliente a cada 6 meses.
6. **Pix não pago:** em 30 min o pedido é cancelado e o estoque liberado. Se a cliente tinha deixado o e-mail, vai um lembrete aos 20 min.
7. **Checkout abandonado:** a cliente informou o e-mail e não pagou em 1h → 1 e-mail com link para retomar a sacola, com descadastro em um clique.
8. **Avise-me quando chegar:** quando o estoque de uma peça volta a ser maior que 0, quem pediu o aviso recebe um e-mail.
9. **Promoções com data:** começam e terminam sozinhas.
10. **Aviso de estoque baixo:** e-mail diário ao dono com peças abaixo do mínimo configurado e os pedidos do dia para despachar.
11. **Rotina da mãe:** botão **"Imprimir pedidos do dia"** no painel. Gera um PDF único com, para cada pedido:
    - a etiqueta;
    - o DANFE simplificado;
    - uma lista de separação com foto das peças.

    Ela imprime, embala, cola e leva ao Correio. O pedido vira "enviado" automaticamente quando os Correios registram a postagem.

## 9. Segurança
- **Login do painel:**
  - E-mail + senha forte (mínimo 12 caracteres, verificação contra senhas vazadas), com hash PBKDF2-SHA256 da WebCrypto com muitas iterações ou equivalente disponível no Worker.
  - TOTP obrigatório (app autenticador) com códigos de recuperação.
  - Bloqueio progressivo após 5 tentativas.
  - Turnstile no login.
- **Camada extra:** Cloudflare Access na frente de `/admin`, com código no e-mail a cada 30 dias, e só os e-mails da família liberados (plano grátis, até 50 pessoas).
- **Menos atrito para a mãe:** o TOTP tem a opção "lembrar este aparelho por 30 dias". Na prática ela digita senha e código uma vez por mês por aparelho.
- **Perdeu o celular:** ela entra com um dos 10 códigos de recuperação, ou o outro dono zera o 2FA dela pelo painel.
- **Sessões:** cookie `HttpOnly; Secure; SameSite=Strict`, expiração de 12h por inatividade, encerrar sessões em todos os aparelhos, e checagem de `Origin` em toda ação que altera dados.
- **Perfis:** `dono` (tudo) e `operacao` (pedidos e estoque, sem preços, usuários nem configurações). Na v1 só há usuários `dono`.
- **Registro de atividades:** quem mudou preço, estoque ou cupom e quando.
- **Entradas:**
  - Validação com esquema (zod) em todo endpoint e consultas parametrizadas.
  - Tamanho e tipo de arquivo de foto verificados no servidor.
  - Limite de requisições no checkout, no cálculo de frete, no login e na newsletter.
- **Cabeçalhos:** CSP restrita (com as origens do Mercado Pago e do Turnstile), HSTS, `X-Content-Type-Options`, `Referrer-Policy`, `frame-ancestors 'none'`.
- **Webhooks:** assinatura do Mercado Pago verificada e idempotência (o mesmo aviso processado duas vezes não duplica nada).
- **Dados de clientes:**
  - Só o necessário para entregar e emitir nota: nome, CPF, e-mail, celular e endereço.
  - O link de acompanhamento mostra só aquele pedido.
- **Rotina:** `npm audit` no CI e backups do D1 (Time Travel do D1 + exportação semanal para o R2).

## 10. Performance
- **Cache:** catálogo e páginas de produto com cache no edge, renovado quando o painel salva (revalidação por tag). Checkout e sacola são dinâmicos.
- **Imagens:** sempre com `width` e `height`, `fetchpriority="high"` só na foto principal e `lazy` no resto.
- **Fontes:** 2 famílias hospedadas no próprio site, só com os pesos usados.
- **JavaScript:** a cliente baixa o mínimo, e o painel tem pacote separado.
- **Meta:** LCP < 2,5s em 4G e CLS ≈ 0.

## 11. Fases de entrega
1. **Base + vitrine + produtos no painel:**
   - Projeto e deploy no workers.dev trancado.
   - Login seguro.
   - Cadastro de produtos com fotos.
   - Início, categoria, produto, busca e sacola.
   - **Objetivo:** a mãe cadastra as ~50 peças enquanto o resto é construído.
2. **Compra:**
   - Frete Melhor Envio.
   - Checkout.
   - Mercado Pago: Pix e cartão em modo teste.
   - Pedidos no painel.
   - E-mails.
3. **Pós-venda e automações:**
   - NF-e pelo Bling.
   - Etiqueta automática e PDF "Imprimir pedidos do dia".
   - Rastreio, reembolso, cupons, promoções e vitrine editável.
   - Página Inteligência.
   - Todos os e-mails automáticos da §8.1.
4. **Lançamento:**
   - Domínio, registrado no CNPJ logo que ele sair. Hoje está **livre** no registro.br.
   - Perfil da Empresa no Google.
   - Páginas legais.
   - Compras reais de teste (Pix e cartão de valor baixo, com estorno).
   - Lighthouse e revisão de segurança.
   - Chaves de produção.
5. **Depois:**
   - Estoque único site + Mercado Livre via Bling.
   - Avaliações de produto no site.
   - Brinde por valor.
   - Modo escuro.

## 12. Decididos pelo dono
- Cloudflare, loja própria, sem retirada ou motoboy.
- Lançar só com a compra 100% pronta.
- Painel feito para o computador e funcionando no celular.
- Preço de 3 a 4 vezes o custo.
- Transições suaves são prioridade.
- GitHub pessoal do Arthur.
- Empresa **ME** (Simples Nacional), então a NF-e é obrigatória e **automática**.
- Pedido de avaliação no Google por e-mail.
- Controle do que a cliente vê, busca e não compra (página Inteligência).
- O máximo de automação.
- Fotos do fornecedor autorizadas no site.
- Brinde e modo escuro na v2.

## 13. Escolhas minhas (o dono pode mudar)
- Boleto fora da v1.
- Cloudflare Access na frente do painel.
- Parcela mínima configurável.
- Web Analytics sem cookies.
- Botão "Comprar agora".
- Prova social só real.
- URLs `/p/` e `/c/`.
- Cupom de primeira compra pela newsletter.

Também minhas, a partir da revisão do documento:
- Ordem do cálculo de preço.
- Regra do frete grátis.
- Embalagens prontas.
- Estoque único com o ML e o que fazer se vender a mesma peça nos dois.
- Sacola sem reserva.
- "Lembrar aparelho" no 2FA.
- Regras do cupom da newsletter.
- Sem importação por planilha na v1: o upload de fotos em lote já cobre as 50 peças.
- Até o CNPJ sair, o desenvolvimento usa credenciais de teste do Mercado Pago e do Melhor Envio. As contas de produção são abertas no CNPJ.

## 14. Para o construtor decidir
- ORM e organização de pastas.
- Biblioteca de validação.
- Biblioteca de transições: Motion + View Transitions do React/Next, conferindo a documentação atual.
- Estrutura das tabelas.
- Detalhes de UI que o DESIGN.md não cobre.
- Testes: unitários para preço, cupom, frete e estoque, e2e no fluxo de compra.
