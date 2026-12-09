---

description: "Lista de tarefas da funcionalidade Conclusão e Progresso dos Estudos"
---

# Tarefas: Conclusão e Progresso dos Estudos

**Entrada**: documentos de design em `specs/017-conclusao-progresso-estudos/`

**Pré-requisitos**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/](contracts/), [quickstart.md](quickstart.md)

**Testes**: INCLUÍDOS e obrigatórios (permissões e dado pessoal são áreas de teste obrigatório, princípio IV). Cada teste novo é escrito **antes** da regra e visto **vermelho** antes de ficar verde. As regras são **C1 a C12** e as sabotagens **S1 a S5** de [contracts/matriz-permissoes.md](contracts/matriz-permissoes.md).

**Organização**: por história de usuário ([spec.md](spec.md)). A Fase 2 (fundação do banco) bloqueia todas.

## Formato: `[ID] [P?] [História] Descrição`

- **[P]**: pode rodar em paralelo (arquivos diferentes, sem dependência de tarefa incompleta)
- **[USn]**: história a que a tarefa pertence
- Texto de código, comentários e commits em pt-BR; comentários explicam o porquê
- **Antes de escrever página, ação ou rota**, consultar `node_modules/next/dist/docs/` (regra do `AGENTS.md`): `params` é `Promise`
- **Dados fictícios apenas** (o repositório é público)
- Comandos: `npm test`, `npm run test:db`, `npm run test:integracao`, `npm run test:e2e`, `npm run typecheck`, `npm run lint`

## Migrações (nunca editar uma existente)

| Arquivo | Conteúdo | Tarefa |
|---|---|---|
| `20261211120001_conclusoes_tabela.sql` | `conclusoes_estudo`, RLS, grants, índice | T004 |
| `20261211120002_conclusoes_escrita.sql` | `marcar_conclusao_estudo`, `desmarcar_conclusao_estudo`, `limpar_meu_progresso` | T010 |
| `20261211120003_progresso_leitura.sql` | visão `estudos_com_progresso`, `resumo_progresso` | T018 |
| `20261211120004_conclusoes_totais.sql` | `totais_conclusao_estudo` | T032 |
| `20261211120005_conclusoes_meus_dados.sql` | `meus_dados()` redefinida | T038 |

## Fase 1: Preparação

- [ ] T001 Ler `src/lib/estudos/{consultas,validacao}.ts`, `src/lib/quiz/consultas.ts` (o `resumo_quiz` como modelo de limiar), `src/components/{LeituraEstudo,ItemEstudo,BlocoQuiz,ResumoQuiz,FiltroEstudos}.tsx`, `src/app/(app)/estudos/{page.tsx,acoes.ts,[id]/page.tsx,gerenciar/[id]/page.tsx}`, `src/app/(app)/inicio/page.tsx`, `src/lib/navegacao/definicao.ts`, `docs/navegacao-e-padroes.md` e a migração `20261205120007_quiz_pontuacoes.sql` para reaproveitar os padrões; sem alterar nada
- [ ] T002 [P] Criar `src/lib/progresso/limites.ts` com `LIMIAR_TOTAIS = 5` (comentário: o banco repete o número) e estender `tests/unit/limites-quiz.test.ts` (ou criar `tests/unit/progresso-limites.test.ts`) para conferir o número contra o banco, como o quiz faz
- [ ] T003 [P] Criar `src/lib/progresso/texto.ts` com `textoProgresso({total, concluidos})` (resumo "X de Y concluídos", texto para leitor de tela, nota "N estudos disponíveis agora…", casos sem estudo e sem conclusão acolhedor) e o teste `tests/unit/progresso-texto.test.ts` escrito **antes** (vermelho) e depois verde (D9, RF-009, RF-012, RF-013)

## Fase 2: Fundação do banco (bloqueia as histórias)

- [ ] T004 Migração `20261211120001_conclusoes_tabela.sql`: tabela `conclusoes_estudo` conforme [data-model.md](data-model.md) (PK `(estudo_id, pessoa_id)`, `on delete cascade` para estudo e perfil, `concluido_em` default `now()`, índice `(pessoa_id, concluido_em desc)`), RLS ligada, `revoke all`, `grant select`, política `conclusoes_estudo_ler` (`pessoa_id = auth.uid()`), comentários com o porquê
- [ ] T005 [P] Teste pgTAP `supabase/tests/147_conclusoes_tabelas_e_acesso.test.sql` (C1, C9): atores fictícios (dona, administrador, líder, outra pessoa, visitante) com **controle positivo** (a dona lê a linha), escrita direta negada a todos, política só da dona; ver vermelho antes da T004 e verde depois
- [ ] T006 [P] Registrar `conclusoes_estudo` em `src/lib/meus-dados/registro.ts` (`secao: "progresso"`, `concluido_em: E` com `nota` declarando a finalidade, `estudo_id` e `pessoa_id` técnicas; RF-023) e acrescentar `"progresso"` a `IdSecao` em `src/lib/meus-dados/tipos.ts`; conferir `tests/integration/registro-dados-pessoais.test.ts` e o teste unitário do registro
- [ ] T007 [P] Criar `src/lib/progresso/erros.ts` com a tradução dos códigos (`estudo_indisponivel` → "Este estudo não está mais disponível.", `nao_autenticado`, falha de rede, genérico) e `tests/unit/progresso-erros.test.ts`

**Ponto de verificação**: `npm run test:db` verde com 147.

## Fase 3: História 1 — A pessoa marca um estudo como concluído (P1)

**Meta**: marcar, desmarcar, data, aviso de edição, falha tratada, toque duplo sem duplicar.
**Teste independente**: com conta fictícia e estudo publicado, marcar, desmarcar, marcar de novo, tocar duas vezes e simular falha de rede.

### Testes (vermelhos primeiro)

- [ ] T008 [P] [US1] pgTAP `supabase/tests/148_conclusoes_marcar_desmarcar.test.sql` (C2, C3, C4, C5, S2): marcar estudo publicado que pode ler cria uma linha e devolve a data; marcar de novo mantém a primeira data; negativas **idênticas** (inexistente, rascunho, arquivado, outro ministério, id mal formado, pendente, visitante); desmarcar só apaga a própria; `limpar_meu_progresso` só apaga as próprias e devolve a contagem
- [ ] T009 [P] [US1] Integração `tests/integration/progresso-concorrencia.test.ts` com sessões reais: 10 marcações paralelas da mesma pessoa e estudo resultam em **uma** linha e nenhum erro; duas pessoas marcando o mesmo estudo resultam em duas linhas

### Implementação

- [ ] T010 [US1] Migração `20261211120002_conclusoes_escrita.sql`: `marcar_conclusao_estudo`, `desmarcar_conclusao_estudo`, `limpar_meu_progresso` conforme [contracts/banco-rpc.md](contracts/banco-rpc.md) (`security definer`, `set search_path = public`, só `auth.uid()`, `revoke` de `public, anon`, `grant` a `authenticated`); T008 verde
- [ ] T011 [P] [US1] Consultas em `src/lib/progresso/consultas.ts`: `lerConclusao(estudoId)` (da própria pessoa, via RLS) e tipos
- [ ] T012 [US1] Server Action `alternarConclusao` em `src/app/(app)/estudos/acoes.ts` (ou arquivo novo ao lado, seguindo o padrão do `resultado-acao.ts`): chama as funções do banco, traduz erros com `erros.ts`, `revalidatePath` de `/estudos`, `/estudos/[id]` e `/inicio`
- [ ] T013 [P] [US1] Unitário `tests/unit/progresso-acao.test.ts` da ação com o cliente simulado: sucesso devolve a data; erro de banco e de rede devolvem mensagem em português sem detalhe técnico
- [ ] T014 [US1] Componente `src/components/BotaoConclusao.tsx` (cliente, D7): "Marcar como concluído" / "Desmarcar conclusão", "Salvando…" com `aria-busy` e desabilitado, **nunca** "Concluído" antes de guardar, erro em `role="alert"` com o estado anterior mantido, "Concluído em {data}" e o aviso "Editado depois de concluir em {data}" quando `editado_em > concluido_em`; área de toque ≥ 48 px, largura inteira no celular, foco visível; anúncio em `aria-live="polite"`
- [ ] T015 [US1] Integrar em `src/components/LeituraEstudo.tsx` e `src/app/(app)/estudos/[id]/page.tsx`: o botão entra depois do último bloco e **antes** do `BlocoQuiz`, só na leitura real (parâmetro explícito, não na prévia) e só em estudo `publicado` (estudo arquivado já concluído mostra só "Concluído em {data}", sem botão); o quiz continua independente (RF-003)
- [ ] T016 [P] [US1] E2E `tests/e2e/progresso-marcar.spec.ts` (celular emulado): marcar mostra "Concluído em", recarregar mantém, desmarcar volta; toque duplo; falha de rede (rota bloqueada) mostra erro e mantém o botão; responder ao quiz **não** conclui e concluir não exige o quiz; estudo editado depois mostra o aviso

**Ponto de verificação**: pgTAP 147 e 148, unitários e integração de concorrência verdes.

## Fase 4: História 2 — A pessoa vê o próprio progresso (P1)

**Meta**: marca na lista, filtro, resumo "X de Y", Meu progresso, Continuar, mensagens de vazio.
**Teste independente**: pessoa fictícia com alguns estudos concluídos: conferir lista, filtro, resumo, tela e toques desde o início.

### Testes (vermelhos primeiro)

- [ ] T017 [P] [US2] pgTAP `supabase/tests/149_progresso_leitura.test.sql` (C12): `resumo_progresso` e `estudos_com_progresso` contam só publicados legíveis; `concluidos <= total`; ordem `concluido_em desc nulls first, publicado_em desc, id`; filtros por `concluido_em`; título de estudo ilegível nunca aparece

### Implementação

- [ ] T018 [US2] Migração `20261211120003_progresso_leitura.sql`: visão `estudos_com_progresso` (`security_invoker = true`, colunas de `estudos_leitura` + `concluido_em`) e `resumo_progresso()` (`security invoker`, `stable`) conforme o contrato; `revoke all` e `grant select`/`execute` a `authenticated`; T017 verde
- [ ] T019 [P] [US2] Unitário `tests/unit/progresso-filtros.test.ts`: `lerFiltroConclusao` (`c=todos|nao|sim`, valor inválido vira `todos`) e a montagem dos parâmetros do "Carregar mais" preservando `f`, `q` e `c`; implementar em `src/lib/estudos/validacao.ts`
- [ ] T020 [US2] Em `src/lib/estudos/consultas.ts`: `listarEstudos` passa a consultar `estudos_com_progresso` (tipo `EstudoLeitura` ganha `concluido_em?: string | null`) e aceita `conclusao`; `estudos_leitura` e os usos da gestão **não mudam**; testes atuais de estudos sem alteração
- [ ] T021 [P] [US2] Em `src/lib/progresso/consultas.ts`: `lerResumoProgresso()` (`rpc resumo_progresso`), `listarMeuProgresso({limite})` (uma consulta, ordem do contrato, `limite + 1`) e `lerContinuar()` (primeiro `concluido_em is null` por `publicado_em desc`)
- [ ] T022 [P] [US2] Componentes `src/components/MarcaConcluido.tsx` (símbolo ✓ + texto "Concluído", `aria-hidden` só no símbolo) e `src/components/ResumoProgresso.tsx` (texto de `textoProgresso`, barra `role="progressbar"` com `aria-valuenow/min/max/valuetext`, número sempre visível, nota "N estudos disponíveis agora", caso sem estudo e sem conclusão; variante compacta para o início com atalho "Continuar")
- [ ] T023 [US2] Em `src/components/ItemEstudo.tsx`: mostrar `MarcaConcluido` junto ao título (o nome acessível do link inclui "Concluído"); em `src/components/FiltroEstudos.tsx` (ou componente irmão): filtro "Todos / Não concluídos / Concluídos" com estado selecionado por texto e `aria-current`, alvo de toque grande
- [ ] T024 [US2] Em `src/app/(app)/estudos/page.tsx`: `ResumoProgresso` no topo, parâmetro `c`, mensagens de lista vazia coerentes com o filtro
- [ ] T025 [US2] Tela `src/app/(app)/estudos/meu-progresso/page.tsx`: resumo, "Não concluídos" e depois "Concluídos", "Carregar mais", mensagens sem estudo e sem conclusão (acolhedora), `GradeDeCartoes` para usar a largura no computador sem esticar linhas; título e `metadata`
- [ ] T026 [US2] Navegação: aba "Meu progresso" em `src/lib/navegacao/definicao.ts` (área Estudos) e as rotas `/estudos/meu-progresso` e `/estudos/meu-progresso/limpar` (pais conforme [contracts/rotas.md](contracts/rotas.md)), acesso de conta aprovada em `src/lib/auth/permissoes.ts`; ajustar os testes de navegação existentes que listam as rotas
- [ ] T027 [US2] Em `src/app/(app)/inicio/page.tsx`: card de resumo (`ResumoProgresso` compacto) com atalho "Continuar" e link "Meu progresso" (≤ 2 toques); sem estudo não concluído, o atalho "Continuar" não aparece; falha ao ler o progresso nunca derruba a tela inicial (como o convite de avisos)
- [ ] T028 [P] [US2] E2E `tests/e2e/progresso-ver.spec.ts`: marca "Concluído" na lista, filtros, resumo "X de Y" com barra e texto, Meu progresso (ordem e "Carregar mais"), Continuar abre o não concluído mais recente, sem estudos (sem "0 de 0"), sem conclusão (mensagem acolhedora), estudo novo muda o total, alcançar Meu progresso em ≤ 3 toques desde o início

**Ponto de verificação**: pgTAP 149, unitários e e2e da história verdes.

## Fase 5: História 3 — A conclusão acompanha as mudanças de acesso (P1)

**Meta**: rascunho, arquivar, excluir, sair e voltar ao ministério, excluir conta.
**Teste independente**: contas fictícias passando por cada mudança, conferindo lista, total e dados guardados.

- [ ] T029 [P] [US3] pgTAP `supabase/tests/150_progresso_mudancas_de_acesso.test.sql` (C7, C8, S4): voltar a rascunho e arquivar tiram da lista e do total e **mantêm** a conclusão (e voltam ao republicar/desarquivar); excluir o estudo apaga as conclusões; sair do ministério tira os exclusivos e voltar restaura o progresso; excluir a conta apaga as conclusões; título de estudo ilegível nunca aparece
- [ ] T030 [P] [US3] Integração `tests/integration/progresso-acesso-api.test.ts` com sessões reais: por API, leitor de outro ministério não marca nem vê o estudo (erro igual ao de inexistente); `select` em `conclusoes_estudo` devolve só as próprias (inclusive para administrador e líder); `insert/update/delete` diretos negados
- [ ] T031 [US3] Ajustar o que T029 e T030 revelarem (sem editar migração antiga: se faltar algo, nova migração) e E2E `tests/e2e/progresso-acesso.spec.ts`: estudo arquivado sai da lista e do resumo; participante que sai do ministério deixa de ver o estudo exclusivo e de contá-lo, e ao voltar o progresso volta

## Fase 6: História 4 — A liderança vê só totais (P2)

**Meta**: "9 de 31 concluíram" para quem gerencia, "poucas pessoas para exibir totais" com menos de 5, nunca nomes.
**Teste independente**: estudo fictício com 31 pessoas com acesso e outro com 3.

- [ ] T032 [US4] Migração `20261211120004_conclusoes_totais.sql`: `totais_conclusao_estudo` (`security definer`, `exigir_gestor_estudo`, limiar 5 numa constante comentada, sem nenhum número abaixo do limiar, "com acesso" e "concluíram" conforme [contracts/banco-rpc.md](contracts/banco-rpc.md)); **antes**, o teste da T033 vermelho
- [ ] T033 [P] [US4] pgTAP `supabase/tests/151_conclusoes_totais.test.sql` (C6, S3): administrador e líder do ministério veem; líder de outro ministério, participante, pendente e visitante recebem `sem_permissao`; < 5 devolve **só** `{"suficiente": false}`; ≥ 5 devolve `concluiram <= com_acesso`; ex-participante com conclusão não entra em `concluiram`; sem nomes, ids ou datas; o resultado é igual para quem pode ver
- [ ] T034 [P] [US4] Em `src/lib/progresso/consultas.ts`: `lerTotaisConclusao(estudoId)` (`rpc totais_conclusao_estudo`, tipo `{suficiente:false} | {suficiente:true, concluiram, com_acesso}`) e teste de contrato do tipo
- [ ] T035 [US4] Componente `src/components/TotaisConclusao.tsx` ("9 de 31 concluíram" ou "poucas pessoas para exibir totais", texto explicando que são totais sem nomes) e integração em `src/app/(app)/estudos/gerenciar/[id]/page.tsx` ao lado do resumo do quiz; só para quem gerencia
- [ ] T036 [P] [US4] E2E `tests/e2e/progresso-totais.spec.ts`: líder vê o total (≥ 5) e a mensagem de poucas pessoas (< 5); nenhum nome nem lista na página; líder de outro ministério não vê

## Fase 7: História 5 — Privacidade e controle dos próprios dados (P1)

**Meta**: "Meus dados", cópia, "Limpar meu progresso", exclusão da conta, página de privacidade, nenhum outro uso.
**Teste independente**: contas fictícias tentando ler conclusões alheias; conferir "Meus dados", a cópia, a limpeza e a exclusão.

- [ ] T037 [P] [US5] pgTAP `supabase/tests/152_conclusoes_meus_dados.test.sql` (C11, S5): `meus_dados()` traz só as da própria pessoa, com título do estudo que ela pode ler e o texto genérico para o que não pode, e a data; formato antigo preservado
- [ ] T038 [US5] Migração `20261211120005_conclusoes_meus_dados.sql`: `meus_dados()` redefinida (`create or replace`, mesmo corpo da `20261209120011_avisos_meus_dados.sql` mais a chave `progresso`); T037 verde
- [ ] T039 [P] [US5] pgTAP `supabase/tests/153_conclusoes_sem_outros_usos.test.sql` (C10): nenhum gatilho em `conclusoes_estudo`; nenhuma função ou visão fora do contrato (`marcar/desmarcar/limpar`, `resumo_progresso`, `totais_conclusao_estudo`, `estudos_com_progresso`, `meus_dados`) cita a tabela em sua definição (varredura em `pg_proc`/`pg_views`); em especial `criar_aviso` e os gatilhos de avisos não a citam
- [ ] T040 [US5] "Meus dados": seção "Estudos concluídos" em `src/lib/meus-dados/secoes.ts` (finalidade, como corrigir: desmarcar ou "Limpar meu progresso", como apagar), em `src/lib/meus-dados/{tipos,documento}.ts` (tabela com "Estudo" e "Concluído em"), e conferir `arquivo-leitura.ts` e `arquivo-estruturado.ts` e os testes de `meus-dados` (a ordem das seções, o catálogo de caminhos citados: `/estudos/meu-progresso`)
- [ ] T041 [US5] "Limpar meu progresso": Server Action `limparProgresso` e tela de confirmação `src/app/(app)/estudos/meu-progresso/limpar/page.tsx` (sem JavaScript funciona; "Sim, limpar" e "Cancelar"; avisos `?aviso=limpo|erro`); botão na tela Meu progresso (T025) que só leva à confirmação; unitário da ação
- [ ] T042 [US5] Finalidade e privacidade: texto da finalidade na tela Meu progresso ("para você acompanhar seus estudos; a liderança vê só totais") e atualizar `src/app/(legal)/privacidade/page.tsx` (o que é guardado: estudo e data; quem vê: só a própria pessoa; liderança vê só totais com 5 ou mais pessoas; apagar: desmarcar, limpar, excluir conta; sem uso para outro fim); conferir o teste da página de privacidade, se houver
- [ ] T043 [P] [US5] E2E `tests/e2e/progresso-privacidade.spec.ts`: Meus dados lista título e data; a cópia baixada contém as conclusões; "Limpar meu progresso" pede confirmação, cancelar não apaga, confirmar zera; excluir a conta (conta fictícia descartável) remove os dados

## Fase 8: História 6 — Celular, computador e desempenho (P2)

**Meta**: toque grande, teclado, leitor de tela, largura no computador, lista rápida.

- [ ] T044 [US6] Verificar e ajustar, em largura de celular (360 px, sem rolagem lateral) e de computador (1280 px): botão de concluir, `ResumoProgresso`, marcas, filtros e Meu progresso (colunas, linhas de leitura confortáveis, foco visível, ordem de foco); o resumo "X de Y" independe de cor
- [ ] T045 [P] [US6] E2E `tests/e2e/progresso-acessibilidade.spec.ts`: axe sem violações nas telas novas e alteradas (estudo, lista, Meu progresso, confirmação, início, gestão); fluxo marcar/desmarcar e filtrar só com teclado; a marca "Concluído" aparece no nome acessível do item
- [ ] T046 [P] [US6] Desempenho: conferir que a lista de estudos não carrega blocos nem texto para o progresso e medir a abertura da lista antes e depois (CS-007, ≤ +10%); medir também o tempo até aparecer "Concluído" depois do toque (CS-001, < 1 s); registrar as medições no `relatorio-final.md`; conferir com `explain` que `resumo_progresso` e `totais_conclusao_estudo` usam índice

## Fase 9: Acabamento e transversais

- [ ] T047 [P] ADR `docs/decisions/0026-conclusao-e-progresso-dos-estudos.md` (contexto, decisão, consequências: conclusão como dado pessoal só da dona, progresso pela RLS, limiar 5, totais por consulta leve e o gatilho para trocar por contador, limite honesto do R3)
- [ ] T048 [P] Atualizar `docs/estrutura.md` (área "Progresso dos estudos": telas, `src/lib/progresso/`, pgTAP 147–153, specs/017, ADR 0026) e a linha de "Estudos" e "Meus dados" onde couber; atualizar `README.md` se listar funcionalidades
- [ ] T049 Rodar tudo: `npm run lint`, `npm run typecheck`, `npm test`, `npx supabase db reset && npm run test:db`, `npm run test:integracao` (depois `db reset` de novo antes do pgTAP), `npm run test:e2e`; todos os testes anteriores **sem alteração** (CS-009)
- [ ] T050 Executar as **sabotagens S1 a S5** de [contracts/matriz-permissoes.md](contracts/matriz-permissoes.md) (estragar a regra, ver o teste vermelho, desfazer) e registrar o resultado no `relatorio-final.md`
- [ ] T051 Percorrer [quickstart.md](quickstart.md) (seção 4) no celular emulado e no computador e escrever `relatorio-final.md` com o que foi verificado e o que não foi

## Dependências e ordem

- Fase 1 → Fase 2 → histórias. US1 (marcar) vem primeiro; US2 usa as conclusões de US1; US3 e US5 dependem de US1 e US2; US4 depende só da Fase 2 e de US1; US6 por último.
- Dentro de cada história: teste vermelho → migração/regra → camada de aplicação → componente → e2e.
- Paralelas ([P]): T002, T003, T005 a T007, T008 e T009, T011, T013, T016, T017, T019, T021, T022, T028 a T030, T033, T034, T036, T037, T039, T043, T045 a T048.

## Estratégia

MVP = Fases 1 a 3 (marcar e desmarcar com banco e tela). Em seguida US2 (o valor para quem estuda), US3 e US5 (acesso e privacidade, obrigatórias antes de qualquer PR), US4 e US6. O PR só abre com tudo verde.
