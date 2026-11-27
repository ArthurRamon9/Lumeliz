# Fase 1 — Base, vitrine e produtos no painel: plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Objetivo:** Colocar no ar, em endereço `workers.dev` trancado, a loja com Início, categoria, busca, produto e sacola, e um painel com login seguro (senha + TOTP) onde a família cadastra as ~50 peças com fotos.

**Arquitetura:**
- Next.js (App Router) em Cloudflare Workers via OpenNext.
- D1 com Drizzle para dados e R2 para fotos.
- Páginas da loja em cache com tags, revalidadas quando o painel salva.
- Regras de preço e segurança em funções puras testadas, separadas da interface.

**Stack:** Next.js 15+ · TypeScript estrito · Tailwind v4 · shadcn/ui (painel) · Lucide · Motion · Drizzle ORM (D1) · zod · Vitest · Playwright · Wrangler.

**Spec:** `docs/superpowers/specs/2026-11-27-loja-lumeliz-design.md` + `DESIGN.md` (ler os dois antes de qualquer tarefa).

## Restrições globais
- Textos da interface em **português do Brasil**. Nomes de código em português quando forem do domínio (`produto`, `variacao`, `precoVigente`) e em inglês quando forem padrões técnicos.
- **Dinheiro sempre em centavos** (`number` inteiro). Formatação só na borda, com `Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })`.
- **Datas:**
  - Gravadas em UTC (ISO).
  - Regras de vigência avaliadas no fuso `America/Sao_Paulo`.
- **Segredos:**
  - Ficam só em `.dev.vars` (fora do git) e nos segredos do Worker (`wrangler secret put`). Nenhum segredo no código.
  - Criar `.dev.vars.example` com os nomes das variáveis.
- **Visual:**
  - Cores, fontes, espaços e durações só pelos tokens do DESIGN.md, nunca com valores soltos nos componentes.
  - Respeitar `prefers-reduced-motion`.
- **Ambiente:** Workers com `nodejs_compat` e `compatibility_date` atual. Conferir com Context7 a documentação atual de OpenNext, Drizzle D1, Next.js View Transitions e Motion antes de cada tarefa que os usa.
- **Validação:** todo dado que chega ao servidor passa por um esquema zod. Toda consulta usa o Drizzle, nunca SQL concatenado.
- **Acessibilidade:** áreas de toque ≥ 44px, foco visível, `alt` em toda imagem e `label` em todo campo.
- **Commits:** um por tarefa no mínimo, mensagens em português, terminando com a linha de coautoria.

## Foco de revisão
1. **Produto inativo ou esgotado:**
   - Produto inativo acessado pela URL → 404.
   - Produto com todas as variações em 0 → página abre com "Esgotado", botão de compra desabilitado e card com selo "Esgotado" sem o "+".
2. **Promoção fora da data:**
   - Promoção já vencida ou ainda não iniciada → preço normal, sem preço riscado.
   - A virada acontece à meia-noite de São Paulo, não de UTC.
3. **Foto gigante do celular** (HEIC ou 15 MB do iPhone):
   - O navegador converte para WebP de no máximo 1600px antes de enviar.
   - Se não conseguir, mostra mensagem clara.
   - O servidor recusa acima de 8 MB ou tipo fora de JPEG/PNG/WebP com mensagem em português.
4. **Dois donos editando a mesma peça:** o salvamento com `atualizadoEm` diferente do carregado é recusado com "Esta peça foi alterada por outra pessoa. Recarregue para ver a versão atual."
5. **Ataque de senha:** tentativas contra a mesma conta vindas de IPs diferentes também bloqueiam, porque o bloqueio é **por conta**, além do limite por IP.

---

## Estrutura de arquivos

```
src/
  app/
    (loja)/layout.tsx              cabeçalho, faixa, rodapé, menu inferior, WhatsApp, sacola
    (loja)/page.tsx                Início
    (loja)/c/[slug]/page.tsx       Categoria
    (loja)/busca/page.tsx          Busca
    (loja)/p/[slug]/page.tsx       Produto
    admin/login/page.tsx           Login (senha → TOTP)
    admin/(painel)/layout.tsx      Moldura do painel (exige sessão)
    admin/(painel)/page.tsx        Visão geral (placeholder com contagem de produtos)
    admin/(painel)/produtos/page.tsx
    admin/(painel)/produtos/[id]/page.tsx   (id = "novo" para criar)
    admin/(painel)/conta/page.tsx  Ativar 2FA, códigos de recuperação, sair de todos
    img/[...chave]/route.ts        Entrega de fotos do R2 redimensionadas
  db/schema.ts · db/client.ts · db/migrations/ (gerado pelo drizzle-kit)
  dominio/preco.ts · dominio/slug.ts · dominio/margem.ts · dominio/produto-esquema.ts
  seguranca/senha.ts · totp.ts · sessao.ts · bloqueio.ts · origem.ts · turnstile.ts · cabecalhos.ts
  servidor/catalogo.ts             leituras da loja (com cache por tag)
  servidor/produtos-admin.ts       leituras e escritas do painel
  servidor/fotos.ts                upload e remoção no R2
  servidor/atividades.ts           registro de atividades
  sacola/sacola.ts                 estado da sacola (localStorage)
  componentes/loja/*  ·  componentes/admin/*  ·  componentes/ui/* (shadcn)
  estilos/tokens.css               tokens do DESIGN.md
  middleware.ts
scripts/criar-admin.ts
tests/unit/*.test.ts · tests/e2e/*.spec.ts
```

---

### Tarefa 1: Projeto, deploy e CI

**Arquivos:** criar o projeto na raiz de `C:\dev\lumeliz` (que já tem `docs/`, `DESIGN.md` e `.gitignore`), mais `wrangler.jsonc`, `open-next.config.ts`, `vitest.config.ts`, `playwright.config.ts`, `.dev.vars.example` e `.github/workflows/ci.yml`.

**Interfaces:**
- **Produz os scripts npm:**
  - `dev`: next dev
  - `preview`: build OpenNext + wrangler dev
  - `deploy`
  - `test`: vitest run
  - `e2e`: playwright
  - `typecheck`
  - `lint`
  - `db:gerar`: drizzle-kit generate
  - `db:migrar:local` e `db:migrar:remoto`
- **Produz no `wrangler.jsonc`:**
  - Worker `lumeliz`.
  - Bindings: `DB` (D1 `lumeliz`), `FOTOS` (R2 `lumeliz-fotos`), `NEXT_INC_CACHE_R2_BUCKET` (R2 `lumeliz-cache`), `IMAGES`, `ASSETS` e `WORKER_SELF_REFERENCE`.

- [ ] **Passo 1:** Criar o app com `create-next-app` (TypeScript, Tailwind, ESLint, App Router, `src/`, alias `@/*`) e adicionar `@opennextjs/cloudflare` e `wrangler` conforme o guia atual do OpenNext. Configurar o cache incremental em R2 e o cache de tags em D1, que é o que faz `revalidateTag` funcionar.
- [ ] **Passo 2:** Teste `tests/unit/smoke.test.ts`: `expect(1 + 1).toBe(2)` só para provar o Vitest. Rodar `npm test`, que deve passar.
- [ ] **Passo 3:** Criar no Cloudflare (conta Lumeliz) o D1 `lumeliz` e os buckets R2 `lumeliz-fotos` e `lumeliz-cache` com `wrangler`. Antes, o Arthur faz `wrangler login` na conta da Lumeliz.
- [ ] **Passo 4:** `npm run deploy` deve gerar a URL `https://lumeliz.<conta>.workers.dev` com a página padrão.
- [ ] **Passo 5:** No CI do GitHub Actions, em push e pull request, rodar `npm ci`, `lint`, `typecheck`, `test` e `npm audit --audit-level=high`.
- [ ] **Passo 6:** Commit `chore: projeto Next.js na Cloudflare com CI`.

### Tarefa 2: Tokens visuais, fontes e movimento

**Arquivos:** `src/estilos/tokens.css`, `src/app/globals.css`, `src/app/layout.tsx`, `src/componentes/ui/botao.tsx`, `tests/e2e/tokens.spec.ts`.

**Interfaces:**
- **Variáveis CSS:**
  - Cores: `--papel`, `--creme`, `--creme-2`, `--linha`, `--cafe`, `--cafe-2`, `--marrom`, `--ouro`, `--ouro-texto`, `--pix`, `--alerta`, `--erro`.
  - Movimento: `--dur-toque: 120ms`, `--dur-base: 200ms`, `--dur-painel: 320ms`, `--ease-saida: cubic-bezier(.2,.7,.2,1)`, `--ease-entrada: cubic-bezier(.4,0,1,1)`.
  - Todas expostas no `@theme` do Tailwind, para existirem classes como `bg-papel` e `text-cafe`.
- **Fontes:** Cormorant Garamond (500, 600) e Jost (400, 500), servidas pelo próprio site (`next/font` baixa no build) com `display: swap`. Variáveis `--fonte-titulo` e `--fonte-texto`.
- **Componente:** `<Botao variante="primario"|"secundario"|"discreto"|"whatsapp" tamanho="m"|"g" carregando?: boolean textoCarregando?: string>`, com os estados descritos no DESIGN.md: escala .97 no toque, foco com anel `cafe` e largura fixa enquanto carrega.

- [ ] **Passo 1:** Teste e2e `tokens.spec.ts` numa página de teste `/_dev/tokens` (só fora de produção):
  - `getComputedStyle(body).backgroundColor === 'rgb(252, 248, 242)'`;
  - a família do `h1` contém "Cormorant";
  - com `reducedMotion: 'reduce'`, a duração da transição do botão é ≤ 0,12s.
- [ ] **Passo 2:** Rodar; deve falhar.
- [ ] **Passo 3:** Implementar os tokens, as fontes, `font-variant-numeric: lining-nums`, negrito no máximo 500 e o `<Botao>`.
- [ ] **Passo 4:** Rodar; deve passar. Commit `feat: tokens do DESIGN.md, fontes e botão`.

### Tarefa 3: Banco de dados

**Arquivos:** `src/db/schema.ts`, `src/db/client.ts`, `drizzle.config.ts`, `src/db/migrations/*`, `tests/unit/schema.test.ts`.

**Interfaces (tabelas Drizzle; ids em texto `crypto.randomUUID()`, datas em texto ISO):**
- `categorias`: `id, slug (único), nome, ordem, fotoChave?`. Seed com Brincos, Colares, Anéis e Pulseiras.
- `produtos`:
  - Identificação: `id, slug (único), nome, categoriaId, descricao, materialBanho, medidas, garantia`.
  - Preço: `custoCentavos, precoCentavos, promoCentavos?, promoInicio?, promoFim?`.
  - Vitrine: `destaque (bool), novo (bool), ativo (bool), ordemDestaque?`.
  - Envio e SEO: `pesoGramas, embalagem ('P'|'M'), codigoFornecedor?, seoTitulo?, seoDescricao?`.
  - Controle: `criadoEm, atualizadoEm`.
- `variacoes`: `id, produtoId, nome, sku (único), estoque (int ≥ 0), ordem`. Todo produto tem ao menos 1 variação; a variação "Único" é criada quando não há escolha.
- `fotos`: `id, produtoId, chave (R2), largura, altura, alt, ordem`.
- `config`: `chave (pk), valor (JSON)`. Seed:
  - `descontoPixPct: 5`
  - `maxParcelasSemJuros: 3`
  - `parcelaMinimaCentavos: 3000`
  - `freteGratisAcimaCentavos: 29900`
  - `whatsapp: "5551995414246"`
  - `taxas: { mpPixPct: 0.99, mpCartaoPct: 4.98, mlPct: 13, mlEnvioCentavos: 650, embalagemCentavos: 300, impostoPct: 4 }`
- `admin_usuarios`: `id, email (único), nome, senhaHash, totpSegredo?, totpAtivo (bool), codigosRecuperacao (JSON de hashes), perfil ('dono'|'operacao'), tentativasFalhas, bloqueadoAte?, criadoEm`.
- `sessoes`: `id, usuarioId, tokenHash (único), criadaEm, ultimoUsoEm, expiraEm, ip?, agente?, segundoFatorOk (bool)`.
- `aparelhos_confiaveis`: `id, usuarioId, tokenHash, expiraEm`.
- `limites`: `chave (pk), contagem, janelaInicio`. Usada no limite por IP.
- `atividades`: `id, usuarioId, acao, alvo, detalhes (JSON), criadoEm`.
- `getDb()` e `getDbAsync()` em `client.ts`, no padrão do OpenNext.

- [ ] **Passo 1:** Teste `schema.test.ts` com D1 local do Miniflare (via `@cloudflare/vitest-pool-workers` ou `getPlatformProxy`):
  - inserir produto com variação e ler de volta;
  - um slug duplicado deve dar erro.
- [ ] **Passo 2:** Rodar; deve falhar.
- [ ] **Passo 3:** Escrever o schema, gerar a migração e criar a migração de seed (categorias + config).
- [ ] **Passo 4:** Rodar; deve passar. `npm run db:migrar:local` sem erro. Commit `feat: esquema do banco e seed`.

### Tarefa 4: Regras de preço, slug e margem (funções puras)

**Arquivos:** `src/dominio/preco.ts`, `src/dominio/slug.ts`, `src/dominio/margem.ts`, `tests/unit/preco.test.ts`, `slug.test.ts`, `margem.test.ts`.

**Interfaces:**
- `precoVigente(p: { precoCentavos: number; promoCentavos?: number|null; promoInicio?: string|null; promoFim?: string|null }, agora: Date): { centavos: number; antigoCentavos: number|null; descontoPct: number|null }`
- `precoPix(centavos: number, descontoPixPct: number): number`: arredonda para o centavo mais próximo.
- `parcelas(totalCentavos: number, maxSemJuros: number, parcelaMinimaCentavos: number): { vezes: number; valorCentavos: number }`: o maior `n ≤ max` com parcela ≥ mínimo; se nenhum couber, `n = 1`.
- `slugify(texto: string): string`: minúsculas, sem acento, hífens, sem hífen duplo ou nas pontas.
- `slugUnico(base: string, existe: (s: string) => Promise<boolean>): Promise<string>`: acrescenta `-2`, `-3` e assim por diante.
- `margem(precoCentavos: number, custoCentavos: number, taxas: Taxas, canal: 'site-pix'|'site-cartao'|'ml'): { lucroCentavos: number; margemPct: number }`. As fórmulas são as da spec §8:
  - site-pix: preço com Pix − taxa Pix − imposto − embalagem − custo;
  - site-cartao: preço − taxa cartão − imposto − embalagem − custo;
  - ml: preço − tarifa ML − envio ML − imposto − embalagem − custo.

- [ ] **Passo 1:** Testes:
  - **Preço vigente:**
    - `precoVigente({precoCentavos: 8990, promoCentavos: 7490}, agora)` → `{centavos: 7490, antigoCentavos: 8990, descontoPct: 17}`.
    - Com `promoFim: '2026-11-30T02:59:59Z'` e `agora = 2026-11-30T03:00:00Z` (meia-noite em SP) → `{centavos: 8990, antigoCentavos: null, descontoPct: null}`.
    - Promoção com `promoInicio` no futuro → preço normal.
    - `promoCentavos ≥ precoCentavos` → ignorada.
  - **Pix:** `precoPix(6999, 5)` → `6649`.
  - **Parcelas:**
    - `parcelas(10990, 3, 3000)` → `{vezes: 3, valorCentavos: 3663}`.
    - `parcelas(6999, 3, 3000)` → `{vezes: 2, valorCentavos: 3500}`.
    - `parcelas(2500, 3, 3000)` → `{vezes: 1, valorCentavos: 2500}`.
  - **Slug:**
    - `slugify('Anel Coração  Ródio!')` → `'anel-coracao-rodio'`.
    - `slugUnico('argola', s => Promise.resolve(['argola','argola-2'].includes(s)))` → `'argola-3'`.
  - **Margem:** com as taxas do seed, cada taxa é arredondada ao centavo antes de subtrair.
    - `margem(6999, 1000, taxas, 'ml')` → `{ lucroCentavos: 3859, margemPct: 55.1 }`. A conta: 6999 − 910 (13%) − 650 − 280 (4% de imposto) − 300 − 1000. A `margemPct` tem 1 casa decimal.
    - `margem(6999, 1000, taxas, 'site-pix')` → `lucroCentavos: 5017`. A conta: 6649 (preço no Pix) − 66 (0,99%) − 266 (4%) − 300 − 1000.
- [ ] **Passo 2:** Rodar; deve falhar.
- [ ] **Passo 3:** Implementar. As datas são comparadas como instantes UTC; a "meia-noite de SP" vem do painel, que converte a data escolhida para UTC (Tarefa 8).
- [ ] **Passo 4:** Rodar; deve passar. Commit `feat: regras de preço, parcelas, slug e margem`.

### Tarefa 5: Núcleo de segurança

**Arquivos:** `src/seguranca/senha.ts`, `totp.ts`, `sessao.ts`, `bloqueio.ts`, `origem.ts`, `turnstile.ts`, e os testes correspondentes em `tests/unit/`.

**Interfaces:**
- **Senha** (`senha.ts`):
  - `hashSenha(senha: string): Promise<string>`: PBKDF2-SHA256 da WebCrypto, 16 bytes de sal aleatório, formato `pbkdf2$<iteracoes>$<salB64>$<hashB64>`. Medir o custo de CPU no Worker e usar o maior número de iterações que fique abaixo de ~150ms (mínimo 100 000).
  - `verificarSenha(senha: string, armazenado: string): Promise<boolean>`: comparação em tempo constante.
  - `senhaAceitavel(senha: string): Promise<{ ok: boolean; motivo?: string }>`: mínimo de 12 caracteres e consulta k-anônima ao Pwned Passwords (só os 5 primeiros caracteres do SHA-1 saem do servidor). Se a consulta falhar, aceita só pelo tamanho.
- **TOTP** (`totp.ts`):
  - `gerarSegredoTotp(): string` em base32 com 20 bytes.
  - `urlOtpauth(segredo: string, email: string): string` com emissor "Lumeliz".
  - `verificarTotp(segredo: string, codigo: string, agora: Date): boolean`: SHA1, 6 dígitos, 30s, janela ±1.
  - `gerarCodigosRecuperacao(): { codigos: string[]; hashes: string[] }`: 10 códigos `xxxx-xxxx`, guardados como hash SHA-256.
- **Sessão** (`sessao.ts`):
  - `criarSessao(db, usuarioId: string, meta: { ip?: string; agente?: string }): Promise<{ token: string; expiraEm: Date }>`: token de 32 bytes aleatórios; no banco fica só o SHA-256 dele.
  - `lerSessao(db, token: string): Promise<{ usuario: AdminUsuario; sessaoId: string; segundoFatorOk: boolean } | null>`: renova `ultimoUsoEm`, expira com 12h sem uso.
  - `marcarSegundoFator(db, sessaoId: string): Promise<void>`.
  - `encerrarSessao(db, token: string)` e `encerrarTodas(db, usuarioId: string)`.
  - `COOKIE_SESSAO = '__Host-lumeliz_sessao'` com as opções `{ httpOnly: true, secure: true, sameSite: 'strict', path: '/' }`.
- **Bloqueio** (`bloqueio.ts`):
  - `registrarFalha(db, usuarioId: string, agora: Date): Promise<{ bloqueadoAte: Date | null }>`: a partir da 5ª falha, bloqueia por 15 min × 2^(falhas−5), com máximo de 24h.
  - `zerarFalhas(db, usuarioId: string)`.
  - `limitePorIp(db, chave: string, max: number, janelaSeg: number, agora: Date): Promise<boolean>`.
- **Origem** (`origem.ts`): `origemValida(req: Request, hostEsperado: string): boolean`.
- **Turnstile** (`turnstile.ts`): `verificarTurnstile(token: string, ip: string | undefined, segredo: string): Promise<boolean>`.

- [ ] **Passo 1:** Testes:
  - **Senha:** `verificarSenha('senha-certa-123', await hashSenha('senha-certa-123'))` → `true`; com senha errada → `false`; dois hashes da mesma senha são diferentes.
  - **TOTP:** vetores do RFC 6238 em SHA1, com segredo ASCII `12345678901234567890` em base32 `GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ`:
    - no instante 59s, o código (6 dígitos) é `287082`;
    - no instante 1111111109s, é `081804`;
    - o código do passo anterior é aceito, e o de 2 passos atrás é recusado.
  - **Bloqueio:**
    - 4 falhas → `bloqueadoAte null`;
    - a 5ª → +15 min;
    - a 6ª → +30 min;
    - a 15ª → +24h (teto).
  - **Origem:** `Origin: https://evil.com` → `false`; sem `Origin` em POST → `false`.
  - **Sessão:** criar → ler → ok; ler com 12h01 sem uso → `null`; após `encerrarTodas` → `null`.
- [ ] **Passo 2:** Rodar; deve falhar.
- [ ] **Passo 3:** Implementar usando só a WebCrypto (`crypto.subtle`), sem dependência nativa.
- [ ] **Passo 4:** Rodar; deve passar. Commit `feat: núcleo de segurança (senha, TOTP, sessão, bloqueio)`.

### Tarefa 6: Login do painel, primeiro acesso e cabeçalhos de segurança

**Arquivos:** `src/app/admin/login/page.tsx` (+ ações), `src/app/admin/(painel)/layout.tsx`, `src/app/admin/(painel)/conta/page.tsx`, `src/middleware.ts`, `src/seguranca/cabecalhos.ts`, `scripts/criar-admin.ts`, `tests/e2e/login.spec.ts`, `tests/unit/cabecalhos.test.ts`.

**Interfaces:**
- **Consome:** tudo da Tarefa 5.
- **Produz:**
  - `exigirAdmin(perfil?: 'dono'|'operacao'): Promise<AdminUsuario>`, para usar em toda página e ação do painel. Ela redireciona para `/admin/login` quando não há sessão ou quando falta o 2FA.
  - `registrarAtividade(db, usuarioId, acao: string, alvo: string, detalhes?: object)`.
- **Fluxo de login:**
  1. E-mail e senha, com Turnstile e limite por IP de 10 tentativas por 15 min.
  2. Se `totpAtivo`:
     - pede o código (ou um código de recuperação), com opção "Lembrar este aparelho por 30 dias", que grava `aparelhos_confiaveis` e um cookie `__Host-lumeliz_aparelho`;
     - se o aparelho já é confiável, pula o código.
  3. Se `!totpAtivo` (primeiro acesso), obriga a ativar:
     - mostra o QR, gerado no servidor como SVG (ex.: biblioteca `qrcode`);
     - confirma com um código;
     - mostra os 10 códigos de recuperação uma única vez.
- **Mensagens de erro:** sempre genéricas ("E-mail ou senha incorretos"). O bloqueio é informado sem revelar se o e-mail existe.
- **Middleware:** em toda resposta, aplica `cabecalhosSeguranca(nonce: string): Record<string,string>`:
  - `Content-Security-Policy`:
    - `default-src 'self'`;
    - `script-src` com nonce + `https://challenges.cloudflare.com`;
    - `img-src 'self' data: blob:`;
    - `frame-src https://challenges.cloudflare.com`;
    - `frame-ancestors 'none'`;
    - `base-uri 'self'`;
    - `form-action 'self'`.
  - `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload`.
  - `X-Content-Type-Options: nosniff`.
  - `Referrer-Policy: strict-origin-when-cross-origin`.
  - `Permissions-Policy: camera=(self), geolocation=()`.
  - Toda requisição não-GET para `/admin` passa por `origemValida`.
- **`scripts/criar-admin.ts`:**
  - Pede no terminal e-mail, nome e senha, sem mostrar a senha e sem passar a senha como argumento.
  - Valida com `senhaAceitavel` e gera o hash.
  - Executa o INSERT via `wrangler d1 execute --command` com `--local` ou `--remote`.
  - Nenhuma senha fica em arquivo.

- [ ] **Passo 1:** Testes:
  - **`cabecalhos.test.ts`:** o objeto contém as 5 chaves acima e a CSP contém `frame-ancestors 'none'`.
  - **`login.spec.ts`** (contra `npm run preview` com admin de teste criado pelo script em `--local`):
    - senha errada → "E-mail ou senha incorretos";
    - certa → tela de ativar 2FA;
    - código gerado no teste com `verificarTotp`/segredo lido do banco local → painel;
    - `/admin/produtos` sem cookie → redireciona para o login;
    - POST com `Origin` falso → 403;
    - 5 senhas erradas → mensagem de bloqueio.
- [ ] **Passo 2:** Rodar; deve falhar.
- [ ] **Passo 3:** Implementar as páginas com o visual do DESIGN.md (moldura do painel: barra lateral `cafe` no desktop e gaveta no celular), as ações de servidor e o middleware.
- [ ] **Passo 4:** Rodar; deve passar. A página Conta permite gerar novos códigos de recuperação, "Sair de todos os aparelhos" e trocar a senha. Commit `feat: login do painel com 2FA e cabeçalhos de segurança`.

### Tarefa 7: Fotos (R2) e entrega otimizada

**Arquivos:** `src/servidor/fotos.ts`, `src/app/img/[...chave]/route.ts`, `src/componentes/admin/enviar-fotos.tsx`, `src/componentes/foto.tsx`, `tests/unit/fotos.test.ts`.

**Interfaces:**
- `validarFoto(arquivo: { type: string; size: number }): { ok: true } | { ok: false; erro: string }`: aceita `image/jpeg`, `image/png` e `image/webp`, até 8 MB. Erros:
  - "Formato não suportado. Envie JPG, PNG ou WebP.";
  - "A foto passa de 8 MB.".
- `salvarFoto(env, produtoId: string, arquivo: File, meta: { largura: number; altura: number; alt: string }): Promise<Foto>`: grava em `produtos/<produtoId>/<uuid>.webp`.
- `removerFoto(env, fotoId: string): Promise<void>`.
- **Rota `GET /img/<chave>?w=<largura>`:**
  - `w` só pode ser 320, 480, 640, 960, 1280 ou 1600; qualquer outro valor vira 640.
  - Lê do R2 e transforma pelo binding `IMAGES` para AVIF ou WebP conforme o `Accept`.
  - `Cache-Control: public, max-age=31536000, immutable`.
- **`<Foto chave alt largura altura prioridade? tamanhos>`:** gera `srcset` com as larguras acima, `width`/`height`, `loading="lazy"` (ou `fetchpriority="high"` com `prioridade`), fundo `creme` reservado e fade-in de `--dur-base` ao carregar.
- **`<EnviarFotos produtoId>`:**
  - Aceita vários arquivos e câmera (`accept="image/*" capture="environment"` no celular).
  - Reduz no navegador para no máximo 1600px em WebP qualidade 0,85 (canvas, via `createImageBitmap`).
  - Se a conversão falhar, mostra "Não consegui ler esta foto. Tente tirar um print ou exportar como JPG."
  - Mostra o progresso por foto.
  - Arrastar para ordenar (teclado: setas), e a ordem é salva.
  - O campo `alt` vem preenchido com o nome do produto.

- [ ] **Passo 1:** Testes:
  - `validarFoto({type:'image/heic', size: 1000})` → erro de formato;
  - `validarFoto({type:'image/jpeg', size: 9*1024*1024})` → erro de 8 MB;
  - `validarFoto({type:'image/webp', size: 500000})` → `ok`;
  - a rota com `w=777` responde a largura 640 (testar a função `larguraPermitida(w)` exportada).
- [ ] **Passo 2:** Rodar; deve falhar.
- [ ] **Passo 3:** Implementar. O upload passa por ação de servidor com `exigirAdmin()` + `validarFoto` no servidor, além da checagem no navegador.
- [ ] **Passo 4:** Rodar; deve passar. Commit `feat: upload de fotos para o R2 e entrega otimizada`.

### Tarefa 8: Produtos no painel

**Arquivos:** `src/dominio/produto-esquema.ts`, `src/servidor/produtos-admin.ts`, `src/servidor/atividades.ts`, `src/app/admin/(painel)/produtos/page.tsx`, `src/app/admin/(painel)/produtos/[id]/page.tsx`, `src/componentes/admin/*`, `tests/unit/produto-esquema.test.ts`, `tests/e2e/produtos.spec.ts`.

**Interfaces:**
- **`produtoEsquema`** (zod): os campos da tabela `produtos` mais `variacoes: {id?, nome, sku, estoque}[]` (mínimo 1) e `atualizadoEmCarregado?: string`.
  - Preços são digitados em reais no formulário ("74,90") e convertidos para centavos por `reaisParaCentavos(texto: string): number | null`.
  - `promoCentavos < precoCentavos`.
  - `promoFim > promoInicio`.
  - As datas de promoção vêm como dia (AAAA-MM-DD) e viram UTC por `inicioDoDiaSP(dia)`/`fimDoDiaSP(dia)`.
- **Funções do servidor:**
  - `listarProdutosAdmin(db, filtro: { busca?: string; categoriaId?: string; status?: 'ativos'|'inativos'|'esgotados' }): Promise<ProdutoLinha[]>`.
  - `salvarProduto(db, dados: ProdutoEntrada, usuarioId: string): Promise<{ ok: true; id: string } | { ok: false; erro: string; campos?: Record<string,string> }>`:
    - gera o slug com `slugUnico`;
    - recusa se `atualizadoEm` mudou (mensagem do Foco de revisão 4);
    - registra a atividade, com preço e estoque antes e depois;
    - chama `revalidateTag('catalogo')` e `revalidateTag('produto:<slug>')`.
  - `alternarCampo(db, id: string, campo: 'ativo'|'destaque', valor: boolean, usuarioId: string)`.
  - `acaoEmLote(db, ids: string[], acao: 'ativar'|'desativar'|{ descontoPct: number }, usuarioId: string)`. O desconto em lote grava `promoCentavos = round(preco × (1 − pct/100))`, sem datas.
- **Tela de lista:**
  - Desktop: tabela com foto, nome, categoria, preço vigente, estoque total, ativo (switch), destaque (estrela) e "editar"; busca e filtros no topo; seleção para ações em lote.
  - Celular: cartões com foto, nome, preço e estoque, e toque abre a edição.
- **Tela de edição:**
  - Blocos: Fotos, Informações, Preço e promoção, Variações e estoque, Envio (embalagem P/M, peso) e SEO (recolhido).
  - Ao lado do preço, quadro "Quanto sobra" com `margem()` para site-pix, site-cartao e ml, que atualiza enquanto digita.
  - Botão "Salvar" fixo no rodapé no celular, com estado carregando e mensagem de sucesso que some em 3s.
  - Ao sair com alterações não salvas, pede confirmação.

- [ ] **Passo 1:** Testes:
  - **Unitários:**
    - `reaisParaCentavos('74,90')` → 7490;
    - `'1.299,00'` → 129900;
    - `'abc'` → null;
    - esquema recusa `promoCentavos ≥ precoCentavos` com mensagem "A promoção precisa ser menor que o preço.";
    - esquema recusa produto sem variação.
  - **e2e:**
    - logado, criar "Anel Coração" com preço 79,90, custo 20,00, variação "Aro 16" com estoque 3 e 1 foto (fixture `tests/fixtures/anel.jpg`);
    - a peça aparece na lista;
    - `/p/anel-coracao` mostra "R$ 79,90" após salvar, sem esperar cache;
    - editar em duas abas e salvar nas duas → a segunda mostra o aviso de conflito.
- [ ] **Passo 2:** Rodar; deve falhar.
- [ ] **Passo 3:** Implementar com componentes shadcn/ui no tema Lumeliz.
- [ ] **Passo 4:** Rodar; deve passar. Commit `feat: cadastro de produtos no painel`.

### Tarefa 9: Moldura da loja e transições

**Arquivos:** `src/app/(loja)/layout.tsx`, `src/componentes/loja/cabecalho.tsx`, `faixa.tsx`, `menu-inferior.tsx`, `rodape.tsx`, `whatsapp-flutuante.tsx`, `busca-dialogo.tsx`, `src/componentes/movimento/*`, `src/servidor/catalogo.ts`, `tests/e2e/moldura.spec.ts`.

**Interfaces:**
- **`servidor/catalogo.ts`** (todas com `unstable_cache`/`'use cache'` e tag `catalogo`; conferir na documentação atual qual API de cache usar com OpenNext):
  - `obterConfigPublica(): Promise<{ descontoPixPct; maxParcelasSemJuros; parcelaMinimaCentavos; freteGratisAcimaCentavos; whatsapp }>`.
  - `listarCategorias(): Promise<Categoria[]>`.
  - `listarProdutos(f: { categoriaSlug?: string; destaque?: boolean; busca?: string; ordem?: 'novidades'|'menor'|'maior'|'vendidos' }): Promise<ProdutoCard[]>`. Na fase 1, "vendidos" ordena por destaque e data.
  - `obterProduto(slug: string): Promise<ProdutoCompleto | null>`: `null` se não existir ou se estiver inativo.
- **Componentes:**
  - **Cabeçalho:** fixo, logo centralizado (de `prototipo/assets/marca/logo-completo.png`), busca e sacola com contador; no celular, esconde ao rolar para baixo e volta ao rolar para cima.
  - **Faixa:** uma frase por vez, trocando a cada 4s com fade; pausa no hover e com `reduced-motion`.
  - **Menu inferior (celular):** Início, Categorias, Buscar e Sacola.
  - **Botão do WhatsApp:** abre `https://wa.me/<whatsapp>?text=<mensagem>`.
  - **Busca:** `<dialog>` com foco preso e Esc para fechar.
  - **Rodapé:** com CNPJ "em breve" vindo da config.
- **Transições:**
  - Entre páginas: View Transitions do Next/React (conferir na documentação atual se é `experimental.viewTransition` + `<ViewTransition>`). Nome compartilhado `foto-<produtoId>` na foto do card e na foto principal do produto. O resto da página faz fade de `--dur-painel`.
  - Painéis (sacola, menu, busca): Motion, deslizando com `--dur-painel`/`--ease-saida` e saindo em 70% do tempo.
  - Revelar ao rolar: entrada de 8px com fade, uma vez, em cascata de 40ms.
  - Com `reduced-motion`: só fades de 120ms.

- [ ] **Passo 1:** Testes e2e:
  - em 390px, o menu inferior está visível e o rodapé não fica coberto por ele (padding inferior);
  - em 1280px, o menu inferior está oculto;
  - a busca abre com "/" e com o ícone, e fecha com Esc devolvendo o foco ao ícone;
  - não há rolagem horizontal em 375px (`scrollWidth === clientWidth`);
  - o link do WhatsApp contém `5551995414246`.
- [ ] **Passo 2:** Rodar; deve falhar.
- [ ] **Passo 3:** Implementar.
- [ ] **Passo 4:** Rodar; deve passar. Commit `feat: moldura da loja e transições`.

### Tarefa 10: Início, categoria, busca e produto

**Arquivos:** `src/app/(loja)/page.tsx`, `c/[slug]/page.tsx`, `busca/page.tsx`, `p/[slug]/page.tsx`, `src/componentes/loja/card-produto.tsx`, `bloco-preco.tsx`, `galeria.tsx`, `seletor-variacao.tsx`, `tests/e2e/vitrine.spec.ts`.

**Interfaces:**
- **Consome:** `catalogo.ts`, `precoVigente`, `precoPix`, `parcelas`, `<Foto>`.
- **`<BlocoPreco produto config tamanho="card"|"pagina">`:**
  - preço riscado (se houver), preço vigente;
  - "R$ X no Pix" em `pix`;
  - "ou Nx de R$ Y sem juros" (omitido se N = 1).
- **`<CardProduto>`:**
  - Foto quadrada (a 2ª foto aparece no hover do desktop).
  - Selos: Novo, −X% e Últimas (estoque total ≤ 3), ou "Esgotado" (estoque 0, sem botão "+").
  - Nome e `<BlocoPreco tamanho="card">`.
  - O botão "+" adiciona direto quando há 1 variação, ou abre `<SeletorVariacao>` num painel pequeno.
- **Página do produto:**
  - Galeria com arrastar no celular e miniaturas no desktop.
  - Variações com o estoque refletido: variação em 0 aparece riscada e desabilitada.
  - Quantidade limitada ao estoque.
  - "Adicionar à sacola".
  - "Comprar agora" aparece desabilitado com o texto "Disponível no lançamento" nesta fase.
  - "Tirar dúvida no WhatsApp" com o texto "Olá! Tenho interesse na peça <nome> (<url>)".
  - Abas recolhíveis: Descrição, Medidas, Garantia e cuidados.
  - "Combina com": até 4 da mesma categoria.
  - Metadados: `generateMetadata` com título, descrição e Open Graph com a 1ª foto, mais JSON-LD `Product` com `offers` (preço vigente, `availability` conforme o estoque).
- **Início:** seções na ordem da spec §6, com os textos do hero vindos da config (`vitrine`; seed com os textos do protótipo, sem o "banho 18k/1 ano" até o fornecedor confirmar).
- **Categoria e busca:** chips de categoria, ordenação e contagem de resultados. Sem resultados: "Não encontramos '<termo>'. Veja as novidades" + 4 novidades.
- **Rotas extras:** `sitemap.ts` e `robots.ts`. O robots fica em `Disallow: /` enquanto não houver lançamento (config `lancado: false`).

- [ ] **Passo 1:** Testes e2e, com seed de teste de 3 produtos (1 com promoção, 1 esgotado, 1 inativo):
  - o card do produto em promoção mostra o preço riscado e "no Pix";
  - o esgotado mostra "Esgotado" e não tem o botão "+";
  - `/p/<inativo>` → 404;
  - busca por "argola" encontra pelo nome;
  - busca por "xyz" mostra a mensagem de vazio;
  - a página do produto tem `<script type="application/ld+json">` com `"@type":"Product"`;
  - na transição card → produto, a URL muda e a foto principal tem `view-transition-name` igual ao do card (checar o estilo).
- [ ] **Passo 2:** Rodar; deve falhar.
- [ ] **Passo 3:** Implementar.
- [ ] **Passo 4:** Rodar; deve passar. Commit `feat: páginas da vitrine`.

### Tarefa 11: Sacola

**Arquivos:** `src/sacola/sacola.ts`, `src/componentes/loja/sacola-painel.tsx`, `botao-adicionar.tsx`, `tests/unit/sacola.test.ts`, `tests/e2e/sacola.spec.ts`.

**Interfaces:**
- `type ItemSacola = { produtoId: string; variacaoId: string; qtd: number }` (o preço nunca é guardado; ele é sempre lido do catálogo).
- Funções puras:
  - `adicionar(itens: ItemSacola[], novo: ItemSacola, estoque: number): { itens: ItemSacola[]; limitado: boolean }`;
  - `alterarQtd(itens, variacaoId, qtd, estoque)`;
  - `remover(itens, variacaoId)`.
- `useSacola()`: lê e grava em `localStorage['lumeliz-sacola-v1']`, sincroniza entre abas pelo evento `storage` e expõe `{ itens, quantidade, adicionar, alterarQtd, remover, abrir, fechar, aberta }`.
- `POST /api/sacola/resumo { itens }`: devolve linhas com nome, foto, variação, preço vigente, estoque atual e subtotal. Itens inativos ou esgotados voltam marcados para a sacola mostrar "Esta peça esgotou" e oferecer remover.
- **`<BotaoAdicionar>`:** "Adicionar à sacola" → "Adicionando…" → "Adicionado ✓" por 1,5s; o contador da sacola dá um pulo leve; a sacola abre (da direita no desktop, de baixo no celular).
- **Sacola:**
  - Itens com quantidade e remover.
  - Barra "Faltam R$ X para frete grátis" (ou "Você ganhou frete grátis") a partir de `freteGratisAcimaCentavos`.
  - Subtotal, `<BlocoPreco>` do total.
  - Botão "Finalizar compra" desabilitado com "Disponível no lançamento" nesta fase.
  - Sacola vazia: "Sua sacola está vazia" + link para as Queridinhas.

- [ ] **Passo 1:** Testes:
  - **Unitários:**
    - adicionar o mesmo item soma as quantidades;
    - passar do estoque limita ao estoque com `limitado: true`;
    - qtd 0 remove.
  - **e2e:**
    - adicionar 2 peças e recarregar → as 2 continuam;
    - inativar uma peça no painel → a sacola mostra "Esta peça esgotou";
    - a barra de frete grátis mostra o valor certo para um subtotal de R$ 154,80 com limite de R$ 299 ("Faltam R$ 144,20").
- [ ] **Passo 2:** Rodar; deve falhar.
- [ ] **Passo 3:** Implementar.
- [ ] **Passo 4:** Rodar; deve passar. Commit `feat: sacola`.

### Tarefa 12: Publicação trancada e verificação final

**Arquivos:** `docs/operacao.md` (passo a passo para a família), `README.md`.

- [ ] **Passo 1:** Segredos de produção com `wrangler secret put TURNSTILE_SECRET` (e as demais da `.dev.vars.example`). Rodar as migrações remotas e o deploy.
- [ ] **Passo 2:** O **Arthur** configura no painel Cloudflare Zero Trust um aplicativo Access cobrindo `lumeliz.<conta>.workers.dev/*` (o site inteiro, enquanto não lança):
  - política "e-mails permitidos" com os e-mails da família;
  - método: código por e-mail;
  - sessão de 30 dias.

  O plano detalha os cliques em `docs/operacao.md`; não automatizar.
- [ ] **Passo 3:** O Arthur roda `npx tsx scripts/criar-admin.ts --remote` duas vezes (ele e a mãe). Cada um ativa o 2FA no primeiro acesso.
- [ ] **Passo 4:** Verificação com evidência em 375, 768 e 1280px:
  - prints de Início, categoria, produto, sacola, login e edição de produto;
  - Lighthouse no celular ≥ 90 nas 4 notas (registrar os números);
  - console sem erros;
  - `curl -I` mostrando os cabeçalhos de segurança;
  - `npm audit` limpo.
- [ ] **Passo 5:** `docs/operacao.md` em linguagem simples, explicando:
  - como entrar no painel e cadastrar uma peça;
  - como reordenar fotos;
  - o que fazer se perder o celular (códigos de recuperação).
- [ ] **Passo 6:** Commit `docs: operação da fase 1` e push. Atualizar o `CLAUDE.md` do projeto com o que mudou.
