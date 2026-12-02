---

description: "Lista de tarefas da funcionalidade Regras Editáveis do Ministério de Louvor"
---

# Tarefas: Regras Editáveis do Ministério de Louvor

**Entrada**: documentos de design em `specs/006-regras-editaveis-louvor/`

**Pré-requisitos**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/](contracts/), [quickstart.md](quickstart.md)

**Testes**: INCLUÍDOS e obrigatórios. Escalas e permissões são áreas críticas da constitution (princípio IV): os testes são escritos **antes ou junto** da implementação, e cada um deve ser visto falhando (vermelho) antes de a regra ser implementada (verde).

**Organização**: tarefas agrupadas por história de usuário para permitir implementar e testar cada uma de forma independente. As histórias são as de [spec.md](spec.md): **US1** editar (P1), **US2** regra nova (P2), **US3** testar (P1), **US4** publicar e histórico (P1), **US5** exportar (P2), **US6** importar (P2), **US7** acesso restrito (P1).

## Formato: `[ID] [P?] [História] Descrição`

- **[P]**: pode rodar em paralelo (arquivos diferentes, sem dependência de tarefa incompleta)
- **[USn]**: história de usuário a que a tarefa pertence
- Todo texto de código, comentários e commits em pt-BR (constitution VII); comentários explicam o porquê
- **Antes de escrever qualquer página ou ação**, consultar o guia do Next.js 16 em `node_modules/next/dist/docs/` (regra do `AGENTS.md`): `params` e `searchParams` são `Promise`.

## ⚠️ Regra permanente: nenhum nome real em lugar nenhum

O repositório é **público** (ADR 0004 e 0010). Esta funcionalidade **não precisa de dados reais** (as regras não têm pessoas). Em **todas** as tarefas, testes, seeds, exemplos, prompts, comentários, commits e PRs: usar somente pessoas fictícias ("Pessoa 01", "Família Exemplo"). Nenhuma tarefa pede dados reais ao mantenedor.

## Convenções de caminho

Projeto único Next.js na raiz: `src/`, `supabase/`, `tests/`, `docs/` (ver [plan.md](plan.md)). O motor fica em `src/lib/louvor/` e é **puro** (sem banco, rede, relógio nem sorteio; ver [contracts/motor-regras.md](contracts/motor-regras.md)). Telas em `src/app/(app)/ministerios/[id]/louvor/regras/` (abreviado abaixo como `regras/`).

**Migrações** (nome `<data e hora>_<nome>.sql`; **nunca editar** uma já aplicada: funções são substituídas por `create or replace` ou `drop` + `create` em migração nova). Em ordem; cada tarefa indica a sua:

| Arquivo | Conteúdo | Tarefa |
|---------|----------|--------|
| `20261201120001_regras_versoes_tabelas.sql` | `versoes_regras`, colunas novas, **versão 1** das regras existentes, RLS, gatilho de imutabilidade, `geracoes_escala.versao_regras_id`, `excecoes_do_lider` relaxada | T028 |
| `20261201120002_regras_leitura_vigente.sql` | funções que leem **só a vigente**: `semear_regras_louvor`, `listar_regras`, `ministerio_tem_geracao`, `exigir_ministerio_com_regras`, `ler_dados_louvor`, internas `versao_vigente_id` e `copiar_regras_para_versao` | T029 |
| `20261201120003_regras_edicao.sql` | `ler_conjunto_regras`, `criar_edicao`, `descartar_edicao`, `salvar_regra_edicao`, `criar_regra_edicao`, `substituir_edicao` | T038 |
| `20261201120004_regras_publicacao.sql` | `publicar_edicao`, `ler_historico_regras`, `ler_versao_regras`, `restaurar_versao` | T064 |
| `20261201120005_geracao_com_versao.sql` | `salvar_geracao` (assinatura nova), `ler_ultima_geracao`, `registrar_excecao_lider` | T065 |
| `20261201120006_regras_codigos.sql` | `ler_codigos_regras` (códigos já usados em qualquer versão, para a importação recusar código reaproveitado) | T091 |

**Testes pgTAP** continuam a numeração da 005 (`066` em diante). Todo teste que depende de data redefine `agora_sp()` dentro da própria transação, revertida no `rollback` (como na 003). **Testes do motor** (Vitest) ficam em `tests/unit/louvor/` e usam **só** a fábrica `tests/unit/louvor/fabrica.ts` (dados fictícios). Testes de tela ficam em `tests/e2e/` e usam os ajudantes de `tests/e2e/ajuda/louvor.ts`.

---

## Fase 1: Preparação

**Objetivo**: conferir o ponto de partida e **gravar a fotografia do motor da 005** antes de qualquer mudança nele.

- [X] T001 Conferir que a branch `006-regras-editaveis-louvor` parte de `origin/develop` com a 005 (`git log --oneline -3`; `git diff origin/develop HEAD -- src supabase tests` vazio) e que `npm run lint`, `npm run typecheck`, `npm test`, `npx supabase test db` e `npm run test:integracao` passam **antes** de qualquer mudança (linha de base verde)
- [X] T002 [P] Ler no guia do Next.js 16 (`node_modules/next/dist/docs/01-app/`) as páginas de rotas dinâmicas, Server Actions e formulários (`useActionState`), `revalidatePath` e `redirect`, e anotar em "Notas de implementação" ao final deste arquivo qualquer diferença em relação ao padrão já usado na 005
- [X] T003 [P] Ler, para repetir o estilo: `supabase/migrations/20261125120001`–`20261125120008` (em especial `…003_louvor_regras_padrao.sql`, `…005_louvor_leitura_mes.sql`, `…006_louvor_salvar_geracao.sql`, `…008_louvor_excecoes_lider.sql`), os testes `supabase/tests/056_rls_louvor.test.sql`, `057_regras_padrao.test.sql`, `061_salvar_geracao.test.sql`, `064_excecoes_lider.test.sql`, `src/app/(app)/ministerios/[id]/louvor/acoes.ts`, `…/louvor/regras/page.tsx`, `src/components/TextoRegra.tsx`, `src/components/FormularioGeracao.tsx`, `src/components/ResultadoGeracao.tsx`, `src/components/SeletorDatas.tsx`, `src/lib/louvor/{regras,dados,validacao,estado}.ts`, `src/lib/auth/mensagens-erro.ts` e `tests/e2e/ajuda/louvor.ts`
- [X] T004 Gravar a **fotografia da 005** (conceito novo, ver "Como os testes funcionam" no plano): criar `tests/unit/louvor/equivalencia.test.ts` que, para as 300 sementes de `cenarioAleatorio(criarSorteio(n))` (`tests/unit/louvor/fabrica.ts`) e para um conjunto de **cenários nomeados escritos dentro do próprio `equivalencia.test.ts`** com `criarCenario` (os cenários dos outros arquivos de teste são locais a eles e **não** são importados): ao menos um por regra padrão (elegibilidade, composição vocal, Vocal 3, uma função por culto, dependência, limite mensal, equilíbrio, Áudio, instrumento antes do Áudio, dependente no Áudio, afinidade familiar) e um por conflito entre regras, calcula `gerar(...)`, `verificar(...)`, `montarConferencia(...)`, o relatório (`src/lib/louvor/relatorio.ts`) e o texto de `descreverRegra` das 12 regras de `REGRAS_PADRAO_LOUVOR`, serializa em JSON **canônico** (chaves ordenadas) e compara com `tests/unit/louvor/referencia-005/hashes.json` (um hash SHA-256 por semente/cenário), `tests/unit/louvor/referencia-005/amostras.json` (a **saída completa**, em JSON canônico, de 5 sementes e de todos os cenários nomeados, só para diagnóstico: quando um hash divergir, o teste imprime o primeiro ponto em que a saída atual difere da amostra, se existir, e a semente) e `tests/unit/louvor/referencia-005/textos-regras.json` (textos completos das regras padrão). Com a variável `GRAVAR_REFERENCIA_005=1` o teste **grava** os arquivos em vez de comparar. Rodar **uma vez com o motor ainda intacto** (`GRAVAR_REFERENCIA_005=1 npm test -- equivalencia`), conferir que depois o teste passa sem a variável e **commitar os arquivos de referência** (só dados fictícios). Esta tarefa vem **antes** de T008 a T015 (qualquer mudança no motor) e de T022

---

## Fase 2: Fundacional (bloqueia as histórias)

**Objetivo**: o motor passa a obedecer a classificação e a aceitar vários limites por função (Decisões 3 e 4), existe o catálogo único de tipos, o validador, o comparador de conjuntos, e o banco tem versões com a **versão 1**.

### Bloco A: motor (testes primeiro, vistos falhando)

- [X] T005 [P] Escrever `tests/unit/louvor/limites-por-funcao.test.ts` (vermelho): com `criarCenario` + regras montadas à mão, conferir (a) dois limites por função (Vocal 3 e outra função, por exemplo Áudio com máximo 1) valem ao mesmo tempo; (b) `vaga_opcional: false` faz a vaga vazia entrar nas limitações e `true` não; (c) `nao_ocupa_vagas` impede a pessoa dessa função nessas vagas; (d) a violação na conferência traz o **código da regra** (não mais `vocal3_complementar` fixo); (e) limite por função em **preferência**: só ultrapassa se `pode_ultrapassar_para` permitir, e a ultrapassagem vira flexibilização `acima_do_limite` com o nome da função, não violação; (f) duas regras ativas para a **mesma função** recusadas com `ErroRegra`; (g) os parâmetros novos ausentes assumem os padrões (`vaga_opcional: true`, `pode_ultrapassar_para: []`)
- [X] T006 [P] Escrever `tests/unit/louvor/classificacao-limites.test.ts` (vermelho): limite mensal **obrigatório** vira teto rígido (candidato que passaria é descartado, a vaga fica em aberto, a limitação é registrada, a conferência acusa violação com o código da regra e **não** há `acima_do_limite`); limite mensal em **preferência** continua exatamente como na 005; pessoa com restrição do mês de limite segue a restrição mesmo com a regra rígida; limite por função obrigatório continua rígido
- [X] T007 [P] Escrever `tests/unit/louvor/propriedade-regras.test.ts` (vermelho): como `propriedade.test.ts`, mas sobre 300 cenários de semente fixa **com conjuntos de regras variados** (limite mensal rígido; dois limites por função; limite por função em preferência; composição 1+2 em vez de 2+1; máximo de 2 vagas por culto): nenhuma violação obrigatória **nova** e resultado idêntico em duas execuções. Acrescentar a `tests/unit/louvor/desempenho.test.ts` os casos "5 datas e 40 pessoas com limite rígido" e "com dois limites por função", ambos < 2 s
- [X] T008 Ajustar `src/lib/louvor/tipos.ts`: `CodigoViolacao` passa a aceitar também o código de uma regra de limite (ex.: `string` para os limites, mantendo os literais das demais), `Regra` ganha `observacao?: string | null`, e documentar no comentário que `classificacao` agora é lida pelo motor nos limites
- [X] T009 Ajustar `src/lib/louvor/regras.ts` ([motor-regras.md §3.1](contracts/motor-regras.md#31-parâmetros-lidos-regrasts-interpretarregras)): esquema do limite por função ganha `vaga_opcional` (padrão `true`) e `pode_ultrapassar_para` (padrão `[]`); `interpretarRegras` devolve `limitesPorFuncao: LimiteDaFuncao[]` (ordem por `ordem` e `codigo`) no lugar de `vocal3`, e `limiteMensal` com `codigo` e `rigido`; recusar duas regras ativas para a mesma função com `ErroRegra`; manter `descreverRegra` por ora (a delegação ao catálogo é a T022)
- [X] T010 Ajustar `src/lib/louvor/contexto.ts`: `ehVocal3` vira `limiteDaFuncaoDaPessoa(pessoaId)` (quais limites por função se aplicam à pessoa pelas aptidões) e `limitePreferido` passa a distinguir o limite rígido da regra do limite vindo da restrição do mês
- [X] T011 Ajustar `src/lib/louvor/gerar.ts` (`prepararVagas`, `podeUltrapassarNaVaga`, `candidatosDaVaga`, causas da vaga em aberto): usar `limitesPorFuncao`; `vagaOpcional` define a vaga opcional; limite mensal `rigido` nunca é ultrapassado; limite por função em preferência segue `podeUltrapassarPara` e entra no mesmo termo de custo `limite_e_equilibrio`; empates e ordem das buscas **inalterados** (determinismo)
- [X] T012 Ajustar `src/lib/louvor/verificar.ts` (`conferirContagens`, composição, flexibilizações): violações com o código da regra; limite mensal rígido vira violação; limite por função em preferência vira flexibilização `acima_do_limite` com `dados.funcao`
- [X] T013 [P] Ajustar `src/lib/louvor/relatorio.ts` (a observação "Vocal 3: escalada …" usa o **nome da função da regra**; texto idêntico para o padrão) e `src/lib/louvor/textos.ts` (textos de violação e flexibilização com o nome da função e o código da regra, sem "Vocal 3" fixo)
- [X] T014 Ajustar `src/lib/louvor/conferencia.ts` (`REGRAS_ACEITAVEIS`) e `src/lib/louvor/avisos-edicao.ts` (`REGRAS_COM_AVISO`): o conjunto de códigos que o líder pode aceitar e que geram aviso na edição passa a ser **calculado** das regras ativas (limites por função obrigatórios, limite mensal rígido e "uma função por culto"), não uma lista fixa; ajustar o tipo `AvisoLimiteRegra.regra` para `string`
- [X] T015 Atualizar os testes existentes que citam `vocal3` ou os códigos fixos (`tests/unit/louvor/regras.test.ts`, `verificar-obrigatorias.test.ts`, `conferencia.test.ts`, `avisos-edicao.test.ts`, `relatorio.test.ts`, `textos.test.ts`, `src/components/*` que usam `AvisoLimiteRegra`) para a nova forma, **sem mudar o que eles afirmam sobre o comportamento**
- [X] T016 Rodar `npm test`: os testes de T005, T006 e T007 ficam **verdes** e `equivalencia.test.ts` (T004) passa **sem regravar a referência**. Se a equivalência falhar, o ajuste do motor está errado: corrigir o motor, nunca a referência. Rodar também `npm run typecheck` e `npm run lint`

### Bloco B: catálogo, conjunto e diferenças (módulos puros)

- [X] T017 [P] Escrever `tests/unit/louvor/nomes-em-texto.test.ts` (vermelho) para `src/lib/louvor/nomes-em-texto.ts`: `citaNomeDePessoa(texto, nomes, vocabularioPermitido)` normaliza (sem acento, caixa baixa), procura **palavra inteira com 4 ou mais letras** igual a uma palavra de nome de participante, ignora nomes de função e vocabulário das regras, e não acusa palavras comuns do texto das regras; usar só nomes fictícios
- [X] T018 [P] Escrever `tests/unit/louvor/catalogo-regras.test.ts` (vermelho): para cada chave de `CATALOGO`, `campos`, `esquema` e `descrever` falam dos mesmos parâmetros; classificações permitidas conforme a matriz da [Decisão 3](research.md#decisao-3); só `limite_participacoes/funcao` tem `admiteVarias`; `descreverRegra` das 12 regras padrão é **idêntico** a `referencia-005/textos-regras.json` (T004); `afrouxa(antes, depois)` (recebe `RegraDoConjunto`, com `ativa`) devolve explicação nos casos de [motor-regras.md §1](contracts/motor-regras.md#1-catálogo-de-tipos-tipos-regrats), inclusive **desativar uma obrigatória**, e `null` quando só endurece; campos com `visivelQuando` (ex.: `pode_ultrapassar_para`) ficam ocultos nas classificações fora da lista, são ignorados e normalizados ao padrão, e não aparecem no texto de `descrever`
- [X] T019 [P] Escrever `tests/unit/louvor/conjunto-regras.test.ts` (vermelho) para `validarConjunto`: **um teste por linha** da tabela de verificações de [data-model.md](data-model.md#regras-de-validação-do-conteúdo-feitas-no-app-a-partir-do-catálogo), conferindo mensagem em português, regra e campo (limite negativo; função inexistente ou inativa; vaga fora do modelo; composição que não soma as vagas; Áudio com mínimo > desejado; ordem de conflito repetida ou sem "obrigatorias" primeiro; essencial desativada ou ausente; duas regras da mesma chave; dois limites para a mesma função; código inválido ou repetido; observação com nome de participante; mais de 60 regras; classificação não permitida) e conjunto válido devolvendo lista vazia
- [X] T020 [P] Escrever `tests/unit/louvor/diferencas.test.ts` (vermelho) para `compararConjuntos`: criada, alterada (parâmetro, classificação, ordem, observação), ativada, desativada, inalterada, regra ausente no novo vira `desativada`, texto legível por campo ("limite preferido de participações por pessoa no mês: de 2 para 3"), consequência preenchida quando uma obrigatória é desativada ou afrouxada, e nenhum JSON cru nas mensagens
- [X] T021 Criar `src/lib/louvor/nomes-em-texto.ts` (faz T017 passar)
- [X] T022 Criar `src/lib/louvor/tipos-regra.ts` conforme [motor-regras.md §1](contracts/motor-regras.md#1-catálogo-de-tipos-tipos-regrats): `CampoDeRegra`, `DescritorDeRegra`, `CATALOGO` (12 chaves), `descritorDe(regra)`, `chaveDaRegra(regra)`; incluir limites numéricos (0 a 10 para limites, etc.), classificações permitidas, `essencial` com motivo em português (elegibilidade, composição vocal, uma função por culto, dependência, ordem de conflito), `prefixoDeCodigo`, `exemplo`, `visivelQuando` nos campos condicionais e `afrouxa(antes: RegraDoConjunto, depois: RegraDoConjunto)`; mover para cá os esquemas Zod e os textos hoje em `regras.ts`, que passa a importá-los, e fazer `descreverRegra` delegar ao catálogo. **Só começar depois da T016** (T009 a T011 editam o mesmo `regras.ts`; evitar conflito). Faz T018 passar
- [X] T023 Criar `src/lib/louvor/conjunto-regras.ts`: `RegraDoConjunto` (código, tipo, classificação, parâmetros, ordem, ativa, essencial, observação, revisão), `ErroDeRegra` e `validarConjunto(regras, contexto)` conforme [motor-regras.md §2](contracts/motor-regras.md#2-validação-de-um-conjunto-conjunto-regrasts), usando o catálogo e `nomes-em-texto.ts`. Faz T019 passar
- [X] T024 Criar `src/lib/louvor/diferencas.ts`: `compararConjuntos` conforme [motor-regras.md §5](contracts/motor-regras.md#5-diferenças-entre-conjuntos-diferencasts), formatando cada valor pelo campo do catálogo. Faz T020 passar
- [X] T025 Atualizar `src/lib/louvor/regras-padrao.ts` para incluir `observacao: null` e documentar que a constante é a **versão 1** do banco (mantida igual à migração T028 e conferida por T031); `npm test` verde de novo

### Bloco C: banco (versões e versão 1)

- [X] T026 [P] Escrever `supabase/tests/067_migracao_versao_1.test.sql` (vermelho): cada Louvor existente tem **uma** versão publicada de número 1 com as 12 regras; `essencial` marcado nas 5 regras certas e `check (not essencial or ativa)` impede desativá-las; unicidade do código **por versão**; gatilho recusa inserir, alterar ou apagar regra de versão publicada (`versao_publicada`); índice parcial impede duas versões em edição; `numero` e `publicada_em` andam juntos; `geracoes_escala.versao_regras_id` preenchida com a versão 1; `semear_regras_louvor` cria a versão 1 completa **sem violar o gatilho de imutabilidade** (regras inseridas enquanto a versão está sem número) e é idempotente; **excluir a conta** (`perfis`) de quem criou ou publicou uma versão mantém a versão e zera `criada_por`/`publicada_por` (LGPD, constituição V); gatilho de `ministerios` continua semeando ao criar, renomear ou reativar o "Louvor"; `excecoes_do_lider` aceita código de regra no formato novo; RLS ligada e sem política em `versoes_regras`; nenhum dado de pessoa nas regras
- [X] T027 [P] Ajustar `supabase/tests/057_regras_padrao.test.sql` à nova estrutura (contar as regras **da versão 1** do ministério, `listar_regras` e `ministerio_tem_geracao` lendo a vigente) sem enfraquecer nenhuma afirmação
- [X] T028 Criar `supabase/migrations/20261201120001_regras_versoes_tabelas.sql` ([data-model.md](data-model.md)): tabela `versoes_regras` (campos, `unique (ministerio_id, numero)`, índice parcial `where numero is null`, `unique (id, ministerio_id)`, checks), RLS ligada **sem política** e `revoke all`; em `regras_ministerio`: `versao_id` (preenchido por backfill: criar a versão **em edição**, ligar as regras, só então dar o número 1, `publicada_em = now()`, nota "Regras iniciais", `publicada_por` nulo, para o gatilho de imutabilidade não bloquear), FK composta `(versao_id, ministerio_id)`, troca de `unique (ministerio_id, codigo)` por `unique (versao_id, codigo)`, `observacao`, `essencial` (marcado nos códigos `elegibilidade`, `composicao_vocal`, `uma_funcao_por_culto`, `dependencia_pessoas`, `ordem_de_conflito`), `revisao`, `check` de formato do código e `check (not essencial or ativa)`; gatilho `regras_versao_publicada_imutavel`, criado **depois** do backfill; `geracoes_escala.versao_regras_id` com backfill para a versão 1; `excecoes_do_lider`: trocar o `check` da coluna `regra` pelo de formato. Idempotente, sem dado de pessoa
- [X] T029 Criar `supabase/migrations/20261201120002_regras_leitura_vigente.sql`: `versao_vigente_id(p_ministerio)`, `copiar_regras_para_versao(p_origem, p_destino)`, e **substituir** `semear_regras_louvor` (cria a versão 1 completa quando o ministério não tem versão nenhuma; idempotente; **mesma ordem da T028**: cria a versão sem número, insere as regras, e só então dá o número 1 e a data, senão o gatilho de imutabilidade bloqueia a inserção), `listar_regras`, `ministerio_tem_geracao`, `exigir_ministerio_com_regras` e `ler_dados_louvor` (partindo da definição de `20261125120005_louvor_leitura_mes.sql`: regras **da vigente** e campo novo `versao_regras: {id, numero, publicada_em}`). `revoke`/`grant` como nas originais. Rodar `npx supabase db reset` e fazer T026 e T027 passarem
- [X] T030 Atualizar `supabase/seed.sql` somente se o `db reset` mostrar que o Louvor fictício não recebe a versão 1 pelo gatilho; conferir `npx supabase test db` verde
- [X] T031 Ajustar `tests/integration/louvor-regras-padrao.test.ts` para conferir que `REGRAS_PADRAO_LOUVOR` é **igual à versão 1** do banco (inclusive `ordem`, `ativa` e `observacao`), e que `essencial` está nos 5 códigos esperados
- [X] T032 [P] Ajustar `src/lib/louvor/dados.ts`: `RetratoBruto.versao_regras`, `RetratoLouvor.versaoRegras` (`{ id, numero, publicadaEm }`) e `traduzirRetrato`; ajustar os testes que montam retratos (`tests/unit/louvor/` e `tests/unit/` que usem `traduzirRetrato`) para incluir `versao_regras`
- [X] T033 [P] Acrescentar a `src/lib/auth/mensagens-erro.ts` os códigos de [banco-rpc.md](contracts/banco-rpc.md#novos-códigos-de-erro) (`edicao_inexistente`, `regra_inexistente`, `regra_alterada`, `regra_invalida`, `regra_essencial`, `codigo_invalido`, `conjunto_cheio`, `versao_editada`, `versao_inexistente`, `versao_publicada`, `nota_invalida`, `regras_desatualizadas`) com as mensagens em pt-BR, e cobrir em `tests/unit/mensagens-erro.test.ts`

**Ponto de verificação da Fase 2**: `npm run lint`, `typecheck`, `npm test` (inclusive equivalência), `npx supabase test db` e `npm run test:integracao` verdes. O Louvor tem versão 1 vigente e o motor obedece a classificação. Nenhuma tela mudou ainda.

---

## Fase 3: US1: Líder edita as regras em uma versão em edição (P1) 🎯 MVP

**Objetivo**: criar a versão em edição, alterar parâmetros, classificação, ativação, prioridades e observação, com validação e confirmação de consequência, sem afetar a geração.

**Teste independente**: criar a edição, alterar cada tipo de dado de uma regra e conferir que a geração e a conferência seguem usando a versão vigente.

### Testes (escrever e ver falhando)

- [X] T034 [P] [US1] Escrever `supabase/tests/068_criar_descartar_edicao.test.sql`: `criar_edicao` copia a vigente (mesmas regras, `base_numero` = número da vigente); segunda chamada devolve a mesma sem criar outra; índice parcial impede duas; descartar apaga só a edição e suas regras; a vigente e o histórico não mudam; ministério sem regras recusa; ministério inativo recusa
- [X] T035 [P] [US1] Escrever `supabase/tests/069_salvar_regra_edicao.test.sql`: atualiza classificação, parâmetros, `ativa` e observação; `regra_alterada` quando a revisão da regra mudou; `regra_essencial` ao desativar essencial; `regra_inexistente`; `edicao_inexistente`; `regra_invalida` para formato geral; revisões da regra e da versão incrementam; versão publicada não muda (`versao_publicada`); `ler_conjunto_regras` devolve vigente e edição (com regras desativadas), `null` para quem não é gestor
- [X] T036 [P] [US1] Escrever `tests/unit/louvor/edicao-regra.test.ts` para `src/lib/louvor/edicao-regra.ts`: `prepararSalvamento(regraAtual: RegraDoConjunto, entrada, contexto)` devolve erros por campo (catálogo), ignora e normaliza campos ocultos (`visivelQuando`) ao trocar a classificação, recusa classificação não permitida, recusa desativar essencial, recusa observação com nome de participante, e devolve `consequencia` (texto de `afrouxa`) quando desativa ou afrouxa uma obrigatória e só marca como confirmada quando `confirmouAfrouxar` é verdadeiro; endurecer (ex.: limite menor) não pede confirmação
- [X] T037 [P] [US1] Escrever `tests/e2e/regras-editar.spec.ts` (celular emulado, líder do Louvor fictício): sem edição a tela explica e oferece "Começar a editar"; editar o limite mensal de duas para três e ver o texto novo na edição e o antigo na vigente; gerar escalas e abrir a conferência com a edição aberta continuam na versão vigente; desativar a elegibilidade bloqueado com o motivo; desativar a Vocal 3 (obrigatória) pede confirmação e só grava depois de "Entendi, alterar"; composição vocal sem opção de classificação e com a explicação; limite negativo mostra erro em português junto ao campo; observação com nome de participante recusada; reordenar a lista de prioridades mantém "regras obrigatórias" em primeiro; duas abas: a segunda recebe "Recarregue a página" ao salvar a mesma regra; descartar a edição com confirmação

### Implementação

- [X] T038 [US1] Criar `supabase/migrations/20261201120003_regras_edicao.sql`: `ler_conjunto_regras`, `criar_edicao`, `descartar_edicao`, `salvar_regra_edicao`, `criar_regra_edicao` (usada pela US2) e `substituir_edicao` (usada pela US4 e pela US6) ([banco-rpc.md](contracts/banco-rpc.md)), todas `security definer`, com trava do ministério (`for update`), `exigir_gestor_ministerio` (escrita) ou `null` (leitura), `ministerio_inativo` e `geracao_sem_regras`; `substituir_edicao` herda `essencial` **por código** da vigente e é atômica; `revoke` de `public`/`anon`, `grant` a `authenticated`. Fazer T034 e T035 passarem (`npx supabase db reset && npx supabase test db`)
- [X] T039 [US1] Criar `src/lib/louvor/edicao-regra.ts` (faz T036 passar): `prepararSalvamento`, usando `descritorDe`, `validarConjunto` (sobre o conjunto com a regra trocada) e `afrouxa`
- [X] T040 [US1] Acrescentar a `src/lib/louvor/dados.ts` o tipo `ConjuntoDeRegras` e as chamadas `lerConjuntoRegras`, `criarEdicao`, `descartarEdicao`, `salvarRegraEdicao` (devolvendo o erro cru para a ação traduzir) e `contextoDeValidacao(ministerioId)` (funções ativas do ministério e nomes dos participantes, via `listarDadosApoio`)
- [X] T041 [US1] Criar `src/app/(app)/ministerios/[id]/louvor/regras/acesso.ts` com `carregarRegras(id)` (`exigirAcesso`, `obterMinisterio`, `ministerioTemGeracao`, `lerConjuntoRegras`, `notFound()` para quem não pode) usado por **todas** as páginas e ações desta funcionalidade, e `regras/acoes.ts` (`"use server"`) com `comecarEdicao`, `descartarEdicao` e `salvarRegra` (valida com `prepararSalvamento`, pede confirmação de consequência, repassa `revisao` da regra, traduz erros com `traduzirErro`, `revalidatePath`; `redirect` fora de `try/catch`)
- [X] T042 [P] [US1] Criar `src/components/CampoRegra.tsx` (um campo do catálogo: número, sim/não, função, lista de vagas, opções, rótulo ligado ao campo, ajuda, erro anunciado) e `src/components/CampoOrdemDeTermos.tsx` (lista de prioridades com botões "Subir"/"Descer", "regras obrigatórias" fixa no topo, funciona sem arrastar)
- [X] T043 [P] [US1] Criar `src/components/FormularioRegra.tsx` (gera os campos do descritor, **escondendo os campos com `visivelQuando` fora da classificação escolhida**, classificação só quando o tipo permite as duas e texto fixo com o porquê quando não, ativar/desativar desabilitado nas essenciais com o motivo, observação com contador, resumo de erros no topo, `revisao` oculto, `Recarregar` em `regra_alterada`), `src/components/AvisoAfrouxar.tsx` (faixa de atenção com a consequência e botão "Entendi, alterar") e `src/components/ListaErrosRegras.tsx` (erros por regra e campo, `aria-live`)
- [X] T044 [P] [US1] Ajustar `src/components/TextoRegra.tsx` (selos "Essencial: <motivo>", "Ativa"/"Desativada", "Sempre obrigatória/preferência", observação, link "Editar" só quando há edição) e criar `src/components/SeloVersaoRegras.tsx` ("Regras: versão N, de <data>"; "Em edição, a partir da versão N") e `src/components/ConjuntoDeRegras.tsx` (cartões separados em obrigatórias e preferências)
- [X] T045 [US1] Ajustar `src/app/(app)/ministerios/[id]/louvor/regras/page.tsx`: faixa da vigente e da edição (selo "com erros"/"sem erros" via `validarConjunto`, "N regras alteradas" via `compararConjuntos`), regras da edição (ou da vigente), botões **Começar a editar**/**Continuar editando**/**Descartar edição** (com confirmação) e links para as demais telas (as que dependem da edição só com edição); manter o aviso sobre ministros e restrições do mês
- [X] T046 [US1] Criar `src/app/(app)/ministerios/[id]/louvor/regras/editar/[codigo]/page.tsx` (formulário da regra; "não encontrado" sem edição ou com código inexistente)
- [X] T047 [US1] **Reescrever `tests/e2e/louvor-regras.spec.ts`** (da 005, afirma "zero botões e links de editar" na tela de regras, o que deixa de valer com a T045): manter a leitura em português com os mesmos textos e a seção "Definidas a cada geração", trocar a afirmação de ausência de botões por "só com edição aberta aparecem links de editar" e manter intacto o teste do participante comum (404). Fazer T037 e este arquivo passarem; verificar a 360 px, sem rolagem horizontal da página e com foco visível; atualizar `README.md` somente na T099

**Ponto de verificação da US1**: o líder edita tudo o que a spec pede na edição, com erros e confirmações em português, e a geração/conferência seguem na vigente. Sem publicar ainda.

---

## Fase 4: US3: Líder testa as regras em edição antes de publicar (P1)

**Objetivo**: rodar a geração com as regras em edição ao lado da vigente, destacando diferenças, sem gravar nada.

**Teste independente**: alterar uma regra, testar sobre uma consulta com respostas variadas, conferir as diferenças e que nada mais mudou.

### Testes (escrever e ver falhando)

- [X] T048 [P] [US3] Escrever `tests/unit/louvor/teste-regras.test.ts` para `src/lib/louvor/teste-regras.ts`: com edição igual à vigente, `semDiferencas` verdadeiro; limite mensal rígido faz uma vaga passar a ficar em aberto; limite maior faz uma vaga passar a ser preenchida e muda a participação de pessoas; os dois lados partem **exatamente** dos mesmos dados (`dados.regras` é a única diferença); entrada **não é alterada**; datas de meses diferentes e datas fora da consulta recusadas pelo `validarPedido`; mesmo resultado em duas execuções
- [X] T049 [P] [US3] Escrever `tests/unit/louvor/comparar-resultados.test.ts` para `comparar-resultados.ts`: vagas que passaram a ser preenchidas, vagas que passaram a ficar em aberto, participações antes/depois só de quem mudou, limitações novas e resolvidas, ordem estável (data, vaga do modelo, nome alfabético)
- [X] T050 [P] [US3] Acrescentar a `tests/unit/louvor/desempenho.test.ts` o caso "testarRegras com 5 datas e 40 pessoas" (< 6 s no total, duas gerações incluídas)
- [X] T051 [P] [US3] Escrever `supabase/tests/075_teste_nao_grava.test.sql`: executar as leituras usadas pelo teste (`ler_dados_louvor`, `ler_conjunto_regras`) e conferir que as contagens de `escalas`, `vagas_escala`, `geracoes_escala`, `limitacoes_geracao`, `excecoes_do_lider`, `restricoes_mes` e `versoes_regras` não mudam
- [X] T052 [P] [US3] Escrever `tests/e2e/regras-testar.spec.ts`: sem edição a rota explica que é preciso começar uma edição; com edição com erros o botão fica desabilitado e os erros aparecem; testar altera o resultado (vagas e participações destacadas, vigente × edição rotulados); mês misto recusado; **contar as linhas** de escalas, limitações e gerações com o cliente administrador antes e depois: nada muda; a faixa "não criou escalas nem mudou nada" aparece

### Implementação

- [X] T053 [P] [US3] Criar `src/lib/louvor/comparar-resultados.ts` ([motor-regras.md §4](contracts/motor-regras.md#4-teste-de-regras-teste-regrasts)); faz T049 passar
- [X] T054 [US3] Criar `src/lib/louvor/teste-regras.ts` (`testarRegras`: `validarPedido` com evento "Teste" e horário fixos, `gerar` duas vezes trocando só `regras`, relatório de cada lado sobre escalas geradas + existentes, diferenças); faz T048 e T050 passarem
- [X] T055 [US3] Acrescentar a `regras/acoes.ts` a ação `testarRegras` (revalida acesso; lê **uma vez** o retrato com `lerDadosLouvor` e as regras da edição com `lerConjuntoRegras`; valida o conjunto e recusa com os erros se houver; roda `testarRegras`; devolve o resultado serializável; **não chama nenhuma função de escrita**)
- [X] T056 [P] [US3] Criar `src/components/FormularioTesteRegras.tsx` (consulta e datas do mesmo mês, reaproveitando `SeletorDatas.tsx`; indicador "Testando as regras…" acessível) e `src/components/ResultadoTesteRegras.tsx` (resumo, vagas e participações destacadas por ícone + texto, duas colunas no computador e empilhado no celular, limitações e relatório recolhíveis, faixa "não criou escalas nem mudou nada")
- [X] T057 [US3] Criar `src/app/(app)/ministerios/[id]/louvor/regras/testar/page.tsx` e fazer T051 e T052 passarem; verificar a 360 px

**Ponto de verificação da US3**: o teste mostra vigente × edição com diferenças e não grava nada.

---

## Fase 5: US4: Líder publica a versão e consulta o histórico (P1)

**Objetivo**: publicar (nova versão numerada, vigente), tratar base mudada, histórico com diferenças, restaurar, e a geração registrar a versão das regras.

**Teste independente**: publicar duas versões em sequência, conferir números, histórico e diferenças, restaurar a primeira, publicar de novo e gerar escalas conferindo qual versão foi usada.

### Testes (escrever e ver falhando)

- [X] T058 [P] [US4] Escrever `supabase/tests/071_publicar_edicao.test.sql`: número = último + 1; edição deixa de existir e a anterior continua guardada; `versao_editada` quando a revisão mudou depois de validada; `base_mudou` sem publicar quando a vigente mudou desde a base, e publica com `p_confirmar_base_mudada`; `nota_invalida`; `edicao_inexistente`; `publicada_por` e data gravados; **atomicidade** (erro forçado no meio: vigente e edição intactas); só gestor
- [X] T059 [P] [US4] Escrever `supabase/tests/072_historico_restaurar.test.sql`: `ler_historico_regras` em ordem decrescente com número, data, quem e nota; `ler_versao_regras` traz a versão e a **anterior** (nula na 1) e `versao_inexistente`; `restaurar_versao` cria edição igual à versão pedida com `base_numero` = vigente atual **sem mudar a vigente**; com edição existente devolve `confirmacao_necessaria` sem alterar e, confirmado, substitui; depois de restaurar e publicar o número é o seguinte, e versões antigas ficam intactas
- [X] T060 [P] [US4] Escrever `supabase/tests/073_geracao_com_versao.test.sql`: `salvar_geracao` (assinatura nova) grava `versao_regras_id`; `regras_desatualizadas` quando a vigente mudou entre a leitura e a gravação e nada é gravado; `ler_dados_louvor` e `ler_ultima_geracao` trazem a versão (número e data); a assinatura antiga não existe mais; continuam valendo todas as afirmações de `061_salvar_geracao.test.sql`, `062_geracao_substituicao.test.sql` e `065_visibilidade_louvor.test.sql` (linhas 72 e 126 chamam `salvar_geracao` com cinco argumentos): ajustá-los **apenas** para a nova assinatura, sem enfraquecer nenhuma afirmação
- [X] T061 [P] [US4] Escrever `supabase/tests/074_excecao_lider_regras.test.sql`: `registrar_excecao_lider` aceita o código de uma regra **obrigatória e ativa** de limite por função ou "uma função por culto" da vigente (inclusive de uma regra criada na US2) e recusa os demais com `regra_desconhecida`; ajustar `064_excecoes_lider.test.sql` à nova regra sem enfraquecê-lo
- [X] T062 [P] [US4] Escrever `tests/integration/regras-publicacao-concorrente.test.ts` (Supabase local, como `louvor-geracao-concorrente.test.ts`, **que também é ajustado aqui** para a nova assinatura de `salvar_geracao` na linha da chamada `rpc("salvar_geracao", …)`, passando `p_versao_regras` da vigente): duas publicações simultâneas: uma vence e a outra recebe `base_mudou`; numeração sem repetição; uma geração com a versão antiga durante uma publicação é recusada com `regras_desatualizadas` e nada é gravado
- [X] T063 [P] [US4] Escrever `tests/e2e/regras-publicar.spec.ts` e `tests/e2e/regras-historico.spec.ts`: publicar com e sem nota ("Versão N publicada"); versão com erros não publica e lista os erros; aviso de "sem alterações"; **duas abas**: aba A edita, aba B publica, aba A recebe "Outra pessoa publicou…" com as diferenças e só publica com "Publicar mesmo assim"; histórico em ordem, vigente marcada, versão 1 com "Versão inicial"; ver o que mudou em texto; restaurar sem e com edição (confirmação); depois de publicar, **Gerar** e **Conferência** mostram "Regras: versão N, de <data>" e a geração nova usa as regras novas; o resultado antigo continua indicando a versão com que foi gerado

### Implementação

- [X] T064 [US4] Criar `supabase/migrations/20261201120004_regras_publicacao.sql`: `publicar_edicao`, `ler_historico_regras`, `ler_versao_regras`, `restaurar_versao` ([banco-rpc.md](contracts/banco-rpc.md)), com trava do ministério e numeração `max + 1`; fazer T058 e T059 passarem
- [X] T065 [US4] Criar `supabase/migrations/20261201120005_geracao_com_versao.sql`: `drop` da assinatura antiga e `create` de `salvar_geracao` com `p_versao_regras uuid` (conferida sob a trava; grava `versao_regras_id`), `ler_ultima_geracao` com `versao_regras`, e `registrar_excecao_lider` conferindo o código contra as regras da vigente (partir das definições de `20261125120005`, `…006` e `…008`); fazer T060 e T061 passarem
- [X] T066 [US4] Acrescentar a `src/lib/louvor/dados.ts` `publicarEdicao`, `lerHistoricoRegras`, `lerVersaoRegras`, `restaurarVersao`, e ajustar `salvarGeracao` (passa `p_versao_regras` vindo do retrato) e o tipo `UltimaGeracao` (`versao_regras`); ajustar `src/app/(app)/ministerios/[id]/louvor/acoes.ts` para repassar a versão do retrato à gravação e traduzir `regras_desatualizadas`
- [X] T067 [US4] Ajustar as telas e componentes que precisam saber da regra aceitável ou da versão: `src/components/AvisosVaga.tsx` e `src/components/SeloExcecaoDoLider.tsx` e a ação de salvar vaga em `src/app/(app)/ministerios/[id]/escalas/[escalaId]/` (o `regra` do aviso passa a ser um código qualquer vindo das regras), e mostrar `SeloVersaoRegras` (a versão vem do retrato e atravessa `ResultadoParaTela`/`EstadoGeracao` em `src/lib/louvor/estado.ts`) em `src/components/ResultadoGeracao.tsx`, `src/app/(app)/ministerios/[id]/louvor/conferencia/page.tsx` e `…/limitacoes/page.tsx`; ajustar os testes e2e existentes (`louvor-gerar.spec.ts`, `louvor-conferencia.spec.ts`, `louvor-limitacoes-relatorio.spec.ts`) apenas no que a nova faixa exigir
- [X] T068 [US4] Acrescentar a `regras/acoes.ts` as ações `publicarEdicao` (revalida o conjunto, passa a `revisao` validada, trata `base_mudou` devolvendo as diferenças para a tela e só reenvia com `p_confirmar_base_mudada`) e `restaurarVersao` (com confirmação de substituição)
- [X] T069 [P] [US4] Criar `src/components/ListaDiferencas.tsx` (agrupa criadas, alteradas, ativadas/desativadas e inalteradas, com as mudanças em texto e a consequência; usada também na US6), `src/components/ListaVersoes.tsx` e `src/components/PublicarRegras.tsx` (erros, resumo, nota com contador, aviso de base mudada e "Publicar mesmo assim")
- [X] T070 [US4] Criar as páginas `regras/publicar/page.tsx`, `regras/historico/page.tsx` e `regras/historico/[numero]/page.tsx` (diferenças em relação à anterior e **Restaurar esta versão**; o app sugere a nota "Restaura a versão K"); ajustar `src/components/PainelLouvor.tsx` com o selo "Em edição" quando houver versão em edição
- [X] T071 [US4] Fazer T062 e T063 passarem; rodar `npx supabase test db` e `npm run test:integracao`; verificar a 360 px
- [X] T072 [US4] Escrever `docs/decisions/0011-regras-versionadas-e-motor.md` (contexto, decisão e consequências: versões como dados, catálogo único e validação no app com o risco aceito, classificação só nos limites, limite por função em lista, geração com versão e a janela de implantação da assinatura nova de `salvar_geracao`)

**Ponto de verificação da US4**: o ciclo editar → testar → publicar → restaurar funciona e a geração registra a versão. **Aqui já existe o MVP** (Fases 1 a 5 + US7).

---

## Fase 6: US2: Líder cria uma regra nova a partir de um tipo conhecido (P2)

**Objetivo**: criar regra nova (hoje, só limite por função), com código gerado, e recusar tipos que não admitem várias.

**Teste independente**: criar uma regra de limite por função, tentar criar de tipos que já têm regra e de tipo desconhecido, e conferir os textos gerados e o efeito no teste de regras.

### Testes (escrever e ver falhando)

- [X] T073 [P] [US2] Escrever `supabase/tests/070_criar_regra_edicao.test.sql`: código `prefixo_N` com o menor N nunca usado em **nenhuma versão** do ministério (inclusive regra desativada e de versão antiga); `ordem` = maior + 1; `conjunto_cheio` com 60; `regra_invalida`; `edicao_inexistente`; versão publicada intocada; só gestor
- [X] T074 [P] [US2] Acrescentar a `tests/unit/louvor/edicao-regra.test.ts` os casos de `tiposParaNovaRegra(conjunto)` (só "limite por função" disponível; os demais indisponíveis com a mensagem "já existe, edite a existente"; uma chave que ficou **sem regra ativa** volta a estar disponível) e `prepararCriacao` (campos obrigatórios ausentes, função inexistente, função que já tem limite ativo, tipo desconhecido recusado com a explicação de que exige desenvolvimento)
- [X] T075 [P] [US2] Escrever `tests/e2e/regras-nova.spec.ts`: criar o limite por função para outra função (ex.: Áudio, máximo 2); código gerado e texto em português; a lista de tipos mostra os demais como "já existe"; campo obrigatório vazio recusado; **testar** mostra o efeito da regra nova; tentar criar tipo desconhecido (por acesso direto à ação) é recusado com a explicação

### Implementação

- [X] T076 [US2] Conferir que `criar_regra_edicao` (já criada na migração `20261201120003_regras_edicao.sql`, T038) satisfaz [banco-rpc.md](contracts/banco-rpc.md) e fazer T073 passar; se T073 achar uma falha, **corrigir por uma migração nova** (nunca editar a 0003 depois de aplicada em ambiente online)
- [X] T077 [US2] Acrescentar a `src/lib/louvor/edicao-regra.ts` `tiposParaNovaRegra` e `prepararCriacao`; fazer T074 passar
- [X] T078 [US2] Acrescentar a `src/lib/louvor/dados.ts` `criarRegraEdicao` e a `regras/acoes.ts` a ação `criarRegra` (revalida tudo, recusa tipo desconhecido com a mensagem de que um tipo novo exige desenvolvimento)
- [X] T079 [US2] Criar `src/app/(app)/ministerios/[id]/louvor/regras/nova/page.tsx` (lista de tipos com título e explicação do catálogo, indisponíveis com o motivo; ao escolher, `FormularioRegra` do tipo) e ligar o botão **Nova regra** na tela principal (T045); fazer T075 passar; verificar a 360 px

**Ponto de verificação da US2**: regra nova criada, testada e publicável; tipos sem suporte recusados com explicação.

---

## Fase 7: US5: Líder exporta as regras para uma IA externa (P2)

**Objetivo**: baixar o arquivo de regras ou copiar o prompt pronto, sem dados de pessoas e com o aviso.

**Teste independente**: exportar nos dois formatos, com e sem edição, e conferir o conteúdo e o aviso.

### Testes (escrever e ver falhando)

- [X] T080 [P] [US5] Escrever `tests/unit/louvor/arquivo-regras-exportar.test.ts` para `exportarConjunto`: formato `regras-escala-louvor` com `versao_formato: 1`; só os campos do contrato; ordem por `ordem` e `codigo`; parâmetros com **padrões explícitos** (`vaga_opcional`, `pode_ultrapassar_para`); nenhum nome de uma lista de nomes fictícios aparece no JSON; origem edição × vigente
- [X] T081 [P] [US5] Escrever `tests/unit/louvor/prompt-ia.test.ts` para `montarPrompt`: contém contexto, instruções (alterar só o pedido, manter códigos, não inventar tipos, sem dados de pessoas, devolver o arquivo completo), a tabela de formato, **todas** as chaves do catálogo e nenhuma fora dele com parâmetros e exemplo, o arquivo atual e o marcador `>>> ESCREVA AQUI O QUE VOCÊ QUER MUDAR <<<`; nenhum nome fictício aparece
- [X] T082 [P] [US5] Escrever `tests/e2e/regras-exportar.spec.ts`: o aviso sobre IA externa aparece **antes** dos botões; a tela informa de qual versão se trata (edição ou vigente); o download entrega `regras-louvor.json` válido e sem nomes de participantes; "Copiar o prompt" copia o texto (e o prompt fica selecionável); nenhuma requisição sai para outro domínio durante a exportação (conferir pelas requisições da página)

### Implementação

- [X] T083 [US5] Criar `src/lib/louvor/arquivo-regras.ts` com `ArquivoDeRegras`, `exportarConjunto` e `NOME_DO_FORMATO`/`VERSAO_DO_FORMATO` ([arquivo-regras.md §1 e §5](contracts/arquivo-regras.md)); faz T080 passar
- [X] T084 [US5] Criar `src/lib/louvor/prompt-ia.ts` (`montarPrompt`, [§6](contracts/arquivo-regras.md#6-prompt-montarprompt)) montado a partir do catálogo; faz T081 passar
- [X] T085 [P] [US5] Criar `src/components/ExportarRegras.tsx` (componente de cliente: aviso fixo da [§7](contracts/arquivo-regras.md#7-aviso-antes-da-exportação-rf-031), download por `Blob`, cópia pela área de transferência com plano B de texto selecionável, lembrete de preencher o pedido)
- [X] T086 [US5] Criar `src/app/(app)/ministerios/[id]/louvor/regras/exportar/page.tsx` (monta o arquivo no servidor a partir da edição, ou da vigente) e fazer T082 passar; verificar a 360 px

**Ponto de verificação da US5**: arquivo e prompt exportáveis, sem dados de pessoas, com aviso.

---

## Fase 8: US6: Líder importa o arquivo devolvido pela IA (P2)

**Objetivo**: validar o arquivo, mostrar diferenças em texto e, só com confirmação, substituir a edição.

**Teste independente**: exportar, alterar o arquivo de várias formas (válidas e inválidas) e importar cada variação.

### Testes (escrever e ver falhando)

- [X] T087 [P] [US6] Escrever `tests/unit/louvor/arquivo-regras-validar.test.ts` para `validarArquivo`/`extrairTexto`: **um teste por linha** da tabela de [arquivo-regras.md §3](contracts/arquivo-regras.md#3-validação-validararquivo) com a mensagem exata, a regra e o campo (vazio, JSON inválido, formato e versão de formato, campo desconhecido em qualquer nível, tipo desconhecido com a frase de que exige desenvolvimento, classificação não permitida, parâmetros inválidos, código repetido ou inválido, mudar o tipo de regra existente, função inexistente, essencial ausente ou desativada, nome de participante na observação, mais de 60 regras, mais de 100 KB); texto dentro de cerca ` ```json ` aceito e com explicação em volta recusado com a dica; **ida e volta** (exportar o conjunto padrão e importar o mesmo texto: nenhum problema e `compararConjuntos` sem diferenças); todos os problemas acumulados numa só resposta
- [X] T088 [P] [US6] Escrever `supabase/tests/076_substituir_edicao.test.sql`: sem edição, cria a edição com as regras do arquivo e `base_numero` = vigente; com edição e sem `p_confirmar_substituir`, devolve `confirmacao_necessaria` e **não altera nada**; confirmado, substitui; `essencial` herdada por código; código essencial que chega desativado recusa com `regra_essencial` e nada muda (atômica); a vigente nunca muda; só gestor
- [X] T089 [P] [US6] Escrever `tests/e2e/regras-importar.spec.ts`: importar o arquivo exportado sem mexer: "sem diferenças"; arquivo com um número alterado mostra a diferença em texto (sem JSON) e, **cancelando**, nada muda; confirmar substitui a edição (aviso quando já havia edição com alterações) e a vigente não muda; arquivos com defeitos (tipo inventado, limite negativo, código repetido, função inexistente, campo `idade`, nome de participante na observação) não importam nada e apontam regra e campo em português; regra do conjunto ausente do arquivo aparece como desativada; arquivo que afrouxa uma obrigatória mostra a explicação de consequência; resposta de IA dentro de cerca de código é aceita; **nenhuma requisição sai para outro domínio** durante a validação e a importação (RF-032, conferir pelas requisições da página)

### Implementação

- [X] T090 [US6] Acrescentar a `src/lib/louvor/arquivo-regras.ts` `extrairTexto` (cerca de código, tamanho máximo) e `validarArquivo(texto, contexto)` (acumula problemas, usa o catálogo, `validarConjunto` e `nomes-em-texto.ts`); faz T087 passar
- [X] T091 [US6] Acrescentar a `src/lib/louvor/dados.ts` `substituirEdicao` e a `regras/acoes.ts` as ações `validarImportacao` (valida e devolve erros **ou** diferenças via `compararConjuntos`, sem gravar) e `confirmarImportacao` (**revalida o texto recebido**, chama `substituir_edicao` com a confirmação de substituir, traduz erros); a vigente nunca é tocada. Fazer T088 passar
- [X] T092 [P] [US6] Criar `src/components/ImportarRegras.tsx` (cliente: caixa de texto e "Escolher arquivo" que **lê no navegador** e preenche a caixa, sem enviar o arquivo; Validar; mostra erros agrupados por regra e campo ou `ListaDiferencas` da T069 com a origem da comparação e o botão **Confirmar importação**; aviso de substituição; mensagens de sucesso)
- [X] T093 [US6] Criar `src/app/(app)/ministerios/[id]/louvor/regras/importar/page.tsx` e fazer T089 passar; verificar a 360 px
- [X] T094 [US6] Escrever `docs/decisions/0012-arquivo-de-regras-para-ia-externa.md` (formato estrito, validação, conferência de nomes e seu limite conhecido, leitura do arquivo no navegador sem armazenamento, prompt gerado do catálogo, o app não chama IA)

**Ponto de verificação da US6**: ciclo exportar → IA → importar → testar → publicar fechado.

---

## Fase 9: US7: Acesso restrito a líderes e administradores (P1)

**Objetivo**: provar que só o líder do Louvor e os administradores veem e usam qualquer parte desta funcionalidade, por tela e por acesso direto.

**Teste independente**: quatro perfis (administrador, líder do Louvor, líder de outro ministério, participante comum) tentando cada ação por tela e por acesso direto.

- [X] T095 [P] [US7] Escrever `supabase/tests/066_versoes_regras_acesso.test.sql`: para **cada** função desta funcionalidade (leitura: `ler_conjunto_regras`, `ler_historico_regras`, `ler_versao_regras`, `listar_regras`; escrita: `criar_edicao`, `descartar_edicao`, `salvar_regra_edicao`, `criar_regra_edicao`, `substituir_edicao`, `restaurar_versao`, `publicar_edicao`) e para as tabelas `versoes_regras` e `regras_ministerio`, os quatro perfis e um visitante: administrador e líder do Louvor passam; líder de outro ministério, participante comum e visitante recebem `null`/`sem_permissao` e **não leem nem escrevem** por função nem por tabela; funções internas sem `execute` para `authenticated`; ministério sem regras recusa
- [X] T096 [P] [US7] Escrever `tests/e2e/regras-acesso.spec.ts` com os quatro perfis e as 9 rotas de `regras/` (principal, editar, nova, testar, publicar, histórico, versão, exportar, importar) por endereço direto: líder do Louvor e administrador abrem todas; os demais recebem "não encontrado" **sem nenhum conteúdo das regras**; participante comum e líder de outro ministério não veem atalho nenhum para a funcionalidade (painel, página do ministério, menu); chamadas diretas às ações de servidor por esses perfis são recusadas
- [X] T097 [P] [US7] Incluir as telas novas (principal, editar, nova, testar, publicar, histórico, exportar, importar) em `tests/e2e/acessibilidade.spec.ts` a 360 px: `axe` sem violações e **sem rolagem horizontal da página inteira**
- [X] T098 [US7] Conferir, por busca no código, que **toda** página e ação em `regras/` passa por `carregarRegras` (T041) e que nenhuma função desta funcionalidade tem `grant` para `anon`; corrigir o que faltar e fazer T095 a T097 passarem

**Ponto de verificação da US7**: nenhum perfil sem permissão vê ou altera nada, por tela e por endereço direto.

---

## Fase 10: Acabamento e transversais

- [X] T099 [P] Atualizar `README.md`: seção da 006 (regras versionadas, fluxo editar → testar → publicar, exportar e importar para uma IA externa, que o app não chama IA, que o arquivo não leva dados de pessoas, e a ordem de implantação da migração de `salvar_geracao`) e atualizar a linha **Status** de `specs/006-regras-editaveis-louvor/spec.md` para o estado real
- [X] T100 [P] Conferir `.github/workflows/ci.yml` e `vitest.integration.config.mts`: o novo teste de integração (`regras-publicacao-concorrente`) e os pgTAP 066 a 076 já rodam no CI; ajustar somente se algo ficar de fora
- [X] T101 [P] Atualizar `specs/006-regras-editaveis-louvor/contracts/banco-rpc.md` (tabela de testes pgTAP: acrescentar `076_substituir_edicao`; ajustar o que mudou na implementação) e `contracts/rotas.md` se alguma tela mudou
- [X] T102 Varredura de privacidade: nenhum nome real em código, seed, testes, prompt, referência da T004, README ou histórico de commits (`git grep` por nomes de `dados-locais/`, se existir, sem imprimir os nomes); o arquivo e o prompt exportados passam no teste de nomes fictícios
- [X] T103 Rodar o roteiro manual do [quickstart.md](quickstart.md) (itens 1 a 16 da seção 3, em tela estreita) e, se possível, a seção 4 (ida e volta com uma IA externa); registrar o resultado na descrição do PR
- [X] T104 Rodar a bateria completa: `npm run lint`, `npm run typecheck`, `npm test` (com a **equivalência sem regravar a referência**), `npx supabase test db`, `npm run test:integracao` e `npm run test:e2e`; medir o tempo do teste de regras com 5 datas e ~40 pessoas (meta CS-004: < 15 s)
- [X] T105 Conferir contra a constituição antes do PR: mobile-first e acessibilidade (360 px, axe), documentação em pt-BR, ADRs 0011 e 0012 escritos, migrações **só novas**, custo zero (nenhuma dependência nem serviço novo no `package.json`), e preencher a descrição do PR (contexto, mudança, motivação, como cada conceito de teste novo funciona, e a janela de implantação de `salvar_geracao`)

---

## Dependências e ordem de execução

- **Fase 1** (T004 antes de qualquer mudança no motor) → **Fase 2** (bloqueia todas as histórias; o Bloco A termina na T016; no Bloco B, só a T022 e o que depende dela esperam a T016) → histórias → **Fase 10**.
- **US1** depende da Fase 2 completa. **US3**, **US4**, **US2**, **US5** e **US6** dependem da US1 (precisam da versão em edição e de `ler_conjunto_regras`). **US6** também usa `ListaDiferencas` da US4 (T069): fazer T069 antes de T092. **US7** roda por último entre as histórias (precisa de todas as funções existirem).
- **US4** é a que faz a mudança valer: **MVP = Fases 1 e 2 + US1 + US3 + US4 + US7**. US2, US5 e US6 são incrementos independentes entre si.
- Todas as funções de edição (inclusive `criar_regra_edicao` da US2 e `substituir_edicao`, usada por US4 e US6) ficam na migração 0003 da US1, então a ordem das migrações não depende da ordem em que US2, US5 e US6 forem feitas.
- Dentro de cada história: testes escritos e vistos **falhando** → migração → módulos puros → ações → componentes → páginas → verificação.
- Migrações são aplicadas em ordem numérica; cada história cria **migrações novas** e nunca edita as anteriores.

## Oportunidades de paralelismo

- **Fase 2, Bloco A**: T005, T006 e T007 (testes) juntos; depois T008 a T015 em sequência por mexerem no mesmo motor (T013 pode ir em paralelo com T012).
- **Fase 2, Bloco B**: T017 a T020 (testes) juntos; T021 a T024 em paralelo (arquivos distintos).
- **Fase 2, Bloco C**: T026 e T027 juntos; T032 e T033 em paralelo com as migrações.
- **Bloco B** (T017 a T021, T023 e T024) e **Bloco C** podem andar em paralelo com o Bloco A depois de T004, pois mexem em arquivos distintos. **Exceção: a T022 (catálogo) só começa depois da T016**, porque move para `tipos-regra.ts` os esquemas e textos de `regras.ts`, que T009 a T011 estão alterando; T018 também espera a T022.
- Em cada história, todos os testes marcados [P] podem ser escritos juntos; componentes [P] em paralelo depois da migração e das ações.
- **US3** (motor de comparação) e **US5** (arquivo e prompt) são módulos puros e podem andar em paralelo com **US2** e **US4** depois da US1.

## Estratégia de implementação

1. **MVP**: Fases 1 e 2 + US1 + US3 + US4 + US7: o líder edita, testa contra um mês real, publica, vê o histórico e restaura, com acesso restrito e geração registrando a versão. Já entrega a promessa central ("mudar regra sem programar, com segurança").
2. **Incremento 2**: US2 (regra nova).
3. **Incremento 3**: US5 e US6 (exportar e importar para a IA externa), depois o acabamento.
4. Parar em cada ponto de verificação, rodar toda a bateria e só então seguir. **A equivalência com a 005 (T004/T016) é o portão da Fase 2: nenhuma tela é construída antes de ela passar.**

## Notas de implementação

- **Next.js 16**: `params` e `searchParams` são `Promise`s (usar `await`); `redirect` fica fora de `try/catch`. **O React 19 limpa o
  formulário depois de uma Server Action** (`<form action>`), e isso desfazia caixas de seleção controladas (a regra
  parecia "ativa" de novo ao confirmar a consequência) e apagava o texto colado. Por isso os formulários desta funcionalidade
  (`FormularioRegra`, `FormularioRegraNova`, `PublicarRegras`, `FormularioTesteRegras`, `ImportarRegras`) enviam à mão
  (`onSubmit` + `useTransition` + `useActionState`), com `noValidate` para o servidor mostrar os erros em português.
- **Quebras de linha**: o navegador troca `\n` por `\r\n` ao enviar uma caixa de texto; a importação compara o texto
  validado ignorando essa diferença.
- **Equivalência com a 005 (T004/T016)**: a fotografia foi gravada antes de mexer no motor (hashes de 300 sementes e 17
  cenários nomeados, mais amostras completas e os textos das 12 regras). Depois da generalização o teste passou **sem
  regravar a referência**.
- **Classificação e limites (Decisões 3 e 4)**: `nao_ocupa_vagas` só vale na classificação obrigatória e `pode_ultrapassar_para`
  só na preferência; o catálogo esconde (`visivelQuando`) e normaliza o campo que não vale. A restrição do mês de limite
  prevalece sobre o teto rígido do limite mensal.
- **`base_mudou` na publicação** é uma defesa: com uma única edição compartilhada, a vigente só muda publicando essa mesma
  edição. O pgTAP e o e2e simulam a situação alterando `base_numero` direto no banco local.
- **Migração a mais**: `20261201120006_regras_codigos.sql` (`ler_codigos_regras`), para a importação recusar código
  reaproveitado de outra versão (não estava no plano original).
- **Testes antigos ajustados**: `louvor-regras.spec.ts` (a tela deixou de ser só leitura), `061`/`062`/`065` (nova assinatura de
  `salvar_geracao`), `louvor-geracao-concorrente`, `057` (gatilho de imutabilidade desligado dentro do teste) e o aviso de
  limite (`AvisoLimiteRegra` agora aceita o código de qualquer limite).
- **Axe**: achou dois defeitos reais, corrigidos: nome acessível do link "Criar uma regra deste tipo" (precisa conter o texto
  visível) e rótulo das datas do teste de regras.
- **Privacidade**: varredura dos arquivos da branch contra os nomes de `dados-locais/` sem nenhum achado; dois nomes comuns que
  coincidiam por acaso nos testes foram trocados por nomes claramente fictícios. Nenhuma dependência nova no `package.json`.
- **Desempenho (T104)**: o teste de regras com 5 datas e 40 pessoas (duas gerações) roda em menos de 6 s no teste unitário
  (meta da spec: 15 s).
- **Validação manual (T103)**: o roteiro do quickstart foi coberto por testes de tela em celular emulado (Pixel 7) e a 360 px com
  axe; a conferência em um celular real fica para o mantenedor.

## Fase 11: Convergência

Lacunas encontradas na revisão do código contra a spec, o plano, as tarefas e a constituição (depois da validação manual do mantenedor, que levou a três ajustes de tela: singular de "participação", atalho para continuar a edição e JSON da edição na tela de importar).

- [X] T106 [US1] Acrescentar teste de tela (`tests/e2e/regras-editar.spec.ts`) para o que a T045 pedia e só foi entregue depois da validação manual: com edição aberta, a tela principal mostra **Continuar editando**, a lista "O que já mudou nesta edição" com um link **Editar** por regra alterada, e a versão em edição aparece antes da vigente per T045 / RF-003 / Constitution IV (partial)
- [X] T107 [US1] Acrescentar teste unitário em `tests/unit/louvor/catalogo-regras.test.ts` que reproduz o bug do plural ("uma participações"): `descreverRegra` do limite por pessoa com limite 1 (obrigatória e preferência) e a consequência de `afrouxa` dizem "uma participação"; com 2 ou mais seguem no plural per RF-013 / Constitution IV (partial)
- [X] T108 [P] [US6] Atualizar `contracts/rotas.md` (rota `/`: botão Continuar editando, lista de regras alteradas e ordem edição antes da vigente; rota `/importar`: com edição aberta a caixa já vem com o JSON da edição, e o link passa a se chamar "Editar o JSON / importar de uma IA") e `docs/decisions/0012-arquivo-de-regras-para-ia-externa.md` (o JSON da edição pode ser ajustado na caixa e revalidado, sem guardar o texto colado) per Constitution VII (partial)
- [X] T109 [P] Decidir o destino de `specs/006-regras-editaveis-louvor/guia-de-teste.md` (hoje fora do git): atualizar os nomes dos botões (Continuar editando, Editar o JSON / importar de uma IA, JSON já preenchido na caixa de importar) e incluí-lo no repositório, ou apagá-lo e manter só o roteiro do `quickstart.md` per T103 / Constitution VII (partial)
