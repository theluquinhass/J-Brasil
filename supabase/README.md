# Supabase — configuração do projeto

## 1. Criar o projeto

1. Em <https://supabase.com/dashboard>, crie um projeto **em nome do dono do posto** (o desenvolvedor entra como convidado).
   Região: **South America (São Paulo)**.
2. Em **Project Settings → API**, copie a **Project URL** e a chave **anon / publishable** para o `.env`:
   ```
   VITE_SUPABASE_URL=...
   VITE_SUPABASE_ANON_KEY=...
   ```
   A chave **service_role** só entra na Fase 3, nas variáveis de ambiente do Netlify, nunca com prefixo `VITE_`.

## 2. Aplicar as migrações

No **SQL Editor**, rode os arquivos de `migrations/` em ordem (pelo nome):

1. `20261207120000_init.sql`: tabelas, RLS e linha inicial de `settings`
2. `20261207120100_storage_attendant_photos.sql`: bucket `attendant-photos` e policies
3. `20261207130000_submit_feedback.sql`: gravação do feedback (só via Netlify Function)
4. `20261207140000_lgpd_security.sql`: MFA obrigatório para o admin, textos de aceite versionados, termo de imagem, e-mail de privacidade e pedidos do titular

Com o Supabase CLI ou o MCP do Supabase conectado ao Claude Code, as mesmas migrações podem ser aplicadas por eles.

## 3. Fechar o cadastro e criar o admin

1. **Authentication → Sign In / Providers → Email**: deixe o login por e-mail ligado e **desligue "Allow new users to sign up"**. Assim ninguém cria conta pelo site.
2. **Authentication → Users → Add user → Create new user**: e-mail e senha do dono, com **Auto Confirm User** marcado.
3. No **SQL Editor**, autorize esse usuário no painel:
   ```sql
   insert into public.admins (user_id, email)
   select id, email from auth.users where email = 'EMAIL-DO-DONO';
   ```
4. Entre em `/admin/login` com esse e-mail e senha.
5. No primeiro acesso, o painel pede para cadastrar um app autenticador (Google Authenticator, Microsoft Authenticator…). Daí em diante, todo login pede o código de 6 dígitos.

## 4. Segurança (Fase 5)

### MFA obrigatório
A migração 4 faz o banco só liberar dados para admin com **sessão aal2** (senha + código do app). Sem o código, mesmo com a senha certa, o admin não lê nem altera nada.

- **Authentication → Sign In / Providers → Multi-Factor**: confirme que **TOTP (App Authenticator)** está habilitado (vem ligado por padrão).
- **Perdeu o celular?** Em **Authentication → Users**, abra o usuário e remova o fator TOTP. No próximo login, o painel pede para cadastrar um novo.

### Configurações de Auth recomendadas
- **Sign In / Providers → Email**: "Allow new users to sign up" **desligado**; senha com no mínimo 12 caracteres.
- **Rate Limits**: manter os padrões.
- **URL Configuration**: Site URL = domínio do site (ex.: `https://SEU-DOMINIO.com.br`).

### Security Advisor
Depois de aplicar as migrações, rode **Advisors → Security Advisor** e **Performance Advisor**. O esperado é **zero alertas de RLS**. Pontos que já foram tratados nas migrações:
- RLS em todas as tabelas de `public`;
- funções com `search_path` fixo;
- `private.is_admin()` fora do schema exposto pela API;
- funções de gravação (`submit_feedback`, `submit_privacy_request`) executáveis só pela `service_role`.

Se o advisor apontar algo, registre aqui o que foi feito.

### Backup
- **Plano Free**: não tem backup automático. Use **Contatos → Baixar cópia de todos (.csv)** toda semana e guarde fora do celular do posto.
- **Plano Pro**: backups diários por 7 dias (Database → Backups).

### Pedidos do titular (LGPD)
Pedidos de "sair da lista" ou "excluir meus dados" feitos em `/privacidade` aparecem no topo da tela **Contatos** do painel e no **Resumo**. Antes de excluir, confirme pelo WhatsApp que o pedido é do dono do número. Prazo: 15 dias. O registro do pedido fica guardado como prova do atendimento.

## Testes locais das regras de acesso

`npm run test:db` sobe um Postgres descartável no Docker, aplica as migrações sobre um stub do Supabase (`tests/00_stub_supabase.sql`) e roda `tests/rls_test.sql`:

- o que o público, um usuário logado sem permissão, o admin **sem MFA** e o admin com MFA conseguem ver e fazer;
- as regras dos dados: telefone em E.164 e único, nota de 1 a 5, mensagem de até 500 caracteres, aceite com data e versão, `settings` com uma única linha.

O stub não é o Supabase de verdade. Depois de aplicar as migrações no projeto real, confira também o Security Advisor.
