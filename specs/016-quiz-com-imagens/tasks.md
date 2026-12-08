---

description: "Lista de tarefas da funcionalidade Quiz com Imagens nas Perguntas"
---

# Tarefas: Quiz com Imagens nas Perguntas

**Entrada**: documentos de design em `specs/016-quiz-com-imagens/`

**Pré-requisitos**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/](contracts/), [quickstart.md](quickstart.md)

**Testes**: INCLUÍDOS e obrigatórios (quiz e permissões são áreas de teste obrigatório, princípio IV). Cada teste novo é escrito **antes** da regra e visto **vermelho** antes de ficar verde. As regras são **I1 a I14** e as sabotagens **S1 a S5** de [contracts/matriz-permissoes.md](contracts/matriz-permissoes.md). Os testes atuais do quiz **não são alterados** (CS-007), salvo o acréscimo das tabelas novas ao registro de dados pessoais.

**Organização**: por história de usuário ([spec.md](spec.md)). Fase 2 (fundação do banco) bloqueia todas.

## Formato: `[ID] [P?] [História] Descrição`

- **[P]**: pode rodar em paralelo (arquivos diferentes, sem dependência de tarefa incompleta)
- **[USn]**: história a que a tarefa pertence
- Texto de código, comentários e commits em pt-BR; comentários explicam o porquê
- **Antes de escrever página, ação ou rota**, consultar `node_modules/next/dist/docs/` (regra do `AGENTS.md`): `params` é `Promise`
- **Dados e imagens só fictícios** (o repositório é público)
- Comandos: `npm test`, `npm run test:db`, `npm run test:integracao`, `npm run test:e2e`, `npm run typecheck`, `npm run lint`

## Migrações (nunca editar uma existente)

| Arquivo | Conteúdo | Tarefa |
|---|---|---|
| `20261210120001_quiz_imagens_tabelas.sql` | `imagens_quiz`, `imagens_pendentes_quiz`, RLS, grants | T004 |
| `20261210120002_quiz_imagens_escrita.sql` | `guardar_imagem_pendente_quiz`, `salvar_quiz` e `ler_quiz_para_edicao` redefinidas | T012 |
| `20261210120003_quiz_imagens_leitura.sql` | `ler_imagem_quiz` | T022 |
| `20261210120004_quiz_imagens_publicar.sql` | `validar_quiz_para_publicar` redefinida | T031 |

## Fase 1: Preparação

- [ ] T001 Ler `src/lib/quiz/*.ts`, `src/components/{EditorQuiz,QuizResponder,ResultadoQuiz}.tsx`, `src/lib/estudos/imagem.ts`, `src/lib/informativos/imagem.ts` e `src/components/CampoImagem.tsx` para reaproveitar `conferirArquivoOriginal`, `reduzirCapa` e o molde de `salvar-cliente.ts`; confirmar que `npm run test:db` e `npm test` estão verdes na linha de base
- [ ] T002 [P] Acrescentar a `src/lib/quiz/limites.ts` as constantes `MAX_IMAGENS_QUIZ = 30`, `MAX_DESCRICAO_IMAGEM = 150`, `MAX_BYTES_IMAGEM_QUIZ = 512000` e `MAX_BYTES_MINIATURA_QUIZ = 61440`, com comentário de que o banco as repete; estender `tests/unit/limites-quiz.test.ts` para conferir os dois lados (R3)
- [ ] T003 [P] Criar a imagem fictícia de teste: função `jpegFicticio(largura, altura, cor)` em `tests/apoio/imagens.ts` (gera um JPEG pequeno em memória; sem arquivos reais no repositório, RF-032)

## Fase 2: Fundação do banco (bloqueia as histórias)

- [ ] T004 Migração `20261210120001_quiz_imagens_tabelas.sql`: tabelas `imagens_quiz` e `imagens_pendentes_quiz` conforme [data-model.md](data-model.md) (checks de JPEG, tamanhos, descrição 1 a 150, unicidade por pergunta e por alternativa, índice em `quiz_id`, `on delete cascade` do quiz e de `perfis`), RLS ligada, `revoke all`, política `imagens_quiz_ler`, `grant select` só das colunas sem bytes e sem `criado_em`
- [ ] T005 [P] Teste pgTAP `supabase/tests/141_quiz_imagens_tabelas_e_acesso.test.sql` (I1, I2, I3, I6, I8 parcial): matriz de papéis × estados com controle positivo, escrita direta negada inclusive ao administrador, colunas de bytes sem permissão; ver vermelho antes de T004
- [ ] T006 [P] Registrar as tabelas em `src/lib/meus-dados/registro.ts`: `imagens_quiz` em `SEM_DADOS_PESSOAIS` e `imagens_pendentes_quiz` em `TABELAS` com `criado_por: nao("envio temporário de imagem, apagado automaticamente")`; conferir `tests/unit/registro-dados-pessoais.test.ts` verde (RF-031)
- [ ] T007 [P] Acrescentar a `src/lib/quiz/erros.ts` as mensagens em português dos códigos `imagem_invalida`, `imagem_nao_encontrada`, `descricao_obrigatoria`, `limite_imagens`, `limite_pendentes` e os campos `imagem` e `imagem:M` em `mensagemQuizInvalido`; estender `tests/unit/erros-quiz.test.ts`

**Ponto de verificação**: `npm run test:db` verde com 141.

## Fase 3: História 1 — Quem gerencia acrescenta imagens (P1)

**Meta**: adicionar, trocar e remover imagem da pergunta e das alternativas, com descrição, limites e falhas tratadas.
**Teste independente**: com quiz fictício em rascunho, acrescentar, trocar e remover; conferir o que fica e o que some.

### Testes (vermelhos primeiro)

- [ ] T008 [P] [US1] pgTAP `supabase/tests/142_quiz_imagens_salvar.test.sql` (I7 parcial, I12, I13): salvar com imagem pendente move para `imagens_quiz`; salvar sem mexer mantém o mesmo id; descrição vazia/espaços/longa, mais de 30, imagem de outra pessoa, pendente expirada, id repetido: código certo e **nada gravado**; formato antigo (sem `imagem`) continua funcionando
- [ ] T009 [P] [US1] Unitário `tests/unit/quiz-imagens-editor.test.ts`: funções puras do editor (definir/trocar/remover imagem, contagem, limite de 30, "uma por alvo", remover alternativa leva a imagem, `paraSalvar` e `deServidor` com `imagem`, `temAlteracoes`)
- [ ] T010 [P] [US1] Unitário `tests/unit/quiz-imagens-salvar-cliente.test.ts` para `salvarQuizComImagens` com ações simuladas: sobe uma por vez, troca ids, falha no meio mantém `enviadas`, nova tentativa não reenvia, pendente expirada reenvia uma vez, falha de rede mantém o conteúdo
- [ ] T011 [P] [US1] Unitário `tests/unit/quiz-imagens-validacao.test.ts` para `validarPerguntasParaSalvar` (forma de `imagem`, chaves estranhas, descrição) e para a conferência do arquivo (tipo, tamanho, corrompido)

### Implementação

- [ ] T012 [US1] Migração `20261210120002_quiz_imagens_escrita.sql`: `guardar_imagem_pendente_quiz` (gestor, assinatura JPEG, tetos, limpeza de 24 h, 50 por pessoa), `salvar_quiz` redefinida (imagens opcionais, move/mantém/apaga, limite 30, mesmos códigos de erro da [banco-rpc.md](contracts/banco-rpc.md)) e `ler_quiz_para_edicao` redefinida; `revoke`/`grant` como as demais
- [ ] T013 [US1] `src/lib/quiz/editor.ts`: tipo `ImagemEditor` (`id`, `descricao`, `largura`, `altura`, `origem`), campo `imagem` em pergunta e alternativa, funções puras de imagem, `paraSalvar`/`deServidor` com `imagem`, contagem total e `podeAdicionarImagem`
- [ ] T014 [US1] `src/lib/quiz/validacao.ts`: aceitar `imagem {id, descricao}` na forma de `validarPerguntasParaSalvar` (descrição sem espaços nas pontas, até 150)
- [ ] T015 [US1] `src/lib/quiz/imagem.ts`: `prepararImagemQuiz(arquivo)` usando `conferirArquivoOriginal` e `reduzirCapa`; mensagens de recusa claras (tipo, ilegível, tamanho do arquivo escolhido)
- [ ] T016 [US1] `src/lib/quiz/salvar-cliente.ts`: `salvarQuizComImagens` no molde de `src/lib/estudos/salvar-cliente.ts`
- [ ] T017 [US1] `src/app/(app)/estudos/gerenciar/[id]/quiz/acoes.ts`: ação `enviarImagemQuiz(estudoId, formulario)` (confere assinatura, tetos e forma; chama `guardar_imagem_pendente_quiz`; nunca lança) e `salvarQuiz` repassando `imagem` (devolvendo `pergunta` e `campo` para `imagem`/`imagem:M`)
- [ ] T018 [US1] `src/components/CampoImagemQuiz.tsx`: botão "Adicionar imagem", miniatura (blob local ou rota `?t=miniatura`), campo de descrição obrigatório com explicação ("serve a quem usa leitor de tela"), "Trocar" e "Remover", mensagem de erro junto do campo, **aviso permanente sobre fotos de pessoas e crianças** e os limites visíveis; foco visível e alvos ≥ 44 px
- [ ] T019 [US1] `src/components/EditorQuiz.tsx`: usar `CampoImagemQuiz` no enunciado e em cada alternativa, manter os arquivos locais em estado, bloco de limites (tamanho, 30 por quiz, uma por pergunta e uma por alternativa) e salvar com `salvarQuizComImagens`; falha mantém tudo na tela e o quiz como estava
- [ ] T020 [US1] `src/app/(app)/estudos/gerenciar/[id]/quiz/page.tsx`: ler `imagem` do `ler_quiz_para_edicao` e entregar ao editor
- [ ] T021 [P] [US1] e2e `tests/e2e/quiz-imagens-editar.spec.ts` (celular): adicionar à pergunta e à alternativa, recusa sem descrição, recusa de arquivo inválido sem perder texto, trocar, remover, limite de imagens por quiz, falha de salvamento mantém o que foi escrito

**Ponto de verificação**: 142 e os unitários verdes; história 1 demonstrável no editor (ainda sem rota de imagem pronta, a miniatura de imagem já salva aparece na História 3).

## Fase 4: História 3 — Imagens seguem o acesso e não revelam o gabarito (P1)

(Antes da leitura do leitor porque a rota é a base dela.)

**Meta**: a rota de imagem e as regras de acesso; nenhuma pista do gabarito.
**Teste independente**: com os 13 papéis, abrir o endereço de cada imagem em cada estado e comparar as respostas.

### Testes (vermelhos primeiro)

- [ ] T022a [P] [US3] pgTAP `supabase/tests/144_quiz_imagens_estados.test.sql` (I5, I11 parcial): despublicar, estudo em rascunho/arquivado, estudo excluído, quiz excluído; perda de acesso; controle positivo antes e depois
- [ ] T022b [P] [US3] pgTAP `supabase/tests/145_quiz_imagens_sem_gabarito.test.sql` (I8): varredura das colunas e das definições de `imagens_quiz`, `imagens_pendentes_quiz`, `guardar_imagem_pendente_quiz`, `ler_imagem_quiz` (nenhuma menciona `gabaritos_quiz`, "correta" ou "gabarito"); ids de imagens independentes dos ids das alternativas
- [ ] T022c [P] [US3] Integração `tests/integration/quiz-imagens-acesso-api.test.ts` (I1 a I4, I7, I9, I10) com sessões reais: a rota devolve 404 **idêntico** (corpo e cabeçalhos) para inexistente, mal formada, rascunho para leitor, outro ministério; visitante igual ao inexistente; metadados da correta e das demais com a mesma forma; a consulta do leitor não traz gabarito
- [ ] T022d [P] [US3] e2e `tests/e2e/quiz-imagens-acesso.spec.ts`: leitor e gestor, rascunho, despublicar tira a imagem do leitor, outro ministério

### Implementação

- [ ] T022 [US3] Migração `20261210120003_quiz_imagens_leitura.sql`: `ler_imagem_quiz` (`security invoker`, `stable`, nulo para qualquer negativa)
- [ ] T023 [US3] `src/lib/quiz/consultas.ts`: `lerImagemQuiz(estudoId, imagemId, tamanho)` (bytes, sem regra de acesso no código) e `ErroConsultaQuiz` para falha técnica; estender `lerQuizParaResponder` e os tipos (`imagem?: ImagemDoQuiz` em pergunta e alternativa, **sem** campo de gabarito) lendo `imagens_quiz` pelas colunas permitidas
- [ ] T024 [US3] Rota `src/app/(app)/estudos/[id]/quiz/imagem/[imagemId]/route.ts` conforme [rotas.md](contracts/rotas.md) (molde: `src/app/(app)/estudos/[id]/imagem/[imagemId]/route.ts`)
- [ ] T025 [US3] Sabotagens S1 a S5 da [matriz](contracts/matriz-permissoes.md) executadas à mão (reverter a cada uma) e registradas no relatório final: cada uma deve deixar um teste vermelho

**Ponto de verificação**: 141 a 145, integração e e2e de acesso verdes; miniaturas do editor (T018) passam a aparecer.

## Fase 5: História 2 — O leitor responde olhando para as imagens (P1)

**Meta**: ver, carregar, falhar, ampliar e responder com imagens, no celular e no computador.
**Teste independente**: quiz publicado com imagens; responder com rede lenta e com imagem quebrada.

### Testes (vermelhos primeiro)

- [ ] T026 [P] [US2] Unitário `tests/unit/quiz-imagens-leitor.test.ts` (ambiente de componente já usado no projeto, se houver; senão só a lógica pura): cálculo de proporção para reservar o espaço, escolha das imagens a carregar (atual e seguinte), texto de descrição para falha
- [ ] T027 [P] [US2] e2e `tests/e2e/quiz-imagens-responder.spec.ts` (celular): texto antes da imagem (imagem atrasada pela rede simulada), espaço reservado sem deslocar a tela, falha da imagem mostra descrição e "Tentar carregar de novo", ampliar/fechar preserva a resposta e a pergunta, ampliar a imagem da alternativa **não** marca nem desmarca, tocar na alternativa inteira marca, só teclado (abrir, Esc, foco volta), anúncio da descrição (nome acessível), resultado com imagens e correta por texto e símbolo, pontuação igual à de hoje
- [ ] T028 [P] [US2] e2e `tests/e2e/quiz-imagens-responder.computador.spec.ts`: pergunta e imagem convivem na mesma tela sem rolagem desnecessária, imagem sem esticar, foco visível e ordem lógica

### Implementação

- [ ] T029 [US2] `src/components/ImagemQuiz.tsx` (cliente): caixa com `aspect-ratio`, `<img>` com `decoding="async"`, `onError` troca por descrição + botão "Tentar carregar de novo", botão "Ampliar imagem" (rótulo com o que amplia) e ampliação em `<dialog>` com `showModal()`, Esc e botão "Fechar", foco devolvido ao botão de origem; descrição como `alt`; variante miniatura para alternativas e leitura para a pergunta
- [ ] T030 [US2] `src/components/QuizResponder.tsx`: imagem da pergunta junto ao enunciado; alternativas com imagem (rótulo cobrindo a área inteira, botão de ampliar **irmão** do rótulo, não filho); pré-carregar a imagem da pergunta seguinte depois da pintura (`new Image()`); nada muda na lógica de respostas, rascunho local e envio
- [ ] T031a [US2] `src/components/ResultadoQuiz.tsx`: mostrar as imagens da pergunta e das alternativas na correção (`loading="lazy"`), a correta por texto ("Resposta correta") e símbolo, nunca só por cor; pontuação, explicação e "refazer" intactos
- [ ] T031b [US2] Páginas do leitor `src/app/(app)/estudos/[id]/quiz/page.tsx` e a prévia `src/app/(app)/estudos/gerenciar/[id]/quiz/previa/page.tsx`: passar `imagem` aos componentes (a prévia usa os mesmos componentes e a mesma rota; nenhuma tentativa é gravada)

**Ponto de verificação**: e2e de responder verdes no celular e no computador; testes atuais do quiz verdes.

## Fase 6: História 4 — Prévia, publicação e quiz publicado protegido (P2)

**Meta**: prévia fiel, publicação conferida e imagens imutáveis depois de publicado.

- [ ] T031 [US4] Migração `20261210120004_quiz_imagens_publicar.sql`: `validar_quiz_para_publicar` redefinida com `imagem` e `imagem:M`, resultado idêntico ao atual para quiz sem imagem
- [ ] T032 [P] [US4] pgTAP `supabase/tests/143_quiz_imagens_publicar_e_ciclo.test.sql` (I11, I14): publicar recusa descrição em branco e alvo inexistente com pergunta e campo; quiz sem imagem publica como antes; trocar/remover/excluir deixa **0 linhas órfãs** (contagem de `imagens_quiz` e `imagens_pendentes_quiz`); `salvar_quiz` em quiz publicado recusa mudar imagem (I7)
- [ ] T033 [P] [US4] `src/lib/quiz/editor.ts`: `validarParaPublicar` com os campos `imagem` e `imagem:M` na mesma ordem do banco; estender `tests/unit/quiz-imagens-editor.test.ts` e conferir o espelho com `erros.ts`
- [ ] T034 [US4] Editor: no quiz publicado o campo de imagem fica somente leitura com a explicação "volte o quiz a rascunho para alterar"; erro de publicação aponta pergunta e campo da imagem (`src/components/EditorQuiz.tsx`, `AcoesQuiz.tsx`)
- [ ] T035 [P] [US4] e2e `tests/e2e/quiz-imagens-publicar.spec.ts`: prévia mostra as imagens e não conta tentativa (conferir que `tentativas_quiz` não muda), publicar, quiz publicado não deixa trocar imagem pela tela, voltar a rascunho permite, mensagem de pontuações antigas igual à atual

## Fase 7: História 5 — Continuidade do que já existe (P1)

- [ ] T036 [US5] Rodar **sem alteração** pgTAP 106 a 114, os unitários e os e2e atuais do quiz; qualquer vermelho é bug desta funcionalidade, não do teste (CS-007)
- [ ] T037 [P] [US5] pgTAP `supabase/tests/146_quiz_imagens_compatibilidade.test.sql`: quiz existente sem imagens abre, salva, publica e é respondido igual; `salvar_quiz` com payload antigo apaga nenhuma imagem inexistente e não exige descrição; limites de perguntas e alternativas inalterados
- [ ] T038 [P] [US5] e2e `tests/e2e/quiz-imagens-continuidade.spec.ts`: quiz do seed abre sem imagens e sem espaço reservado vazio

## Fase 8: História 6 — Celular, computador, desempenho e privacidade (P2)

- [ ] T039 [US6] `tests/e2e/quiz-desempenho.spec.ts` (ampliar, sem alterar o existente em outro arquivo se preferir `quiz-imagens-desempenho.spec.ts`): abertura de pergunta com imagem ≤ +10% da sem imagem; só as imagens da pergunta atual e da seguinte são pedidas (contar requisições à rota); edição mostra miniaturas (`t=miniatura`), nunca `leitura`
- [ ] T040 [P] [US6] Acessibilidade: ampliar `tests/e2e/acessibilidade.spec.ts` ou criar `tests/e2e/quiz-imagens-acessibilidade.spec.ts` com axe no editor, no responder, na ampliação e no resultado; só teclado (ordem de foco, foco visível)
- [ ] T041 [P] [US6] Privacidade: confirmar por teste que `registro-dados-pessoais` e a função `meus_dados()` não mudaram (nenhum dado novo sobre pessoas) e que o aviso sobre fotos de pessoas aparece na tela de envio (coberto em T021)

## Fase 9: Acabamento e documentação

- [ ] T042 [P] ADR `docs/decisions/0025-quiz-com-imagens.md`: imagens no banco, ligação só por id, caminho de escrita único, sem pista do gabarito e o limite honesto do tamanho em bytes (D6), custo e gatilho de espaço
- [ ] T043 [P] Atualizar `docs/estrutura.md` (linha da área Quiz e a tabela "Para esta tarefa, leia isto"), `specs/011-quiz-estudos/contracts/matriz-permissoes.md` com um ponteiro para a matriz de imagens, e o README se listar áreas
- [ ] T044 Rodar tudo: `npm run lint`, `npm run typecheck`, `npm test`, `npm run test:db`, `npm run test:integracao`, `npm run test:e2e` (celular e computador) e `npm run build`; corrigir o que falhar
- [ ] T045 Registrar em `specs/016-quiz-com-imagens/relatorio-final.md` o resultado das verificações, as sabotagens (T025) e a conferência manual do [quickstart.md](quickstart.md)

## Dependências e ordem

- Fase 1 → Fase 2 → (Fase 3 e Fase 4 em sequência, porque o editor usa a rota para miniaturas; os testes das duas podem ser escritos juntos) → Fase 5 → Fase 6 → Fase 7 e 8 → Fase 9.
- T012 depende de T004; T022 de T004; T031 de T012; T013 a T020 dependem de T012; T029 a T031b dependem de T022 a T024.
- Paralelos ([P]): T002, T003; T005, T006, T007; T008 a T011; T022a a T022d; T026 a T028; T032, T033, T035; T037, T038; T040, T041; T042, T043.

## Estratégia

MVP = Fases 1 a 5: gerenciar, acesso seguro e leitura com imagens. As Fases 6 a 8 fecham publicação, continuidade e medições. Entrega em um único PR, com commits por fase.
