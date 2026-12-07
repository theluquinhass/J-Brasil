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

O MFA do admin entra na Fase 5.

## 4. Conferir a segurança

Em **Advisors → Security Advisor**, a lista deve ficar sem alertas de RLS.

## Testes locais das regras de acesso

`npm run test:db` sobe um Postgres descartável no Docker, aplica as migrações sobre um stub do Supabase (`tests/00_stub_supabase.sql`) e roda `tests/rls_test.sql`:

- o que o público, um usuário logado sem permissão e o admin conseguem ver e fazer;
- as regras dos dados: telefone em E.164 e único, nota de 1 a 5, mensagem de até 500 caracteres, aceite com data e versão, `settings` com uma única linha.

O stub não é o Supabase de verdade. Depois de aplicar as migrações no projeto real, confira também o Security Advisor.
