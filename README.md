# Posto J Brasil — site e painel

Site do Auto Posto J Brasil (Parelhas/RN): página inicial, avaliação dos frentistas em `/avaliar` e painel em `/admin`.
O plano completo está em [PLANO.md](PLANO.md) e as regras do projeto em [CLAUDE.md](CLAUDE.md).

## Rodar localmente

```bash
npm install
cp .env.example .env   # preencha as chaves
npm run dev            # só o site
netlify dev            # site + Netlify Functions (precisa do Netlify CLI)
```

## Supabase

Como criar o projeto, aplicar as migrações e criar o admin: [supabase/README.md](supabase/README.md).

## Scripts

- `npm run dev` — servidor de desenvolvimento
- `npm run build` — checagem de tipos + build de produção em `dist/`
- `npm run lint` — ESLint
- `npm test` — testes unitários (Vitest)
- `npm run test:db` — testes de RLS das migrações num Postgres descartável (precisa de Docker)
- `npm run preview` — serve o build localmente
