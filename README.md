# IM Butantã

App web (PWA) da Igreja Metodista no Butantã: escalas dos ministérios, avisos e área de
estudos. Tudo é escrito em português do Brasil. Regras do projeto: veja a
[constituição](.specify/memory/constitution.md) e o [guia de contribuição](CONTRIBUTING.md).

## Papéis e ministérios

O app tem dois papéis de conta: **administrador** e **membro**. A liderança é **por ministério**:
quem é líder do Louvor não é líder da Recepção. O administrador cria e desativa ministérios; o líder
gerencia os participantes e decide os pedidos de entrada do próprio ministério; qualquer pessoa
pode pedir para entrar em ministérios (inclusive no cadastro) e ver os seus em *Meus ministérios*.
Quando um líder aceita o pedido de uma conta nova, a conta é ativada. Detalhes em
[`specs/002-ministerios-participantes`](specs/002-ministerios-participantes/spec.md) e na
[ADR 0006](docs/decisions/0006-lideranca-por-ministerio.md).

## Escalas dos ministérios

O líder (ou o administrador) cadastra as **funções** do ministério (vocal, violão...) e as
**aptidões** de cada participante, monta a **escala** de cada evento com as vagas (a mesma pessoa
pode ocupar mais de uma), publica e acompanha as respostas. Quem está escalado vê tudo em
*Minhas escalas*, confirma ou recusa, e pode **pedir troca** de uma vaga: a pessoa indicada aceita e
o líder aprova (veja *Pedidos de troca*). O app avisa o líder, sem bloquear, quando alguém já
confirmou outra escala no mesmo dia em outro ministério ou não é apto para a função. Não há
notificações: cada pessoa vê a versão atual ao abrir o app. Detalhes em
[`specs/003-escalas-ministerios`](specs/003-escalas-ministerios/spec.md) e na
[ADR 0007](docs/decisions/0007-escalas-tempo-e-leitura.md).

## Disponibilidade dos participantes

O líder (ou o administrador) cria uma **consulta de disponibilidade** com as datas em que precisa
de gente (uma a uma, ou "todos os domingos de dezembro"), com prazo e mensagem opcionais. Cada
participante marca, na tela *Disponibilidade*, **disponível** ou **indisponível** em cada data (as
não marcadas continuam **sem resposta**, que nunca é tratada como indisponível) e pode deixar uma
observação só para o líder. O líder acompanha tudo numa **grade** (por data no celular, em tabela no
computador), com o total de disponíveis por data e por função, quem ainda não respondeu e as
observações; também pode preencher a resposta de quem respondeu por outro meio. Ao escalar alguém
numa data coberta por uma consulta, o app mostra a resposta da pessoa e avisa, sem bloquear, quando
ela está indisponível ou sem resposta. Detalhes em
[`specs/004-disponibilidade-participantes`](specs/004-disponibilidade-participantes/spec.md) e na
[ADR 0008](docs/decisions/0008-disponibilidade-prazo-e-ausencia.md).

## Geração automática de escalas do Louvor

Para o ministério chamado **Louvor**, o líder (ou o administrador) ganha o atalho *Louvor: escalas
automáticas*. Ele cadastra o **sexo** dos participantes, **grupos familiares**, **dependências** e
**exceções de acúmulo**, escolhe uma consulta de disponibilidade e as datas, informa (se quiser) os
ministros e as restrições do mês, e o app gera **escalas em rascunho** aplicando as regras do
ministério, sem inteligência artificial e sempre com o mesmo resultado para os mesmos dados. Depois
mostra as **limitações** (vagas em aberto e o motivo), o **relatório de participações** do mês e a
**conferência**, que sempre usa as escalas atuais e só diz "sem pendências" quando nenhuma regra
obrigatória foi descumprida. As regras são dados do ministério, na tela *Regras do Louvor*.
Só líder e administrador veem tudo isso.
Detalhes em [`specs/005-geracao-escalas-louvor`](specs/005-geracao-escalas-louvor/spec.md) e nas
ADRs [0009](docs/decisions/0009-motor-de-geracao-fora-do-banco.md) e
[0010](docs/decisions/0010-dados-reais-so-locais.md).

### Testar com dados de um mês, sem expor ninguém

O repositório é público, então **dados reais nunca vão para o Git**. Para ver o gerador rodando:

```bash
npm run louvor:local -- scripts/louvor/exemplo-ficticio.json          # em memória; saídas em dados-locais/saida/
npm run louvor:carregar-local -- scripts/louvor/exemplo-ficticio.json # leva o arquivo ao Supabase LOCAL (precisa de supabase start)
```

Com dados reais, use um arquivo em `dados-locais/` (pasta ignorada pelo Git e protegida por teste).
O exemplo fictício tem o formato esperado; o contrato está em
[`contracts/dados-locais.md`](specs/005-geracao-escalas-louvor/contracts/dados-locais.md).

## Regras editáveis do Louvor

O líder (ou o administrador) edita as regras da geração **sem programar**, com segurança:

1. **Versão em edição**: ele começa uma edição, que nasce como cópia da **versão vigente**, e altera
   parâmetros, classificação (nos limites de participações), ativação, prioridades e observações, ou cria
   um limite de participações por função. Nada muda na geração nem na conferência até publicar.
2. **Testar antes de publicar**: escolhe uma consulta e as datas de um mês e vê o resultado com as regras
   em edição **ao lado** do das regras vigentes, com as diferenças destacadas. O teste não cria escalas
   nem grava nada.
3. **Publicar e voltar atrás**: a publicação cria a **versão 2, 3...** e ela passa a valer; as versões
   antigas ficam no **histórico** (com o que mudou, em texto) e podem ser **restauradas**. A geração
   registra qual versão das regras usou.
4. **Exportar e importar**: o app exporta um arquivo JSON (ou um texto pronto, o *prompt*) para o líder
   levar a uma **IA externa** pedir alterações, e importa o arquivo devolvido, validando-o e mostrando as
   diferenças. **O app não chama nenhuma IA**, e o arquivo **não leva dados de pessoas** (só regras).

Só líder e administrador usam tudo isso. As regras essenciais (como "só entra quem marcou disponível")
têm parâmetros ajustáveis, mas não podem ser desativadas. Novos *tipos* de regra exigem desenvolvimento.
Detalhes em [`specs/006-regras-editaveis-louvor`](specs/006-regras-editaveis-louvor/spec.md) e nas ADRs
[0011](docs/decisions/0011-regras-versionadas-e-motor.md) e
[0012](docs/decisions/0012-arquivo-de-regras-para-ia-externa.md).

> **Implantação**: a migração desta funcionalidade muda a assinatura de `salvar_geracao`. Entre a
> aplicação da migração (merge em `develop` ou `main`) e o deploy do app novo, gerar escalas falha com
> uma mensagem de erro, sem dado parcial; basta esperar o deploy terminar.

## Avisos da igreja e dos ministérios

O administrador (avisos gerais e de qualquer ministério) e o líder (os do ministério que lidera)
criam, editam, publicam, arquivam e excluem **avisos**: título, texto com formatação simples
(negrito, listas e links), imagem opcional com descrição, **validade** (depois dela o aviso vai
sozinho para *Arquivados*), **fixado** (no máximo 3 publicados por escopo: o geral e cada ministério) e,
só no geral e só para o administrador, **público** (aparece na página pública, abaixo). O
aviso nasce como rascunho e pode ser visualizado como os leitores o verão. Todo membro com conta
aprovada lê, em *Avisos*, os gerais e os dos ministérios de que participa; quem sai de um ministério
deixa de ver os dele na hora. Desativar um ministério arquiva os avisos publicados dele (reativar
não os republica). A tela inicial mostra até cinco, com o acesso à lista completa e à seção *Arquivados*.

**Acesso por linha**: a regra de quem pode ler cada aviso está no banco (RLS e uma função única) e é
provada por uma **matriz de 13 papéis** (administrador, líder do ministério, líder de outro ministério,
participante, membro de fora, ex-participante, conta pendente, entre outros) em três camadas: pgTAP
(`supabase/tests/077` a `091`), integração pela API pública (`tests/integration/avisos-*`) e telas.
A matriz está em
[`specs/007-informativos-igreja-ministerios/contracts/matriz-permissoes.md`](specs/007-informativos-igreja-ministerios/contracts/matriz-permissoes.md).
Detalhes em [`specs/007-informativos-igreja-ministerios`](specs/007-informativos-igreja-ministerios/spec.md)
e nas ADRs [0013](docs/decisions/0013-informativos-acesso-por-linha.md) e
[0014](docs/decisions/0014-informativos-imagem-e-texto.md).

## Página pública de avisos

Qualquer pessoa, **sem login**, lê em **`/avisos-publicos`** os avisos **gerais, publicados, marcados como
"público" e dentro da validade**: lista (fixados no topo, 10 por vez com "Carregar mais"), aviso completo por
**link permanente** (`/avisos-publicos/<id>`) e **prévia** (título, trecho e imagem) ao colar o link em aplicativos
de mensagem. Tudo que não é público (rascunho, de ministério, não marcado, arquivado, vencido, excluído) dá o mesmo
**404 "Aviso não disponível"**. O administrador usa **"Copiar link público"** em *Gerenciar avisos*. Para
**retirar**: desmarcar "público", arquivar, deixar vencer ou excluir; a retirada vale na hora na lista e no link e em
**no máximo 5 minutos** na imagem (único cache, na rede de distribuição). A página **não usa cookies, não rastreia e
não coleta dados** de quem a visita.

**Acesso mínimo**: o visitante não tem permissão em **nenhuma tabela**; ele só executa 3 funções do banco que devolvem
as colunas certas (ADR [0015](docs/decisions/0015-informativos-publicos-acesso-por-funcoes.md)). Provado em três
camadas: pgTAP (`supabase/tests/092` a `096`, com a **fotografia de privilégios** do `anon` no `095`), API real
(`tests/integration/avisos-publicos-api.test.ts`) e telas (`tests/e2e/avisos-publicos-*`). A matriz está em
[`specs/008-pagina-publica-informativos/contracts/matriz-acesso-publico.md`](specs/008-pagina-publica-informativos/contracts/matriz-acesso-publico.md).

**Alerta mensal**: como a página pública é aberta a qualquer pessoa, olhe uma vez por mês o **Egress do Supabase** e a
**banda da Vercel** (planos gratuitos); se passar de ~2,5 GB, veja a "alavanca" na ADR 0015.

## Estudos

Administradores (estudos gerais e de qualquer ministério) e líderes (os do ministério que lideram) criam **estudos**:
título, resumo, capa opcional e um conteúdo de **blocos** de texto (negrito, itálico, títulos, listas e links), **vídeo do
YouTube** e **fotos** (toda foto com descrição para leitor de tela, no máximo 20 por estudo contando a capa). Os blocos sobem,
descem e saem por botões; o estudo nasce como rascunho, tem prévia, e pode ser publicado, voltar a rascunho, arquivado,
desarquivado e excluído. Todo membro com **conta aprovada** lê, em *Estudos*, os gerais e os dos ministérios de que participa
(10 por vez, com busca por título, filtros e a seção *Arquivados*); quem não está logado não vê nenhum estudo, nem pelo endereço.
Desativar um ministério arquiva os estudos publicados dele por um gatilho do banco (reativar não republica nada).

**Privacidade**: o app não registra quem leu ou assistiu. Só o **servidor** conversa com o YouTube (confere o vídeo e guarda a
imagem de pré-visualização); o aparelho de quem lê só contacta o YouTube **depois do toque em Assistir**, em modo de privacidade
reforçada. As fotos são reduzidas no navegador antes de subir e entregues por uma rota protegida pela sessão, com cache de um ano.

**Acesso por linha**: como nos avisos, a regra de quem lê e quem gerencia está no banco (RLS e funções únicas). Provado em
três camadas: pgTAP (`supabase/tests/097` a `105`), API real (`tests/integration/estudos-*`) e telas (`tests/e2e/estudos-*`). A
matriz está em [`specs/010-estudos-texto-video-fotos/contracts/matriz-permissoes.md`](specs/010-estudos-texto-video-fotos/contracts/matriz-permissoes.md);
detalhes em [`specs/010-estudos-texto-video-fotos`](specs/010-estudos-texto-video-fotos/spec.md) e nas ADRs
[0017](docs/decisions/0017-estudos-acesso-herdado-espera-de-imagens-e-video.md) e
[0018](docs/decisions/0018-estudos-gatilho-ao-desativar-ministerio.md).

**Testes de vídeo sem internet**: o servidor do app consulta o YouTube pelos endereços das variáveis `YOUTUBE_OEMBED_URL` e
`YOUTUBE_IMAGENS_URL` (só no servidor; o padrão são os endereços reais e **não é preciso defini-las**). O Playwright sobe um
"YouTube falso" local (`tests/e2e/apoio/youtube-falso.ts`) e aponta as duas variáveis para ele. Os tempos de CS-007
(`estudos-desempenho`) só valem no servidor de produção: `npm run build` e `CI=1 npx playwright test estudos-desempenho`.

## Bíblia (em implementação)

A tela `/biblia` (feature 030) lê a **Bíblia Livre (BLIVRE TR, 2018.2.0, CC BY 3.0 BR)**, versão de entrega ([ADR 0043](docs/decisions/0043-biblia-blivre-entrega-nvi-ntlh-extensoes.md)),
com o crédito e os links da licença junto ao texto; só pessoa autenticada lê, um capítulo por vez, no servidor. **NVI (© Biblica) e NTLH (© SBB)** são extensões futuras
que **só entram com a permissão escrita dos titulares** (gate G-NVI-NTLH, [ADR 0042](docs/decisions/0042-biblia-nvi-ntlh-escopo.md)); a Almeida 1911 está fora.
Para ter o texto no banco local: `npx tsx scripts/biblia/baixar-blivre.ts` (só o asset oficial, SHA-256 fixado) e `npx tsx scripts/biblia/importar-supabase.ts --versao blivre-2018-tr`.
**Este repositório é público: nenhum texto bíblico real nem asset real entra no Git** (arquivos locais ficam em `dados-locais/`, ignorado). A rotina
`scripts/biblia/importar-supabase.ts` grava só no Supabase local (NVI/NTLH recusam rodar sem a autorização escrita registrada). Nenhum dado pessoal é guardado nem sincronizado sem
consentimento específico da pessoa; detalhes em [docs/privacidade-biblia.md](docs/privacidade-biblia.md) e no
[ADR 0040](docs/decisions/0040-biblia-no-app.md) e [ADR 0041](docs/decisions/0041-biblia-uma-versao-blivre.md).

## Tecnologias

- Next.js 16 (App Router) + TypeScript + Tailwind CSS, hospedado na Vercel
- Supabase: autenticação (Google e email/senha) e banco Postgres com RLS
- Testes: Vitest (unitários e, em `npm run test:integracao`, concorrência com duas sessões reais), pgTAP (banco) e Playwright (ponta a ponta)

Decisões e o porquê delas ficam em [`docs/decisions/`](docs/decisions/).

## Como rodar localmente

Pré-requisitos: Node.js 22 ou superior, Docker Desktop aberto e npm.

```bash
npm install
cp .env.example .env.local        # depois preencha a chave exibida pelo comando abaixo
npx supabase start                # sobe banco, autenticação e caixa de emails de teste
npx supabase db reset             # aplica as migrações e as contas de teste (seed)
npm run dev                       # abre em http://localhost:3000
```

O `supabase start` mostra a URL do projeto local e a chave pública (`anon`/`publishable`):
copie-a para `NEXT_PUBLIC_SUPABASE_ANON_KEY` em `.env.local`. Também crie
`supabase/.env` com `SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_ID` e
`SUPABASE_AUTH_EXTERNAL_GOOGLE_SECRET` (valores quaisquer bastam para rodar sem Google real).

Os emails de confirmação e de recuperação de senha **não são enviados de verdade** localmente:
abra a caixa de emails de teste (Mailpit) no endereço que o `supabase start` mostra.

## Testes

```bash
npm run lint         # estilo do código
npm run typecheck    # tipos TypeScript
npm test             # testes unitários (Vitest)
npm run test:db      # testes das regras do banco (pgTAP)
npm run test:integracao # concorrência (escalas, disponibilidade, geração do Louvor e fixados) e as matrizes de permissões dos avisos e dos estudos pela API, com sessões reais (exige supabase start)
npm run test:e2e     # e2e (Playwright) das áreas que a mudança toca, no BUILD DE PRODUÇÃO: é o padrão (veja abaixo)
npm run test:e2e:completo # e2e de tudo, no build de produção (~12 min)
npm run test:e2e:dev # e2e no servidor de desenvolvimento: LENTO e com falhas falsas; só para depurar um teste
```

## Estrutura

```text
src/app/          telas e rotas (grupos: (publico), (situacao), (app), (legal); avisos-publicos/ é aberta a visitantes)
src/lib/          regras e consultas por área (escalas, louvor, avisos...), clientes Supabase e permissões
src/components/   componentes de interface
supabase/         configuração, migrações SQL, dados de teste e testes de banco
tests/            testes unitários, de integração e ponta a ponta
scripts/          geração do Louvor no computador e instrumentos de medição (auditoria)
specs/            especificações, planos e tarefas (Spec Kit)
docs/decisions/   registros de decisão (ADR)
docs/auditoria/   relatório e medições da auditoria de desempenho
```

O [guia de estrutura](docs/estrutura.md) diz onde fica cada área e o que ler para cada tipo de tarefa. O [guia de navegação e padrões de tela](docs/navegacao-e-padroes.md) diz onde cada tela nova entra e qual padrão usar.

**e2e: o padrão é o build de produção.** `npm run test:e2e` faz o build, escolhe os arquivos pela mesma regra da CI
(`.github/mapa-de-areas.json`, mudanças desde `origin/develop`, inclusive as não commitadas) e roda contra `npm run start`. O
servidor de desenvolvimento compila cada tela na 1ª visita e estoura o tempo dos testes (1,9 h e dezenas de falhas falsas,
contra ~12 min em produção); por isso `playwright.config.ts` só o usa com `E2E_DEV=1` (`npm run test:e2e:dev`) e um teste
(`tests/unit/e2e-padrao-producao.test.ts`) falha se esse padrão for desfeito. Opções: `-- --listar` (só mostra), `-- --base HEAD~3`,
`-- --completa`, `-- --sem-build`, `-- --reset-banco` (`supabase db reset`; **apaga o banco local**, por isso nunca é automático).
Os testes alteram dados do seed: se um falhar só por estado antigo (ex.: papel de um usuário), rode com `--reset-banco`. Mexer em
arquivo "global" (`package.json`, `src/app/(app)/layout.tsx`…) escolhe a suíte completa, como na CI.

Os testes e2e rodam em dois projetos do Playwright: `celular` (Pixel 7) e `computador` (1280×800, arquivos `*.computador.spec.ts`).

## Primeiro administrador

Ninguém vira administrador sozinho. O email do dono do projeto é inserido em
`administradores_iniciais` em cada ambiente (ver
[ADR 0002](docs/decisions/0002-administrador-inicial.md)); ao confirmar esse email, a conta
nasce aprovada como administradora.

## Publicação

`main` é produção (Vercel Production + projeto Supabase de produção); `develop` e as branches de
feature usam o ambiente de desenvolvimento (Vercel Preview + projeto Supabase de
desenvolvimento). As migrações do banco vão para cada projeto por um workflow do GitHub Actions
ao fazer merge na branch acompanhada ([ADR 0005](docs/decisions/0005-migracoes-automatizadas.md);
a integração nativa citada na [ADR 0003](docs/decisions/0003-implantacao-de-migracoes.md) não
funcionou no plano gratuito).
Checklist de configuração dos ambientes online em
[`specs/001-login-papeis-acesso/quickstart.md`](specs/001-login-papeis-acesso/quickstart.md).

**Criando uma migração nova:** `npx supabase migration new nome_curto` (gera o arquivo com data e
hora) e teste com `npx supabase db reset && npm run test:db`. Nunca edite uma migração já aplicada
em ambiente online; crie uma nova.

## Problemas comuns nos ambientes online

- **Cadastro por email mostra "Algo deu errado":** quase sempre é o SMTP (envio do email de
  confirmação). O motivo real está em *Supabase → Logs → Auth* e no log da Vercel
  (`[auth] erro sem tradução`). Passo a passo em
  [`quickstart.md`](specs/001-login-papeis-acesso/quickstart.md#se-o-cadastro-por-email-falhar-com-algo-deu-errado).
- **Google mostra `redirect_uri_mismatch`:** falta a URL de retorno do projeto Supabase em uso nas
  *URIs de redirecionamento autorizadas* do Google Cloud (cada ambiente tem a sua).
- **Tela "Não foi possível carregar a sua conta":** o perfil não pôde ser lido, em geral porque as
  migrações não foram aplicadas naquele projeto Supabase.

## Quiz dos estudos

Quem gerencia um estudo pode juntar a ele um **quiz** de até 20 perguntas de múltipla escolha (2 a 5 alternativas, uma correta e uma
explicação opcional). O quiz nasce como rascunho, tem **prévia** que não conta e, publicado, aparece no fim do estudo para quem pode
lê-lo. O leitor responde uma pergunta por vez no celular, vê "Você acertou X de Y" com a correção de cada pergunta (texto e símbolo, nunca
só cor), pode refazer quantas vezes quiser e vê a **última e a melhor** pontuação **só dele**. As respostas em andamento ficam no aparelho
(apagadas ao tocar em Sair).

**Privacidade e gabarito**: o gabarito mora em uma tabela sem nenhuma permissão (só funções do banco a leem), então não chega ao
leitor antes do envio nem por acesso direto. Ninguém, nem administrador, vê o resultado de outra pessoa; quem gerencia vê só um
**resumo** (quantas pessoas responderam e a média), e só com **3 ou mais pessoas**. Decisões em
[ADR 0019](docs/decisions/0019-quiz-gabarito-fechado-versao-e-resultados-do-dono.md).

**Como rodar os testes do quiz**: `npx supabase test db` (pgTAP `106` a `114`), `npm run test:integracao` (`tests/integration/quiz-*`:
acesso pela API, privacidade e envios simultâneos) e `npx playwright test quiz-` (telas, em celular). A matriz de permissões e as
sabotagens que provam que os testes pegam erro de verdade estão em
[`specs/011-quiz-estudos/contracts/matriz-permissoes.md`](specs/011-quiz-estudos/contracts/matriz-permissoes.md).

## Notificações, lembretes e notificações no aparelho

Cada pessoa recebe **notificações** dentro do app (sino no cabeçalho e tela **Notificações**) quando é escalada, recebe um pedido de troca, uma consulta é aberta, sai um aviso ou
estudo, e **lembretes** antes de uma escala (véspera, entre 8h e 10h; três dias antes, se ainda não respondeu) e do prazo de uma consulta. Se quiser, ativa os **notificações no
aparelho** (Web Push) em **Conta → Preferências de notificações**; o texto na tela de bloqueio é genérico, sem nomes nem títulos. Notificações ficam 90 dias. Decisões no
[ADR 0024](docs/decisions/0024-avisos-e-aparelhos.md).

**Variáveis** (só os nomes estão em `.env.example`; nunca versione valores): `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_ASSUNTO`,
`SEGREDO_ENVIO_NOTIFICACOES` e `SUPABASE_SERVICE_ROLE_KEY` (esta só a rota de envio usa). Gere as chaves VAPID uma vez por ambiente com `npx web-push generate-vapid-keys`
(trocar a chave invalida todos os aparelhos ativados).

**Testar localmente**: `npm run build && npm start` (o service worker só registra em produção), ative em *Preferências de notificações*, crie uma notificação e chame a rota com o
segredo local: `curl -X POST -H "Authorization: Bearer $SEGREDO_ENVIO_NOTIFICACOES" http://localhost:3000/api/notificacoes/enviar`. Os testes automáticos usam envio falso
(`NOTIFICACOES_ENVIADOR_DE_TESTE=1`, só no Playwright). Rode `npx supabase db reset` antes de `npm run test:db` se acabou de rodar `npm run test:integracao`.

**Ligar em produção** (uma vez por ambiente, à mão): (1) definir as cinco variáveis na Vercel; (2) no Vault do Supabase, criar os segredos `url_envio_notificacoes`
(endereço do app + `/api/notificacoes/enviar`) e `segredo_envio_notificacoes` (o mesmo valor de `SEGREDO_ENVIO_NOTIFICACOES`), por exemplo com
`select vault.create_secret('<valor>', 'url_envio_notificacoes');`; (3) reconferir os limites gratuitos (tabela no ADR 0024) e a pausa do projeto gratuito por inatividade;
(4) testar com um aparelho real (Android e iPhone com o app instalado na tela inicial) usando "Enviar notificação de teste". Sem o Vault, o agendador não envia nada,
mas as notificações e lembretes continuam aparecendo no app.
