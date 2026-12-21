# Plano de Implementação: Folha do culto

**Branch**: `031-folha-do-culto` | **Data**: 2026-12-20 | **Especificação**: [spec.md](spec.md)

## Resumo

A folha do culto é uma **visão por ocorrência de culto da Agenda** (024) que junta o que já existe (data e horário do culto, escalas publicadas dos ministérios) com
duas coisas novas: a **ordem do culto** (lista de momentos, escrita só pelo administrador) e a **ligação** de cada escala a um culto.

O desenho segue o padrão que o projeto já usa em escalas, estudos e agenda, sem biblioteca nova:

- **Chave do culto = `ocorrencias_evento.id`.** A Agenda materializa cada data e preserva o `id` ao editar "Todas"; é a "uma ocorrência" que o spec exige (a ordem e as
  escalas de uma semana não vazam para a seguinte). Só vale se `eventos.tipo = 'culto'`.
- **Ligação** = uma coluna nova `escalas.culto_ocorrencia_id` (no máximo um culto por escala, `on delete set null`). Nenhuma função de escala existente muda de assinatura:
  a ligação se grava por uma função nova, `ligar_escala_culto`.
- **Ordem** = duas tabelas novas fechadas (`ordens_culto`, `momentos_culto`), **sem permissão para ninguém** (nem `service_role`; privilégios por objeto em [contracts/banco-rpc.md](contracts/banco-rpc.md)). Só se escreve por funções do administrador
  (`salvar_ordem_culto`, `publicar_ordem_culto`, `copiar_ordem_culto`) e só se lê por `ler_folha_culto`. "Em edição" e "publicada" são **um indicador na mesma lista**,
  não duas cópias: salvar uma ordem publicada vale na hora (FR-014). Salvar, publicar, despublicar e copiar conferem a versão e travam na mesma ordem (ocorrência, depois ordem).
- **Acesso decidido no banco**: `pode_ver_folha(ocorrencia)` = conta aprovada **e** (administrador **ou** vaga em escala *publicada* ligada ao culto). A leitura é uma única
  função `ler_folha_culto` (jsonb, como `ler_escala`): devolve `null` a quem não pode e a quem a folha não existe (mesma resposta, nada a revelar). RLS fechada nas tabelas
  e `security definer` nas funções, igual às escalas (ADR 0006).
- **Telas** em três rotas filhas do detalhe da Agenda: `/agenda/[ocorrenciaId]/folha` (tela, no casco do app), `.../folha/imprimir` (grupo `(impressao)`, papel claro,
  `window.print()`; "PDF" é "Salvar como PDF" do navegador) e `.../folha/apresentar` (grupo novo `(apresentacao)`, tela limpa, texto grande, avança momento a momento).
  As três leem o **mesmo** modelo de visão (`montarFolha`) e a **mesma** consulta de acesso, e cada grupo tem o próprio `not-found.tsx` sobre um componente comum `FolhaIndisponivel` (as rotas irmãs não herdam o de `(app)`), para tela, papel e telão mostrarem as mesmas informações (FR-018) e a mesma resposta 404 (FR-020).
- **Bíblia (030)**: as referências são detectadas no título e na observação do momento com o `TextoComReferencias` que já existe; sem texto publicado vira texto comum.
- **Histórico (029)**: `ordens_culto` entra como "registrada" na área `agenda`, `momentos_culto` como filha; a ligação e a cópia são registradas por chamada explícita.

Decisões e alternativas em [research.md](research.md); modelo em [data-model.md](data-model.md); contratos em [contracts/](contracts/); roteiro de validação em
[quickstart.md](quickstart.md).

## Contexto Técnico

**Linguagem/Versão**: TypeScript, Next.js 16 (App Router; `params` e `searchParams` são Promises), React 19; SQL/PL/pgSQL no Postgres do Supabase. Node 22+.
**Dependências principais**: as de sempre; **nenhuma biblioteca nova** (sem gerador de PDF: a impressão e o PDF usam a impressão do navegador, ver research D7).
**Armazenamento**: 2 tabelas novas (`ordens_culto`, `momentos_culto`), 1 coluna nova (`escalas.culto_ocorrencia_id`) e 1 tipo (`situacao_ordem_culto`). Estimativa: ≤ 40 momentos por
ordem, ≈ 2 cultos por semana, ≈ 100 ordens por ano, poucos KB cada: muito abaixo de 1 MB por ano nos 500 MB gratuitos.
**Testes**: pgTAP (estrutura e RLS fechada, matriz de acesso, escrita da ordem, ligação, histórico e privacidade), integração pela API (cada perfil, acesso direto às tabelas,
concorrência), Vitest (validação, divergência, visão, navegação da apresentação), Playwright no build de produção (consulta, edição, impressão com contagem de páginas,
apresentação, acesso; celular e computador). Detalhe na seção "Estratégia de testes".
**Plataforma**: PWA responsivo; celular primeiro; papel A4; telão/TV (apresentação).
**Tipo de projeto**: aplicação web única (Next.js + Supabase).
**Metas**: abrir a folha com **uma** chamada ao banco além da sessão (SC-006: sempre a versão atual, sem cache); folha impressa de um culto típico (≤ 10 momentos e 4 escalas)
em **uma** página A4 (SC-004); encontrar a folha em ≤ 3 toques a partir do Início (SC-001).
**Restrições**: nenhum `loading.tsx` (ADR 0032); só tokens de cor; nenhuma largura de contêiner fora de `padroes/` e `casco/`; **migração aplicada nunca se edita** (todas novas e
compatíveis com o código anterior: só acrescentam); dados de exemplo fictícios ("Pessoa NN", `@teste.local`); o histórico nunca guarda nome de pessoa.
**Escala/Escopo**: 5 migrações, 6 funções de leitura, 4 de escrita, 3 rotas, ~13 componentes, 1 seletor no formulário de escala, 1 aviso na escala, 1 botão na Agenda e em
"Minhas escalas".

> **Next.js**: o `AGENTS.md` manda ler `node_modules/next/dist/docs/` antes de codar. Esta workspace não tem `node_modules` (o plano não escreve código), então a leitura fica como
> **primeira tarefa da implementação** (grupos de rotas aninhados, `not-found.tsx` por segmento, `params` assíncrono). Os padrões a copiar já existem:
> `src/app/(app)/notificacoes/[id]/not-found.tsx`, `src/app/(impressao)/relatorios/imprimir/page.tsx`.

## Verificação da Constituição

*Portão antes da pesquisa; reavaliado depois do desenho.*

| Princípio | Resultado |
|---|---|
| I. Usabilidade, celular primeiro e computador | Atende. Coluna única no celular; ordem e escalas lado a lado no computador (FR-009); largura de leitura confortável; ≤ 3 toques (Início → Escalas → "Ver folha do culto", ou Início → evento da Agenda → folha); WCAG AA, teclado na apresentação e no editor. Verificar em 360 e 1280 px |
| II. Simplicidade e YAGNI | Atende, com 3 escolhas deliberadas: coluna em vez de tabela de ligação; **uma** lista de momentos com indicador de situação em vez de versões rascunho/publicada; impressão pelo navegador em vez de gerar PDF. Sem aviso automático, sem montador de músicas (fora do escopo) |
| III. Robustez | Atende. Salvar a ordem é **uma** chamada atômica com conferência de versão (`conflito_versao`); mensagens em português; limites no banco e na tela; toda tabela e ação nova no histórico |
| IV. Testes (NON-NEGOTIABLE para permissões) | Atende no plano: acesso é permissão, então os testes vêm **antes ou junto**, no banco **e** pela API, com negações para cada perfil e sabotagens (ver "Estratégia de testes") |
| V. Privacidade e dados necessários | **Atende (Q10 = A)**. Finalidade, quem vê, tratamento e **base legal** (execução da finalidade declarada, como a 013; o administrador corrige ou apaga a pedido) estão no spec (seção "Dados pessoais e privacidade"). A folha **amplia quem vê nomes** (a pessoa escalada passa a ver as pessoas de *outros* ministérios no mesmo culto) e o administrador digita nomes livres. Finalidade: saber quem serve antes/depois; só nome (FR-005). Exige atualizar a página de privacidade e classificar as tabelas em `registro.ts` **no mesmo PR** (título e observação, texto livre, como `TEXTO_DE_GESTAO`). Decisão registrada: Q3 decidido — responsável do momento não entra em 'Meus dados' (atribuição operacional, como as aptidões) |
| VI. Custo zero | Atende: sem serviço nem dependência; < 1 MB/ano |
| VII. Documentação | ADR 0044 (decisões da folha); `docs/estrutura.md` (linha da área); mapa de áreas; matriz de permissões em `contracts/`; privacidade |
| Fluxo: autorização de escopo | **Atende (Q1).** O usuário (mantenedor, Arthur) autorizou o escopo para implementação em 2026-12-20, no Conductor, depois de revisar Q1–Q10; o registro está em "Aprovação do escopo" no spec. A autorização não inclui publicação, merge em `main`, envio de dados a terceiros nem mudança de orçamento |

**Reavaliação depois do desenho**: sem violações. Dois itens de **atenção** (não são violações): (1) a ampliação de visibilidade de nomes entre ministérios (princípio V e ADR 0006) pede
ADR e atualização da matriz; (2) a folha de acesso por escala *publicada* torna a regra de acesso dependente de `escalas.situacao`, então o teste de acesso precisa cobrir cada
transição (publicar, cancelar, remover vaga, desativar ministério).

## Conflitos e impactos em especificações anteriores

| Spec | O que a 031 muda ou toca | Tratamento |
|---|---|---|
| 003 Escalas / ADR 0006 | Hoje só quem participa do ministério ou o gestor lê uma escala. A folha mostra **nomes e funções de outros ministérios** a quem está escalado no mesmo culto | Ampliação deliberada do spec (FR-001/005). Registrar no ADR 0044 e na matriz; **não** alterar `ler_escala`/`listar_escalas_ministerio` (continuam como são). Teste de sabotagem: a folha nunca devolve respostas nem motivos |
| 003 (FR-007 somente leitura; `data_passada`) | Escala do passado é só leitura; `editar_escala` recusa data passada | `ligar_escala_culto` recusa escala cancelada ou já encerrada (`escala_somente_leitura`); escala **antiga** do spec = criada antes da 031, ainda futura |
| 003 (`criar_escala`, `editar_escala`) | O formulário passa a ter o campo "Culto" | **Assinaturas intactas**; a ação do servidor chama `ligar_escala_culto` depois (não atômico; falha só deixa a escala sem ligação, que é estado válido). Ver research D3 |
| 024 Agenda | `editar_evento` pode **mudar o tipo** (culto → outro), **encurtar a série** (apaga ocorrências futuras) e `excluir_evento` apaga em cascata | Culto que deixa de ser culto: ordem e ligação ficam **dormentes** (a folha some, nada se apaga; voltando a ser culto, volta). Ocorrência apagada: ordem cai em cascata e a ligação vira nula (`set null`); aparece só no histórico do evento. Risco R3 |
| 024 (`so_lideranca`) | Culto "só liderança" não é visível a membros na Agenda; o detalhe da Agenda responde 404 a quem não vê o evento | A folha tem regra própria (FR-006) e **não** depende de `pode_ver_evento`. Decisão registrada: Q2 decidido — pessoa escalada em culto 'só liderança' abre a folha. A visibilidade do evento **não muda**; o botão do detalhe da Agenda só existe para quem vê o evento, e a entrada dessa pessoa é a escala e "Minhas escalas" (FR-002) |
| 024 (cancelamento) | `cancelada` por ocorrência | Folha mantém tudo e mostra "Cancelado" (FR-017); não se liga escala nova a culto cancelado |
| 029 Histórico | `area` e `acao` têm `check` fechado; `escalas` já é coberta por gatilho | Reutilizar as áreas e ações existentes (**sem** alterar os `check`): ordem na área `agenda`; cópia = `criou` (ou `alterou` se substitui) com resumo; **ligação na área `escalas`, item = a escala**, registro explícito e coluna em `ignorar` do gatilho de `escalas` (senão sairia duplicada). Cascata (excluir evento, encurtar série) não gera registro próprio. Tipo novo em `rotulos.ts` e linhas em `cobertura.ts` |
| 030 Bíblia | Reutiliza `TextoComReferencias` e `catalogoPublicado()`; `/biblia` fica em `(titular)` | Sem mudança na 030. O catálogo vazio deixa a referência como texto comum. Dois builds de teste substituem o catálogo consumido pela folha, com versão sintética publicada e com catálogo vazio. A produção continua usando `catalogoPublicado()` e os testes não alteram o catálogo no Supabase |
| 014 Meus dados / 029 anonimização | `momentos_culto` guarda `responsavel_perfil_id` e texto digitado | Classificar em `registro.ts` (Q3); `on delete set null` preserva a exclusão de conta; texto digitado não é vínculo com conta. Base legal (execução da finalidade declarada) e retirada a pedido do administrador: Q10 = A |
| 012 Navegação | Rotas novas | Entradas no mapa de rotas de `lib/navegacao/definicao.ts` e formas de esqueleto em `forma-esqueleto.ts`; **sem `loading.tsx`**; sem item de menu (a entrada é contextual) |
| 026 Avisos e Notificações | O spec exclui aviso automático ao publicar a ordem | Nada a fazer; reavaliar junto à 026 (spec, Premissas) |

## Estrutura do Projeto

### Documentação

```text
specs/031-folha-do-culto/
├── spec.md, plan.md, research.md, data-model.md, quickstart.md
├── contracts/banco-rpc.md             # funções, argumentos, retorno, erros
├── contracts/matriz-permissoes.md     # quem lê e quem grava cada coisa; sabotagens
├── contracts/rotas-e-telas.md         # rotas, estados, celular/computador, papel, apresentação
├── checklists/requirements.md         # (já existe)
└── tasks.md                           # /speckit-tasks
```

### Código-fonte (o que muda)

```text
supabase/migrations/
  20261220120001_folha_tabelas.sql     # tipo, ordens_culto, momentos_culto, escalas.culto_ocorrencia_id, índices, RLS fechada
  20261220120002_folha_acesso.sql      # eh_culto, pode_ver_folha (regra única), permissões de execução
  20261220120003_folha_leitura.sql     # ler_folha_culto, culto_da_escala, cultos_das_minhas_escalas, listar_cultos_para_escala, divergencias_do_ministerio, listar_ordens_para_copiar
  20261220120004_folha_escrita.sql     # salvar_ordem_culto, publicar_ordem_culto, copiar_ordem_culto, ligar_escala_culto
  20261220120005_folha_historico.sql   # historico_cobrir (ordens_culto, momentos_culto); escalas com a coluna nova em "ignorar"
supabase/tests/
  191_folha_tabelas_e_rls.test.sql, 192_folha_acesso.test.sql, 193_folha_ordem_escrita.test.sql,
  194_folha_ligacao_escala.test.sql, 195_folha_historico_privacidade.test.sql

src/lib/folha-culto/
  tipos.ts          # formas do jsonb de ler_folha_culto e dos momentos
  limites.ts        # 40 momentos, 80/600/100 caracteres, 1 a 600 min (espelha o banco)
  validacao.ts      # valida o rascunho do editor (espelha o banco; o banco decide)
  visao.ts          # montarFolha(): o MODELO ÚNICO de tela, papel e telão; sem banco
  divergencia.ts    # texto e rótulos da divergência de data/horário e do culto cancelado
  apresentacao.ts   # navegação pura (anterior, próximo, limites, posição "3 de 9")
  consultas.ts      # chama as funções do banco; sem regra de acesso
  erros.ts          # código do banco → mensagem em português
src/app/(app)/agenda/[ocorrenciaId]/folha/   page.tsx, not-found.tsx, acoes.ts
src/app/(impressao)/agenda/[ocorrenciaId]/folha/imprimir/   page.tsx, not-found.tsx
src/app/(apresentacao)/layout.tsx  e  agenda/[ocorrenciaId]/folha/apresentar/   page.tsx, not-found.tsx
src/components/folha-culto/   FolhaDoCulto, CabecalhoDoCulto, OrdemDoCulto, EscalasDoCulto, EditorDaOrdem (cliente), CopiarOrdem,
                              PublicarOrdem, AvisoDeDivergencia, BotaoFolhaDoCulto, FolhaIndisponivel (usada pelos três not-found), ApresentacaoDoCulto (cliente), ImpressaoDaFolha
src/components/FormularioEscala.tsx      # campo "Culto" (select dos próximos cultos + vínculo atual); ao escolher de propósito, sugere data e horário
src/app/(app)/ministerios/[id]/escalas/nova/page.tsx e [escalaId]/page.tsx   # carregam as opções e o vínculo real para o formulário
src/app/(app)/ministerios/[id]/escalas/acoes.ts   # criar/editar chamam ligar_escala_culto só quando o campo foi trocado ou desligado de propósito
src/app/(app)/ministerios/[id]/escalas/[escalaId]/page.tsx   # aviso de divergência e "Ver folha"
src/app/(app)/minhas-escalas/page.tsx    # "Ver folha do culto" no cartão
src/app/(app)/agenda/[ocorrenciaId]/page.tsx   # botão "Folha do culto" (quando pode)
src/lib/historico/cobertura.ts, rotulos.ts      # ordens_culto, momentos_culto, tipo "ordem_culto"
src/lib/meus-dados/registro.ts                  # classifica as colunas novas
src/app/(legal)/privacidade/page.tsx            # visibilidade de nomes entre ministérios; nomes digitados; vínculo; texto livre
src/components/AcoesDoEvento.tsx, FormularioEvento.tsx / CampoRepeticao.tsx   # aviso ao excluir o culto e ao encurtar a repetição
src/lib/navegacao/definicao.ts, forma-esqueleto.ts   # mapa de rotas e esqueleto
.github/mapa-de-areas.json                      # área "folha-culto"
docs/estrutura.md, docs/decisions/0044-folha-do-culto.md, CONTRIBUTING (se citar áreas)
tests/unit/folha-culto/*.test.ts
tests/integration/folha-culto-acesso-api.test.ts, folha-culto-concorrencia.test.ts
tests/e2e/folha-culto-*.spec.ts
```

**Decisão de estrutura**: aplicação web única; uma pasta de regras por área (`lib/folha-culto/`), componentes em `components/folha-culto/`, telas como filhas do detalhe da
Agenda (a folha é "uma ocorrência" e o endereço já carrega o `ocorrenciaId`). A regra de acesso **não** vai em `permissoes.ts` (qualquer pessoa aprovada chega à rota; o banco decide).

## Estratégia de testes

Conceitos já explicados no projeto (basta a fonte): pgTAP e a ordem `supabase db reset` → `test:db` (CONTRIBUTING, `docs/estrutura.md` §5); testes de integração contra a API com
perfis reais (`tests/integration/*-acesso-api.test.ts`, ADR 0013); e2e no build de produção (README, "e2e: o padrão é o build de produção"); sabotagem = tentar quebrar a regra e
ver o teste falhar (`specs/013…/contracts/matriz-permissoes.md` §5). **Conceito novo aqui**: *contagem de páginas do PDF*. O e2e usa `page.pdf({ format: "A4" })` do Playwright
(Chromium) na rota `/imprimir` e conta as páginas do arquivo gerado; é o que prova a contagem de SC-004 sem depender de olho humano nem de biblioteca nova (só leitura do próprio PDF de teste). Contar páginas **não** prova "mesmas informações" nem o tema: para isso o e2e compara os textos visíveis de tela e papel e força o tema do app (`data-tema="escuro"`, como `tests/e2e/tema-escuro.spec.ts`), não só `emulateMedia`.

Camada que aplica a regra → camadas que testam (princípio IV). Três camadas, cada uma com **escopo e momento próprios**: **banco** (pgTAP, Fase 2), **API** (integração com perfis reais, Fase 2: chama as funções e as tabelas como o app, sem abrir página) e **rota** (e2e no build de produção, Fases 3 e 6: status HTTP e página). As entradas dos catálogos de histórico e de dados pessoais são entregues junto às migrações da Fundação, pois a integração compara os dois catálogos com o banco. Rótulos, frases e a revisão final seguem no Polishing. O ponto de controle da Fase 2 cobra banco e API; as provas de rota ficam nas fases das telas.

| Regra | Aplicada em | Banco (pgTAP) | API (integração, T011/T012) | Rota (e2e) |
|---|---|---|---|---|
| Só administrador ou escalado em escala **publicada** ligada ao culto lê a folha (FR-006, SC-002); **controle positivo**: administrador sem vaga abre | `pode_ver_folha`, `ler_folha_culto` | 192 (F1–F9, matriz completa) | `ler_folha_culto` por cada perfil (F1–F9) | `folha-culto-acesso`: perfis e URL digitada |
| Negações: líder sem vaga, membro, rascunho, cancelada, vaga removida, ministério desativado (só escalas futuras), conta pendente/recusada/removida, anônimo, **outro culto** | banco | 192 | idem | `folha-culto-acesso` |
| **Culto passado**: acesso pelas vagas atuais; perda efetiva da última vaga fecha; outra vaga publicada ligada mantém. **Separado** da edição pelo administrador (Q4) | banco | 192 (F6) e 193 (Q4) | idem | — |
| Culto "só liderança": a pessoa escalada abre a folha, sem ver o evento na Agenda (Q2, FR-002) | banco; rotas | 192 | `ler_folha_culto` | `folha-culto-acesso`: percurso real pela escala e por Minhas escalas; Agenda segue 404 |
| Recusou e ainda tem vaga continua com acesso (FR-025) | banco | 192 (F5) | idem | `folha-culto-acesso` |
| Ordem em edição invisível à pessoa escalada; edição salva de publicada aparece sem republicar (FR-007, FR-014) | `ler_folha_culto` | 193 (F8) | `ler_folha_culto` | `folha-culto-ordem` |
| **Escrita**: só administrador grava (salvar, publicar, despublicar, copiar); ninguém grava direto nas tabelas | funções; RLS fechada | 191 e 193 (F10, F11) | **cada operação × cada papel**, com controle positivo, e `select/insert/update/delete` direto por `anon`/`authenticated` | — |
| **Privilégios por objeto** (`public`, `anon`, `authenticated`, `service_role`; `eh_culto` interna) | migração | 191 (`has_table_privilege`, `has_function_privilege`; F22) | chamada direta de `eh_culto` e das tabelas falha | — |
| **Auxiliares com escopo**: `listar_cultos_para_escala`, `divergencias_do_ministerio` (só gestor do ministério), `listar_ordens_para_copiar` (só administrador), `cultos_das_minhas_escalas` (só vagas publicadas próprias), `culto_da_escala` | funções | 192/194 (F21) | cada função × papel, ministério e recurso; controle positivo e negação | — |
| Folha nunca mostra resposta, motivo, telefone, sexo, e-mail (FR-004/005) | `ler_folha_culto` | 192 (varredura do jsonb) | varredura na resposta da API | Vitest de varredura em `visao.ts` |
| Limites e validação de momentos | banco + `validacao.ts` | 193 | — | Vitest (o teste compara `limites.ts` com o banco, como `quiz/limites`) |
| **Responsável que perdeu a vaga (Q9-A)**: salvar outro momento conserva o vínculo; nova seleção sem vaga, ou a mesma pessoa em outro momento, recusa; renomear/excluir conta | `salvar_ordem_culto` | 193 (F13) | — | `folha-culto-ordem` (editor mostra "não está mais escalada" e salva outro momento) |
| **Versão e concorrência**: salvar×salvar, salvar×publicar, salvar×copiar, copiar×copiar; publicar/despublicar/copiar somam 1; cópia sobre destino **já publicado** o deixa em edição; versão esperada do destino | travas e `versao` | 193 | `folha-culto-concorrencia` (duas gravações paralelas; uma vence, a outra recebe `conflito_versao`) | `folha-culto-ordem` (conflito preserva o digitado) |
| Ligação escala↔culto (um culto por escala; gestor do ministério; escala editável; culto cancelado recusa; trocar; desligar) | `ligar_escala_culto` | 194 (F15) | cada papel × ligar/trocar/desligar | `folha-culto-ligacao` |
| **Reedição não desliga por engano**: campo inalterado mantém (inclusive vínculo cancelado/passado/dormente); troca malsucedida conserva o vínculo anterior; desligamento só deliberado; sugestão de data/hora só em escolha deliberada | ação do servidor + formulário | — | — | `folha-culto-ligacao` |
| Divergência **atual** (data/horário diferentes, dia inteiro) e culto cancelado; culto que deixou de ser culto | `culto_da_escala`, `divergencias_do_ministerio` + `divergencia.ts` | 194 | — | Vitest |
| Escala mantém data, horário e **respostas** quando o culto muda (FR-024) | por **não** mexer nelas | 194 (F16) | — | — |
| Culto excluído / série encurtada / tipo trocado: escala segue funcionando; ordem cai (e o histórico só tem o registro do evento) ou fica dormente | banco | 194 (F17) e 195 | — | — |
| Histórico: criar/editar/remover/publicar/despublicar/copiar ordem (área `agenda`) e ligar/trocar/desligar escala (área `escalas`, item a escala); sem nome de pessoa; cascata sem registro próprio | banco | 195 (F18) + `historico-cobertura.test.ts` | — | — |
| Dado pessoal classificado (título e observação como texto livre) | `registro.ts` | — | `registro-dados-pessoais.test.ts` (já existe) | — |
| Referência bíblica vira link (build de teste com versão sintética **publicada**); inexistente vira texto; **build de teste com catálogo vazio** deixa a referência como texto comum, sem erro (FR-012) | `TextoComReferencias` (030) | — | — | `folha-culto-ordem` (os dois cenários) |
| Impressão: mesmas informações da tela (comparação de textos tela × papel do mesmo `montarFolha`), uma página A4 no culto típico (fixture definida), branco com o **tema efetivo do app** escuro (`data-tema`) | CSS + modelo único | — | — | Vitest + e2e `page.pdf()` com contagem de páginas |
| Apresentação: avança e volta, teclado, limites, texto longo rolável | `apresentacao.ts` + componente | — | — | Vitest (navegação pura) + e2e |
| **Rotas**: folha, imprimir e apresentar respondem 404 com a mesma página para id malformado, inexistente e sem acesso (F20) | páginas + `not-found` por grupo | — | — | `folha-culto-acesso` (`/folha` na T023, Fase 3; impressão e apresentação na T064, Fase 6; status e conteúdo de indisponível comparados) |
| Celular 360 px e computador 1280 px (projeto `computador`, arquivos `*.computador.spec.ts`); acessibilidade (axe) | telas | — | — | `folha-culto-consulta` (+ `.computador`) e `folha-culto-acessibilidade` (+ `.computador`) |
| SC-001 (≤ 3 toques desde o Início, próximo culto) | navegação | — | — | `folha-culto-consulta`: Início → próximo culto pelos dois caminhos; atalhos da escala testados à parte |
| SC-003 (≤ 5 min, ordem de 8 a 10 momentos), SC-005 (legibilidade a ~3 m) | pessoas | — | — | **manual**, quickstart (cronometragem e verificação em TV), registrado no PR |

**Ordem**: pgTAP e integração de acesso são escritos **antes** das funções (devem falhar); a Constituição trata acesso como regra crítica. Antes do PR: rodar `supabase db reset` e
**depois** `npm run test:db`, `npm run test:integracao` inteiros, `npm run lint`, `npm run typecheck`, `npm test`, `npm run test:e2e`, e
`node scripts/ci/verificar-mapa.mjs` (a área nova precisa estar no mapa). Registrar no PR os cenários verificados, os omitidos e os riscos residuais.

## Riscos

| # | Risco | Efeito | Mitigação |
|---|---|---|---|
| R1 | Regra de acesso depende de `escalas.situacao` e de `vagas_escala`, que outras funções mudam (cancelar, remover vaga, desativar ministério, exclusão de conta) | Acesso ficar concedido ou negado por engano depois de uma transição | `pode_ver_folha` calcula **na hora** (sem cópia nem cache); pgTAP percorre cada transição; nenhum campo "acesso" é guardado |
| R2 | Ampliação de visibilidade de nomes entre ministérios | Pessoa escalada vê nomes de gente de outros ministérios | Decisão do spec; só nome (FR-005); registrar em ADR 0044 e na privacidade; sabotagem de varredura |
| R3 | Agenda apaga ocorrências (série encurtada) ou evento (excluir) | Perde-se a ordem preparada e a ligação some sem aviso | Cascata é o comportamento pedido (spec, Casos de Borda); `ler_folha_culto` devolve `null` e a escala volta a "sem culto"; mencionar na confirmação de exclusão da Agenda (tarefa pequena) e no histórico do evento. Sem aviso automático (fora do escopo) |
| R4 | Ligação não atômica com a criação/edição da escala | Escala criada e não ligada (estado válido) se a 2ª chamada falhar; em reedição, a falha conserva o vínculo anterior | Mensagem clara com o **estado persistido** ("escala salva, mas não foi possível ligar ao culto; continua sem culto / ligada a …") e o campo continua editável. A ação distingue campo inalterado, troca e desligamento deliberado, então editar outro campo nunca desliga. Aceito (research D3) |
| R5 | Impressão pelo navegador: o "PDF" depende do diálogo do navegador | Margens e cabeçalhos do navegador variam; "uma página" não garantida em ordem enorme | CSS `@page` A4 com margens próprias, `break-inside: avoid`, grade de duas colunas no papel, teste de contagem de páginas; texto de ajuda "desmarque cabeçalhos e rodapés" |
| R6 | Telão sem atualização ao vivo | Admin salva durante o culto e o telão não muda | Fora do spec (SC-006: próxima abertura/atualização); botão "Atualizar" na apresentação mantém o momento atual (por posição). Realtime seria serviço novo |
| R7 | Detecção de referência bíblica em texto livre pode acertar demais ("Jo 3" em frase) | Link indesejado | É o mesmo detector do app (030), já calibrado; é só link, não altera o texto |
| R8 | Edição imediata de ordem publicada (FR-014) | Alterar por engano algo que todos já veem | Aviso fixo no editor "Esta ordem está publicada: salvar já vale para todos" e `despublicar` à mão |
| R9 | Next.js 16 com mudanças (rotas em grupos aninhados, `not-found`) | Comportamento diferente do esperado | Ler `node_modules/next/dist/docs/` antes de codar (primeira tarefa); copiar padrões existentes |
| R10 | Histórico: `historico_cobrir` `via` só sobe um nível e o nome do item da ordem seria só a data | Registro com nome pouco claro | Aceitar "Culto de {data}" ou, se necessário, `nome` pelo detalhe; ver research D9; validar no pgTAP 195 |
| R11 | Vínculo de responsável conservado depois de a pessoa perder a vaga (Q9 = A): o nome continua visível a quem vê a ordem | Exibir o nome de quem já não serve naquele culto | Decisão consciente; o editor marca "não está mais escalada" e só o administrador troca; texto da privacidade e do aviso do editor |

## Perguntas e decisões registradas

Q2 a Q8 estão decididas (2026-12-20, aceitação das recomendações do plano); **Q9 e Q10 foram decididas** (opção A de cada uma, a pedido do mantenedor, depois da análise de consistência). **Q1 foi decidida em 2026-12-20**: escopo autorizado para implementação. Detalhe em [research.md](research.md) (seção "Decisões em aberto e decisões registradas").

| # | Pergunta | Opções | Decisão | Muda se escolher outra |
|---|---|---|---|---|
| Q1 | Registrar a autorização de escopo para implementar | — | **Decidida em 2026-12-20**: autorizada pelo usuário no Conductor depois de revisar Q1–Q10; registrada no spec | — |
| Q2 | Culto marcado "só liderança" na Agenda: a pessoa escalada abre a folha? | A) abre (regra própria da folha) · B) exige também ver o evento | **A decidido** | `pode_ver_folha` e o teste 192 |
| Q3 | O vínculo "responsável do momento" entra em "Meus dados"? | A) não (atribuição operacional, como aptidões) · B) sim | **A decidido** | `registro.ts`, `meus_dados()` (migração), `documento.ts`, `secoes.ts` |
| Q4 | O administrador pode editar a ordem de culto já passado? | A) sim, sempre · B) só até o dia do culto | **A decidido** | `salvar_ordem_culto` |
| Q5 | Culto que deixou de ser "culto": ligação e ordem | A) dormentes, reversíveis · B) apagar a ligação | **A decidido** | `culto_da_escala`, `ler_folha_culto` |
| Q6 | Ligar escala a culto de **outra data** | A) permitir com aviso de divergência · B) só mesma data | **A decidido** (ao escolher o culto, a tela sugere data e horário) | `ligar_escala_culto` |
| Q7 | Líder do ministério que ligou a escala, mas não está escalado, **não vê a folha** (regra do spec) | A) manter como está · B) liberar ao líder de ministério com escala ligada | **A decidido** (reavaliar depois do uso) | `pode_ver_folha` e a matriz |
| Q8 | "Salvar em PDF" = diálogo de impressão do navegador (sem biblioteca, sem custo) | A) sim · B) gerar PDF no servidor (dependência nova + ADR) | **A decidido** | `imprimir` e `BotaoImprimir` |
| Q9 | Responsável por pessoa que **perdeu a vaga**, quando a lista da ordem é salva de novo | A) conservar o vínculo gravado (recomendada) · B) converter em texto ao perder a vaga · C) converter em texto ao salvar | **A decidido** (vínculo conservado; ver research Q9) | `salvar_ordem_culto`, FR-023, pgTAP 193 (F13) |
| Q10 | Base legal e política de correção/retirada do nome digitado, do vínculo pessoa–momento e da ampliação de visibilidade | A) execução da finalidade declarada (recomendada) · B) legítimo interesse · C) consentimento específico | **A decidido** (ver research Q10) | spec (seção Dados pessoais), privacidade, ADR 0044, `registro.ts` |

## Acompanhamento de Complexidade

Sem violações da Constituição a justificar. Escolhas que **poderiam** parecer complexas e por que ficam: funções `security definer` em vez de políticas RLS por linha (é o padrão
das escalas: nomes e respostas só saem por funções; `contracts/matriz-permissoes.md`); novo grupo de rotas `(apresentacao)` (a tela limpa não pode herdar o casco do app nem o fundo
branco forçado de `(impressao)`).
