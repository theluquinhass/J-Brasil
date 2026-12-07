# Checklist de lançamento — Posto J Brasil

Marque cada item na ordem. O site só vai para as bombas quando todos os itens de **1 a 7** estiverem marcados.
Critério de pronto da Fase 6 (PLANO.md): **dez clientes reais avaliaram no próprio celular sem ajuda.**

## 1. Contas (em nome do dono, com o desenvolvedor como convidado)

- [ ] **Domínio** registrado (ex.: um `.com.br` no Registro.br) em nome do posto (CNPJ).
- [ ] **Netlify**: site ligado ao repositório do GitHub; plano conferido em *Usage & billing* (créditos do Free).
- [ ] **Supabase**: projeto criado na região *South America (São Paulo)*; plano Free ou Pro decidido (Free pausa após 7 dias sem uso).
- [ ] **Cloudflare Turnstile**: widget criado com o domínio final (e o `*.netlify.app` para testes).

## 2. Banco (Supabase) — ver `supabase/README.md`

- [ ] Migrações 1 a 4 aplicadas, em ordem.
- [ ] Cadastro aberto **desligado**; usuário do dono criado e incluído em `admins`.
- [ ] Dono entrou no painel e **cadastrou o app autenticador** (MFA).
- [ ] **Security Advisor** sem alertas de RLS (anotar o resultado no `supabase/README.md`).

## 3. Variáveis de ambiente no Netlify (*Site configuration → Environment variables*)

| Variável | Valor |
| --- | --- |
| `SITE_URL` | `https://` + domínio final |
| `VITE_SUPABASE_URL` | Project URL do Supabase |
| `VITE_SUPABASE_ANON_KEY` | chave anon/publishable |
| `VITE_TURNSTILE_SITE_KEY` | chave do site do Turnstile |
| `SUPABASE_URL` | Project URL do Supabase |
| `SUPABASE_SERVICE_ROLE_KEY` | chave service_role (**secreta**) |
| `TURNSTILE_SECRET_KEY` | segredo do Turnstile (**secreto**) |
| `IP_HASH_SALT` | texto aleatório longo (`openssl rand -hex 32`) |
| `FEEDBACK_LIMIT_PER_PHONE` / `FEEDBACK_LIMIT_PER_IP` | opcional (padrão 3 e 3; ver nota de CGNAT abaixo) |

- [ ] Todas preenchidas; `SUPABASE_SERVICE_ROLE_KEY`, `TURNSTILE_SECRET_KEY` e `IP_HASH_SALT` marcadas como *secret*.
- [ ] Novo deploy feito depois de preencher (as `VITE_*` entram no build).

> **CGNAT:** muitas operadoras de celular colocam vários clientes atrás do mesmo IP. Se clientes reais forem barrados com "várias avaliações hoje", aumente `FEEDBACK_LIMIT_PER_IP` (ex.: 20).

## 4. Domínio

- [ ] Domínio apontado para o Netlify (*Domain management*), com HTTPS ativo.
- [ ] `www` e sem `www` levando ao mesmo endereço.
- [ ] *Site URL* do Supabase Auth atualizado para o domínio.

## 5. Conteúdo (painel → Configurações e Frentistas)

- [ ] Nome, endereço, **WhatsApp do posto**, horário, combustíveis e serviços conferidos pelo dono.
- [ ] **E-mail de privacidade** preenchido.
- [ ] Frentistas cadastrados com primeiro nome; foto só de quem assinou o **termo de uso de imagem** (`docs/termo-uso-imagem.md`), com as vias guardadas no posto.
- [ ] Frentistas avisados de como o feedback será usado.
- [ ] Logo e foto da fachada (se o dono enviar) no topo da página inicial.

## 6. Jurídico

- [ ] Advogado ou contador revisou: política de privacidade, texto de aceite do WhatsApp e termo de imagem.
- [ ] Depois da revisão: `LEGAL_REVIEWED = true` em `src/pages/Privacidade.tsx` (some o aviso "Texto em revisão jurídica").
- [ ] Se o texto de aceite mudar: nova versão em `CONSENT_TEXT_VERSION` + nova migração em `consent_texts` (nunca editar uma versão já usada).

## 7. Teste completo no celular (no domínio final)

- [ ] Página inicial: aviso de aberto/fechado correto, “Como chegar” abre o mapa, botão de WhatsApp abre a conversa.
- [ ] `/avaliar`: avaliação completa com aceite; tela de agradecimento; **“Salvar o WhatsApp do posto”** baixa o contato.
- [ ] Telefone inválido é recusado; 4ª avaliação do mesmo número no dia é barrada.
- [ ] Painel: a avaliação aparece em **Feedbacks** e o cliente em **Contatos → Novos**.
- [ ] **Exportar novos (.vcf)** com 3 contatos de teste → abrir no celular do posto → contatos entram na agenda e aparecem no **WhatsApp Business**.
- [ ] Um story publicado com privacidade “Meus contatos” aparece para um cliente de teste que salvou o número do posto.
- [ ] `/privacidade`: pedido de “sair da lista” aparece no painel e é concluído.
- [ ] Testado em Android e iPhone.

## 8. Material impresso

- [ ] Gerar com o domínio final: `npm run qrcodes -- https://SEU-DOMINIO.com.br` → pasta `impressao/`.
- [ ] Ler o QR com 2 ou 3 celulares diferentes antes de mandar para a gráfica.
- [ ] Gráfica: **placa A5** (balcão e loja) e **adesivos 10×10 cm** (um por bomba), em material resistente a sol e água (vinil laminado).
- [ ] Adesivos colados na altura dos olhos, longe de onde o frentista apoia a mão.

## 9. Divulgação

- [ ] Link do site no **Perfil da Empresa no Google** (Google Meu Negócio), com horário igual ao do site.
- [ ] Link do site no Instagram/Facebook do posto (se houver).
- [ ] Frentistas orientados a convidar o cliente: “Avalia meu atendimento? É só apontar a câmera aqui.”

## 10. Treino do dono

- [ ] Dono leu o `docs/guia-do-dono.md` e fez sozinho: entrar com o código, ler feedbacks, exportar contatos, cadastrar frentista, atender um pedido de privacidade.
- [ ] Dono sabe a quem recorrer se perder o celular do app autenticador.

## Depois do lançamento

- [ ] Semana 1: conferir diariamente se as avaliações estão chegando e se alguém foi barrado sem motivo.
- [ ] Toda semana: **Contatos → Baixar cópia de todos (.csv)** (backup no plano Free).
- [ ] Todo mês: olhar créditos do Netlify e se o Supabase não está perto de pausar.
- [ ] Após 1 mês: decidir a Fase 7 (preços do dia, relatório mensal, canal do WhatsApp).
- [ ] **Pronto quando:** 10 clientes reais avaliaram no próprio celular sem ajuda.
