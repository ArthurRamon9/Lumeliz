# Lumeliz Semijoias

Loja própria e painel, em Next.js rodando na Cloudflare (Workers, D1 e R2).

- Como usar o painel e publicar: [docs/operacao.md](docs/operacao.md).
- Decisões, andamento e comandos: [CLAUDE.md](CLAUDE.md).

## Rodar no computador
Copie `.dev.vars.example` para `.dev.vars` e rode:

```bash
npm install
npm run db:migrar:local
npm run dev
```
