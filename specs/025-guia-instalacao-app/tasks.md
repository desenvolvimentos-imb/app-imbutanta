---

description: "Lista de tarefas da funcionalidade Guia de Instalação do App"
---

# Tarefas: Guia de Instalação do App

**Entrada**: documentos de design em `specs/025-guia-instalacao-app/`

**Pré-requisitos**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/](contracts/), [quickstart.md](quickstart.md)

**Testes**: INCLUÍDOS. O acesso aos totais é permissão (área obrigatória, princípio IV): cada teste de banco é escrito **antes** da regra e visto **vermelho** antes de ficar verde; regras **A1 a A6** e sabotagens **S1 a S3** em [contracts/banco-rpc.md](contracts/banco-rpc.md).

**Organização**: por história de usuário ([spec.md](spec.md)). As Fases 1 e 2 (módulos puros, banco e ícones) bloqueiam as histórias.

## Formato: `[ID] [P?] [História] Descrição`

- **[P]**: pode rodar em paralelo (arquivos diferentes, sem dependência de tarefa incompleta)
- **[USn]**: história a que a tarefa pertence
- Texto de código, comentários e commits em pt-BR; comentários explicam o porquê
- **Antes de escrever página, ação ou rota**, consultar `node_modules/next/dist/docs/` (regra do `AGENTS.md`): `params` é `Promise`
- **Dados fictícios apenas** (o repositório é público): "Pessoa NN", `@teste.local`
- **Nunca criar `loading.tsx`** (ADR 0032); botões que gravam usam `BotaoDeAcao`; só tokens de cor; botões ≥ 44 px
- Comandos: `npm test`, `npm run test:db`, `npm run test:integracao`, `npm run test:e2e`, `npm run typecheck`, `npm run lint`

## Migrações (nunca editar uma existente)

| Arquivo | Conteúdo | Tarefa |
|---|---|---|
| `20261215120001_instalacao_contadores.sql` | tabela `instalacao_contadores` (fechada) e `registrar_evento_instalacao` | T009 |
| `20261215120002_instalacao_relatorio.sql` | `relatorio_instalacao_app` (só administrador) | T010 |

## Fase 1: Preparação

- [X] T001 Ler `docs/estrutura.md`, `docs/navegacao-e-padroes.md`, `src/lib/navegacao/{definicao,forma-esqueleto}.ts`, `src/lib/avisos/{convite,aparelho-cliente}.ts`, `src/components/{ConviteAvisos,AtivarAvisosNoAparelho,PainelRelatorios}.tsx`, `src/components/casco/MenuDaPessoa.tsx`, `src/app/(app)/{layout.tsx,inicio/page.tsx,relatorios/page.tsx}`, `src/lib/meus-dados/registro.ts`, `src/app/manifest.ts` e `node_modules/next/dist/docs/` (rotas, ações de servidor); registrar no PR só o que mudar o plano
- [X] T002 [P] Criar `src/lib/instalacao/mensagens.ts` com todos os textos fixos em português (convite, botões, confirmação, "Instalado neste aparelho", "Instalado! Procure o ícone IM Butantã na tela inicial", "Já instalei", "Não apareceu?", explicação do computador, aviso de menus que variam, erro do seletor)

## Fase 2: Fundação (bloqueia todas as histórias)

- [X] T003 [P] Escrever `tests/unit/instalacao-detectar.test.ts` com a lista de textos reais de navegador (iPhone/Safari, iPad "como Mac" com toque, Chrome/Firefox/Edge no iOS 16.4+ e no 15, Chrome, Samsung Internet, Firefox, Edge e Opera no Android, tablet Android, Instagram, Facebook, WebView `; wv)`, Chrome e Safari no computador, texto desconhecido) e ver **vermelho**
- [X] T004 Implementar `src/lib/instalacao/detectar.ts` (`detectarAparelho`: aparelho, sistema, navegador, versão do iOS, `seguro`, `emTelaCheia`; regras de [contracts/rotas-e-telas.md](contracts/rotas-e-telas.md)) até T003 ficar verde
- [X] T005 [P] Escrever `tests/unit/instalacao-estado.test.ts` (ler/gravar com `localStorage` falso e sem armazenamento; valor inválido = vazio; regra do convite: 30 dias, "não quero", instalado, tela cheia, computador) e ver **vermelho**
- [X] T006 Implementar `src/lib/instalacao/estado.ts` (chave `imbutanta:instalacao:v1`, `lerEstado`, `gravarEstado`) e `src/lib/instalacao/convite.ts` (`devoMostrarConvite`) até T005 ficar verde
- [X] T007 [P] Escrever `tests/unit/instalacao-guias.test.ts` (todo par aceito de sistema × navegador tem guia; título no formato "Instalar no {iPhone|iPad|Android}, pelo {navegador}"; todo passo tem texto, nome do botão e ícone; iOS antigo e embutido têm aviso; causas de "Não apareceu?" só as aplicáveis) e ver **vermelho**
- [X] T008 Implementar `src/lib/instalacao/guias.ts` (tabela de guias como dados, `guiaPara(deteccao | escolha)`, `causasPara(guia)`) e `src/components/IconesDeInstalacao.tsx` (SVGs próprios: compartilhar, três pontos, três linhas, adicionar à tela, instalar; `aria-hidden`, o nome vem sempre escrito) até T007 ficar verde
- [X] T009 Escrever `supabase/tests/177_instalacao_contadores.test.sql` (A1 a A3, A5, A6 e S2, S3; COMO cada pessoa, com controle positivo) e ver **vermelho**; criar `supabase/migrations/20261215120001_instalacao_contadores.sql` (tabela, `check`s, RLS sem política, `registrar_evento_instalacao` com tetos de 300 por linha e 2 000 por dia) até ficar verde
- [X] T010 Escrever `supabase/tests/178_instalacao_relatorio.test.sql` (A4 e S1: administrador lê; líder, participante, pendente e visitante recebem `sem_permissao`; soma só os últimos 30 dias) e ver **vermelho**; criar `supabase/migrations/20261215120002_instalacao_relatorio.sql` (`relatorio_instalacao_app` com `exigir_acesso_relatorio(null)`) até ficar verde
- [X] T011 [P] Implementar `src/lib/instalacao/eventos.ts` (tipos fechados de sistema, navegador e evento espelhando o banco; função que traduz a detecção para esses valores) e `tests/unit/instalacao-eventos.test.ts` (espelho com os `check` do banco)
- [X] T012 [P] Implementar `src/lib/instalacao/captura.ts` (guarda `beforeinstallprompt` e `appinstalled` em um módulo; `useSyncExternalStore`; `pedirInstalacao()` devolve aceito/recusado) e `tests/unit/instalacao-captura.test.ts`
- [X] T013 Implementar `src/app/(app)/instalar/acoes.ts` (ação de servidor `registrarEventoInstalacao`: exige sessão, chama a função, **engole qualquer falha** e devolve `ok` sem erro à pessoa) e `tests/integration/instalacao-api.test.ts` (conta aprovada conta; `anon` e pendente recusados; valor inválido recusado; teto; só administrador lê o relatório; tabela sem acesso direto)

**Ponto de verificação**: `npm test`, `npm run test:db` e a integração de instalação passam.

## Fase 3: História 1 — Convite e guia certo (P1)

**Objetivo**: cartão no Início e tela `/instalar` na combinação certa, com passos e ícones. **Teste independente**: celular emulado com iPhone/Safari e Android/Chrome.

- [X] T014 [P] [US1] Criar `src/components/PassoDeInstalacao.tsx` (número, texto grande, nome exato do botão, ícone com nome) e `src/components/GuiaDeInstalacao.tsx` (título, aviso de menus que variam, passos, rodapé; lê a detecção no navegador depois do primeiro desenho)
- [X] T015 [US1] Criar `src/app/(app)/instalar/page.tsx` (exige conta aprovada, título "Instalar o app") e registrar `/instalar` em `src/lib/navegacao/definicao.ts` (`ROTAS`: pai `/inicio`, sem destino marcado) e em `src/lib/navegacao/forma-esqueleto.ts` (forma "leitura"); atualizar os testes de navegação que contam rotas
- [X] T016 [P] [US1] Criar `src/components/ConviteInstalacao.tsx` ("Instale o app no seu aparelho", "Ver como instalar", "Agora não", "Não quero instalar"; nada no computador, em tela cheia ou instalado) e colocá-lo em `src/app/(app)/inicio/page.tsx`
- [X] T017 [P] [US1] Escrever `tests/e2e/instalacao-guia.spec.ts` (iPhone/Safari: cartão, título "Instalar no iPhone, pelo Safari", passos com nome do botão; Android/Chrome; iPad "como Mac"; computador sem cartão; retrato e paisagem sem rolagem lateral; botões ≥ 44 px; axe)

## Fase 4: História 2 — "Instalar agora" (P1)

- [X] T018 [US2] Em `GuiaDeInstalacao.tsx`, mostrar "Instalar agora" só quando `captura.ts` tem o aviso; recusa mostra os passos manuais; aceite mostra "Instalado! Procure o ícone IM Butantã na tela inicial" e conta a instalação uma vez
- [X] T019 [P] [US2] Criar `src/components/MonitorDeInstalacao.tsx` (cliente; ativa `captura.ts` no primeiro desenho) e montá-lo em `src/app/(app)/layout.tsx`
- [X] T020 [P] [US2] Escrever `tests/e2e/instalacao-guia.spec.ts` (reunido ali) (dispara `beforeinstallprompt` simulado: botão aparece; sem o aviso, não aparece; recusa mostra passos; `appinstalled` mostra a mensagem)

## Fase 5: História 3 — Embutido, iOS antigo, não reconhecido (P1)

- [X] T021 [P] [US3] Criar `src/components/SeletorDeAparelho.tsx` ("Não é o meu aparelho?", opções de sistema e navegador; a escolha troca guia e título)
- [X] T022 [US3] Em `GuiaDeInstalacao.tsx`, mostrar o aviso "Abrir no navegador" antes dos passos no embutido, "use o Safari" no iOS antigo e o guia genérico com o seletor quando `seguro` é falso
- [X] T023 [P] [US3] Escrever `tests/e2e/instalacao-guia.spec.ts` (reunido ali) (Instagram/Facebook: primeiro "Abrir no navegador"; iOS 15 com Chrome: "use o Safari"; texto desconhecido: genérico e seletor; escolher combinação troca o título)

## Fase 6: História 4 — Confirmar a instalação (P1)

- [X] T024 [US4] Em `MonitorDeInstalacao.tsx`, na primeira abertura em tela cheia gravar `instalado`, mostrar uma vez "Pronto! O app está instalado neste aparelho" (região `role="status"`, com botão de fechar) e contar "instalação confirmada" uma única vez (`confirmacaoEnviada`)
- [X] T025 [US4] Em `GuiaDeInstalacao.tsx`, mostrar "Instalado neste aparelho" quando `instalado` (o cartão do Início, nesse caso, some: "nunca mais depois que a instalação for confirmada"); "Já instalei" orienta (procurar o ícone, abrir por ele, repetir os passos) **sem** marcar como instalado
- [X] T026 [P] [US4] Escrever `tests/e2e/instalacao-confirmacao.spec.ts` (tela cheia simulada por `matchMedia`: mensagem uma vez; segunda abertura sem mensagem; cartão e guia dizem "Instalado neste aparelho"; "Já instalei" não marca)

## Fase 7: História 5 — "Não apareceu?" (P2)

- [X] T027 [US5] Em `GuiaDeInstalacao.tsx`, acrescentar "Não apareceu?" (seção recolhível com as causas de `causasPara`, texto de pedir ajuda à liderança); cobrir em `tests/e2e/instalacao-guia.spec.ts` (causas do iPhone com Chrome e do Android com Chrome; causa que não se aplica não aparece)

## Fase 8: História 6 — Reencontrar e controlar o convite (P2)

- [X] T028 [US6] Dispensar ("Agora não") e "Não quero instalar" gravam o estado em `ConviteInstalacao.tsx` (volta em 30 dias; nunca mais); no guia, "Não quero instalar" também grava
- [X] T029 [P] [US6] Acrescentar "Instalar o app" a `ITENS_DO_MENU` em `src/lib/navegacao/definicao.ts` (`quem: "todos"`, `href: "/instalar"`) e ajustar os testes do menu; no computador, `/instalar` mostra só a explicação curta (a tela é o `GuiaDeInstalacao` da T014)
- [X] T030 [P] [US6] Em `src/components/AtivarAvisosNoAparelho.tsx`, trocar os passos próprios de `ios_no_navegador` por um texto curto e o link "Ver como instalar" para `/instalar`; ajustar o teste que cobria esses passos
- [X] T031 [P] [US6] Escrever `tests/e2e/instalacao-confirmacao.spec.ts` (reunido ali; o link do convite de avisos está em `avisos-aparelho.spec.ts`; computador em `instalacao-computador.computador.spec.ts`) (dispensar; avançar 31 dias com o relógio do teste; "Não quero instalar"; item do menu; computador; link do convite de avisos no iPhone)

## Fase 9: História 7 — Acompanhamento para a administração (P3)

- [X] T032 [P] [US7] Criar `src/components/CartaoInstalacaoApp.tsx` (servidor: guias vistos, instalações confirmadas, por sistema e navegador, 30 dias; texto "números anônimos, sem lista de pessoas") e `src/lib/instalacao/consulta.ts` (chama `relatorio_instalacao_app`)
- [X] T033 [US7] Em `src/app/(app)/relatorios/page.tsx`, mostrar o cartão **só ao administrador**, com falha tratada em texto (sem derrubar a página) e fora de planilha e impressão
- [X] T034 [US7] Enviar "guia visto" uma vez por visita ao guia (`GuiaDeInstalacao.tsx` → ação `registrarEventoInstalacao`, sem esperar resposta e sem mostrar erro); `tests/e2e/instalacao-contadores.spec.ts` (envio falhando não altera o guia; administrador vê o cartão; líder não)

## Fase 10: Privacidade, documentação e acabamento

- [X] T035 [P] Classificar `instalacao_contadores` em `SEM_DADOS_PESSOAIS` de `src/lib/meus-dados/registro.ts`; acrescentar a frase sobre contadores anônimos em `src/app/(legal)/privacidade/page.tsx`; rodar `tests/integration/registro-dados-pessoais.test.ts`
- [X] T036 [P] Registrar a área `instalacao-app` em `.github/mapa-de-areas.json` (`codigo`, `banco` 177 e 178, `e2e` `tests/e2e/instalacao-*.spec.ts`) e rodar `node scripts/ci/verificar-mapa.mjs`
- [X] T037 [P] Escrever `docs/decisions/0034-guia-de-instalacao-do-app.md` (decisões D1 a D8 e o limite do iOS) e atualizar `docs/estrutura.md` (linha da área) e `docs/navegacao-e-padroes.md` (item "Instalar o app")
- [X] T038 [P] Escrever `tests/e2e/instalacao-acessibilidade.spec.ts` (axe no cartão e no guia em retrato e paisagem; leitor de tela: ícone sempre com nome; foco visível)
- [X] T039 Rodar `npm run lint`, `npm run typecheck`, `npm test`, `npx supabase db reset && npm run test:db`, `npm run test:integracao` e `npm run test:e2e`; percorrer o [quickstart.md](quickstart.md) no navegador do app; corrigir o que falhar
- [X] T040 Escrever `specs/025-guia-instalacao-app/relatorio-final.md` (o que foi entregue, evidências, limites conhecidos como o armazenamento separado do iOS, o que ficou para depois)

## Dependências

- Fase 2 bloqueia todas as histórias; dentro dela: T003→T004, T005→T006, T007→T008, T009 e T010 em ordem, T013 depende de T009 e T010.
- US1 (T014–T017) é o MVP; US2 depende de T012, T014 e T019; US3 de T008 e T014; US4 de T006 e T019; US5 de T014; US6 de T006 e T016; US7 de T010, T013 e T014.
- Fase 10 depois das histórias; T039 e T040 por último.

## Paralelismo

- Fase 2: T003, T005, T007 e T011/T012 em paralelo (arquivos diferentes).
- Depois da Fase 2: US1, US3 e US7 (cartão do servidor) podem andar juntas; os e2e `[P]` de cada história são independentes.

## Estratégia

MVP = Fases 1 a 3 (convite e guia certo). Em seguida US2 e US3 (menos falhas), US4 (confirmação), US5 e US6, por fim US7 e o acabamento. Cada fase termina com seus testes verdes e um commit.
