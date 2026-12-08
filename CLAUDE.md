# Posto J Brasil — site e painel

## Projeto
Site do Auto Posto J Brasil (Rua Inácio Soares Barbosa, 1140, Cruz do Monte, Parelhas/RN). Três partes: página inicial pública, avaliação dos frentistas em /avaliar e painel em /admin. Idioma: português do Brasil. Mobile primeiro. Site simples, sem servidor próprio.

## Stack
React com Vite e TypeScript, React Router, Tailwind CSS, Supabase (Postgres, Auth, Storage) e Netlify (hospedagem e Functions). Também Zod e libphonenumber-js. Sem Turnstile/captcha (decisão do dono em 07/12/2026: o público é o cliente do posto, que chega pelo QR code); a proteção contra abuso é o limite de envios por telefone e por IP.
TypeScript fica em ~6.0 enquanto o typescript-eslint não aceitar o TypeScript 7. React Router v8 em modo declarativo (BrowserRouter), importado de `react-router`.

## Regras que nunca mudam
- RLS ligada em todas as tabelas. Leitura pública só em attendants (ativos) e settings. customers e feedbacks não têm policy pública.
- O feedback é gravado só pela Netlify Function em netlify/functions, com a chave service_role. Essa chave nunca vai para o código do navegador; no site entra apenas a chave pública do Supabase (VITE_SUPABASE_ANON_KEY).
- Telefone sempre em E.164 (+5584...), com índice único.
- A caixa do WhatsApp é opcional e desmarcada. O feedback não depende dela. Gravar consent_at e consent_text_version.
- Feedbacks e contatos nunca aparecem em páginas públicas.
- Sem analytics com cookies.
- Segredos só nas variáveis de ambiente do Netlify e no .env local, nunca no repositório.
- Manter public/_redirects: primeiro as regras /api/* → /.netlify/functions/* (com 200!), por último /* /index.html 200. As functions não usam config.path.
- Admin entra só com e-mail e senha (sem MFA, decisão do dono). private.is_admin() confere apenas a tabela admins.
- Texto da caixa de aceite: mudou CONSENT_TEXT? Crie nova versão (CONSENT_TEXT_VERSION) e insira em consent_texts numa migração nova; nunca edite uma versão já usada.
- Foto de frentista só com termo de uso de imagem (attendants.image_consent_at).
- Cabeçalhos de segurança/CSP ficam no netlify.toml; novo domínio externo precisa entrar na CSP.

## Marca
Segue a logo oficial (public/brand/logo-jbrasil.svg, vetorial, extraída do PDF do posto): verde-petróleo em degradê (#004e4e → #003233, utilitário `bg-petrol`), amarelo do ponto (#ffed00) e títulos prateados (`text-silver`). A logo é feita para fundo escuro. Foto da fachada em src/assets (recorte sem placas de veículos nem pessoas). Títulos em tipografia robusta (Archivo Black). Os dados do posto vêm da tabela settings, não do código.

## Como trabalhar
Uma fase por vez, na ordem do PLANO.md. Antes de codar, liste os arquivos que vai criar. Para testar a função localmente, use netlify dev. Ao terminar, rode lint, build e testes e diga o que testar no celular.
