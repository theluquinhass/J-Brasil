# Plano do site — Posto J Brasil (Parelhas/RN)

07/12/2026 · Lucas Caetano

## Visão geral

O site do Posto J Brasil cumpre duas funções: apresentar o posto aos clientes de Parelhas e transformar a avaliação dos frentistas em uma lista própria de contatos para o WhatsApp do posto.

São três partes:

1. **Site público.** Página inicial com endereço, horário, combustíveis, serviços, mapa e botão de WhatsApp.
2. **Avaliação dos frentistas.** O cliente informa nome e telefone, escolhe o frentista pela foto e escreve o feedback. Leva menos de um minuto, no celular.
3. **Painel administrativo.** O dono vê os feedbacks por frentista e exporta os contatos para o WhatsApp do posto, onde esses clientes passam a ver os stories de produtos e estoque.

Resultado esperado: o posto passa a ter retorno interno sobre cada frentista e uma base de contatos própria, com autorização do cliente para receber as novidades.

O site é pequeno e de baixo custo: três páginas públicas e um painel, sem pagamento online e sem login para o cliente.

## Dados do posto

O Posto J Brasil é o Auto Posto J Brasil, na Rua Inácio Soares Barbosa, 1140, bairro Cruz do Monte, em Parelhas/RN. Os dados abaixo foram levantados em 07/12/2026 em cadastros públicos e no projeto de identidade visual do posto; o dono precisa confirmar tudo antes de o site ir ao ar.

| Item | Dado | Fonte |
| --- | --- | --- |
| Nome | Auto Posto J Brasil | [cnpj-api.com](https://cnpj-api.com/en/cnpj/28649771000123) |
| Razão social | J. E. Dantas Filho, empresário individual, microempresa | [cnpj-api.com](https://cnpj-api.com/en/cnpj/28649771000123) |
| CNPJ | 28.649.771/0001-23, situação ativa, aberto em 15/09/2017 | [cnpj-api.com](https://cnpj-api.com/en/cnpj/28649771000123) |
| Endereço | Rua Inácio Soares Barbosa, 1140, Cruz do Monte, Parelhas/RN, CEP 59360-000 | [cnpj-api.com](https://cnpj-api.com/en/cnpj/28649771000123) |
| Atividades registradas | Combustíveis; loja de conveniência, lubrificantes, bebidas e pneus como atividades secundárias | [cnpj-api.com](https://cnpj-api.com/en/cnpj/28649771000123) |
| Combustíveis nas bombas | Gasolina, Diesel S500 e Diesel S10 | [Petrol Group](https://petrolgroup.pro/portfolio/projeto-de-design-posto-de-combustivel-j-brasil/) |
| Identidade visual | Verde, amarelo e branco, com tipografia robusta no nome J. Brasil | [Petrol Group](https://petrolgroup.pro/portfolio/projeto-de-design-posto-de-combustivel-j-brasil/) |

Não encontrei em fontes públicas o telefone, o número de WhatsApp, o horário de funcionamento, a bandeira, o Instagram nem o perfil no Google; eles estão em Decisões em aberto. A Rádio J Brasil, também de Parelhas, é outra empresa: os contatos dela não entram no site.

O site usa o verde, o amarelo e o branco da marca do posto, para manter a mesma cara da fachada.

## Stack e arquitetura

A stack é um site React com Vite, Supabase como banco e login, e Netlify na hospedagem: não há servidor próprio, só uma função serverless que grava o feedback com segurança.

| Camada | Escolha | Motivo |
| --- | --- | --- |
| Site | React com Vite, TypeScript, React Router e Tailwind CSS | Site estático simples: o Netlify entrega os arquivos prontos, sem servidor |
| Banco de dados | Supabase (PostgreSQL) com RLS ativa | Clientes e feedbacks ficam fechados ao público; só o admin lê |
| Login do admin | Supabase Auth, e-mail e senha, com MFA e lista de e-mails autorizados | Sem cadastro aberto; o painel lê o banco direto, com o login do admin |
| Gravação do feedback | Netlify Function em TypeScript, com Zod | Valida, confere o Turnstile, limita os envios e grava com a chave de servidor, que nunca vai para o navegador |
| Fotos dos frentistas | Supabase Storage, imagens 400×400 em WebP | Carregam rápido na tela de escolha |
| Antispam | Cloudflare Turnstile e limite de envios por telefone e por IP | Evita feedback falso e lista suja |
| Telefone | libphonenumber-js, formato +55 84 9XXXX-XXXX | Contatos prontos para importar no WhatsApp |
| SEO local | Título, descrição e dados estruturados schema.org GasStation no index.html, mais o link do Google Meu Negócio | Posto aparece com endereço e horário na busca |
| Hospedagem | Netlify, com deploy a cada push no GitHub e domínio .com.br com SSL | Um único lugar para o site e a função |

### Pontos de atenção

- **Rotas.** O React Router precisa de uma regra no Netlify para abrir /avaliar e /admin direto pelo endereço: [`/* /index.html 200`](https://www.netlify.com/blog/2020/04/07/creating-better-more-predictable-redirect-rules-for-spas/) no arquivo public/_redirects.
- **Netlify Free.** O plano gratuito [aceita projetos comerciais](https://www.netlify.com/blog/introducing-netlify-free-plan/). Em contas novas ele traz [300 créditos por mês, com limite fixo](https://docs.netlify.com/manage/accounts-and-billing/billing/billing-for-credit-based-plans/how-credits-work/): ao acabarem, o site sai do ar até o mês virar. Cada deploy de produção gasta 15 créditos, então vale juntar várias mudanças em um deploy só. Contas criadas antes de 04/09/2025 têm [outro plano](https://docs.netlify.com/pricing); a página Usage & billing mostra qual é o do posto.
- **Supabase Free.** O projeto gratuito é [pausado quando fica 7 dias com pouca atividade](https://supabase.com/docs/guides/platform/pausing-projects), e o formulário para de funcionar até alguém retomá-lo no painel do Supabase. O plano Pro, a [US$ 25 por mês, nunca pausa e guarda backups diários por 7 dias](https://supabase.com/pricing). No plano gratuito, a exportação em CSV do painel serve de cópia semanal dos contatos.

## Telas e funcionalidades

São três telas públicas e seis telas de painel, todas pensadas primeiro para o celular, porque o cliente abre o site na bomba ou logo depois de abastecer.

### Site público

| Rota | Conteúdo |
| --- | --- |
| / | Nome e foto do posto, aviso de aberto ou fechado agora, endereço com botão "Como chegar", botão de WhatsApp, combustíveis, serviços e chamada para avaliar o atendimento |
| /avaliar | Fluxo de feedback aos frentistas (abaixo) |
| /privacidade | Política de privacidade e termo de consentimento do WhatsApp |

### Fluxo de feedback (/avaliar)

1. **Nome e telefone.** Telefone com máscara (84) 9XXXX-XXXX. Logo abaixo, uma caixa desmarcada: "Quero receber os stories de produtos e estoque do posto no WhatsApp". A caixa é opcional; o feedback vale com ou sem ela.
2. **Escolha do frentista pela foto.** Grade de fotos grandes com o primeiro nome. Um toque seleciona; só aparecem frentistas ativos.
3. **Feedback.** Estrelas de 1 a 5 e um campo de texto livre, com até 500 caracteres.
4. **Agradecimento.** Mensagem com o nome do cliente e o botão "Salvar o WhatsApp do posto", que baixa o cartão de contato do posto. Sem o número salvo, o cliente não vê os stories (seção do WhatsApp, abaixo).

### Painel administrativo (/admin)

| Tela | Função |
| --- | --- |
| Login | E-mail e senha, apenas para e-mails autorizados |
| Resumo | Feedbacks da semana, nota média por frentista e contatos novos |
| Feedbacks | Lista filtrável por frentista, nota e período, com marca de lido |
| Frentistas | Cadastrar, editar, trocar a foto e ativar ou desativar; inativo some da tela do cliente |
| Contatos | Clientes que aceitaram receber novidades; exportar em vCard e CSV; marcar "já adicionado no WhatsApp"; excluir a pedido do cliente |
| Configurações | Dados do posto, horários e número de WhatsApp usados na página inicial |

Preços dos combustíveis do dia, editados no painel, ficam para a fase 2, depois que o fluxo principal estiver em uso.

## Modelo de dados

O banco tem cinco tabelas e uma regra central: o público só lê o que é público (frentistas ativos e dados do posto) e só envia feedback pela função do Netlify; clientes e feedbacks só o admin autenticado lê.

| Tabela | Campos principais | Regra |
| --- | --- | --- |
| attendants | id, display_name, photo_path, active, created_at | Leitura pública só dos ativos; escrita só do admin |
| customers | id, name, phone_e164 (único), marketing_consent, consent_at, consent_text_version, exported_at, opted_out_at, created_at | Um registro por telefone, salvo em E.164, como +5584999999999 |
| feedbacks | id, customer_id, attendant_id, rating (1 a 5), message (até 500 caracteres), is_read, ip_hash, created_at | Só o admin lê; nunca aparece no site público |
| settings | id, station_name, address, opening_hours (json), whatsapp_number, fuels (json), services (json) | Uma única linha, de leitura pública; alimenta a página inicial; escrita só do admin |
| admins | user_id, email | Lista de quem pode entrar no painel |

Regras de acesso e de qualidade dos dados:

- RLS ligada em todas as tabelas. A leitura pública existe só em attendants (ativos) e settings; customers e feedbacks não têm nenhuma policy pública, e o admin acessa tudo por policies que consultam a tabela admins.
- Quem grava o feedback é a Netlify Function, com a chave service_role guardada só nas variáveis de ambiente do Netlify. O navegador usa apenas a chave pública (anon) do Supabase.
- O telefone vira formato E.164 antes de gravar, com índice único. O mesmo cliente avaliando de novo atualiza o nome e não duplica o contato.
- Marcar a caixa do WhatsApp grava marketing_consent, consent_at e a versão do texto aceito. Desmarcá-la numa avaliação posterior não apaga um aceite já dado: a saída é pelo pedido de exclusão.
- ip_hash guarda só um hash com sal, usado para limitar a 3 avaliações por telefone e por IP a cada 24 horas. A função lê o IP no header x-nf-client-connection-ip, [o único que a Netlify garante em produção](https://answers.netlify.com/t/is-the-client-ip-header-going-to-be-supported-long-term/11203).

## Lista de contatos para o WhatsApp

Para o cliente ver os stories do posto, os dois lados precisam ter o número do outro salvo: o posto salva o cliente pela exportação do painel, e o cliente salva o posto pelo botão da tela de agradecimento.

A regra vem do próprio WhatsApp: para ver o Status, [a pessoa precisa ter o contato do posto salvo na agenda e o posto precisa ter o dela](https://tecnoblog.net/responde/status-do-whatsapp-o-que-e-e-como-funciona-a-ferramenta/). A lista de transmissão do WhatsApp Business segue a mesma lógica e [aceita até 256 contatos por lista](https://www.socialhub.pro/blog/como-criar-lista-transmissao-whatsapp-business/).

_(diagrama no doc original: fluxo do contato em 7 etapas)_

Leitura em S: as etapas 1 a 3 acontecem no site, as 4 a 6 no posto, e o cliente só chega à etapa 7 se também salvou o número do posto.

### Passo a passo no painel

1. Em Contatos, clicar em "Exportar novos". O painel gera um arquivo .vcf, ou um CSV, só com quem aceitou receber novidades e ainda não foi exportado.
2. Cada nome sai com o prefixo "JB", como em "JB Maria Silva", para o dono achar e filtrar esses contatos na agenda do celular.
3. O dono abre o arquivo no celular do posto, que é o aparelho com o WhatsApp Business. Os contatos entram na agenda.
4. De volta ao painel, o dono confirma e os contatos exportados ganham a marca "já adicionado".
5. O posto publica os stories de produtos e estoque no WhatsApp Business, com a privacidade em "Meus contatos".

### Limites e alternativas

- **Mais de 256 contatos.** A lista de transmissão trava em 256; o story não tem esse limite, e a API oficial só entra se o posto quiser enviar mensagens em escala.
- **Cliente que não salvou o número.** Um post de blog da [Whapi.Cloud](https://whapi.cloud/blog/pt/whatsapp-status-unsaved-numbers-2026) diz que, desde abril de 2026, o WhatsApp mostra status a quem conversou recentemente com você, mesmo sem salvar, em regiões selecionadas. A fonte é um texto de marketing que cita o WABetaInfo, então o plano não depende disso.
- **Quem não quer passar o telefone.** Um Canal do WhatsApp [funciona por assinatura voluntária e não exige número salvo](https://www.mlabs.com.br/?p=680652). Vale um link para o canal na página inicial, como complemento — o posto não recebe o contato de quem só segue o canal.
- **Sair da lista.** O cliente que pedir para sair tem opted_out_at preenchido no painel e o dono apaga o contato da agenda do celular do posto. Um aviso do tipo "para sair, responda SAIR" [é prática recomendada](https://www.socialhub.pro/blog/como-criar-lista-transmissao-whatsapp-business/) nas mensagens.

## LGPD, consentimento e segurança

O site só pode pôr o cliente na lista do WhatsApp com consentimento livre, informado e para uma finalidade específica, e só pode mostrar a foto de um frentista com autorização dele. Este plano reúne boas práticas; um advogado ou contador deve revisar os textos antes do lançamento.

### Consentimento do cliente

- A LGPD define consentimento como [manifestação livre, informada e inequívoca para uma finalidade determinada, e autorizações genéricas são nulas](https://www2.camara.leg.br/legin/fed/lei/2018/lei-13709-14-agosto-2018-787077-normaatualizada-pl.html) (art. 5º, XII e art. 8º, §4º).
- A caixa do WhatsApp é separada, desmarcada e com texto próprio: "Tenho 18 anos ou mais e aceito receber, no WhatsApp do Posto J Brasil, stories com produtos e estoque. Posso sair quando quiser."
- O feedback vale com ou sem a caixa marcada. Condicionar o feedback ao aceite tiraria a liberdade do consentimento.
- O posto precisa provar o aceite (art. 8º, §2º): o banco guarda a data e a versão do texto aceito.
- Sair da lista é gratuito e fácil (art. 8º, §5º): um aviso "responda SAIR" no WhatsApp, o pedido na página /privacidade e o botão de exclusão no painel. O titular tem direito à eliminação dos dados tratados com consentimento (art. 18, VI).

### Menores de idade

O texto do aceite traz a declaração de 18 anos ou mais, e o formulário não pede data de nascimento. O [FAQ oficial do ECA Digital](https://www.gov.br/mj/pt-br/assuntos/sua-protecao/sedigi/eca-digital/faq_eca-digital_defeso-eleitoral.pdf), em vigor desde 17/03/2026, não diz se um site comum de empresa local entra no alcance da lei; a declaração é uma cautela, não uma garantia.

### Frentistas

- Cada foto só vai ao ar com termo de autorização de uso de imagem assinado pelo frentista. A foto sai do site quando ele é desativado ou pede para sair.
- O feedback é interno: nenhuma nota ou comentário aparece no site público.
- Os frentistas são avisados antes do lançamento de como o feedback será usado.

### Papel do posto na LGPD

O cadastro público classifica o posto como microempresa. A [Resolução CD/ANPD nº 2/2022](https://www.normasbrasil.com.br/norma/resolucao-2-2022_426801.html) inclui microempresas entre os agentes de pequeno porte, dispensa a indicação de encarregado e exige um canal de comunicação com o titular (art. 11). Na prática, a página /privacidade traz um e-mail ou WhatsApp para pedidos sobre dados.

### Segurança

- HTTPS pelo Netlify, RLS em todas as tabelas, chave service_role só na Netlify Function, MFA no login do admin, cópia semanal dos dados em CSV e nenhuma chave no repositório.
- Turnstile no formulário e limite de 3 avaliações por telefone e por IP a cada 24 horas.
- Sem Google Analytics nem pixel de anúncio, para não precisar de banner de cookies. Métricas, se o dono quiser, vêm de uma ferramenta sem cookies.
- Sugestão de prazo de guarda, a definir com o dono: revisar a lista de contatos uma vez por ano e apagar feedbacks com mais de 24 meses.

## Fases de desenvolvimento

O site sai em sete fases curtas, cada uma terminando em algo que o dono consegue abrir e testar no celular; o fluxo de feedback e a exportação de contatos vêm antes dos acabamentos.

| Fase | Entregas | Pronto quando |
| --- | --- | --- |
| 0. Preparação | Repositório no GitHub, projeto no Supabase, site no Netlify, CLAUDE.md; dono envia fotos, textos e dados pendentes | A lista de Decisões em aberto está respondida e uma página de teste abre numa URL do Netlify |
| 1. Site público | Tema verde, amarelo e branco; página inicial com dados do posto, Como chegar e botão de WhatsApp; /privacidade em rascunho; dados estruturados GasStation | A página abre rápido no celular, em uma URL de teste, com os dados reais |
| 2. Banco e frentistas | Migrações, RLS, login do admin e cadastro de frentistas com foto | O dono entra no painel, cadastra um frentista e a foto aparece no site de teste |
| 3. Feedback | /avaliar com nome e telefone, escolha por foto, estrelas e texto; Netlify Function que valida, confere o Turnstile, limita os envios e grava; tela de agradecimento com o contato do posto | Um feedback enviado aparece no banco; telefone inválido e envio repetido são barrados |
| 4. Painel | Resumo, lista de feedbacks com filtros, contatos com exportação vCard e CSV, configurações | Três contatos de teste exportados entram na agenda do celular do posto e viram contatos no WhatsApp Business |
| 5. LGPD e segurança | Textos finais de consentimento e privacidade, pedido de exclusão, termo de imagem dos frentistas, MFA do admin, backup, revisão das RLS | Um advogado ou contador revisou os textos; os alertas de segurança do Supabase estão zerados |
| 6. Lançamento | Domínio no ar, link no Google Meu Negócio, QR code nas bombas e no balcão, treino do dono | Dez clientes reais avaliaram no próprio celular sem ajuda |
| 7. Depois | Preços do dia, relatório mensal por frentista, link do Canal do WhatsApp | Decidido pelo dono após um mês de uso |

## CLAUDE.md e prompts para o Claude Code

Com o CLAUDE.md abaixo na raiz do repositório e este plano salvo como PLANO.md, o Claude Code trabalha uma fase por vez sem perder as regras do projeto. Para isso, baixe este documento em Markdown e salve-o como PLANO.md.

### CLAUDE.md

```markdown
# Posto J Brasil — site e painel

## Projeto
Site do Auto Posto J Brasil (Rua Inácio Soares Barbosa, 1140, Cruz do Monte, Parelhas/RN). Três partes: página inicial pública, avaliação dos frentistas em /avaliar e painel em /admin. Idioma: português do Brasil. Mobile primeiro. Site simples, sem servidor próprio.

## Stack
React com Vite e TypeScript, React Router, Tailwind CSS, Supabase (Postgres, Auth, Storage) e Netlify (hospedagem e Functions). Também Zod, libphonenumber-js e Cloudflare Turnstile.

## Regras que nunca mudam
- RLS ligada em todas as tabelas. Leitura pública só em attendants (ativos) e settings. customers e feedbacks não têm policy pública.
- O feedback é gravado só pela Netlify Function em netlify/functions, com a chave service_role. Essa chave nunca vai para o código do navegador; no site entra apenas a chave pública do Supabase (VITE_SUPABASE_ANON_KEY).
- Telefone sempre em E.164 (+5584...), com índice único.
- A caixa do WhatsApp é opcional e desmarcada. O feedback não depende dela. Gravar consent_at e consent_text_version.
- Feedbacks e contatos nunca aparecem em páginas públicas.
- Sem analytics com cookies.
- Segredos só nas variáveis de ambiente do Netlify e no .env local, nunca no repositório.
- Manter public/_redirects com a linha: /* /index.html 200

## Marca
Verde, amarelo e branco (referência à bandeira). Títulos em tipografia robusta. Os dados do posto vêm da tabela settings, não do código.

## Como trabalhar
Uma fase por vez, na ordem do PLANO.md. Antes de codar, liste os arquivos que vai criar. Para testar a função localmente, use netlify dev. Ao terminar, rode lint, build e testes e diga o que testar no celular.
```

### Prompts por fase

1. **Fase 0.** Crie o projeto React com Vite e TypeScript neste repositório, com React Router, Tailwind, ESLint e .env.example. Crie também public/_redirects com a linha /* /index.html 200 e um netlify.toml com build npm run build, publish dist e functions netlify/functions. Não crie páginas ainda.
2. **Fase 1.** Monte a página inicial do posto, mobile primeiro, em verde, amarelo e branco: topo com nome e aviso de aberto ou fechado, combustíveis, serviços, endereço com botão Como chegar, botão de WhatsApp e chamada para avaliar o atendimento. Os dados saem de um arquivo settings.ts por enquanto. Coloque título, descrição e o JSON-LD GasStation no index.html e crie uma página /privacidade provisória.
3. **Fase 2.** Crie as migrações do Supabase para attendants, customers, feedbacks, settings e admins, como na seção Modelo de dados do PLANO.md, com RLS ligada: leitura pública só de attendants ativos e settings, e acesso total só para quem está na tabela admins. Crie o login do /admin com Supabase Auth e o cadastro de frentistas, com upload de foto 400×400 em WebP feito pelo navegador do admin.
4. **Fase 3.** Crie /avaliar em três passos: nome e telefone com a caixa opcional do WhatsApp, escolha do frentista pela foto, estrelas e texto. O formulário só chama a Netlify Function netlify/functions/feedback.ts, que valida com Zod, normaliza o telefone para E.164, confere o Turnstile, aplica o limite de 3 por telefone e por IP em 24 horas (IP no header x-nf-client-connection-ip) e grava com a chave service_role. Termine com a tela de agradecimento e o botão que baixa o vCard do posto.
5. **Fase 4.** Crie o painel: resumo, lista de feedbacks com filtros por frentista, nota e período, e a tela Contatos com "Exportar novos" em vCard (nomes com prefixo JB) e CSV, gerados no navegador, só de quem aceitou, marcando exported_at depois da confirmação do dono. Inclua a tela de configurações.
6. **Fase 5.** Revise a segurança: rode os alertas do Supabase, confira as RLS, ative o MFA do admin, adicione o pedido de exclusão de contato e o texto de consentimento versionado.
7. **Fase 6.** Gere o QR code do /avaliar em PNG e SVG para impressão e um checklist de lançamento.

Se o Supabase estiver conectado ao Claude Code por MCP, ele aplica as migrações e consulta os alertas de segurança sem sair do terminal.

## Decisões em aberto

O desenvolvimento pode começar com dados provisórios, mas o lançamento depende de o dono responder estas onze pendências.

| Pendência | Para que serve |
| --- | --- |
| Número de WhatsApp do posto | Botão da página inicial, cartão de contato do posto e stories |
| Celular do posto com WhatsApp Business | É nele que os contatos exportados são importados |
| Telefone fixo, e-mail, Instagram e Facebook | Rodapé e dados estruturados do Google |
| Horário de funcionamento, com ou sem 24 horas | Aviso de aberto ou fechado na página inicial |
| Bandeira e combustíveis vendidos (etanol, aditivados) | Lista de combustíveis; hoje só consta gasolina e diesel S500 e S10 |
| Serviços reais: conveniência, troca de óleo, borracharia, lavagem, hotel | O cadastro público lista conveniência, lubrificantes, pneus e hotel; confirmar o que existe |
| Frentistas: nomes de exibição, fotos e termo de imagem assinado | Tela de escolha e base legal da foto |
| Domínio (por exemplo um .com.br com o nome do posto), plano do Netlify e do Supabase (Free ou pago) e quem paga | Publicação e e-mail de privacidade |
| E-mails que acessam o painel e quem lê os feedbacks | Lista de admins e uso interno das notas |
| E-mail ou WhatsApp do canal de privacidade e prazo de guarda dos dados | Página /privacidade e pedidos de exclusão |
| Logo em alta resolução e fotos da fachada e das ilhas | Topo da página inicial |

A stack definida é React, Supabase e Netlify. As contas do Netlify, do Supabase e do domínio ficam melhor em nome do dono do posto, com o desenvolvedor como convidado, para o site continuar sendo do posto.

