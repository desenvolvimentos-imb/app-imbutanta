# Pesquisa e Decisões: Notificações, Lembretes e Avisos no Celular

Nenhum item ficou como "NEEDS CLARIFICATION". Cada decisão tem o motivo e o que foi descartado. Os limites gratuitos citados devem ser **reconferidos nas páginas
oficiais** no dia de ligar em produção (planos mudam); a tarefa de ativação em produção inclui essa conferência.

## D1. Onde nascem os avisos: gatilhos no banco

- **Decisão**: cada acontecimento (publicar escala, pedir troca, abrir consulta, publicar informativo ou estudo, pedir entrada, nova conta) cria seus avisos por
  **gatilhos no banco**, na **mesma transação** do acontecimento, chamando uma função interna única `criar_aviso(...)`.
- **Por quê**: o projeto já guarda regras no banco (ADR 0007, 0013, 0019). Gatilho cobre qualquer caminho (tela, função, correção manual) e é atômico: ou o
  acontecimento e o aviso acontecem, ou nenhum dos dois (constituição, princípio III). O código do app não precisa lembrar de "avisar" em cada ação futura.
- **Descartado**: criar o aviso no código da Server Action (um caminho esquecido = pessoa não avisada; dois passos fora da transação); fila externa (serviço novo).

## D2. Forma do aviso: tipo + dados mínimos, texto montado no app, sem nome de pessoas

- **Decisão**: o aviso guarda `tipo` (lista fechada), `categoria`, `dados` (`jsonb` pequeno: evento, data, horário, nome do ministério, título do conteúdo) e `link`.
  A **mensagem** que a pessoa lê é montada no app por uma função pura (`mensagem.ts`) a partir de tipo + dados; o **texto genérico do aparelho** sai de outra
  tabela de textos (`texto-aparelho.ts`) que só recebe o **tipo**. Nenhum aviso guarda nome de outra pessoa, sexo ou telefone (RF-045).
- **Por quê**: um único lugar para redação, testável sem banco; o texto do aparelho **não consegue** vazar título porque nunca o recebe (RF-036 por construção).
  Sem nome de outra pessoa, a cópia de "Meus dados" continua sem identificar terceiros (regra da 014). "Você recebeu um pedido de troca" basta: o detalhe e o nome
  aparecem na tela de pedidos, onde o acesso já é controlado.
- **Descartado**: guardar a frase pronta em SQL (redação duplicada, difícil de testar); guardar o nome de quem pediu a troca (identifica terceiro na cópia).

## D3. Sem aviso duplicado: chave de deduplicação

- **Decisão**: coluna `chave` com `unique (perfil_id, chave)` e `insert ... on conflict do nothing`. A chave descreve **o acontecimento**, por exemplo
  `escala-incluida:<escala>`, `escala-alterada:<escala>:<data>T<hora>`, `lembrete-vespera:<escala>:<data>T<hora>`, `consulta-aberta:<consulta>`,
  `lembrete-prazo:<consulta>:<prazo>`, `troca-pedida:<pedido>`, `informativo-novo:<id>`.
- **Por quê**: RF-016 e RF-020. A rotina de lembretes pode rodar de hora em hora sem repetir; salvar a escala sem mudar data não gera nada; mudar a data gera chave nova
  e, portanto, lembretes novos para a nova data (spec, história 4, cenário 5). Funciona também com duas abas ou duas execuções ao mesmo tempo.
- **Descartado**: tabela separada de "lembretes já gerados" (a própria chave já é esse registro); conferir "já existe?" antes de inserir (corrida entre duas execuções).

## D4. Aviso que pede ação some da contagem quando a pessoa age

- **Decisão**: o aviso guarda `resolvido_em`. **Gatilhos** nas tabelas onde a pessoa age (`respostas_escala`, `pedidos_troca`, `respostas_disponibilidade`) marcam como
  resolvidos os avisos de ação daquela pessoa e daquele alvo. A contagem do sino é "não lidos e não resolvidos".
- **Por quê**: RF-006. Resolver no gatilho vale para qualquer caminho de resposta (inclusive por líder preenchendo disponibilidade pela pessoa) e não depende de a pessoa
  abrir o aviso. Lembretes de "falta responder" também resolvem ao responder.
- **Descartado**: calcular "resolvido" na leitura (junta várias tabelas em toda abertura do sino; a auditoria 009 mostrou que cada consulta pesa).

## D5. Retirada por troca aprovada não gera aviso de retirada

- **Decisão**: o gatilho de `vagas_escala` não cria "retirada" quando a vaga muda de pessoa e existe pedido de troca pendente da pessoa que sai para a que entra nessa
  vaga. Nesse caso o aviso de resultado da troca (RF-010) já informa; a pessoa que entra recebe "foi escalada".
- **Por quê**: ao aprovar, a função de troca atualiza a vaga **antes** de marcar o pedido como aprovado; nesse instante o pedido ainda está pendente, então a regra é
  verificável sem editar a função antiga (migração aplicada não se edita). Evita dois avisos para o mesmo fato.
- **Descartado**: reescrever a função de aprovação; apagar avisos "da mesma transação" depois.

## D6. Preferências: uma linha por (categoria, canal); "No app" desligado impede também o aviso no aparelho

- **Decisão**: tabela `preferencias_aviso (perfil_id, categoria, canal, ligado)` guarda **só o que a pessoa mudou**; os padrões moram numa função `preferencia_efetiva`
  (banco) e num espelho em TypeScript, com teste que confere que são iguais. O lembrete de escala (véspera, três dias, ambos) e o convite de ativação ficam em
  `configuracoes_aviso`. O canal é um valor de lista (`app`, `aparelho`): **acrescentar WhatsApp depois é acrescentar um valor e um enviador**, sem mudar o que a pessoa vê.
  Se "No app" está desligado, não há aviso e, portanto, nada vai ao aparelho; a tela mostra "No aparelho" desabilitado nesse caso, com a explicação.
- **Por quê**: RF-023 a RF-026 e RF-041. Guardar só mudanças torna "ligar de novo não recria nada" natural e evita criar 10 linhas por pessoa no cadastro. Ligar o aparelho
  sem o app não faria sentido (o aviso é o que o aparelho entrega e o que a pessoa abre ao tocar).
- **Registrado na spec** (Premissas): "No app" desligado desabilita "No aparelho" na tela.
- **Descartado**: colunas `no_app`/`no_aparelho` por categoria (WhatsApp exigiria nova coluna e mexer na tela); semear linhas no cadastro (migração de dados e gatilho a mais).

## D7. Entrega no aparelho: Web Push com a biblioteca `web-push`

- **Decisão**: envio pelo **Web Push** do navegador (padrão aberto, chaves **VAPID**), com a biblioteca `web-push` (a mesma que o guia do Next 16 usa no capítulo de PWA)
  numa rota do servidor. O service worker existente ganha os eventos `push` e `notificationclick`; continua **sem cache** de páginas.
- **Custo**: sem cobrança do app; os serviços de entrega são dos fabricantes (Google, Apple, Mozilla). Respeita o princípio VI.
- **Service worker em desenvolvimento**: `RegistrarServiceWorker` continua registrando **só em produção** (o service worker não faz cache, mas manter o registro fora do `npm run dev` evita comportamento confuso). Para experimentar a ativação no computador, usar `npm run build && npm start` (quickstart, cenário 5).
- **Plataformas**: Android e computador (Chrome, Edge, Firefox) funcionam no navegador; **iPhone e iPad só com o app instalado na tela inicial** (iOS 16.4 ou mais) e só
  depois de a pessoa tocar no botão (a regra do sistema coincide com a da spec). Safari no Mac funciona a partir do macOS 13.
- **Dependência nova**: `web-push` (licença MIT, uma só). Fazer a criptografia do Web Push à mão exigiria código de segurança próprio, o que a constituição desaconselha
  (princípio II: preferir o pronto). Justificada no ADR 0024.
- **Descartado**: Firebase/OneSignal (serviço de terceiros com dados da pessoa e conta a mais); escrever o protocolo com `crypto` (risco de erro).

## D8. Quem dispara o envio e os lembretes: pg_cron e pg_net do próprio Supabase

- **Decisão**: dois trabalhos agendados **dentro do banco** (extensões `pg_cron` e `pg_net` do Supabase, gratuitas em todos os planos):
  1. a cada **2 minutos**, `disparar_envio_avisos()`: se há entrega pendente vencida, faz uma chamada HTTPS à rota `/api/avisos/enviar` (com segredo); sem pendência, não chama;
  2. a cada 30 minutos, `gerar_lembretes()` (SQL puro, sem HTTP, só age na janela 8h–10h de São Paulo); uma vez por dia, `limpar_avisos_antigos()` (90 dias).
  O endereço do app e o segredo ficam no **Vault** do Supabase, configurados **à mão uma vez por ambiente** (nunca em migração). Sem o Vault configurado (banco local,
  CI), a função não faz nada.
- **Por quê**: o prazo "em até alguns minutos" (RF-038) e a janela de lembretes pedem agendamento de minutos. Lembretes e limpeza são SQL e não dependem do app estar no ar.
- **Descartado**: **Vercel Cron** (no plano gratuito só roda uma vez por dia, não serve para "alguns minutos"); **GitHub Actions agendado** (o agendamento atrasa dezenas de
  minutos em horários cheios e acopla o produto à plataforma de código); **Edge Function do Supabase** (segundo ambiente de execução e de implantação, fora do pipeline de migrações
  e fora do Supabase local usado em CI); chamar o envio no fim de cada Server Action (não cobre lembretes nem gatilhos de banco).
- **Limites gratuitos registrados** (princípio VI; conferidos em **2026-12-08** nas páginas oficiais; reconferir no dia de ligar em produção):

| Serviço | O que usamos | Limite gratuito conhecido | Uso previsto | O que acontece ao passar |
|---|---|---|---|---|
| Supabase (plano gratuito) | `pg_cron`, `pg_net`, Vault, banco | Não encontrei limite numérico publicado para `pg_cron`/`pg_net`/Vault no plano gratuito; vale o limite geral do projeto (banco e tráfego). **Projeto pausado após cerca de 7 dias com pouca atividade no banco** ([Project Pausing](https://supabase.com/docs/guides/platform/free-project-pausing)) | no máximo 720 verificações por dia (a cada 2 min, em SQL puro) e uma chamada HTTP só quando há envio pendente; dezenas de avisos por dia | Projeto **pausado**: nada é gerado nem enviado até a retomada manual. Com uso diário da igreja o banco não fica parado, mas **não está confirmado** que a atividade do `pg_cron` evite a pausa; por isso o ADR 0024 registra o risco e o que fazer (retomar o projeto pelo painel; o Supabase avisa por e-mail cerca de uma semana antes) |
| Vercel (Hobby) | uma Function (`/api/avisos/enviar`) | 1.000.000 de invocações por mês na Function ([limites](https://vercel.com/docs/limits)); plano **para uso pessoal e não comercial** (decisão já assumida no ADR 0001) | no máximo ~720 por dia (só quando há envio pendente, em geral bem menos): bem abaixo do teto | Ao estourar um limite o recurso fica indisponível por até 30 dias; os avisos continuam no app e os envios pendentes saem quando voltar |
| Vercel Cron | **não usado** | a documentação mais recente do plano Hobby diz **uma execução por dia**; outra página sugere intervalos menores, sem confirmação | — | Descartado: não dependemos de comportamento incerto |
| Web Push (Google, Apple, Mozilla) | entrega ao aparelho | sem cobrança do app; cada fabricante aplica limites por abuso, não por volume pequeno | até 5 aparelhos por pessoa | Falha de entrega não afeta o aviso no app (RF-039) |
| iPhone e iPad | Web Push | só em app instalado na tela inicial e a partir do iOS 16.4; a autorização só pode ser pedida por toque direto da pessoa ([WebKit](https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/)) | — | Fora do app instalado, a tela explica como instalar (RF-030) |

- **Risco a acompanhar**: a pausa do projeto gratuito. Plano B se acontecer: retomar o projeto e, se se repetir, pedir à liderança para abrir o app com mais frequência ou registrar uma emenda para um serviço de batimento externo (fora desta funcionalidade).
- **Verificado em 2026-12-08 (T001)**: no banco local (a mesma imagem usada no CI) `pg_cron` e `pg_net` já estão em `shared_preload_libraries`; `create extension pg_cron with schema pg_catalog`, `create extension pg_net with schema extensions`, `cron.schedule`, `vault.create_secret` e `net.http_post` funcionam. Não há plano B necessário.
- **Lido em 2026-12-08 (T005)**: o guia de PWA do Next 16 confirma o uso de `web-push` com `setVapidDetails`, `NEXT_PUBLIC_VAPID_PUBLIC_KEY` e `VAPID_PRIVATE_KEY` e de `push`/`notificationclick` no service worker; nada diverge do plano.
- **`pg_net`**: a chamada é assíncrona (não espera a rota terminar); definir tempo limite de 30 s na chamada e deixar a rota responder em no máximo 20 s.

## D9. Uma vez por aparelho: entregas reservadas no banco

- **Decisão**: ao criar um aviso, o banco cria uma linha em `entregas_aviso (aviso_id, canal, enviar_apos, enviada_em)` para cada canal fora do app que a pessoa ligou.
  A rota de envio pede `reservar_entregas_aviso(limite)` (só `service_role`), que, numa única instrução, marca `enviada_em` e devolve os avisos com os aparelhos **existentes
  naquele instante** (`for update skip locked`). Quem reserva é o único a enviar; duas execuções simultâneas nunca enviam o mesmo aviso.
- **Por quê**: RF-035 ("uma vez por aparelho") e RF-039 (falha não repete indefinidamente). Aparelho ativado **depois** da criação do aviso não recebe o aviso antigo (o que
  seria estranho). Falha temporária de um aparelho perde só aquela entrega (o aviso continua no app, RF-039); tentativa repetida seria código a mais para um ganho pequeno.
- **Descartado**: linha por aparelho por aviso (mais escrita e mais tabelas por um ganho que a reserva atômica já dá); reenvio automático com contagem de tentativas (YAGNI).

## D10. Janela de silêncio e fuso

- **Decisão**: função pura `entrega_apos_de(criado_em)`: em horário de São Paulo, de 22h até 6h59 a entrega vale **às 7h** (do mesmo dia ou do seguinte); nos demais horários vale
  na hora. Só afeta `entregas_aviso.enviar_apos`; o aviso no app aparece na hora (RF-038). Todas as comparações de data e hora usam `America/Sao_Paulo`.
- **Por quê**: um só lugar, testável com horários fixos (inclusive 21h59, 22h00, 6h59, 7h00 e viradas de dia).

## D11. Aparelhos: dados técnicos em tabela fechada, ativação pelo servidor, limpeza em três situações

- **Decisão**: `aparelhos_aviso` guarda `endpoint`, `chave_p256dh`, `chave_auth` (dados técnicos), `nome`, `ativado_em`, `estado`. **Fechada** (sem política, sem permissão a
  `authenticated`), como `dados_pessoais` (ADR 0021): a tela lê só `id, nome, ativado_em, estado` pela função `listar_aparelhos_aviso()`; a cópia idem. O limite de **cinco
  aparelhos** é conferido na função de ativação, com trava por pessoa (duas abas não furam). O nome ("iPhone, Safari") é montado **no navegador** a partir do que o
  próprio aparelho informa e é limpo e limitado no banco (60 caracteres).
- **Saída da conta**: o botão "Sair" remove o aparelho atual antes de encerrar a sessão (o formulário leva o endereço de envio do aparelho). Como a internet pode falhar nesse
  momento, há **proteção dupla**: ao abrir o app logado, o navegador chama `sincronizar_aparelho_aviso(endpoint, permissão)`; se aquele endereço estava ligado a **outra** conta, a linha
  é removida (quem sabe o endereço está no aparelho), e se a permissão foi tirada nas configurações, o aparelho passa a "desativado". Ativar um endereço já existente passa a posse para
  a pessoa atual.
- **Aparelho inalcançável**: resposta 404 ou 410 do serviço de entrega remove a linha (RF-039). Outros erros só entram no registro do servidor, sem dado pessoal.
- **Aviso de teste**: ação do servidor com a função `reservar_teste_aviso(endpoint)`, que confere que o aparelho é da pessoa e limita a **1 teste por minuto por aparelho**; o
  teste **não** cria aviso nem linha de entrega.
- **Descartado**: ligar o aparelho à sessão (não existe sessão própria no Supabase para isso); guardar o texto de contato do aparelho em coluna legível pela tela (RF-047).

## D12. Sino e contagem: reaproveitar o caminho das pendências

- **Decisão**: a contagem de avisos não lidos entra em `obterPendencias` (a mesma promessa que o cabeçalho já lê dentro de `<Suspense>`), com **uma** consulta de contagem
  `head` a mais na mesma `Promise.all`. Falha vira "sem número", não erro. Para "ao voltar ao app", um pequeno componente de cliente escuta `visibilitychange` e chama
  `router.refresh()` no máximo uma vez a cada 30 segundos. Sem consulta contínua (RF-008).
- **Por quê**: a auditoria 009 e a 012 decidiram que contagem não deve atrasar o conteúdo e que cada chamada pesa; o cabeçalho já tem esse desenho.
- **Descartado**: consultar a cada N segundos (RF-008 proíbe); Realtime do Supabase (conexão aberta o tempo todo, mais limites gratuitos para vigiar).

## D13. Abrir um aviso: página `/avisos/[id]` que marca como lido e leva ao destino

- **Decisão**: cada item da lista (e cada toque no aviso do aparelho) aponta para `/avisos/<id>`. A página chama `abrir_aviso(id)` (marca como lido, devolve o link) e
  redireciona. Se o aviso não existe, é de outra pessoa ou deixou de ser visível, mostra a tela padrão "não disponível". Os links usam `prefetch={false}` para que mostrar a lista
  **não** marque nada como lido.
- **Por quê**: um só caminho para app e aparelho (RF-005, RF-037); o login com retorno (`caminhoVoltarSeguro`) já cobre "se não estiver logada, entra e é levada à mesma tela".
  O endereço mostrado na tela do aparelho carrega só o identificador do aviso, que não revela nada.
- **Descartado**: marcar como lido ao exibir (RF-005 diz "abrir"); link direto do conteúdo na notificação (revelaria a estrutura e perderia a marcação de leitura).

## D14. Lista paginada por cursor

- **Decisão**: leitura pela própria tabela (com a regra de linha), ordenada por `(criado_em desc, id desc)`, 20 por página, cursor = `(criado_em, id)` do último item; "Carregar mais"
  é uma Server Action. Filtro "Não lidos" = `lido_em is null and resolvido_em is null`. Agrupar por dia é feito na tela, em São Paulo.
- **Por quê**: paginação por posição quebraria quando chegam avisos novos; cursor é estável. Índice `(perfil_id, criado_em desc, id desc)` e outro parcial para os não lidos.

## D15. Retenção e exclusão

- **Decisão**: `delete from avisos where criado_em < now() - interval '90 days'` por trabalho diário. Todas as tabelas novas ligadas a pessoa têm `on delete cascade` em `perfis`, então a
  exclusão da conta apaga avisos, preferências, configurações, aparelhos e entregas. Avisos ligados a conteúdo têm chave estrangeira **com cascata** para a escala, a consulta, o
  informativo, o estudo, o pedido de troca ou o pedido de entrada (RF-044: excluir o conteúdo remove os avisos, sem gatilho).
- **Por quê**: o que o banco garante sozinho não precisa de código nem de teste de rotina; testes só conferem que a cascata está ligada.

## D16. Visibilidade por ministério na leitura

- **Decisão**: o aviso guarda `ministerio_id` quando nasce de algo de um ministério; a política de leitura exige `perfil_id = auth.uid()` **e** (`ministerio_id` nulo ou a pessoa
  ainda participa desse ministério). Sair do ministério esconde os avisos dele imediatamente e, se voltar, voltam a aparecer (RF-044) — ver premissa na spec: o aviso
  existe, só não é mostrado.
- **Por quê**: a regra é do banco, como as demais, e vale também para a contagem.

## D17. "Meus dados", registro e privacidade

- **Decisão**: `meus_dados()` ganha três seções (nova migração, `create or replace`): **Avisos** (mensagem montada no app a partir de tipo e dados, categoria, data, lido ou não),
  **Preferências de avisos** e **Aparelhos ativados** (nome, data, situação). Classificação no `registro.ts`: `endpoint`, `chave_p256dh` e `chave_auth` "não entram" (dado técnico;
  motivo registrado); `entregas_aviso` "não entra" (controle de envio); `dados` do aviso entra via mensagem. A página de privacidade ganha o item de avisos e aparelhos, com a
  autorização dada pela pessoa e retirável a qualquer momento.
- **Por quê**: constituição, princípio V; o teste `registro-dados-pessoais` da 014 falha se uma tabela nova ficar sem classificação.

## D18. Segredos e configuração

- **Decisão**: variáveis novas, todas **fora do Git** e documentadas em `.env.example` sem valor: `NEXT_PUBLIC_VAPID_PUBLIC_KEY` (pública), `VAPID_PRIVATE_KEY`, `VAPID_ASSUNTO`
  (endereço de contato, usa `EMAIL_CONTATO`), `SEGREDO_ENVIO_AVISOS` (autoriza a rota de envio) e `SUPABASE_SERVICE_ROLE_KEY` (só a rota de envio a usa). Testes usam chaves geradas na hora
  e um "enviador falso"; nenhuma chave real entra no repositório (RF-050).
- **Por quê**: a rota de envio precisa ler os dados técnicos dos aparelhos, que nenhuma pessoa consegue ler; é o único uso de `service_role` no app, restrito a uma rota com segredo
  próprio e a funções com nome e finalidade fixos (`reservar_entregas_aviso`, `remover_aparelhos_inalcancaveis`).
- **Descartado**: dar à rota um papel de banco novo (mais um tipo de credencial para um mantenedor solo); aceitar a chamada sem segredo (qualquer pessoa dispararia envios).

## D19. Como testar sem aparelho real

- **Decisão**: o envio é uma função injetável (`enviarWebPush`) trocada por um falso nos testes; a rota recebe o falso por parâmetro interno do módulo, não por variável de ambiente
  em produção. O Playwright simula `PushManager` e `Notification` por script de inicialização para cobrir cada situação da história 5 (permitido, negado, sem suporte, iPhone no
  navegador, sexto aparelho). O que só um aparelho real prova (a notificação aparecer na tela e o toque abrir o app) fica no roteiro manual do `quickstart.md`, com a confirmação
  descrita no PR (constituição, princípio IV, telas visuais).

## D20. A rota de envio precisa ficar fora da exigência de login do `proxy`

- **Decisão**: `src/proxy.ts` hoje redireciona para `/entrar` toda rota sem login que não esteja em `ROTAS_PUBLICAS`; a chamada do agendador (sem cookie) cairia nesse redirecionamento e o envio nunca ocorreria. A rota `/api/avisos/enviar` passa a ser tratada como a página pública de informativos: o `proxy` a deixa passar **sem ler nem renovar a sessão** (`NextResponse.next()`), e a própria rota confere o segredo (401 sem ele). Teste: sem segredo a resposta é **401** (não 307 para `/entrar`).
- **Por quê**: a barreira de verdade é o segredo na rota e o acesso do `service_role` limitado a duas funções fixas (D18); a exigência de login não faz sentido para uma chamada de máquina.
- **Descartado**: pôr a rota em `ROTAS_PUBLICAS` (renovaria sessão à toa); usar outro prefixo fora do `matcher` (mudaria a configuração geral do `proxy`).
