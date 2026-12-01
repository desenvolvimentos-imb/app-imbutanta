---

description: "Lista de tarefas da funcionalidade Geração Automática de Escalas do Louvor"
---

# Tarefas: Geração Automática de Escalas do Louvor

**Entrada**: documentos de design em `specs/005-geracao-escalas-louvor/`

**Pré-requisitos**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/](contracts/), [quickstart.md](quickstart.md)

**Testes**: INCLUÍDOS e obrigatórios. Escalas e permissões são áreas críticas da constitution (princípio IV): os testes são escritos **antes ou junto** da implementação, e cada um deve ser visto falhando (vermelho) antes de a regra ser implementada (verde).

**Organização**: tarefas agrupadas por história de usuário para permitir implementar e testar cada uma de forma independente.

## Formato: `[ID] [P?] [História] Descrição`

- **[P]**: pode rodar em paralelo (arquivos diferentes, sem dependência de tarefa incompleta)
- **[USn]**: história de usuário a que a tarefa pertence (ver [spec.md](spec.md))
- Todo texto de código, comentários e commits em pt-BR (constitution VII); comentários explicam o porquê
- **Antes de escrever qualquer página ou ação**, consultar o guia do Next.js 16 em `node_modules/next/dist/docs/` (regra do `AGENTS.md`): `params` e `searchParams` são `Promise`.

## ⚠️ Regra permanente: dados reais NUNCA entram no repositório

O repositório é **público** (ADR 0004). Em **todas** as tarefas, testes, seeds, exemplos, comentários, commits, descrições de PR e capturas de tela: usar somente pessoas fictícias ("Pessoa 01", "Família Exemplo"). Dados reais de novembro existem apenas em `dados-locais/` (ignorada pelo git) e só são pedidos ao mantenedor na tarefa **T075**. Quem implementa **não deve pedir nem colar dados reais antes dela**. O mantenedor **autorizou** (2026-11-25) que o assistente leia, localmente, o arquivo real e as saídas em `dados-locais/saida/` com os nomes reais (sem pseudonimização); isso **não** libera nomes reais em commits, PRs, issues, testes, seeds, logs versionados ou capturas de tela versionadas, e o assistente não repete nomes reais fora do necessário.

## Convenções de caminho

Projeto único Next.js na raiz do repositório: `src/`, `supabase/`, `tests/`, `scripts/`, `docs/` (ver estrutura em [plan.md](plan.md)). O motor fica em `src/lib/louvor/` e é **puro** (sem banco, rede, relógio nem sorteio; ver [contracts/motor-geracao.md](contracts/motor-geracao.md)).

**Migrações** (nome `<data e hora>_<nome>.sql`, nunca editar uma já aplicada em ambiente online). Usar os arquivos abaixo, em ordem; cada tarefa indica o seu:

| Arquivo | Conteúdo | Tarefa que cria |
|---------|----------|-----------------|
| `20261125120001_louvor_tipos_e_tabelas.sql` | 4 tipos, 10 tabelas, índices e restrições | T005 |
| `20261125120002_louvor_acesso.sql` | RLS, revogações e auxiliares (`exigir_ministerio_com_regras`, `versao_das_escalas_do_mes`, `normalizar_nome_grupo`) | T007 |
| `20261125120003_louvor_regras_padrao.sql` | `semear_regras_louvor`, gatilho em `ministerios`, `listar_regras`, `ministerio_tem_geracao` | T009 |
| `20261125120004_louvor_cadastros_apoio.sql` | sexo, grupos, dependências, exceções de acúmulo e `listar_dados_apoio` | US1 |
| `20261125120005_louvor_leitura_mes.sql` | `ler_dados_louvor`, `ler_ultima_geracao` | US2 |
| `20261125120006_louvor_salvar_geracao.sql` | `salvar_geracao` | US2 |
| `20261125120007_louvor_restricoes_mes.sql` | `salvar_restricoes_mes` | US4 |
| `20261125120008_louvor_excecoes_lider.sql` | `registrar_excecao_lider` | US6 |

**Regra de ouro**: a numeração segue a ordem das histórias; **nenhuma tarefa edita uma migração já criada**. Nenhuma função da 003/004 (`salvar_vaga`, `avisos_para_vaga`, `desativar_ministerio`) é alterada ([Decisão 7](research.md#decisao-7)).

**Testes pgTAP** continuam a numeração da 004 (`055` em diante). Todo teste que depende de data redefine `agora_sp()` dentro da própria transação, revertida no `rollback` (ver [research.md da 003](../003-escalas-ministerios/research.md#decisao-2)).

**Testes do motor** (Vitest) ficam em `tests/unit/louvor/` e usam **só** dados fictícios montados pela fábrica de cenários (T015).

---

## Fase 1: Preparação

**Objetivo**: proteger o repositório contra dados reais e conferir o ponto de partida.

- [X] T001 **Primeira tarefa, antes de qualquer outra**: acrescentar `/dados-locais/` ao `.gitignore` (com comentário em pt-BR explicando: dados reais de novembro e saídas dos scripts, nunca versionar, ADR 0004) e escrever `tests/unit/louvor/gitignore.test.ts` (Vitest) que lê o `.gitignore` e falha se a linha `/dados-locais/` não estiver nele
- [X] T002 Conferir que a branch `005-geracao-escalas-louvor` parte da `develop` com a 004 (`git log --oneline -3`) e que `npm run lint`, `npm run typecheck`, `npm test` e `npx supabase test db` passam **antes** de qualquer mudança (linha de base verde)
- [X] T003 [P] Ler no guia do Next.js 16 (`node_modules/next/dist/docs/01-app/`) as páginas de rotas dinâmicas, Server Actions/formulários (`useActionState`) e `revalidatePath`, e anotar em "Notas de implementação" ao final deste arquivo qualquer diferença em relação ao padrão já usado na 003/004
- [X] T004 [P] Ler `supabase/migrations/20261124120006_disponibilidade_grade.sql` (leitura de retrato em jsonb, filtro por participação ativa), `20261123120006_escalas_leitura.sql` (`ler_escala`, `listar_participantes`), `20261123120004_funcoes_aptidoes.sql` (aptidões), `20261120120001_ministerios_tabelas.sql` (`normalizar_nome_ministerio`), `20261120120006_funcoes_participantes.sql` (`exigir_gestor_ministerio`) e `20261123120003_escalas_acesso.sql` (`eh_gestor_de`), `supabase/seed.sql`, e os testes `supabase/tests/050_grade_consulta.test.sql` e `053_disponibilidade_escalas.test.sql`, para repetir o estilo; e `src/app/(app)/ministerios/[id]/escalas/acoes.ts` (fluxo de avisos de `salvar_vaga`) para a US6

---

## Fase 2: Fundação (pré-requisitos bloqueantes)

**Objetivo**: tipos, tabelas, acesso, regras padrão e utilitários do motor compartilhados por todas as histórias.

**⚠️ CRÍTICO**: nenhuma história começa antes desta fase.

- [X] T005 Criar `supabase/migrations/20261125120001_louvor_tipos_e_tabelas.sql` com os tipos `sexo_pessoa`, `tipo_regra`, `classificacao_regra`, `tipo_restricao_mes` e as tabelas `regras_ministerio`, `sexos_participantes`, `grupos_familiares`, `integrantes_grupo`, `dependencias_pessoas`, `excecoes_acumulo`, `restricoes_mes`, `geracoes_escala`, `limitacoes_geracao`, `excecoes_do_lider`, exatamente como em [data-model.md](data-model.md): chaves, `check`s (tamanhos, mês como primeiro dia, `funcao_a < funcao_b`, campos por tipo de restrição, `dependente <> requerida`), chave estrangeira composta `(grupo_id, ministerio_id)`, **índice único `(ministerio_id, perfil_id)` em `integrantes_grupo`**, unicidade do nome do grupo por ministério (normalizado), `on delete` conforme o modelo (cascata das contas, `set null` em autorias); comentários em pt-BR explicando o porquê
- [X] T006 [P] Escrever `supabase/tests/055_restricoes_louvor.test.sql` (pgTAP): pessoa em dois grupos é rejeitada **mesmo por escrita direta**; grupo com nome repetido (ignorando caixa/acento) no mesmo ministério é rejeitado; `dependente = requerida` rejeitado; par de funções fora da ordem canônica rejeitado; `restricoes_mes` com `mes` que não é o dia 1, com campos de outro tipo ou `limite_maximo < limite_preferido` rejeitada; `sexo` só aceita `masculino`/`feminino`; exclusão de conta apaga sexo, vínculos, restrições e exceções da pessoa e mantém grupos e escalas; apagar a geração apaga as limitações por cascata
- [X] T007 Criar `supabase/migrations/20261125120002_louvor_acesso.sql`: ligar RLS nas 10 tabelas, `revoke all` de `anon`/`authenticated` (nenhuma leitura direta, sem nenhuma política); auxiliares `exigir_ministerio_com_regras(p_ministerio)` (levanta `geracao_sem_regras`), `versao_das_escalas_do_mes(p_ministerio, p_mes)` (impressão digital das escalas não canceladas do mês: ids e `atualizada_em`) e `normalizar_nome_grupo(texto)`, todas validando `auth.uid()` por dentro e sem permissão de execução para `anon`/`authenticated`
- [X] T008 [P] Escrever `supabase/tests/056_rls_louvor.test.sql` (pgTAP): anônimo e autenticado (inclusive líder do Louvor, líder de outro ministério e administrador) não leem nem escrevem diretamente nas 10 tabelas; `versao_das_escalas_do_mes` muda quando uma escala do mês muda, é igual quando só uma escala de **outro mês** ou **cancelada** muda
- [X] T009 Criar `supabase/migrations/20261125120003_louvor_regras_padrao.sql`: `semear_regras_louvor(p_ministerio)` (interna, idempotente, `on conflict (ministerio_id, codigo) do nothing`) com as 12 regras da tabela de [data-model.md](data-model.md) (parâmetros só com números, nomes de funções e listas de prioridade, **nenhum nome de pessoa**); gatilho em `ministerios` (`after insert or update of nome, ativo`) que a chama quando o nome normalizado é "louvor"; chamada da função para o Louvor **já existente** no momento da migração; `listar_regras(p_ministerio)` e `ministerio_tem_geracao(p_ministerio)` conforme [contracts/banco-rpc.md](contracts/banco-rpc.md)
- [X] T010 [P] Escrever `supabase/tests/057_regras_padrao.test.sql` (pgTAP): criar ministério "Louvor" (e "  louvor " com espaços/caixa) cadastra as 12 regras; criar "Recepção" não cadastra nenhuma; renomear um ministério para "Louvor" cadastra as regras; semear duas vezes não duplica nem altera regra existente; `listar_regras` devolve só ativas em ordem para gestor e `null`/`[]` para participante comum, líder de outro ministério e anônimo; `ministerio_tem_geracao` verdadeiro só para gestor de ministério com regras
- [X] T011 [P] Criar `src/lib/louvor/tipos.ts` com os tipos do retrato (`DadosLouvor`), do pedido, do resultado (`ResultadoGeracao`), de `Verificacao`, `LinhaRelatorio` e das regras, conforme [contracts/motor-geracao.md](contracts/motor-geracao.md); datas como texto ISO; sem lógica
- [X] T012 [P] Criar `src/lib/louvor/modelo-escala.ts` (as 11 vagas do Louvor: função, rótulo, principal ou complementar; ligação com as funções do ministério pelo **nome normalizado**) e `tests/unit/louvor/modelo-escala.test.ts`: 11 vagas; Áudio 2 e Vocal 3 complementares e as demais principais; funções fora do modelo (como Cajon) não aparecem; nomes comparados sem acento e sem diferenciar caixa
- [X] T013 [P] Criar `src/lib/louvor/regras.ts` (esquema Zod de **parâmetros por tipo**, leitura que recusa regra mal formada com erro claro, e `descreverRegra(regra)` com texto em português a partir de tipo e parâmetros) e `src/lib/louvor/regras-padrao.ts` (a constante com as 12 regras iguais às da migração T009) e `tests/unit/louvor/regras.test.ts`: toda regra padrão é válida e tem texto; o texto menciona o parâmetro real (ex.: "duas participações"); parâmetro inválido ou tipo desconhecido é recusado
- [X] T014 [P] Criar `src/lib/louvor/mes.ts` (primeiro dia do mês, "mesmo mês", rótulo "novembro de 2026", formatação de data pt-BR, sempre sem relógio do sistema: recebe `hoje` por parâmetro) e `tests/unit/louvor/mes.test.ts` (virada de ano, fevereiro bissexto, datas de meses diferentes)
- [X] T015 [P] Criar `tests/unit/louvor/fabrica.ts`: **fábrica de cenários fictícios** para todos os testes do motor (`criarCenario({ pessoas, funcoes, datas, respostas, grupos, dependencias, excecoes, restricoes, escalasExistentes })` com valores padrão sensatos e as 11 funções do modelo), e um sorteio com **semente fixa** (`criarSorteio(semente)`) usado só em teste de propriedade; nomes sempre "Pessoa NN"
- [X] T016 [P] Ajustar `src/lib/auth/mensagens-erro.ts` com os códigos novos de [contracts/banco-rpc.md](contracts/banco-rpc.md) (`geracao_sem_regras` … `restricao_invalida`, incluindo `geracao_sem_funcoes` com a lista vinda do `detail` e `pessoa_em_outro_grupo` com o nome do grupo) e `tests/unit/mensagens-erro.test.ts`; nenhum texto técnico cru chega ao usuário
- [X] T017 Ajustar `supabase/seed.sql` com um **Louvor fictício** conforme [quickstart.md](quickstart.md): ~14 participantes ("Pessoa 01" a "Pessoa 14", contas `@teste.local`, senha pública `Senha1234`) com funções e aptidões (inclusive uma pessoa só de Vocal 3, uma de Áudio e uma função sem ninguém disponível em uma data), sexo informado, um grupo "Família Exemplo", uma dependência, uma exceção de acúmulo (Ministro + Guitarra), uma consulta com 4 domingos e respostas variadas (inclusive pessoas sem resposta), uma escala **publicada** e uma em **rascunho** de exemplo; cabeçalho do arquivo reforçando "dados fictícios, só ambiente local" (depende de T005 a T009; as regras do Louvor entram pelo gatilho)
- [X] T018 [P] Escrever `tests/integration/louvor-regras-padrao.test.ts` (Vitest com Supabase local, no estilo de `tests/integration` da 003): as regras devolvidas por `listar_regras` para o Louvor do seed são **iguais** (código, tipo, classificação e parâmetros) às de `src/lib/louvor/regras-padrao.ts`, para que o código e a migração nunca divirjam (depende de T009, T013 e T017)
- [X] T019 Rodar `npx supabase db reset`, `npx supabase test db`, `npm test` e `npm run test:integracao -- louvor-regras-padrao` e confirmar tudo verde até aqui (T001, T006, T008, T010, T012 a T016 e T018 passando)

**Ponto de verificação**: a base existe, fechada para acesso direto, com as regras do Louvor cadastradas e a proteção do `.gitignore` testada; as histórias podem começar.

---

## Fase 3: História 1 - Líder cadastra os dados de apoio do Louvor (Prioridade: P1) 🎯 MVP

**Objetivo**: sexo, grupos familiares, dependências e exceções de acúmulo, com acesso restrito, mais o painel do Louvor como ponto de entrada.

**Teste Independente**: cadastrar, alterar e remover cada tipo de dado e conferir quem pode vê-los, sem gerar nenhuma escala.

### Testes da História 1 (escrever primeiro; devem FALHAR antes da implementação)

- [X] T020 [P] [US1] Escrever `supabase/tests/058_cadastros_sexo.test.sql` (pgTAP): `definir_sexo` — gestor grava, corrige e remove (`p_sexo` nulo); pessoa que não participa do ministério → `sexo_invalido`; participante comum, líder de outro ministério e anônimo → `sem_permissao`; ministério inativo → `ministerio_inativo`; `listar_dados_apoio` devolve só participantes **ativos** (quem saiu some e, ao voltar, o sexo reaparece); exclusão de conta apaga o sexo
- [X] T021 [P] [US1] Escrever `supabase/tests/059_cadastros_vinculos.test.sql` (pgTAP): `salvar_grupo_familiar` (cria e substitui integrantes; menos de 2 → `grupo_invalido`; pessoa em outro grupo → `pessoa_em_outro_grupo` com o nome do grupo no `detail`; pessoa fora do ministério recusada; tudo ou nada); `remover_grupo_familiar`; `salvar_dependencia` (idempotente; mesma pessoa → `dependencia_invalida`; A→B quando B→A existe → `dependencia_mutua`); `remover_dependencia`; `salvar_excecao_acumulo` (par guardado em ordem canônica nos dois sentidos; funções iguais, inativas ou sem aptidão da pessoa → `excecao_invalida`; idempotente); `remover_excecao_acumulo`; vínculos de quem saiu ficam ocultos e voltam se retornar; todas as funções recusam não gestor
- [X] T022 [P] [US1] Escrever `tests/e2e/louvor-cadastros.spec.ts` (Playwright, celular): líder do Louvor (seed) informa o sexo de uma pessoa, cria um grupo, tenta colocar a mesma pessoa em outro grupo (erro com o nome do grupo), cadastra uma dependência (tenta a mútua: erro) e uma exceção de acúmulo; participante comum **não** vê sexo na lista do ministério nem acessa `/ministerios/[id]/louvor/cadastros` (cenários 1 e 2 do [quickstart.md](quickstart.md))

### Implementação da História 1

- [X] T023 [US1] Criar `supabase/migrations/20261125120004_louvor_cadastros_apoio.sql` com `definir_sexo`, `listar_dados_apoio`, `salvar_grupo_familiar`, `remover_grupo_familiar`, `salvar_dependencia`, `remover_dependencia`, `salvar_excecao_acumulo`, `remover_excecao_acumulo` conforme [contracts/banco-rpc.md](contracts/banco-rpc.md), todas com `exigir_gestor_ministerio` + ministério com regras e, nas escritas, ministério ativo (T020 e T021 ficam verdes)
- [X] T024 [P] [US1] Criar `src/lib/louvor/validacao.ts` (esquemas Zod: sexo, grupo com nome 2–60 e ≥ 2 integrantes, dependência com pessoas diferentes, exceção com duas funções diferentes) e `tests/unit/louvor/validacao.test.ts`
- [X] T025 [P] [US1] Criar `src/lib/louvor/dados.ts` com funções de leitura que chamam as RPCs (`ministerioTemGeracao`, `listarDadosApoio`, `listarRegras`) e tipos dos retornos; sem lógica de regra; **toda leitura é dinâmica (sem cache de página)**
- [X] T026 [US1] Criar a Server Action `src/app/(app)/ministerios/[id]/louvor/acoes.ts` (definir/remover sexo, salvar/remover grupo, dependência e exceção de acúmulo) validando com Zod e traduzindo erros pelo mapa de mensagens
- [X] T027 [P] [US1] Criar `src/components/EditorSexo.tsx` (uma linha por participante com escolha **Masculino**/**Feminino**/"Não informado"; aviso "Visível apenas a líderes e administradores"; alvos ≥ 44 px)
- [X] T028 [P] [US1] Criar `src/components/EditorGruposFamiliares.tsx` (lista de grupos, criar/editar com seleção de integrantes, remover com confirmação via `AcaoComConfirmacao`; mensagem clara quando a pessoa já está em outro grupo)
- [X] T029 [P] [US1] Criar `src/components/EditorDependencias.tsx` ("A só é escalada quando B também estiver escalada": duas escolhas de pessoa, lista, remover; mensagem para dependência mútua)
- [X] T030 [P] [US1] Criar `src/components/EditorExcecoesAcumulo.tsx` (pessoa + duas funções em que ela é apta; lista e remover)
- [X] T031 [US1] Criar `src/app/(app)/ministerios/[id]/louvor/cadastros/page.tsx` com as quatro seções (sexo, grupos, dependências, exceções), só para gestor de ministério com regras; os demais veem "não encontrado" sem revelar existência
- [X] T032 [US1] Criar `src/components/PainelLouvor.tsx` e `src/app/(app)/ministerios/[id]/louvor/page.tsx` (painel com atalhos grandes; por ora só **Cadastros de apoio** e um aviso com a quantidade de participantes com aptidão vocal ou de ministro **sem sexo informado**; os demais atalhos entram nas histórias seguintes)
- [X] T033 [US1] Ajustar `src/app/(app)/ministerios/[id]/page.tsx` com o atalho **"Louvor: escalas automáticas"**, visível apenas quando `ministerioTemGeracao` for verdadeiro (gestor de ministério com regras)
- [X] T034 [US1] Rodar `npx supabase test db`, `npm test` e `npm run test:e2e -- louvor-cadastros` até ficarem verdes (cenários 1 e 2 do [quickstart.md](quickstart.md))

**Ponto de verificação**: o líder já cadastra os dados de apoio com privacidade garantida pelo banco; a História 1 pode ser entregue sozinha.

---

## Fase 4: História 2 - Líder gera as escalas em rascunho respeitando as regras obrigatórias (Prioridade: P1)

**Objetivo**: escolher consulta e datas, gerar um rascunho por data com as 11 vagas sem violar nenhuma regra obrigatória, com avisos, confirmação de substituição e aplicação atômica.

**Teste Independente**: com a consulta do seed e respostas variadas, gerar as escalas e conferir, vaga a vaga, que nenhuma regra obrigatória foi descumprida.

> Nesta fase o gerador entrega **regras obrigatórias + preenchimento das vagas principais** (custo mínimo: vagas principais em aberto). O restante do custo em ordem de prioridade (Áudio, limite e equilíbrio, afinidade) entra na US3, **sem mudar a interface do motor**.

### Testes da História 2 (escrever primeiro; devem FALHAR antes da implementação)

- [X] T035 [P] [US2] Escrever `tests/unit/louvor/verificar-obrigatorias.test.ts` (Vitest): `verificar` aponta, a partir de escalas **dadas**, cada violação obrigatória: pessoa indisponível ou sem resposta (só em datas cobertas pela consulta), pessoa sem aptidão ou fora do ministério, composição vocal diferente de 2 mulheres + 1 homem, pessoa de Vocal 3 em Ministro de Louvor, Vocal 1 ou Vocal 2 (e **sem** violação quando ela ocupa Áudio ou outra vaga em que tem aptidão), segunda participação de Vocal 3 no mês, duas vagas no mesmo culto sem exceção (e **com** exceção: sem violação e conta 1 participação), dependente sem a requerida; escala sem violação devolve lista vazia
- [X] T036 [P] [US2] Escrever `tests/unit/louvor/gerar-obrigatorias.test.ts` (Vitest, cenários 4 a 15 da História 2 da spec): só "disponível" é escalado ("sem resposta" e "indisponível" nunca); aptidão principal e secundária valem, ausência de aptidão não; função fora do modelo (Cajon) é ignorada; composição 2F + 1M sempre; sem homem apto e disponível → vagas vocais afetadas em aberto + limitação + composição não apresentada como válida; Vocal 3 nunca em Ministro de Louvor, Vocal 1 ou Vocal 2 e não completa a composição, **mas pode ocupar Áudio** (ou outra vaga com aptidão) quando necessário, sempre no máximo uma participação no mês (contando escalas existentes fora das datas); Vocal 3 vazio **não** vira limitação; uma vaga por culto e exceção de acúmulo usada conta uma participação (e, quando só **uma** das duas vagas da exceção pode ser preenchida, a pessoa ocupa apenas essa, sem violar regra); dependência respeitada (e, quando a requerida não tem vaga compatível na data, o dependente também fica de fora e a limitação registra o motivo); vaga impossível fica em aberto com limitação e motivo concreto (ex.: "Bateria: nenhuma pessoa apta e disponível"); participações existentes fora das datas entram na contagem; escalas canceladas não entram; sem sexo informado a pessoa não entra nas vagas da composição
- [X] T037 [P] [US2] Escrever `tests/unit/louvor/pedido.test.ts` (Vitest): `validarPedido` — datas de meses diferentes, datas fora da consulta e datas **anteriores a hoje** → erro; função do modelo ausente → erro listando quais; consulta aberta ou pessoas sem resposta → **aviso** (com a quantidade) sem impedir; pessoas com aptidão vocal ou de ministro sem sexo → aviso; data com escala publicada → aviso "será pulada"; data com rascunho → aviso de substituição
- [X] T038 [P] [US2] Escrever `tests/unit/louvor/determinismo.test.ts` (Vitest): mesma entrada duas vezes dá saída **idêntica** (comparação profunda, inclusive a ordem das listas); embaralhar a ordem de entrada de pessoas e respostas **não** muda o resultado (o desempate é por nome normalizado e identificador)
- [X] T039 [P] [US2] Escrever `tests/unit/louvor/propriedade.test.ts` (Vitest, **teste de propriedade**): com `criarSorteio` de semente fixa, fabricar 300 cenários fictícios variados (poucas e muitas pessoas, datas escassas, sem homem, sem Áudio, famílias, dependências, acúmulos, escalas existentes) e conferir, para cada um, que `gerar` produz resultado **sem nenhuma violação obrigatória** segundo `verificar` e que rodar duas vezes dá o mesmo resultado; em caso de falha, imprimir a semente e o cenário (fictício) para reproduzir
- [X] T040 [P] [US2] Escrever `supabase/tests/060_leitura_dados_louvor.test.sql` (pgTAP): `ler_dados_louvor` devolve o retrato completo do mês (regras, funções, participantes ativos com sexo e aptidões, grupos, dependências, exceções, restrições **só do mês pedido**, escalas não canceladas do mês com vagas, **todas as consultas com datas no mês** (cada uma só com as datas do mês) e respostas só de participantes ativos, mês com duas consultas devolve as duas, mês sem consulta devolve lista vazia, `versao`, `hoje`); `null` para participante comum, líder de outro ministério e anônimo; quem saiu do ministério não aparece; `ler_ultima_geracao` devolve `null` antes de gerar
- [X] T041 [P] [US2] Escrever `supabase/tests/061_salvar_geracao.test.sql` (pgTAP) com relógio fixo: gestor aplica um resultado e as escalas nascem em **rascunho** com as vagas (inclusive em aberto), evento e horário informados; a geração e as limitações ficam gravadas e a **seguinte substitui** a anterior; data passada, meses diferentes ou data fora da consulta → `geracao_mes_invalido`; função de outro ministério ou pessoa que não participa recusadas; participante comum, líder de outro ministério, anônimo → `sem_permissao`; ministério inativo → `ministerio_inativo`; ministério sem regras → `geracao_sem_regras`; **tudo ou nada** (resultado com uma vaga inválida no meio não deixa nenhuma escala gravada)
- [X] T042 [P] [US2] Escrever `supabase/tests/062_geracao_substituicao.test.sql` (pgTAP): rascunho na data **sem** `p_substituir` → nada gravado e devolve `confirmacao_necessaria` com as datas; com `p_substituir` o rascunho é **apagado** e recriado; escala **publicada** na data nunca muda (data pulada e listada em `datas_puladas`); escala cancelada na data é ignorada; `p_versao` antiga (escala do mês mudou) → `geracao_dados_desatualizados` sem gravar nada
- [X] T043 [P] [US2] Escrever `tests/integration/louvor-geracao-concorrente.test.ts` (Vitest com duas sessões `supabase-js`, mesmo estilo de `tests/integration` da 003/004): duas gerações do mesmo mês ao mesmo tempo; só uma ordem prevalece, a outra recebe `geracao_dados_desatualizados`, e nunca há escalas duplicadas na mesma data
- [X] T044 [P] [US2] Escrever `tests/e2e/louvor-gerar.spec.ts` (Playwright, celular): líder escolhe a consulta do seed e as datas, informa evento e horário, vê os avisos (consulta aberta, pessoas sem resposta, pessoas sem sexo), gera e vê as escalas em rascunho com "-" nas vagas em aberto; com rascunho existente pede confirmação antes de substituir; com publicada existente avisa que será pulada; datas de meses diferentes são recusadas (cenários 4 a 7 do [quickstart.md](quickstart.md))

### Implementação da História 2

- [X] T045 [US2] Criar `src/lib/louvor/verificar.ts` com `verificar(dados)` para as **regras obrigatórias** (T035 fica verde): elegibilidade, composição vocal, Vocal 3, uma função por culto com exceções, dependência (as restrições do mês entram na US4 e as preferências na US3); escrito **independente** do gerador, com predicados simples por regra, lendo parâmetros das regras do retrato
- [X] T046 [US2] Criar `src/lib/louvor/textos.ts` com os textos em pt-BR centralizados das limitações ("15/11, Bateria: nenhuma pessoa apta e disponível") e dos motivos estruturados (código + dados → frase); nunca descrever como "indisponível" quem só não respondeu
- [X] T047 [US2] Criar `src/lib/louvor/pedido.ts` com `validarPedido(dados, pedido)` conforme [contracts/motor-geracao.md](contracts/motor-geracao.md), recusando também datas anteriores a hoje (T037 fica verde; as validações de ministros entram na US4)
- [X] T048 [US2] Criar `src/lib/louvor/gerar.ts` (parte 1: **fundamentos**): leitura dos **parâmetros das regras** do retrato (limite mensal, composição vocal, limite de Vocal 3, exceções de acúmulo; nenhuma constante no código, [RF-008]), contagens iniciais de participações (inclui escalas existentes fora das datas; canceladas não contam), conjunto de candidatos elegíveis por vaga (só "disponível", participante ativo, aptidão, sexo informado nas vagas da composição, função fora do modelo ignorada), predicados das regras obrigatórias e das datas puladas por escala publicada; esboçar também o `docs/decisions/0009-motor-de-geracao-fora-do-banco.md` (concluído na tarefa de ADRs do acabamento)
- [X] T049 [US2] Completar `src/lib/louvor/gerar.ts` (parte 2: **busca**) com `gerar(dados, pedido)`: datas da mais escassa para a mais folgada; busca exata por data com poda, **corte por número de passos** (nunca por tempo) e desempate por nome normalizado e identificador; alternativas que violam regra obrigatória nem são geradas; custo inicial = vagas principais em aberto; produz `escalas`, `limitacoes` e `resumo` (T036, T038 e T039 ficam verdes)
- [X] T050 [US2] Criar `supabase/migrations/20261125120005_louvor_leitura_mes.sql` com `ler_dados_louvor` e `ler_ultima_geracao` conforme [contracts/banco-rpc.md](contracts/banco-rpc.md), filtrando por participação ativa e pelo mês pedido (T040 fica verde)
- [X] T051 [US2] Criar `supabase/migrations/20261125120006_louvor_salvar_geracao.sql` com `salvar_geracao` conforme o contrato: trava do ministério (`for update`), conferência de versão, validações, separação de datas (publicadas, rascunhos, livres), confirmação como dado, substituição atômica e gravação da geração e das limitações (T041 e T042 ficam verdes)
- [X] T052 [US2] Acrescentar a `src/lib/louvor/dados.ts` `lerDadosLouvor(ministerio, mes)` (sem consulta: o retrato traz todas as consultas do mês), `salvarGeracao(...)` e `lerUltimaGeracao`, com tradução do retrato jsonb para `DadosLouvor` (validado com Zod) e do resultado do motor para o formato da função
- [X] T053 [US2] Acrescentar a `src/app/(app)/ministerios/[id]/louvor/acoes.ts` a Server Action **gerar** em dois tempos: (1) lê o retrato, roda `validarPedido` e `gerar` e chama `salvarGeracao`; (2) se voltar `confirmacao_necessaria`, devolve as datas ao formulário e só repete com `p_substituir = true` após a confirmação do líder; `geracao_dados_desatualizados` vira a mensagem "As escalas do mês mudaram enquanto você gerava. Gere de novo." (T044 depende desta tarefa)
- [X] T054 [P] [US2] Criar `src/components/FormularioGeracao.tsx` com os passos 1 (consulta e datas, só de hoje em diante, avisos sem bloquear), 2 (evento e horário, padrão "Culto") e 5 (conferir e gerar, com os avisos de `validarPedido` e a confirmação de substituição de rascunho) de [contracts/rotas.md](contracts/rotas.md); em celular um passo por tela, com "Voltar"; os passos 3 e 4 entram na US4
- [X] T055 [P] [US2] Criar `src/components/ResultadoGeracao.tsx` (cartões por data com as 11 vagas, "-" para vaga em aberto com destaque, ícone + texto, link para editar cada escala na tela da 003; resumo das limitações)
- [X] T056 [US2] Criar a página `src/app/(app)/ministerios/[id]/louvor/gerar/page.tsx` (formulário e, após gerar, o resultado), só para gestor
- [X] T057 [US2] Acrescentar o atalho **Gerar escalas** ao `PainelLouvor.tsx` e à página `louvor/page.tsx`
- [X] T058 [US2] Rodar `npx supabase test db`, `npm test`, `npm run test:integracao` e `npm run test:e2e -- louvor-gerar` até ficarem verdes (cenários 4 a 7 e 16 do [quickstart.md](quickstart.md))

**Ponto de verificação**: o líder gera escalas em rascunho que nunca violam regra obrigatória, com aplicação atômica e segura.

---

## Fase 5: História 3 - O gerador distribui as participações de forma equilibrada (Prioridade: P1)

**Objetivo**: limite de duas participações, equilíbrio, Áudio, instrumento antes de Áudio, afinidade familiar e dependente no Áudio, na ordem de prioridade da spec; execução local sobre arquivo (para o teste com a situação real).

**Teste Independente**: cenários de disponibilidade preparados para forçar cada conflito entre preferências e conferir qual regra cedeu e se a flexibilização foi justificada.

### Testes da História 3 (escrever primeiro; devem FALHAR antes da implementação)

- [X] T059 [P] [US3] Escrever `tests/unit/louvor/gerar-preferencias.test.ts` (Vitest, cenários 1 a 11 da História 3 da spec): prioridade a quem tem menos participações (contando as existentes); limite de duas ultrapassado **só** para vaga principal ou 1 pessoa no Áudio, com justificativa; Áudio 2 fica vazio em vez de levar alguém além de duas participações; nenhuma pessoa possível no Áudio gera item "decisão do líder" (`gravidade`); instrumento antes de Áudio; Vocal 3 não é igualada às demais; família junta quando todos disponíveis com funções compatíveis; família separada quando só um está disponível, quando não há função ou quando prejudica o equilíbrio, com motivo; dependente no Áudio quando a requerida está escalada e ela separada **só** pelos 3 motivos, com motivo; a **ordem de prioridade** da spec (RF-030) em um cenário que a força, em cada degrau
- [X] T060 [P] [US3] Escrever `tests/unit/louvor/verificar-preferencias.test.ts` (Vitest): `verificar` lista as **preferências flexibilizadas** a partir de escalas dadas (pessoa acima de duas participações, grupo escalado só em parte, Áudio com uma pessoa só ou nenhuma, requerida escalada sem o dependente apto ao Áudio), sem tratá-las como violação obrigatória
- [X] T061 [P] [US3] Escrever `tests/unit/louvor/desempenho.test.ts` (Vitest): cenário sintético fictício de **5 datas e 40 pessoas** (famílias, dependências, acúmulos) gerado em **menos de 2 segundos**, sem estourar o limite de passos; e o resultado do mesmo cenário continua sem violação obrigatória
- [X] T062 [US3] Ampliar `tests/unit/louvor/propriedade.test.ts` (já existe, T039): além de "nenhuma violação obrigatória", conferir que **toda flexibilização reportada pelo gerador tem motivo** e que nenhuma pessoa passa de duas participações sem justificativa registrada

### Implementação da História 3

- [X] T063 [US3] Ampliar `src/lib/louvor/verificar.ts` com `flexibilizacoes[]` das preferências (T060 fica verde)
- [X] T064 [US3] Ampliar `src/lib/louvor/gerar.ts` com o **custo completo em ordem lexicográfica** de RF-030 lendo os parâmetros das regras do retrato (vagas principais em aberto; Áudio sem ninguém; participações acima do limite e desequilíbrio; Áudio 2 em aberto; integrantes de família separados), a regra "instrumento antes de Áudio" e o item "decisão do líder" quando nenhuma pessoa é possível no Áudio
- [X] T065 [US3] Ampliar `src/lib/louvor/gerar.ts` com a preferência do **dependente no Áudio** (requerida escalada e dependente disponível e apto) e a **afinidade familiar** como último critério, registrando os motivos de cada separação em `flexibilizacoes[]`
- [X] T066 [US3] Ampliar `src/lib/louvor/gerar.ts` com o **refinamento global** (refazer cada data olhando as contagens finais, até não melhorar ou até um número fixo de rodadas, sempre com corte por passos) (T059, T061 e T062 ficam verdes)
- [X] T067 [US3] Ampliar `src/lib/louvor/textos.ts` com os textos das flexibilizações (acima de duas, família separada por cada um dos 3 motivos, Áudio incompleto, requerida sem dependente) e do alerta "Decisão sua: ninguém disponível para o Áudio em …"; mostrar o alerta em `ResultadoGeracao.tsx`
- [X] T068 [US3] Rodar `npm test` (inclusive `desempenho` e `propriedade`) até ficar verde e `npm run test:e2e -- louvor-gerar` com o cenário do seed que força uma flexibilização

### Execução local com dados reais (Decisão 9)

- [X] T069 [US3] Decidir e registrar nas "Notas de implementação" **como executar scripts TypeScript** sem build: o `tsconfig` usa o alias `@/` e imports sem extensão, que o Node puro não resolve. Preferir adicionar `tsx` como **devDependency** (só desenvolvimento; justificar no ADR 0010 pela constitution II: necessidade atual de rodar o motor fora do Next), ou, se o motor usar só imports relativos, `node` com remoção de tipos; escolher o mais simples que funcione com Node 22; **se adicionar `tsx`**, acrescentar a decisão à tabela de Complexidade do [plan.md](plan.md) e esboçar já o `docs/decisions/0010-dados-reais-so-locais.md` (concluído na tarefa de ADRs do acabamento)
- [X] T070 [P] [US3] Criar `scripts/louvor/exemplo-ficticio.json` (formato de [contracts/dados-locais.md](contracts/dados-locais.md), **só pessoas fictícias**, um mês com 4 datas, famílias, dependência, acúmulo, restrições, escalas existentes e pedido) e `scripts/louvor/arquivo-para-retrato.ts` (converte nomes em identificadores e produz `DadosLouvor` e o pedido; recusa nome desconhecido, função inexistente, data fora do mês, com mensagem clara **sem imprimir nomes além do necessário**) e `tests/unit/louvor/arquivo-local.test.ts` (o exemplo converte e gera sem violação; erros de formato são claros)
- [X] T071 [P] [US3] Criar `scripts/louvor/destino-local.ts` (`validarDestinoLocal(url)`: só aceita `127.0.0.1` ou `localhost`; recusa qualquer outro host, inclusive subdomínios parecidos e URLs inválidas) e `scripts/louvor/caminhos.ts` (`validarCaminhoEntrada`: só aceita arquivos dentro de `dados-locais/` ou o exemplo fictício; `caminhoDeSaida`: só dentro de `dados-locais/saida/`) com `tests/unit/louvor/destino-local.test.ts` (inclui tentativas de escapar da pasta com `..` e links) e um teste de que `carregar-local` **para antes de qualquer chamada** quando a URL do Supabase não é local (executa o script com uma URL não local e confere o erro, sem rede)
- [X] T072 [US3] Criar `scripts/louvor/gerar-local.ts` e o script `louvor:local` em `package.json`: lê o arquivo, roda `validarPedido` e `gerar` **em memória** e escreve em `dados-locais/saida/` `escalas.md` (tabela por data, "-" nas vagas em aberto), `limitacoes.md` e `resultado.json`; imprime no terminal só contagens e o caminho das saídas; cria `dados-locais/saida/` se não existir; relatório e conferência são acrescentados nas US5 e US6
- [X] T073 [US3] Criar `scripts/louvor/carregar-local.ts` e o script `louvor:carregar-local` em `package.json`: carrega o arquivo no **Supabase local** (contas de mentira `@teste.local` com o nome do arquivo, aptidões, sexo, grupos, dependências, exceções, consulta com respostas, escalas existentes, restrições), usa a chave de serviço **local** lida de `supabase status`, e **recusa rodar**, antes de qualquer chamada, quando `validarDestinoLocal` falha (coberto pelo teste de T071); nunca escreve fora do banco local
- [X] T074 [US3] Rodar `npm run louvor:local -- scripts/louvor/exemplo-ficticio.json` e `npm run louvor:carregar-local -- scripts/louvor/exemplo-ficticio.json` (com `npx supabase start`) e conferir que as saídas aparecem em `dados-locais/saida/`, que `git status` **não** lista nada dessa pasta e que o carregamento mostra as escalas nas telas do app; documentar os comandos no `README.md` mais adiante (T126)
- [X] T075 [US3] **PARAR E AVISAR O MANTENEDOR**: informar que o gerador, as preferências e o script local estão prontos e passando com dados fictícios, e pedir **agora** o arquivo `dados-locais/2026-11.json` no formato de [contracts/dados-locais.md](contracts/dados-locais.md) (checklist da seção "O que o mantenedor precisa fornecer"). **Não continuar esta etapa sem o aviso e o arquivo; as demais histórias (US4 em diante) podem seguir em paralelo enquanto isso.** O arquivo fica só na máquina do mantenedor e nunca é commitado; o assistente pode lê-lo localmente (autorização registrada no topo deste arquivo)
- [X] T076 [US3] (após o arquivo) Rodar `npm run louvor:local -- dados-locais/2026-11.json`, ler as saídas em `dados-locais/saida/`, comparar com o resultado do processo atual (`dados-locais/comparacao.md`, se existir) e **anotar as divergências em `dados-locais/saida/divergencias.md`** (nunca versionado); classificar cada uma como regra mal entendida, dado faltando ou ajuste do motor
- [X] T077 [US3] Para cada ajuste do motor decidido em T076, escrever primeiro um **teste com dados fictícios equivalentes** (o caso, não os nomes) em `tests/unit/louvor/gerar-preferencias.test.ts` ou `gerar-obrigatorias.test.ts`, ver falhar, corrigir o motor e ver passar; confirmar com `git diff` que nenhum nome real entrou em arquivo versionado

**Ponto de verificação**: o gerador equilibra as participações segundo a spec e roda localmente sobre arquivo, com testes fictícios verdes (T059 a T074). A validação contra a situação real de novembro (T076 e T077) é **condicional**: depende de o mantenedor fornecer o arquivo (T075), **não bloqueia** o fechamento desta fase nem as histórias seguintes, e precisa estar concluída antes do PR (T131).

---

## Fase 6: História 4 - Líder informa os ministros e as restrições do mês (Prioridade: P2)

**Objetivo**: lista de ministros do mês (com ou sem datas) e restrições válidas só para o mês.

**Teste Independente**: gerar um mês com ministros e restrições e conferir que foram respeitados; gerar outro mês e conferir que as restrições não foram reaproveitadas.

### Testes da História 4 (escrever primeiro; devem FALHAR antes da implementação)

- [X] T078 [P] [US4] Escrever `tests/unit/louvor/ministros-restricoes.test.ts` (Vitest, cenários 1 a 11 da História 4): ministro com data definida; só nomes distribuídos uma ministração por pessoa respeitando disponibilidade e restrições; mistura de com e sem data; sem lista o gerador sugere ministros equilibradamente; ministro com data em que está indisponível → vaga em aberto + limitação (nunca escala quem não está disponível); `funcao_proibida` (pessoa nunca na função no mês); `funcao_em_datas` (só nessas datas); `limite_participacoes` com preferido e máximo (busca o preferido, chega ao máximo só se necessário, **nunca** o ultrapassa); restrições de outro mês **nunca** aplicadas; limite máximo menor que as participações já existentes: a pessoa não é escalada e o motivo aparece
- [X] T079 [P] [US4] Escrever `tests/unit/louvor/pedido-ministros.test.ts` (Vitest): `validarPedido` — quantidade de nomes diferente da de datas → erro com a divergência ("3 nomes para 4 datas"); nome que não é participante ativo com aptidão em Ministro de Louvor → erro; ministro com data e indisponível → **aviso**; lista vazia é válida; `verificar` passa a apontar violação de restrição do mês quando as escalas dadas as contrariam
- [X] T080 [P] [US4] Escrever `supabase/tests/063_restricoes_mes.test.sql` (pgTAP): `salvar_restricoes_mes` **substitui** o conjunto do mês e não mexe em outro mês; os três tipos válidos; função inexistente, datas fora do mês, `limite_maximo < limite_preferido` ou pessoa que não participa → `restricao_invalida`; `ler_dados_louvor` devolve só as do mês pedido; participante comum, líder de outro ministério e anônimo → `sem_permissao`; ministério inativo → `ministerio_inativo`
- [X] T081 [P] [US4] Escrever `tests/e2e/louvor-gerar-ministros.spec.ts` (Playwright, celular): informar 3 nomes para 4 datas mostra a divergência e bloqueia; ajustar para 4; adicionar uma restrição do mês, gerar, e gerar **outro** mês sem a restrição pré-preenchida; gerar de novo o **mesmo** mês traz restrições e ministros pré-preenchidos (cenários 10 e 11 do [quickstart.md](quickstart.md))

### Implementação da História 4

- [X] T082 [US4] Criar `supabase/migrations/20261125120007_louvor_restricoes_mes.sql` com `salvar_restricoes_mes` conforme o contrato (T080 fica verde)
- [X] T083 [US4] Ampliar `src/lib/louvor/gerar.ts` com ministros fixados por data, distribuição de ministros só com nomes, sugestão equilibrada e as três restrições do mês como **regras obrigatórias** (T078 fica verde) e `src/lib/louvor/verificar.ts` com a violação de restrição do mês
- [X] T084 [US4] Ampliar `src/lib/louvor/pedido.ts` com as validações de ministros (T079 fica verde) e `src/lib/louvor/validacao.ts` com os esquemas Zod da lista de ministros e das três restrições
- [X] T085 [US4] Acrescentar a `src/lib/louvor/dados.ts` `salvarRestricoesMes` e a leitura dos ministros da última geração do mesmo mês, e à Server Action de `acoes.ts` o salvamento das restrições **antes** de ler o retrato e gerar
- [X] T086 [P] [US4] Criar `src/components/ListaMinistrosMes.tsx` (pessoas com aptidão em Ministro de Louvor, cada uma com data opcional; contador "3 nomes para 4 datas" com a divergência em destaque)
- [X] T087 [P] [US4] Criar `src/components/EditorRestricoesMes.tsx` (três tipos de restrição, com o texto "Vale somente para este mês"; função e datas dentro do mês; limite preferido e máximo)
- [X] T088 [US4] Ampliar `FormularioGeracao.tsx` com os passos 3 (ministros) e 4 (restrições) de [contracts/rotas.md](contracts/rotas.md), pré-preenchidos só ao gerar de novo o **mesmo** mês
- [X] T089 [US4] Rodar `npx supabase test db`, `npm test` e `npm run test:e2e -- louvor-gerar` até ficarem verdes (cenários 10 e 11 do [quickstart.md](quickstart.md))

**Ponto de verificação**: ministros e restrições do mês são respeitados e nunca vazam para outro mês.

---

## Fase 7: História 5 - Líder consulta as limitações e o relatório de participações (Prioridade: P1)

**Objetivo**: limitações da última geração por data e relatório do mês com observações, calculado das escalas atuais.

**Teste Independente**: gerar um mês com falhas deliberadas (sem baixista, pessoa sem resposta, pessoa acima do limite) e conferir cada linha das limitações e do relatório.

### Testes da História 5 (escrever primeiro; devem FALHAR antes da implementação)

- [X] T090 [P] [US5] Escrever `tests/unit/louvor/relatorio.test.ts` (Vitest, cenários 4 a 12 da História 5): todos os participantes ativos aparecem, inclusive com zero; contagem correta (acúmulo conta 1); quem não respondeu a nenhuma data do mês: "Disponibilidade não informada para as datas solicitadas" (datas solicitadas = as do mês que estão em **qualquer** consulta, inclusive quando o mês tem duas consultas); mês sem consulta nenhuma: nenhuma pessoa é descrita como sem resposta; quem marcou "disponível" e ficou fora tem motivo concreto e **nunca** "indisponível"; justificativa de quem passou de duas; grupo escalado só em parte; requerida escalada sem o dependente; situação de Vocal 3 ("escalada uma vez no mês", "não escalada: sem data disponível"); coluna **vazia** quando não há o que justificar; relatório muda quando as escalas dadas mudam (reflete edições)
- [X] T091 [P] [US5] Escrever `tests/unit/louvor/explicar-ausencia.test.ts` (Vitest): cada motivo de ausência (sem aptidão para as vagas existentes, restrição do mês, dependência, limite de Vocal 3, vagas das funções dela ocupadas por quem tinha menos participações) devolve texto concreto; pessoa com resposta "disponível" em qualquer data jamais recebe o texto de indisponibilidade
- [X] T092 [P] [US5] Escrever `tests/e2e/louvor-limitacoes-relatorio.spec.ts` (Playwright, celular): após gerar, o líder abre as limitações (por data, vaga/regra e motivo; faixa "Gerada em … por …") e o relatório do mês (todos os participantes, observações, seletor de mês); gerar de novo substitui as limitações; editar uma escala muda o relatório mas **não** as limitações (cenários 8 e 9 do [quickstart.md](quickstart.md))

### Implementação da História 5

- [X] T093 [US5] Criar `src/lib/louvor/relatorio.ts` com `explicarAusencia` e `montarRelatorio` conforme [contracts/motor-geracao.md](contracts/motor-geracao.md) (T090 e T091 ficam verdes) e ampliar `src/lib/louvor/textos.ts` com os textos de ausência e de observação
- [X] T094 [P] [US5] Criar `src/components/TabelaLimitacoes.tsx` (agrupada por data, vaga/regra, motivo; destaque "Decisão do líder"; ícone + texto) e `src/components/TabelaRelatorio.tsx` (nome × participações × observações; em celular, cartões por pessoa; coluna de observações vazia sem texto extra)
- [X] T095 [US5] Criar `src/app/(app)/ministerios/[id]/louvor/limitacoes/page.tsx` (via `lerUltimaGeracao`; estado vazio "Nenhuma geração feita ainda."; só para gestor)
- [X] T096 [US5] Criar `src/app/(app)/ministerios/[id]/louvor/relatorio/page.tsx` (`searchParams` como `Promise`; seletor de mês; usa `lerDadosLouvor` e `montarRelatorio`; só para gestor)
- [X] T097 [US5] Acrescentar ao painel e ao `ResultadoGeracao.tsx` os atalhos **Limitações** e **Relatório**, e a lista "Pessoas com zero participações" no resultado
- [X] T098 [US5] Ampliar `scripts/louvor/gerar-local.ts` para também escrever `dados-locais/saida/relatorio.md` (todos os participantes, inclusive zero)
- [X] T099 [US5] Rodar `npm test` e `npm run test:e2e -- louvor-limitacoes-relatorio` até ficarem verdes (cenários 8 e 9 do [quickstart.md](quickstart.md))

**Ponto de verificação**: o líder sabe, por data e por pessoa, o que ficou de fora e por quê.

---

## Fase 8: História 6 - Líder edita as escalas geradas e confere o mês (Prioridade: P2)

**Objetivo**: edição manual com aviso de limite obrigatório, registro de exceção do líder e tela de conferência do mês.

**Teste Independente**: editar manualmente escalas geradas (quebrando dependência, repetindo pessoa de Vocal 3, trocando pessoas) e conferir a tela de conferência a cada passo.

### Testes da História 6 (escrever primeiro; devem FALHAR antes da implementação)

- [X] T100 [P] [US6] Escrever `tests/unit/louvor/conferencia.test.ts` (Vitest, cenários 2 a 9): `situacaoDoMes` devolve `sem_pendencias` sem violação obrigatória, `com_pendencias` com violação não aceita e `com_excecoes_do_lider` quando **todas** as violações têm registro de exceção; violação de dependência (A sem B), indisponível (**somente** em data coberta por alguma consulta do mês; em data sem consulta a disponibilidade não é avaliada), sem aptidão, duas vagas sem acúmulo e composição vocal quebrada aparecem com data, pessoa e motivo; preferências flexibilizadas listadas; vagas em aberto em lista **à parte** que não muda a situação; registro de exceção sem violação correspondente é ignorado (corrigir a ultrapassagem faz o item sumir); `montarRelatorio` marca "exceção feita pelo líder" na observação de quem tem registro de exceção e não marca quem não tem
- [X] T101 [P] [US6] Escrever `tests/unit/louvor/avisos-edicao.test.ts` (Vitest): `avisosDeEdicao` devolve aviso quando a edição **cria** a segunda participação de Vocal 3 no mês ou duas vagas no mesmo culto sem exceção de acúmulo; não devolve aviso quando a violação já existia antes da edição, quando a edição a **corrige** ou quando é outra regra (dependência não gera aviso na edição: só aparece na conferência)
- [X] T102 [P] [US6] Escrever `supabase/tests/064_excecoes_lider.test.sql` (pgTAP): `registrar_excecao_lider` é idempotente; só para `vocal3_complementar` e `uma_funcao_por_culto` (outra regra → `regra_desconhecida`); a pessoa precisa ocupar vaga na escala; escala cancelada ou passada → somente leitura; participante comum, líder de outro ministério e anônimo → `sem_permissao`; a exceção some com a escala (cascata)
- [X] T103 [P] [US6] Escrever `tests/e2e/louvor-conferencia.spec.ts` (Playwright, celular): editar uma vaga e deixar a pessoa A sem a requerida → a conferência mostra o problema de dependência; escalar pela segunda vez a pessoa de Vocal 3 no mês → aviso "Continuar mesmo assim", e depois a conferência e o relatório mostram "Exceção feita pelo líder" com situação "com exceções do líder"; corrigir faz o item sumir e a situação voltar a "sem pendências" (cenários 12 a 14 do [quickstart.md](quickstart.md))

### Implementação da História 6

- [X] T104 [US6] Criar `supabase/migrations/20261125120008_louvor_excecoes_lider.sql` com `registrar_excecao_lider` conforme o contrato, usando `exigir_gestor_escala` e `exigir_escala_editavel` da 003 (T102 fica verde)
- [X] T105 [US6] Criar `src/lib/louvor/conferencia.ts` (`situacaoDoMes` e a montagem das listas) e `src/lib/louvor/avisos-edicao.ts` (`avisosDeEdicao`: compara `verificar` antes e depois da edição hipotética) conforme [contracts/motor-geracao.md](contracts/motor-geracao.md) (T100 e T101 ficam verdes)
- [X] T106 [US6] Ajustar `src/lib/escalas/avisos.ts` com o novo tipo de aviso `limite_regra` (texto, leitura segura em `lerAvisos`) e `tests/unit` correspondente, seguindo o padrão do `sem_disponibilidade` da 004
- [X] T107 [US6] Ajustar `src/app/(app)/ministerios/[id]/escalas/acoes.ts`: para ministério com geração, antes de chamar `salvar_vaga` calcular `avisosDeEdicao` (via `lerDadosLouvor` do mês da escala) e **mesclar** o aviso `limite_regra` aos avisos da função; ao confirmar o "Continuar mesmo assim", gravar a vaga e então chamar `registrarExcecaoLider`; se o registro falhar, avisar o líder do erro sem desfazer a vaga (consequência aceita da [Decisão 7](research.md#decisao-7)); acrescentar `registrarExcecaoLider` a `dados.ts`
- [X] T108 [US6] Ajustar `src/components/AvisosVaga.tsx`, `EditorVagas.tsx` e `ListaVagas.tsx` para mostrar o aviso `limite_regra` e o selo **"Exceção do líder"** ao lado da pessoa, só para gestor
- [X] T109 [P] [US6] Criar `src/components/SeloSituacaoMes.tsx` ("Sem pendências", "Com exceções do líder", "Com pendências"; ícone + texto + cor) e `src/components/ListaConferencia.tsx` (regras obrigatórias descumpridas, preferências flexibilizadas, vagas em aberto em seção informativa; rótulos distintos para "exceção de acúmulo" (cadastro) e "exceção feita pelo líder" (registro da edição))
- [X] T110 [US6] Criar `src/app/(app)/ministerios/[id]/louvor/conferencia/page.tsx` (`searchParams` como `Promise`; seletor de mês; usa `lerDadosLouvor`, `verificar` e `situacaoDoMes`; só para gestor)
- [X] T111 [US6] Acrescentar ao painel o atalho **Conferência do mês** e a situação do mês atual, e a marca "exceção feita pelo líder" ao relatório (`relatorio.ts` e `TabelaRelatorio.tsx`) quando houver registro
- [X] T112 [US6] Ampliar `scripts/louvor/gerar-local.ts` para escrever também `dados-locais/saida/conferencia.md`
- [X] T113 [US6] Rodar `npx supabase test db`, `npm test` e `npm run test:e2e -- louvor-conferencia` até ficarem verdes (cenários 12 a 14 do [quickstart.md](quickstart.md))
- [X] T114 [US6] **AVISAR O MANTENEDOR** (segunda rodada local): com relatório e conferência prontos, pedir que rode de novo `npm run louvor:local -- dados-locais/2026-11.json` e confira `relatorio.md` e `conferencia.md`; qualquer ajuste vira primeiro teste fictício equivalente, como em T077

**Ponto de verificação**: o líder ajusta as escalas à mão e a conferência mostra, sempre a partir das escalas atuais, tudo o que ainda precisa de atenção.

---

## Fase 9: História 7 - Líder consulta as regras do Louvor (Prioridade: P3)

**Objetivo**: tela de leitura "Regras do Louvor", em português, sem edição.

**Teste Independente**: abrir a tela e conferir que todas as regras previstas aparecem, classificadas e legíveis, sem opção de editar.

- [X] T115 [P] [US7] Escrever `tests/e2e/louvor-regras.spec.ts` (Playwright, celular): o líder abre "Regras do Louvor" e vê as regras em português separadas em "Obrigatórias" e "Preferências" (texto com o parâmetro real, ex.: duas participações por pessoa no mês), o aviso sobre ministros definidos e restrições do mês, **nenhum** botão de editar, adicionar ou remover; participante comum não acessa (cenário 3 do [quickstart.md](quickstart.md))
- [X] T116 [P] [US7] Criar `src/components/TextoRegra.tsx` (uma regra: texto de `descreverRegra`, selo de classificação com ícone + texto)
- [X] T117 [US7] Criar `src/app/(app)/ministerios/[id]/louvor/regras/page.tsx` (via `listarRegras`; só leitura; só para gestor) e acrescentar o atalho **Regras** ao painel
- [X] T118 [US7] Rodar `npm run test:e2e -- louvor-regras` até ficar verde

**Ponto de verificação**: a transparência sobre o que o gerador faz está disponível e a edição futura (funcionalidade 6) não exige refazer nada.

---

## Fase 10: História 8 - Acesso restrito a líderes e administradores (Prioridade: P1)

**Objetivo**: provar, por tela e por acesso direto, que nada desta funcionalidade vaza para quem não é gestor.

**Teste Independente**: quatro perfis (administrador, líder do Louvor, líder de outro ministério, participante comum) tentam cada ação.

- [X] T119 [P] [US8] Escrever `supabase/tests/065_visibilidade_louvor.test.sql` (pgTAP): para **cada** função desta funcionalidade (cadastros, regras, leitura, geração, restrições, exceções), participante comum, líder de outro ministério, visitante autenticado sem ministério e anônimo recebem `sem_permissao` ou `null`/`[]`, e o administrador acessa tudo; `listar_participantes` e as demais leituras da 002/003/004 **não** trazem sexo, grupo, dependência ou exceção; escala em **rascunho** gerada não aparece para participante comum e a **publicada** continua visível como na 003
- [X] T120 [P] [US8] Escrever `tests/e2e/louvor-acesso.spec.ts` (Playwright): líder de outro ministério e participante comum recebem "não encontrado" em **todas** as rotas `/ministerios/[id]/louvor*` (inclusive `cadastros`, `gerar`, `limitacoes`, `relatorio`, `conferencia`, `regras`) por link direto, e o atalho "Louvor" nem aparece; participante comum vê só escalas publicadas; administrador acessa todas (cenário 15 do [quickstart.md](quickstart.md))
- [X] T121 [P] [US8] Ampliar `tests/unit/permissoes.test.ts` com casos que provem que `/ministerios/[id]/louvor*` **não** cria regra de rota nova (a barreira por ministério é do banco, que devolve "não encontrado", como na 004); ajustar `src/lib/auth/permissoes.ts` apenas se o teste exigir
- [X] T122 [US8] Rodar `npx supabase test db` e `npm run test:e2e -- louvor-acesso` até ficarem verdes; corrigir qualquer vazamento encontrado **na função ou política**, nunca só na interface

**Ponto de verificação**: CS-008 verificado por testes de acesso direto.

---

## Fase 11: Acabamento e transversais

- [X] T123 [P] Ampliar `tests/e2e/acessibilidade.spec.ts` (axe) com as telas novas em 360 px: painel, cadastros, gerar (todos os passos), resultado, limitações, relatório, conferência, regras; corrigir violações AA; conferir que nenhuma tela alarga a página com fontes mais largas (achado da 004)
- [X] T124 [P] Escrever `docs/decisions/0009-motor-de-geracao-fora-do-banco.md` (motor TypeScript puro, regras de segurança continuam no banco, tabela de regras com tipos conhecidos e `elegibilidade` como 7º tipo, relatório e conferência calculados, exceções do líder), com contexto, decisão, alternativas e consequências
- [X] T125 [P] Escrever `docs/decisions/0010-dados-reais-so-locais.md` (repositório público, pasta `dados-locais/` ignorada e testada, execução em memória e carga só em Supabase local, escolha do executor de scripts de T069, regra "nenhum dado real em git, PR ou log")
- [X] T126 [P] Atualizar o `README.md` (o que a 005 entrega; como rodar `louvor:local` e `louvor:carregar-local`; aviso de que `dados-locais/` nunca é versionado; seed fictício e testes novos), marcar o status da especificação e atualizar em [data-model.md](data-model.md) a lista de migrações para a numeração real deste arquivo
- [X] T127 Conferir o workflow `.github/workflows/migracoes.yml` com as 8 migrações novas (ordem, nenhuma migração antiga editada) e registrar no PR
- [X] T128 **Varredura de dados reais** antes de qualquer commit final: `git status` e `git diff origin/develop` **não** podem listar nada em `dados-locais/`; procurar no diff por nomes reais (o mantenedor confere a lista), e-mails reais e capturas de tela com nomes; confirmar que o CI usa só o exemplo fictício
- [ ] T129 Executar todos os cenários do [quickstart.md](quickstart.md) manualmente em um celular (Chrome Android e Safari iOS), incluindo o painel, a geração em passos e o relatório a 360 px, cronometrando a criação de um mês completo (CS-001: < 5 min) e a geração de 5 datas (CS-006: resultado em até 10 s), e registrar o resultado na descrição do PR **sem dados reais**
- [X] T130 Rodar o conjunto completo: `npm run lint`, `npm run typecheck`, `npm test`, `npm run test:integracao`, `npx supabase test db`, `npm run test:e2e`; tudo verde
- [ ] T131 Abrir o PR para `develop` com contexto, mudança e motivação (constitution VII), conceitos de teste explicados (cenário, propriedade, determinismo, desempenho, `.gitignore`), checklist de acessibilidade/mobile e a declaração de que **nenhum dado real** foi versionado

---

## Dependências e ordem de execução

- **Fase 1** (T001 primeiro, antes de tudo) → **Fase 2** (bloqueia tudo) → histórias → **Fase 11**.
- **US1** (cadastros e painel) vem primeiro para o líder poder alimentar as regras pela interface; o **motor** (US2 e US3) só depende da Fase 2 e dos tipos, e o seed fictício (T017) permite testar tudo sem a interface da US1.
- **US2** depende da Fase 2; **US3** depende da US2 (amplia `gerar.ts`, `verificar.ts` e `textos.ts`). **US4** depende da US2 (amplia `gerar.ts`, `pedido.ts`, `FormularioGeracao.tsx`).
- **US5** (limitações e relatório) depende da US2 (limitações, `ler_ultima_geracao`) e usa `verificar` da US3 para as observações de flexibilização. **US6** depende da US2 e da US3 (`verificar`) e da US5 (`explicarAusencia` no relatório).
- **US7** (regras) só depende da Fase 2 (regras e `descreverRegra`). **US8** depende de todas as funções existirem (rodar por último entre as histórias).
- **T075 e T114 pedem dados ao mantenedor**: nada real é solicitado antes de T075; T076 e T077 esperam o arquivo, mas as histórias seguintes não precisam esperar.
- Dentro de cada história: testes escritos e vistos **falhando** → migração → motor/ações → componentes → páginas → verificação.
- Migrações são aplicadas em ordem numérica, a mesma ordem das histórias; cada história cria **migrações novas** e nunca edita as anteriores.

## Oportunidades de paralelismo

- Fase 2: T006, T008, T010, T011 a T016 e T018 em paralelo (arquivos distintos); as migrações T005, T007, T009 em sequência.
- Em cada história, todos os testes marcados [P] podem ser escritos juntos; componentes [P] em paralelo depois da migração e das ações.
- **US2 (motor)** e **US1 (cadastros e interface)** podem andar em paralelo (arquivos distintos: `src/lib/louvor/{verificar,gerar,pedido,textos}.ts` × `louvor/cadastros`, `Editor*.tsx`), com a migração 004 antes da 005 e a 006.
- **US7** pode ser feita a qualquer momento depois da Fase 2.
- A decisão do executor de scripts (T069) e os scripts auxiliares (T070, T071) podem ser feitos em paralelo com a US4.

## Estratégia de implementação

1. **MVP**: Fases 1 e 2 + US1 + US2 + US3 (cadastros, geração sem violar regras obrigatórias e equilibrada, validada localmente com a situação real). Já substitui o processo de formulário + IA para montar o rascunho.
2. **Incremento 2**: US5 (limitações e relatório: explica o que ficou de fora) e US4 (ministros e restrições do mês).
3. **Incremento 3**: US6 (edição e conferência), US7 (regras) e US8 (provas de acesso), depois o acabamento.
4. Parar em cada ponto de verificação, rodar toda a bateria de testes e só então seguir. Em T075 e T114, avisar o mantenedor antes de prosseguir com a validação local.

## Notas de implementação

- **Next.js 16**: `params` e `searchParams` são `Promise`s (usar `await`); o React 19 limpa o formulário depois de uma Server Action, então os formulários que precisam manter o que o líder digitou remontam com `key` e recebem `valores` devolvidos pela ação; `redirect` fica fora de `try/catch`.
- **Executor de scripts (T069)**: `tsx` como devDependency, justificado na [ADR 0010](../../docs/decisions/0010-dados-reais-so-locais.md). Os scripts reaproveitam o motor e os tipos do app sem etapa de build.
- **Motor**: busca por data com custo lexicográfico ordenado pelos dados das regras, poda por custo parcial, linha de base gulosa, reparo de dependências e refinamento por coordenada. O corte é por contagem de nós (60 000 na primeira passada, 20 000 no refinamento, até 6 rodadas), nunca por tempo, para manter o determinismo. Um mês completo leva cerca de 0,6 s.
- **Vocal 3 (decisão I1, opção A)**: a pessoa de Vocal 3 só fica barrada de Ministro, Vocal 1, Vocal 2 e da composição vocal; pode assumir Áudio, no máximo uma vez por mês.
- **Retrato do mês (G1)**: traz todas as consultas do ministério com datas no mês, com as respostas.
- **Avisos de edição**: `avisos_da_vaga` envolve `avisos_para_vaga` para que o aviso de limite apareça junto com os avisos do servidor sem alterar a função da 004; as vagas do retrato expõem o `id` para a edição manual trocar a pessoa.
- **Restrições do mês**: gravadas só ao gerar (em "conferir" ficam em memória) e preenchidas de novo apenas para o mesmo mês.
- **Acessibilidade em 360 px (T123)**: o teste do axe revelou dois defeitos reais, corrigidos: `fieldset` com `select` largo estourava a página (`min-w-0` e `w-full`) e `<ul role="alert|status">` perdia o papel de lista (agora `div` com a lista dentro; o teste que usava `ul[role="alert"]` passou a usar `div[role="alert"]`).
- **Dados reais (T076, T077)**: a primeira rodada com o mês real (31 integrantes, 5 datas) levou a quatro ajustes, cada um com teste fictício equivalente: (1) a conferência não pode dizer "sem pendências" quando a composição vocal está incompleta (`composicoesIncompletas` em `verificar`); (2) a segunda vaga de Áudio não entra na soma do equilíbrio, senão nunca era preenchida por quem já tinha participação; (3) troca de ministros entre datas (só nomes sem data, só para quem pode ministrar na data nova) com novo refinamento, para evitar participações acima do limite quando a exceção de acúmulo resolve; (4) texto de justificativa de família separada por equilíbrio. T114 (segunda rodada, com relatório e conferência) segue com o mantenedor.
- **Varredura (T128)**: nenhum nome real nos arquivos nem no histórico; `dados-locais/` ignorada e sem entradas em `git status`.

## Phase 12: Convergence

- [X] T132 Acrescentar ao `.github/workflows/ci.yml` um passo `npm run test:integracao` (depois dos testes de banco, com o Supabase local já no ar), para que o teste que garante `regras-padrao.ts` igual ao banco e o de geração concorrente protejam o merge; hoje só rodam à mão, e as integrações da 003 e da 004 ficam cobertas junto per RF-008 e RF-009 (partial)
- [X] T133 Atualizar a linha **Status** de `specs/005-geracao-escalas-louvor/spec.md` de "Rascunho" para o estado real (implementada e validada por testes automatizados e com dados locais em 2026-11-30; validação manual em celular e PR pendentes), no mesmo formato das specs 003 e 004, per T126 (partial)
