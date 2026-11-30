# Lumeliz Semijoias — loja própria

Loja de semijoias da mãe do Arthur, em São Leopoldo (RS), empresa ME (Simples Nacional).
- **Contatos:** Instagram @lumelizsemijoias, WhatsApp 5551995414246.
- **Canais:** Mercado Livre começa já; o site é o canal principal no médio prazo.

## Leia antes de mexer
- Projeto completo: `docs/superpowers/specs/2026-11-27-loja-lumeliz-design.md`.
- Visual (tokens, movimento, componentes): `DESIGN.md`.
- Pesquisa de referências: `docs/pesquisa-referencias.md`.
- Plano atual: `docs/superpowers/plans/2026-11-27-fase-1-base-vitrine-produtos.md`.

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
- **Entrega:** tudo por Correios, sem retirada ou motoboy. Lançar só com a compra 100% funcionando; até lá, `workers.dev` trancado por Cloudflare Access.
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
- `npm test` · `npm run e2e` · `npm run typecheck` · `npm run lint` · `npm run cf-typegen`

## Andamento (30/11/2026, ramo `fase-1`, ainda não enviado ao GitHub)
- **Feito:** Tarefas 1 a 5.
- **No ar:** https://lumeliz.lumelizsemijoias.workers.dev (página "em construção", `noindex`). D1 e R2 (`lumeliz-fotos`, `lumeliz-cache`) criados na conta da Lumeliz. Plano grátis por enquanto.
- **Atenção:** o endereço ainda é aberto. O Cloudflare Access (Tarefa 12) precisa estar ligado antes de o painel ir ao ar.
- Deploy sem terminal interativo: `CI=1 npm run deploy`.
- **Próximo:** Tarefa 6 em diante.

### Decisões tomadas durante a construção
- Sem `cacheComponents` do Next 16: o cache usa tags (`revalidateTag`) via OpenNext.
- `Taxas` (margem) inclui `descontoPixPct`; o seed de `taxas` não tem, então juntar com a config `descontoPixPct`.
- `verificarTotp` e `gerarCodigosRecuperacao` são assíncronas (WebCrypto).
- PBKDF2 com 100 mil iterações, o máximo do Workers. Medir o tempo de CPU no Worker na Tarefa 6; exige o plano pago.
- Sessão: 12h parada ou 30 dias no total.
- Página de tokens em `/dev/tokens` (pasta com `_` é privada no Next). e2e local usa o Edge.
- Next 16 chama o middleware de `proxy`; conferir o suporte do OpenNext antes da Tarefa 6.
- Pendente de revisão: TOTP aceita o mesmo código de novo dentro da janela; decidir na Tarefa 6.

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
