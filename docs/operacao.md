# Como usar o painel da Lumeliz

Passo a passo para a família. O painel fica em `/admin` no endereço da loja.

> **Ainda não está no ar.** O login só funciona depois que a publicação (parte final deste documento) for feita.

## Entrar no painel
1. Abra o endereço da loja com `/admin` no final.
2. Digite o **e-mail** e a **senha** e toque em **Entrar**.
3. Digite o **código de 6 números** do aplicativo autenticador do celular.
4. Se o aparelho for só seu, marque **Lembrar este aparelho por 30 dias**.

### Primeiro acesso
1. Instale no celular um aplicativo autenticador (Google Authenticator ou Microsoft Authenticator).
2. Entre com e-mail e senha. Aparece um desenho quadrado (QR).
3. No aplicativo, toque em adicionar e aponte a câmera para o QR. Se estiver no próprio celular, use **Não consigo ler o QR**.
4. Digite o código de 6 números e toque em **Ativar e entrar**.
5. **Guarde os códigos de recuperação** que aparecem: anote em papel ou salve num lugar seguro. Eles não aparecem de novo.

## Cadastrar uma peça
1. No painel, abra **Produtos** e toque em **Nova peça**.
2. Preencha **Nome da peça** e **Categoria**.
3. Em **Preço e promoção**, digite o **Preço** e o **Custo** (o custo só aparece no painel). O quadro **Quanto sobra** mostra o lucro no Pix, no cartão e no Mercado Livre.
4. Em **Variações e estoque**, informe cada opção (por exemplo "Dourado" ou "Aro 16") e quantas existem.
5. Toque em **Salvar**. Os campos com problema ficam marcados em vermelho.
6. Depois de salvar, aparece o bloco **Fotos**.

### Fotos
- **Escolher fotos** pega da galeria; **Tirar foto** abre a câmera (só no celular).
- A **primeira foto é a capa** da peça na loja. A segunda aparece quando a cliente passa o mouse sobre a peça no computador.
- Para **mudar a ordem**, arraste a foto para o lugar. Com o teclado, use as setas.
- Preencha a **descrição das fotos**: ajuda quem usa leitor de tela e o Google.
- Cada peça aceita até 12 fotos.
- Confira se a foto é igual à peça física antes de colocar à venda.

### Promoção
- Preencha o **Preço promocional**. Sem datas, vale na hora e até você apagar.
- Com datas, vale do começo do primeiro dia até o fim do último (horário de Brasília).

### Tirar da loja ou destacar
Na lista de produtos:
- A chave **À venda** liga e desliga a peça.
- A **estrela** coloca a peça em "Queridinhas" no início da loja.
- Selecionando várias, dá para **Ativar**, **Desativar** ou **Aplicar desconto** de uma vez.

Se aparecer "Esta peça foi alterada por outra pessoa", recarregue a página e faça a mudança de novo.

## Perdi o celular
1. Entre com e-mail e senha.
2. No campo do código, digite um dos **códigos de recuperação** (cada um vale uma vez).
3. Em **Minha conta**, gere novos códigos e troque a senha. Trocar a senha desconecta todos os aparelhos.
4. Sem o celular **e** sem os códigos, peça ao Arthur para recriar o acesso.

Depois de várias senhas erradas, a conta fica bloqueada por um tempo. Espere e tente de novo.

---

## Publicação (para o Arthur)

### 1. Antes de publicar
A medição de 01/12/2026 mostrou que o **plano grátis da Cloudflare corta páginas da loja** por excesso de processamento. Resolver isso antes (Workers Paid, US$ 5 por mês, ou mudança no cache das páginas). Detalhes no `CLAUDE.md`.

### 2. Trancar o endereço com o Cloudflare Access
Faça **antes** de publicar o painel. No painel da Cloudflare da Lumeliz:
1. Abra **Zero Trust**. No primeiro uso ele pede um nome de equipe e um plano: escolha o **Free** e confira se o valor é zero antes de confirmar.
2. Vá em **Access → Applications → Add an application → Self-hosted**.
3. Endereço: `lumeliz.lumelizsemijoias.workers.dev`, com o caminho vazio (o site inteiro).
4. Duração da sessão: **30 dias**.
5. Crie uma política **Allow** com a regra **Emails** e os e-mails da família.
6. Método de login: **One-time PIN** (código por e-mail).
7. Salve e abra o site numa janela anônima: tem que pedir o código.

Os nomes dos menus podem mudar. Se aparecer cobrança, pare.

### 3. Proteção contra robôs (Turnstile)
1. No painel, abra **Turnstile → Add widget**, domínio `lumeliz.lumelizsemijoias.workers.dev`, modo **Managed**.
2. Coloque a **Site Key** (é pública) em `TURNSTILE_SITE_KEY` no `wrangler.jsonc`.
3. Guarde a **Secret Key** como segredo do Worker. O comando pede o valor sem mostrá-lo:

```powershell
npx wrangler secret put TURNSTILE_SECRET
```

### 4. Banco e publicação
```powershell
npm run db:migrar:remoto
```

```powershell
npm run deploy
```

### 5. Criar os usuários (um para cada pessoa)
```powershell
npx tsx scripts/criar-admin.ts --remote
```

Cada pessoa faz o primeiro acesso e ativa o código no celular.

### Quando a loja for lançada
Mudar a configuração `lancado` para `true` no banco (libera o Google), trocar o endereço em `src/dominio/site.ts` pelo domínio próprio e retirar o Access da loja, mantendo-o em `/admin`.
