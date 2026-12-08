# Posto J Brasil — site e painel

Site do Auto Posto J Brasil (Parelhas/RN): página inicial, avaliação dos frentistas em `/avaliar` e painel em `/admin`.
O plano completo está em [PLANO.md](PLANO.md) e as regras do projeto em [CLAUDE.md](CLAUDE.md).

## Rodar localmente

```bash
npm install
cp .env.example .env   # preencha as chaves
npm run dev            # site + /api/* (as Netlify Functions rodam dentro do Vite, com o .env)
npx netlify dev        # site + /api/feedback (Netlify Function) em http://localhost:8888
```

## Avaliação (/avaliar)

O formulário envia para `POST /api/feedback` (`netlify/functions/feedback.ts`), que valida, aplica o limite de envios por telefone e por IP e grava pela função `submit_feedback` do banco. Para testar localmente, use `npx netlify dev` com as variáveis do `.env.example`.

## LGPD e segurança

- Política de privacidade e pedidos do titular em `/privacidade` (`POST /api/privacy-request`).
- Painel com login por e-mail e senha, liberado só para quem está na tabela `admins`.
- Cabeçalhos de segurança (CSP, HSTS etc.) no `netlify.toml`.
- Modelo de termo de uso de imagem dos frentistas: [docs/termo-uso-imagem.md](docs/termo-uso-imagem.md).

## Lançamento

- Checklist completo: [docs/checklist-lancamento.md](docs/checklist-lancamento.md).
- Guia do dono (uso diário do painel): [docs/guia-do-dono.md](docs/guia-do-dono.md).
- QR codes e peças para impressão: `npm run qrcodes -- https://SEU-SITE.netlify.app https://SEU-DOMINIO.com.br` (aceita um ou mais links; gera `impressao/<endereço>/` com SVG, PNG e PDFs da placa A5 e do adesivo 10×10 cm).
- Defina `SITE_URL` no Netlify: o build gera canonical, `og:url`, url no JSON-LD, `sitemap.xml` e `robots.txt`.

## Supabase

Como criar o projeto, aplicar as migrações e criar o admin: [supabase/README.md](supabase/README.md).

## Scripts

- `npm run dev` — servidor de desenvolvimento
- `npm run build` — checagem de tipos + build de produção em `dist/`
- `npm run lint` — ESLint
- `npm test` — testes unitários (Vitest)
- `npm run qrcodes -- <url> [<url>...]` — QR codes e peças de impressão de /avaliar
- `npm run test:db` — testes de RLS das migrações num Postgres descartável (precisa de Docker)
- `npm run preview` — serve o build localmente
