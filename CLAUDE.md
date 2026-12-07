# Posto J Brasil — site e painel

## Projeto
Site do Auto Posto J Brasil (Rua Inácio Soares Barbosa, 1140, Cruz do Monte, Parelhas/RN). Três partes: página inicial pública, avaliação dos frentistas em /avaliar e painel em /admin. Idioma: português do Brasil. Mobile primeiro. Site simples, sem servidor próprio.

## Stack
React com Vite e TypeScript, React Router, Tailwind CSS, Supabase (Postgres, Auth, Storage) e Netlify (hospedagem e Functions). Também Zod, libphonenumber-js e Cloudflare Turnstile.
TypeScript fica em ~6.0 enquanto o typescript-eslint não aceitar o TypeScript 7. React Router v8 em modo declarativo (BrowserRouter), importado de `react-router`.

## Regras que nunca mudam
- RLS ligada em todas as tabelas. Leitura pública só em attendants (ativos) e settings. customers e feedbacks não têm policy pública.
- O feedback é gravado só pela Netlify Function em netlify/functions, com a chave service_role. Essa chave nunca vai para o código do navegador; no site entra apenas a chave pública do Supabase (VITE_SUPABASE_ANON_KEY).
- Telefone sempre em E.164 (+5584...), com índice único.
- A caixa do WhatsApp é opcional e desmarcada. O feedback não depende dela. Gravar consent_at e consent_text_version.
- Feedbacks e contatos nunca aparecem em páginas públicas.
- Sem analytics com cookies.
- Segredos só nas variáveis de ambiente do Netlify e no .env local, nunca no repositório.
- Manter public/_redirects com a linha: /* /index.html 200
- Admin só acessa dados com MFA (sessão aal2): private.is_admin() exige aal2. Não afrouxar.
- Texto da caixa de aceite: mudou CONSENT_TEXT? Crie nova versão (CONSENT_TEXT_VERSION) e insira em consent_texts numa migração nova; nunca edite uma versão já usada.
- Foto de frentista só com termo de uso de imagem (attendants.image_consent_at).
- Cabeçalhos de segurança/CSP ficam no netlify.toml; novo domínio externo precisa entrar na CSP.

## Marca
Verde, amarelo e branco (referência à bandeira). Títulos em tipografia robusta. Os dados do posto vêm da tabela settings, não do código.

## Como trabalhar
Uma fase por vez, na ordem do PLANO.md. Antes de codar, liste os arquivos que vai criar. Para testar a função localmente, use netlify dev. Ao terminar, rode lint, build e testes e diga o que testar no celular.
