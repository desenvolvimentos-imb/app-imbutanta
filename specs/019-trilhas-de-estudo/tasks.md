---

description: "Lista de tarefas da funcionalidade Trilhas de Estudo"
---

# Tarefas: Trilhas de Estudo

**Entrada**: documentos de design em `specs/019-trilhas-de-estudo/`

**Pré-requisitos**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/](contracts/), [quickstart.md](quickstart.md)

**Testes**: INCLUÍDOS e obrigatórios (permissões e privacidade são áreas de teste obrigatório, princípio IV). Cada teste de banco novo é escrito **antes** da regra e visto **vermelho** antes de ficar verde. As regras são **T1 a T14** e as sabotagens **S1 a S6** de [contracts/matriz-permissoes.md](contracts/matriz-permissoes.md).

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
| `20261212120001_trilhas_tabelas.sql` | tipo, `trilhas`, `passos_trilha`, RLS, `pode_ler_trilha`, limites | T005 |
| `20261212120002_trilhas_escrita.sql` | `salvar/publicar/arquivar/reativar/excluir_trilha`, `marcar_comece_por_aqui` | T010 |
| `20261212120003_trilhas_leitura.sql` | `trilhas_leitura`, `passos_trilha_leitura`, `passos_trilha_gestao`, `trilhas_do_estudo` | T024 |
| `20261212120004_trilhas_totais.sql` | `totais_conclusao_trilha` | T042 |

## Fase 1: Preparação

- [X] T001 Ler `src/lib/progresso/{consultas,texto,limites}.ts`, `src/lib/estudos/{consultas,validacao,erros,resultado-acao}.ts`, `src/app/(app)/estudos/{page.tsx,acoes.ts,[id]/page.tsx,meu-progresso/page.tsx,gerenciar/page.tsx,gerenciar/[id]/page.tsx}`, `src/app/(app)/inicio/page.tsx`, `src/components/{ResumoProgresso,MarcaConcluido,ItemEstudo,FormularioEstudo,AcoesEstudo,TotaisConclusao}.tsx`, `src/lib/navegacao/definicao.ts`, `src/lib/auth/permissoes.ts`, `docs/navegacao-e-padroes.md`, as migrações `20261211120003/4` e `20261204120002/3/5` e os pgTAP 147 a 151 para reaproveitar padrões; sem alterar nada
- [X] T002 [P] Criar `src/lib/trilhas/limites.ts` (`MAX_PASSOS = 30`, `MAX_TRILHAS_POR_ESCOPO = 20`, `MAX_NOME = 80`, `MAX_DESCRICAO = 300`, `MAX_OBSERVACAO = 200`; comentário: o banco repete os números) e `tests/unit/trilhas-limites.test.ts` que confere os números contra o banco (como o quiz e a 017)
- [X] T003 [P] Criar `src/lib/trilhas/ordem.ts` (`subir`, `descer`, `remover`, `adicionar` puras, sem mutar, respeitando o limite e a duplicidade) e `tests/unit/trilhas-ordem.test.ts` escrito **antes** (vermelho) e depois verde (RF-003)
- [X] T004 [P] Criar `src/lib/trilhas/texto.ts` (`textoProgressoTrilha({disponiveis, concluidos})`: "3 de 6", "N passos disponíveis", "Trilha concluída" acolhedora, "sem passos disponíveis" no lugar de "0 de 0", texto para leitor de tela) e `tests/unit/trilhas-texto.test.ts` escrito antes (RF-013, RF-017, RF-019)

## Fase 2: Fundação do banco (bloqueia as histórias)

- [X] T005 Migração `20261212120001_trilhas_tabelas.sql` conforme [data-model.md](data-model.md): tipo `situacao_trilha`, `trilhas` (sem coluna de pessoa; índice único parcial de `comece_por_aqui`; gatilho que impede mudar `ministerio_id`), `passos_trilha` (PK `(trilha_id, estudo_id)`, `unique (trilha_id, posicao) deferrable initially deferred`, gatilho de escopo), `pode_ler_trilha`, `limite_passos_trilha()`, `limite_trilhas_por_escopo()`, RLS ligada, `revoke all`, `grant select`, políticas `trilhas_ler` e `passos_trilha_ler`
- [X] T006 [P] pgTAP `supabase/tests/154_trilhas_tabelas_e_acesso.test.sql` (T1, T2, S2, S6): atores fictícios (Adm, LíderA, PartA, PartB, Geral, Pend, Anon) com **controle positivo**; escrita direta negada a todos; leitura conforme a matriz; visto vermelho antes da T005
- [X] T007 [P] Criar `src/lib/trilhas/erros.ts` (tradução dos códigos do contrato: `conflito_versao`, `limite_trilhas`, `passos_demais`, `estudo_fora_do_escopo`, `estudo_nao_publicado`, `passo_repetido`, `sem_passos`, `passo_nao_publicado`, `nome_invalido`, `sem_permissao`, `nao_encontrado`, `transicao_invalida`, `trilha_nao_marcavel`, rede, genérico; mensagens dizem o limite) e `tests/unit/trilhas-erros.test.ts`
- [X] T008 [P] Criar `src/lib/trilhas/validacao.ts` (forma: id uuid, nome sem só espaços, tamanhos, passos 1..30 sem repetição; monta o `jsonb` de passos) e `tests/unit/trilhas-validacao.test.ts`
- [X] T009 [P] pgTAP `supabase/tests/155_trilhas_salvar_escopo_limites.test.sql` (T3, T4, T7, S3): criar e editar por papel; escopo do estudo (igreja só igreja; A igreja+A; nunca B); 30 passos, 20 trilhas por escopo, nome/descrição/observação; estudo repetido; estudo novo não publicado recusado e estudo já passo permitido; trilha publicada sem passos recusada; recusa **idêntica** para inexistente e proibido; vermelho antes da T010
- [X] T010 Migração `20261212120002_trilhas_escrita.sql`: `exigir_gestor_trilha`, `salvar_trilha`, `publicar_trilha`, `arquivar_trilha`, `reativar_trilha`, `excluir_trilha`, `marcar_comece_por_aqui` conforme [contracts/banco-rpc.md](contracts/banco-rpc.md) (permissão antes da trava, `versao` somada, arquivar limpa a marca, `revoke`/`grant`)
- [X] T011 [P] pgTAP `supabase/tests/156_trilhas_publicar_versao_excluir.test.sql` (T5, T6, T11, S4): publicar com cada falha (código e título dos estudos); `conflito_versao` sem gravar nada e passa com a versão nova; arquivar/reativar; excluir trilha não apaga estudo nem conclusão; excluir estudo remove só o passo
- [X] T012 [P] pgTAP `supabase/tests/157_trilhas_comece_por_aqui.test.sql` (T8): só Adm; só trilha da igreja publicada; uma só marca e marcar outra move; arquivar limpa; marcar não soma `versao`

**Ponto de verificação**: `npm run test:db` verde com 154 a 157 e os anteriores sem alteração.

## Fase 3: História 1 — Quem gerencia cria e publica uma trilha (P1)

**Meta**: criar rascunho, escolher estudos, subir/descer, observação, prévia, publicar com conferência, limites na tela.
**Teste independente**: com administrador e líder fictícios, montar trilhas, ver a prévia, tentar publicar com problemas e publicar.

- [X] T013 [P] [US1] Criar `src/lib/trilhas/consultas.ts` (leituras de servidor com colunas explícitas: `listarTrilhasDeGestao`, `lerTrilhaParaEditar` com passos e situação do estudo, `listarEstudosParaTrilha(escopo)` só título dos publicados que cabem, `ministeriosParaTrilha`) e `ErroConsultaTrilhas`; nenhuma lê blocos ou texto de estudo
- [X] T014 [US1] Criar `src/app/(app)/estudos/trilhas/acoes.ts` (`"use server"`): `salvarTrilha`, `publicarTrilha` com `ResultadoAcao`, validando a forma, repassando ao banco, traduzindo o erro, revalidando `/estudos/trilhas`, `/estudos/trilhas/gerenciar`, `/estudos/[id]` e `/inicio` (`arquivar`, `reativar` e `excluir`: T030)
- [X] T015 [P] [US1] Criar `src/components/SeletorEstudosTrilha.tsx` (cliente: lista dos estudos que cabem com busca no cliente, botão "Adicionar" por estudo, já adicionados desabilitados, limite de 30 visível)
- [X] T016 [P] [US1] Criar `src/components/ListaPassosTrilha.tsx` (apresentação compartilhada de passos na ordem: título com link, "Concluído" com texto e símbolo, observação, marca "indisponível" quando for para gestão; usada na edição, na prévia e na leitura)
- [X] T017 [US1] Criar `src/components/FormularioTrilha.tsx` (cliente): escopo (só na criação), nome, descrição, contadores e limites mostrados, passos com "Subir", "Descer", "Remover" e observação (foco acompanha o item movido, `aria-live` anuncia a nova posição), salvar, estado local que **nunca se perde** em erro
- [X] T018 [US1] Criar `src/app/(app)/estudos/trilhas/gerenciar/novo/page.tsx` e `src/app/(app)/estudos/trilhas/gerenciar/[id]/page.tsx` (editor; `params` é `Promise`; recusa o que não gerencia sem revelar existência)
- [X] T019 [US1] Criar `src/app/(app)/estudos/trilhas/gerenciar/[id]/previa/page.tsx` e `src/components/ProgressoTrilha.tsx` (barra com `role="progressbar"`, texto equivalente, símbolo e texto); a prévia usa os mesmos componentes do leitor (RF-006)
- [X] T020 [US1] Criar `src/app/(app)/estudos/trilhas/gerenciar/page.tsx` (lista do que gerencia, estado, número de passos, limites mostrados, "Nova trilha") e o botão "Publicar" com a mensagem do problema em `src/components/AcoesTrilha.tsx`
- [X] T021 [US1] Navegação: aba "Trilhas" em `ABAS.estudos`, ação "Gerenciar trilhas" em `ACOES_DA_AREA.estudos`, rotas novas em `ROTAS`/`definicao.ts` e permissões de rota em `src/lib/auth/permissoes.ts` (gerenciar: quem decide); ajustar testes de navegação existentes que enumeram abas
- [X] T022 [P] [US1] e2e `tests/e2e/trilhas-gerenciar.spec.ts` (celular emulado): criar, escolher estudos, subir/descer só com teclado, prévia, publicar com e sem passos; limites na tela

## Fase 4: História 3 — O leitor segue uma trilha (P1)

**Meta**: lista de trilhas, trilha aberta, "Continuar", aviso no estudo, "Trilha concluída", sem trancar nada.
**Teste independente**: pessoa fictícia com conclusões parciais; conferir lista, trilha, "Continuar", aviso e conclusão.

- [X] T023 [P] [US3] pgTAP `supabase/tests/158_trilhas_leitura_e_progresso.test.sql` (T9, T10, S1) escrito **antes** (vermelho): `trilhas_leitura` conta `disponiveis` e `concluidos` só da própria pessoa; passos só de estudos publicados legíveis; `trilhas_do_estudo` com posição entre disponíveis e próximo passo; nunca título ilegível; progresso de outra pessoa inalcançável
- [X] T024 [US3] Migração `20261212120003_trilhas_leitura.sql` com as três visões (`security_invoker`, `grant select` só `authenticated`) e `trilhas_do_estudo(p_estudo)` (`invoker`, `stable`) conforme [data-model.md](data-model.md)
- [X] T025 [P] [US3] Acrescentar a `src/lib/trilhas/consultas.ts`: `listarTrilhasDoLeitor`, `lerTrilhaDoLeitor(id)` (passos + progresso), `lerTrilhasDoEstudo(estudoId)` (falha vira lista vazia: o estudo nunca cai por causa do aviso), `primeiroPassoPendente(passos)` (função pura, com teste em `tests/unit/trilhas-continuar.test.ts`)
- [X] T026 [US3] Criar `src/components/ItemTrilha.tsx` e `src/app/(app)/estudos/trilhas/page.tsx` (aba: nome, descrição curta, "N passos", progresso com texto e símbolo, barra com texto equivalente; vazio explicado; grade sem esticar linhas)
- [X] T027 [US3] Criar `src/app/(app)/estudos/trilhas/[id]/page.tsx` (progresso e passos **visíveis juntos** no computador, botão "Continuar", "Trilha concluída" acolhedora sem nota/certificado/ranking, "N passos disponíveis", "sem passos disponíveis"; trilha ilegível ou inexistente: não encontrada sem revelar nada)
- [X] T028 [US3] Criar `src/components/AvisoTrilhas.tsx` e usá-lo em `src/app/(app)/estudos/[id]/page.tsx`: "Faz parte da trilha X (passo 3 de 6)" com link do próximo passo (ou da trilha, se for o último), várias trilhas listadas, discreto, sem esconder o conteúdo (RF-016)
- [X] T029 [P] [US3] e2e `tests/e2e/trilhas-seguir.spec.ts`: lista, abrir, Continuar, concluir fora de ordem, aviso no estudo, "Trilha concluída", celular em até 3 toques

## Fase 5: História 2 — Quem gerencia mantém trilhas publicadas (P1)

**Meta**: editar publicada com aviso de retirada, arquivar/reativar/excluir, conflito sem perder texto, escopo.
**Teste independente**: editar, arquivar, reativar, excluir, editar em duas abas e tentar fora do escopo.

- [X] T030 [US2] Acrescentar a `acoes.ts`: `arquivarTrilha`, `reativarTrilha`, `excluirTrilha`; estender `AcoesTrilha.tsx` (arquivar, reativar, excluir com confirmação que diz que estudos e conclusões ficam)
- [X] T031 [US2] No `FormularioTrilha.tsx`: aviso **antes de salvar** quando um passo de trilha publicada foi retirado ("muda o progresso de quem já o concluiu"), e tratamento de `conflito_versao` (mensagem "A trilha mudou", mantém o texto digitado, link "Ver a versão atual" em outra aba)
- [X] T032 [P] [US2] Integração `tests/integration/trilhas-acesso-api.test.ts` com sessões reais (T7): líder A tentando B e igreja, participante, pendente e visitante recusados em todas as funções, por API direta; trilha inexistente e proibida dão o mesmo erro
- [X] T033 [P] [US2] Integração `tests/integration/trilhas-concorrencia.test.ts` (T6): duas gravações com a mesma versão, uma passa e a outra recebe `conflito_versao`, sem perder dados; 10 `marcar_comece_por_aqui` paralelos deixam uma só marca
- [X] T034 [P] [US2] e2e `tests/e2e/trilhas-manter.spec.ts`: editar publicada com aviso, arquivar, reativar, excluir, conflito em duas abas preserva o texto

## Fase 6: História 4 — A trilha acompanha mudanças de estudos e acesso (P1)

**Meta**: passos indisponíveis saem para o leitor e aparecem marcados para quem gerencia.

- [X] T035 [US4] Em `FormularioTrilha.tsx`/`ListaPassosTrilha.tsx`, marcar para quem gerencia o passo "indisponível: estudo em rascunho/arquivado" (via `passos_trilha_gestao`); em `lerTrilhaDoLeitor` e `ItemTrilha` usar só passos disponíveis
- [X] T036 [P] [US4] pgTAP `supabase/tests/159_trilhas_mudancas_de_acesso.test.sql` (T9, T11): estudo a rascunho/arquivado/excluído, pessoa que sai e volta do ministério (progresso restaura), todos indisponíveis (zero disponíveis), conta de ex-participante sem título
- [X] T037 [P] [US4] e2e `tests/e2e/trilhas-mudancas-de-acesso.spec.ts`: estudo volta a rascunho → "2 passos disponíveis"; todos indisponíveis → "sem passos disponíveis"

## Fase 7: História 5 — "Comece por aqui" na tela inicial (P2)

- [X] T038 [P] [US5] Criar `src/lib/trilhas/dispensar.ts` (`assinaturaDaTrilha(id, versao)`, leitura/gravação em `localStorage["trilha-dispensada"]` sem chamada de rede) e `tests/unit/trilhas-dispensar.test.ts` (T14)
- [X] T039 [US5] Acrescentar `lerComecePorAqui()` a `consultas.ts` (só se `disponiveis > 0` e `concluidos < disponiveis`; falha vira `null`), `src/components/CartaoComecePorAqui.tsx` (cliente: progresso, "Continuar" em 1 toque, "Dispensar", aparece só após a hidratação) e usá-lo em `src/app/(app)/inicio/page.tsx`; botão "Comece por aqui" (só administrador, trilha da igreja publicada) em `AcoesTrilha.tsx` + `marcarComecePorAqui` em `acoes.ts`
- [X] T040 [P] [US5] e2e `tests/e2e/trilhas-comece-por-aqui.spec.ts`: cartão aparece, dispensar some sem requisição de escrita, editar a trilha traz o cartão de volta, concluir tira o cartão, líder não vê o botão

## Fase 8: História 6 — A liderança vê só totais (P2)

- [X] T041 [P] [US6] pgTAP `supabase/tests/160_trilhas_totais_e_sem_pessoas.test.sql` (T12, T13, S5) **antes**: < 5 → só `suficiente:false`; ≥ 5 → números; arquivada → `indisponivel`; líder só as de A; nada devolve nomes; nenhuma coluna de `trilhas`/`passos_trilha` referencia `perfis` ou `auth.users`; `meus_dados()` sem chave nova
- [X] T042 [US6] Migração `20261212120004_trilhas_totais.sql` (`totais_conclusao_trilha`)
- [X] T043 [US6] `lerTotaisTrilha` em `consultas.ts` e `src/components/TotaisTrilha.tsx` ("7 de 24 concluíram" ou "poucas pessoas para exibir totais"), usado na tela de gestão da trilha e na lista de gestão
- [X] T044 [P] [US6] e2e `tests/e2e/trilhas-totais.spec.ts`: grupo pequeno e grande, líder só as de A, nenhuma tela lista pessoas

## Fase 9: História 7 — Privacidade: nada novo sobre pessoas (P1)

- [X] T045 [P] [US7] Classificar `trilhas` e `passos_trilha` como conteúdo da igreja em `src/lib/meus-dados/registro.ts` (e o que o teste `registro-dados-pessoais` exigir); conferir que "Meus dados" e a cópia **não mudam**
- [X] T046 [P] [US7] Teste `tests/unit/trilhas-sem-vazamento.test.ts`: varredura do código novo (nenhuma consulta de `conclusoes_estudo` de outra pessoa, nenhum `localStorage`→servidor, nenhuma tabela de pessoa↔trilha)
- [X] T047 [US7] Acrescentar a frase sobre o progresso nas trilhas em `src/app/(legal)/privacidade/page.tsx` (e atualizar teste de texto da privacidade, se houver); nada além dela muda

## Fase 10: História 8 — Celular, computador, acessibilidade e desempenho (P2)

- [X] T048 [P] [US8] e2e `tests/e2e/trilhas-acessibilidade.computador.spec.ts` (axe, teclado, foco lógico, leitor de tela: "Concluído" e barra com texto; computador sem esticar linhas, progresso e passos juntos) e a contagem de toques no celular
- [X] T049 [US8] Medir abertura de `/estudos` e `/estudos/[id]` antes/depois (script de `scripts/auditoria/`, margem de +10%, CS-008); nenhuma consulta nova lê blocos

## Fase 11: Acabamento e documentação

- [X] T050 [P] Registrar a área `trilhas` em `.github/mapa-de-areas.json` (`codigo`: `src/app/(app)/estudos/trilhas/`, `src/lib/trilhas/`, componentes novos; `e2e`: `tests/e2e/trilhas-*.spec.ts`) e rodar `node scripts/ci/verificar-mapa.mjs`
- [X] T051 [P] ADR `docs/decisions/0028-trilhas-de-estudo.md`, linha da área e tarefa "Trilhas" em `docs/estrutura.md`, `specs/019-trilhas-de-estudo/relatorio-final.md`
- [X] T052 Rodar tudo: `npm run typecheck`, `npm run lint`, `npm test`, `npm run test:db`, `npm run test:integracao`, `npm run test:e2e` e o [quickstart.md](quickstart.md); rodar as **6 sabotagens** e ver o teste correspondente vermelho; confirmar CS-010 (testes atuais sem alteração)

## Dependências e ordem

- Fase 1 → Fase 2 (bloqueia tudo) → US1 → US3 (precisa das visões T024) → US2 → US4 → US5 → US6 → US7 → US8 → Acabamento.
- US2 depende do formulário (US1); US4 depende das visões (US3); US5 depende de US1 e US3; US6 depende da publicação (US1) e das conclusões (017).
- Dentro de cada fase, tarefas [P] rodam juntas (arquivos diferentes). Os testes de banco são escritos **antes** da migração que os satisfaz.

## Estratégia

MVP = Fases 1 a 4 (criar, publicar e seguir uma trilha). Depois manutenção (US2), mudanças de acesso (US4), "Comece por aqui" (US5), totais (US6), privacidade (US7) e acabamento. Cada fase termina com os testes dela verdes e `npm run typecheck`.
