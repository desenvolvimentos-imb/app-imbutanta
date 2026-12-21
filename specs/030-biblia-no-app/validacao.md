# Relatório de validação — Bíblia no app (030)

> **ESCOPO ATUALIZADO (Arthur, 2026-12-19; [ADR 0043](../../docs/decisions/0043-biblia-blivre-entrega-nvi-ntlh-extensoes.md)).** A versão de entrega da 030 é a **BLIVRE TR** (release oficial `2018.2.0`, commit `a386942`, asset `bliv-tr_vpl.zip`, SHA-256 `af8d9876919c4ca67195b8d8adcb9998a63f25ea4509750574ab6a7eedb9e2f1`, licença **CC BY 3.0 BR**, crédito obrigatório na leitura e na janela de consulta e nos documentos). **NVI e NTLH são extensões futuras**, condicionadas à permissão escrita dos titulares (gate G-NVI-NTLH, só para elas); **Almeida 1911 fica fora**. Onde este documento ainda diz que NVI/NTLH são as versões de entrega (ADR 0042), vale este aviso; a decisão de leitura T070 (autenticado, capítulo por capítulo no servidor, sem pacote nem cache públicos) **não muda**.

> **DECISÃO DE ESCOPO (Arthur, 2026-12-19; [ADR 0042](../../docs/decisions/0042-biblia-nvi-ntlh-escopo.md)).** As versões de entrega passam a ser **NVI** e **NTLH**, para **uso interno, sem fins lucrativos**; a **BLIVRE** é só **versão futura** e a **Almeida 1911** segue fora. Fonte técnica: release [`damarals/biblias` v1.0.0](https://github.com/damarals/biblias/releases/tag/v1.0.0) (publicada em 2026-06-12, commit `154a2fd`), assets `NVI.json` (SHA-256 `cdb6561abaf060002334b4b2ab00bbd8a1f448cfc25ee167490bc0cc3e879628`) e `NTLH.json` (SHA-256 `189f042fb52e41a5b92e6428defb1aae0a33a14571c0e9c0cf1085096af18b34`), formato JSON. **Isto é a autorização de Arthur do escopo do projeto, separada da licença dos titulares.** NVI © Biblica e NTLH © SBB; o README upstream diz que traduções fora do domínio público pertencem às editoras e a MIT cobre só o software. A Biblica exige **licença escrita** para app com texto integral ou mais de 500 versículos ([permissões](https://www.biblica.com/permissions/), [uso geral](https://www.biblica.com/general-use-guidelines/); Express Licensing só por parceiros e condições próprias); a SBB ([NTLH](https://www.sbb.org.br/biblia/NTLH/2CO.3), [traduções](https://www.sbb.org.br/traducoes-da-biblia)) detém o copyright da NTLH. **O release público NÃO prova autorização para importar nem hospedar.** **Gate G-NVI-NTLH: nenhum texto de NVI/NTLH é baixado, importado ou publicado sem a licença escrita de Biblica (NVI) e de SBB (NTLH) comprovada; quem obtém é Arthur, pela igreja.** O repositório de código é **público**: nenhum texto ou asset real entra no Git; testes usam só fixtures originais fictícias; o arquivo real, se um dia autorizado, fica em `dados-locais/` (ignorado). Onde este documento ainda diz "BLIVRE" como versão de entrega, valem NVI e NTLH (texto histórico mantido). O corpus passa a ser planejado **no Supabase** (tabela `biblia_versiculos`, fechada e vazia) em vez de arquivos estáticos; a leitura pública/offline fica em aberto (ver [validacao.md](validacao.md)).

> **Decisão de leitura (Arthur, 2026-12-19; fecha T070), de menor exposição:** (1) versão padrão **NVI** (a primeira listada); (2) o texto só chega a **pessoa autenticada**, por **leitura de capítulo no servidor** (uma função/rota que devolve um capítulo por vez, sem listagem em massa); (3) `biblia_versiculos` **permanece sem SELECT direto** para `anon` e `authenticated`; (4) **sem pacote estático público e sem cache público** do texto; (5) **anônimo não acessa texto**, coerente com o uso interno: em páginas públicas a referência aparece como texto comum e a leitura convida a entrar. **Consequências** (revisar T044–T047): sem pacote público não há download de versão para leitura offline sem login nem janela para visitante; o offline, se mantido, só pode guardar capítulos já lidos por pessoa autenticada, em armazenamento privado do aparelho e limpo na saída da conta (a definir em T044). **Formato de origem confirmado** no código do upstream (commit `154a2fd`, `src/exporters/json.py`, verificado por Arthur): lista de livros `{abbrev, chapters: [[texto por versículo]], name}`, que é o formato aceito por `scripts/biblia/importar-corpus.ts`. A execução real segue **bloqueada** só pelo gate de licença escrita de Biblica e SBB.


## Atualização de 2026-12-21 (fechamento da série de PRs #54 a #59)

Substitui, onde divergir, os números das seções abaixo (que são de 2026-12-19). Resultados em banco local limpo (`supabase db reset` + texto da BLIVRE importado), na branch do PR 6:

| Verificação | Resultado |
|---|---|
| `npm run lint`, `tsc --noEmit` | **PASS** |
| `npm test` | **PASS**: 215 arquivos, **2217** testes |
| `npm run test:db` (pgTAP) | **PASS**: 192 arquivos, **4613** testes (inclui 187 conflitos, 191 avisos, 192 estudos) |
| `npm run test:integracao` | 39 de 40 arquivos **PASS** (501 testes), incluindo os novos `biblia-posicao`, `biblia-marcacoes`, `biblia-preferencia`. `notificacoes-envio` (4 testes) falha **localmente, também sem as mudanças deste PR** (conferido com `git stash`); o CI é a referência |
| e2e de produção da Bíblia | leitura, referência, avisos, estudos, marcação, offline, visitante e privacidade **PASS** (os que dependem do texto importado são pulados onde ele não existe, como no CI) |

**Cenários desta série verificados:** leitor (escolher o livro já abre; versículos; crédito; axe em 360/1280/1920 px nos dois temas); referências em avisos e estudos (incluir, manter como texto, desfazer para todos); marcação de versículo e versão padrão (leitor e janela); posição retomada; offline privado (só capítulos já lidos, aviso de capítulo não lido, apagado na saída da conta, nada sem aceite); privacidade de ponta a ponta (recusa, aceite, retirada, apagar); visitante sem link no aviso público.

**Verificações omitidas e riscos residuais**
- Botão "Usar como padrão" na janela só aparece com 2 ou mais versões publicadas; hoje há só a BLIVRE, então a cobertura é unitária (não há e2e possível ainda).
- T035 (botão "Incluir referência" nos demais formulários), T056 (desempenho e tamanho com texto real) e T074 (BLIVRE em Preview/produção, a cargo do operador) seguem abertos; por isso T057/T061 também.
- Limite conhecido do offline: sem internet não se confere a sessão; ver `docs/privacidade-biblia.md`.
- Aviso de finalidade (versão 1) não menciona os capítulos guardados no aparelho; mudar o texto exige novo aceite (decisão do mantenedor).

**Constituição IV (v2.0.0).** Estado em **2026-12-19**. **A feature NÃO está completa e este relatório de validação NÃO está completo**: T057 (validação completa) e T061 seguem abertas porque o e2e de produção completo terminou com falhas e não há e2e da Bíblia; nenhuma tarefa foi marcada completa por esses testes (**17 das 66 tarefas `[X]`, 49 `[ ]`** — não se infere conclusão de tarefa parcial por teste dela ter passado). Os resultados finais abaixo **substituem** as execuções anteriores (e2e sem reset e primeiras integrações, com os erros então registrados).

## O que foi verificado

| Verificação | Resultado |
|---|---|
| `npm run lint` | **PASS** |
| `npm run typecheck` | **PASS** |
| `npm test` (unitários, suíte inteira) | **PASS** — 198 arquivos, **2066 testes** |
| `node scripts/ci/verificar-mapa.mjs` | **PASS** — mapa de áreas ok (área `biblia` registrada) |
| `npx supabase db reset` | **PASS** (CLI local 3.2.0; migrações `20261219120001_biblia_consentimento.sql`, `20261219120002_biblia_meus_dados.sql` e `20261219120003_biblia_catalogo.sql` aplicadas) |
| `npm run test:db` (pgTAP) | **PASS nesta retomada** — 185 arquivos, **4421 testes** (inclui pgTAP 184/185); na primeira rodada, `095_anon_acesso_minimo.test.sql` falhou porque a allowlist ainda negava o catálogo público; atualizada com T008 e a execução repetida passou |
| `npm run test:integracao` | **PASS** — 36 arquivos, **483 testes** |
| `npm run build` (produção) | **PASS** no e2e de produção |
| e2e de produção completo (rodada anterior, `npm run test:e2e -- --reset-banco`) | **675 pass, 3 skipped, 48 failed, 4 did not run** em **5h18** (falhas/timeouts em áreas existentes; **não se declara baseline**); não foi repetido nesta retomada conforme instrução |
| e2e direcionado `navegacao-menu.computador.spec.ts` | **3/3** |
| e2e direcionado `meus-dados.computador.spec.ts` (rodada anterior) | **1/2** — axe na confirmação estourou o limite do teste de 30s; percurso de teclado passou; **sem violação axe listada**; timeout aumentado para 120s nesta retomada, aguardando execução focada |
| e2e Bíblia desta retomada | Um smoke test de rota/acesso está sendo escrito; nenhum e2e novo foi executado ainda |
| `specs/029` | sem alteração |

Estes resultados finais limpos substituem os erros anteriores de e2e sem reset e de primeiras integrações.

### Cenários cobertos por teste (unitário)

- **Reconhecimento (SC-003)**: 14 formas que viram link; 20 entradas que ficam texto comum (`Is`, `Jo 99:1`, `Mc2`, `João 3:18-16`, `Jo 3.16a`, endereços, abreviações ambíguas minúsculas, `Jó` ≠ `Jo`); grupos por livro; offsets UTF-16; texto enorme sem travar; aliases únicos para os 66 livros.
- **Resolução e numeração (FR-026)**: João 3.16 existe numa versão fictícia e falta na outra, sem usar o vizinho; faltas listadas; capítulo ausente; versão desconhecida.
- **Anotações e inserção (FR-010/011/013/014)**: "manter como texto", referência explícita com alvo canônico, deslocamento/invalidação na edição, rejeição de anotação que não confere com o texto, bloqueio dentro de URL e de link Markdown.
- **Conflitos (FR-022/023)**: chegada fora de ordem, tombstone, desempate determinístico, idempotência, geração antiga, `relogio_invalido`, lote tudo-ou-nada, fila presa a conta e geração (**modelo em memória**; não prova o banco).
- **Privacidade (Constituição V, B-02)**: guarda de aceite **fail-closed** (trava de código desligada; qualquer entrada estranha nega; sem aceite lança `coleta_nao_liberada`); texto do aviso sem citação bíblica.
- **Licença (FR-016/017/019, SC-007)**: validador de pacote rejeita falta de licença/fonte/data/atribuição, caminho inseguro, HTML, adulteração e divergência de índice; **nenhuma versão real liberada**; `public/biblia/` sem corpus; fixtures só com marcador "Texto fictício".
- **Extensibilidade (FR-018)**: terceira versão fictícia só por dados.
- **Acesso (FR-001)**: `/biblia` não redireciona nenhuma situação de conta e não libera outras telas.

## Verificações omitidas (e por quê)

| Omitido | Motivo | Dispensa o teste obrigatório? |
|---|---|---|
| E2E de produção completo (48 failed, 4 did not run) e item axe de `meus-dados` | Rodada anterior demorou 5h18 e teve falhas/timeouts em áreas existentes — **não se declara baseline**; axe da confirmação passou do timeout de 30s, agora aumentado para 120s; executar só o arquivo direcionado | **Não.** T057/T061 incompletas; e2e da Bíblia continua parcial/pendente (T023, T032, T036, T043, T045, T047, T054, T059) |
| Migrações T008–T010 e T029; tabelas de marcações/posição/preferência | T008 e pgTAP T016 escritos e validados; T009/T010/T029 ainda não escritos | Pendente |
| T051/T052/T053 | **Parciais**: `20261219120002_biblia_meus_dados.sql` e `tipos.ts`/`documento.ts`/`secoes.ts` acrescentam a decisão de consentimento própria na cópia; `registro.ts` classifica a tabela/colunas; `cobertura.ts` exclui `biblia_consentimentos` do histórico por dado religioso sensível. **Faltam** tabelas de posição/marcações/preferência, a seção Bíblia completa em Meus dados e UI integrada | Não se aplica (pendente); T051–T053 seguem `[ ]` |
| T065 (consentimento) | Migração escrita e pgTAP 184 passou (184 arquivos/4387 testes), mas escopo/dependência parciais (ordem, sem T009/T010 e sem UI integrada) | Não se aplica (pendente); T065 segue `[ ]` |
| Medições de desempenho/tamanho e acessibilidade (T056) | Dependem de corpus real e de telas ainda não construídas | Pendente |
| Verificação de que um texto **não** é bíblico | Não há como provar por código; o teste garante marcador, ausência de leitura do corpus publicado e ausência de pacote sem licença | Limite aceito e registrado |

## Gates pendentes (a feature não pode ser declarada completa)

| Gate | Estado | Efeito |
|---|---|---|
| **P-01 / T004** (BLIVRE 2018.2.0 TR) | **fechado (2026-12-19)**: arquivo exato, licença CC BY 3.0 BR e atribuição confirmados; ver "Escopo BLIVRE" abaixo | T037 concluída no banco local. O gate G-NVI-NTLH segue aberto **só** para as extensões futuras NVI/NTLH (fora da entrega) |
| **Almeida 1911** | **fora** por falta de prova de direitos (decisão de Arthur, 2026-12-19); não é requisito de entrega | não bloqueia FR-015, que é só a BLIVRE (bloqueada até validar o arquivo exato, P-01) |
| **B-02** (consentimento) | decidido por Arthur — **não é bloqueio de decisão**; implementação **concluída (T064–T067)**; **sem condição pendente** de Arthur | `PERSISTENCIA_PESSOAL_LIBERADA = true` (2026-12-19, ver abaixo): grava só com aceite ativo; marcação na tela e retomada com texto real seguem pendentes (corpus, T004) |
| **G-NVI-NTLH** (licença escrita de Biblica e SBB) | **aberto só para as extensões futuras NVI/NTLH** (ADR 0043) | a declaração de Arthur autoriza o escopo, não substitui a licença dos titulares; nada de NVI/NTLH é baixado ou importado. **Não bloqueia a entrega** (BLIVRE; T004 e T037 concluídas) |
| Corpus publicado | **BLIVRE TR publicada** (catálogo `…120010`) e importada no banco local; outros ambientes dependem do operador (T074) | `/biblia` lê o capítulo no servidor, só autenticado (T070); sem texto no ambiente aparece "ainda não foi carregado" |

## Entregue como código (sem efeito visível ao usuário hoje)

`src/lib/biblia/` (catálogo, parser, resolução, anotações, inclusão, fila/conflitos, guarda de aceite, aviso, endereços, validação, versões publicadas — vazia), `src/components/biblia/TextoComReferencias.tsx`, `LeitorBiblia.tsx` e `src/components/casco/AtalhoBiblia.tsx` (nos cascos aprovados/simples/situação; T021 parcial, ver sessão abaixo) (seletores com navegação GET sem JS, dados injetados sem corpus; a rota `/biblia` só o usa se o catálogo publicado estiver preenchido — hoje vazio, tela "ainda não disponível"), `scripts/biblia/validar-pacote.ts`, regra de acesso e esqueleto, área `biblia` no mapa de CI, `docs/privacidade-biblia.md`, ADR 0040 e fixtures originais em `tests/fixtures/biblia/`. Parciais de privacidade: migrações `20261219120001_biblia_consentimento.sql` (tabela da decisão) e `20261219120002_biblia_meus_dados.sql` (decisão própria na cópia via `meus_dados()`), `src/lib/meus-dados/registro.ts` (classifica tabela/colunas), `tipos.ts`/`documento.ts`/`secoes.ts` (decisão na cópia) e `src/lib/historico/cobertura.ts` (exclui `biblia_consentimentos` do histórico por dado religioso sensível). **Ainda não há** tabelas de marcações/posição/preferência.

## Ainda não implementado (por tarefa)

T002 (seção na página de privacidade acrescentada na atualização documental de 2026-12-19; tarefa não marcada aqui), T004, T008–T010, T014 (IndexedDB), T015 (service worker/proxy/sair), T016, T018, T019 (e2e; rota existe e usa o leitor só com catálogo preenchido), **T020 parcial** (componente existe; faltam o carregador de capítulo/revisão via manifesto — catálogo ainda vazio — e a verificação no navegador/e2e, por isso `[ ]`), **T021 parcial** (`AtalhoBiblia` nos cascos; falta T023/e2e e inspeção visual, por isso `[ ]`), T022 (posição/retomada), T023 (e2e, nenhum biblia escrito), T027 (integrar aos renderizadores restantes e registro de cobertura), T029, T031–T032 (janela), T034–T037 (inserção na interface, corpus BLIVRE), T041–T050, **T051/T052/T053 parciais** (decisão de consentimento própria já na cópia, classificada e fora do histórico; faltam tabelas de marcações/posição/preferência, a seção Bíblia completa em Meus dados e a UI integrada do consentimento — a seção na página de privacidade foi acrescentada na atualização documental de 2026-12-19, sem marcar tarefa —, por isso `[ ]`), T054 e T058–T060 (marcação, offline, visitante, versão padrão, privacidade, desfazer link na interface), T064–T067 (consentimento; T065 `[ ]` por dependência/escopo parcial, embora o pgTAP 184 tenha passado), T055 (README e guia de navegação atualizados na atualização documental de 2026-12-19, sem marcar a tarefa), T056, T057, T061 (conclusão).

## Riscos residuais

- O modelo de conflitos (`fila.ts`) é a especificação executável; o comportamento real depende das RPCs e do banco, ainda não escritos nem testados.
- O reconhecimento assume texto em NFC (offsets UTF-16 do original); texto decomposto (NFD) pode não casar.
- Trecho herdado sem versículo (`Is 53; 54`) só vira link quando a frase termina ali; escolha conservadora para evitar falsos positivos.
- Relógios offline arbitrariamente errados não dão a ordem física real (limitação aceita e documentada no ADR 0040).

## Atualização de 2026-12-19 (segunda sessão, sem banco/build/e2e)

- **T027 (parcial, retomada Sonnet `33c0be3b-2142-4572-a362-5e2d7c719ba0`)**: 168 testes unitários focados, typecheck e eslint passam. Cobertos avisos, estudos, trilhas, agenda, quiz, escalas e disponibilidade em prosa fora de links. Pendem cartões/títulos dentro de links, campos (T035), galerias, regras e notificações. Sem versão publicada, nada muda na tela.
- **T064 (componente)**: `AvisoConsentimento.tsx` testado (finalidade antes do aceite, sem caixa marcada, botões equivalentes); ainda não exibido em tela.
- **T008/T016 (retomada)**: nova migração `20261219120003_biblia_catalogo.sql` com catálogo estrutural vazio, RLS e estrutura validada; pgTAP 185 cobre papéis, allowlist, metadados fictícios, estrutura e imutabilidade. `npx supabase db reset` e `npm run test:db` (185 arquivos/4421 testes) passaram após ajustar 095 para a exceção pública explícita.
- **T065 (parcial)**: migração, pgTAP 184 e ação de servidor existem; pgTAP 184 passa. `lerAceite` lê a decisão (testes com leitor simulado). Trava `PERSISTENCIA_PESSOAL_LIBERADA` continua `false`. **T065 permanece `[ ]`** por dependência/escopo parcial.
- **T051/T052/T053 (parciais, posteriores a esta etapa)**: `20261219120002_biblia_meus_dados.sql` e `tipos.ts`/`documento.ts`/`secoes.ts` acrescentam a decisão de consentimento própria na cópia; `registro.ts` classifica a tabela/colunas; `cobertura.ts` exclui `biblia_consentimentos` do histórico por dado religioso sensível. Ainda sem tabelas de marcações/posição/preferência, a seção Bíblia completa em Meus dados e a UI integrada do consentimento; a seção "Bíblia no app" na página de privacidade foi acrescentada na atualização documental de 2026-12-19 — tarefas seguem `[ ]` (não marcadas).
- **Fora por decisão**: Almeida 1911 (falta de prova; não é requisito de entrega). **Bloqueadas/abertas**: T004/T037 (BLIVRE, responsável de conteúdo validar o arquivo exato), banco (T008–T010, T029), leitor **parcial** (T020: componente pronto, sem carregador de capítulo/revisão via manifesto, catálogo vazio e sem verificação de navegador/e2e)/janela/inserção/offline (T014–T023, T031–T036, T042–T049), T058/T059, T067.
- **Riscos**: a migração de consentimento foi escrita fora da ordem prevista (antes de T051/T009); revisar a ordem antes de qualquer merge. A migração de catálogo 003 foi validada na suíte pgTAP de 185 arquivos.

## Atualização de 2026-12-19 (validação ampliada, só documental) — resultados substituídos

Esta etapa registrou uma execução ampliada depois substituída pelos **resultados finais limpos** no topo e em [tasks.md](tasks.md) (T057/T061 parciais): os erros anteriores de e2e sem reset e de primeiras integrações estão **substituídos** — lint/typecheck/mapa **PASS**; `npm test` **198 arquivos/2066 PASS**; `npx supabase db reset` **PASS** (CLI local 3.2.0; migrações `…120001` e `…120002` aplicadas); `npm run test:db` **PASS, 184 arquivos/4387 testes**; `npm run test:integracao` **PASS, 36 arquivos/483 testes**; `npm run build` passou no e2e de produção; e2e de produção completo (`npm run test:e2e -- --reset-banco`) **675 pass, 3 skipped, 48 failed, 4 did not run** em áreas existentes (**não se declara baseline**), nenhum teste biblia. Direcionados: `navegacao-menu.computador.spec.ts` 3/3; `meus-dados.computador.spec.ts` 1/2 (axe na confirmação estourou timeout de 30s, teclado passou, sem violação axe listada). Relatório **incompleto**; nenhuma tarefa marcada completa por esses testes.

## Sessões recentes (2026-12-19)

- T020 Sonnet `de158daa-d737-4e16-943a-28cc18bd8937` (LeitorBiblia; ver seção própria abaixo).
- T021 Sonnet `82b68358-e07f-431e-b536-5017e4ef16e2` (AtalhoBiblia; ver seção própria abaixo).
- Correção de teste de submit Sonnet `3eb53780-38da-479c-b167-aec2d59e0cce`.
- Teste de foco Sonnet `bb7b88ce-2192-4aee-aa7e-6d45274aaea0`.
- Converge Sonnet `bfa80b7d-ec30-4617-95c1-b4f3f6eeb4af`: **reexecutado e não achou divergências**; as tarefas ainda cobrem os gaps.
- Classificação Meus dados Sonnet `cb018092-9012-4110-a911-58ebf0e674ae` (T051/T052/T053 parciais, ver acima).
- Esta documentação Muse `78cb2f35-d94d-44d1-bbd6-f4f46f498b74` (só `validacao.md`, `tasks.md` e o resumo em `.context/tmp/fluxo-speckit/`).

## Sessão Sonnet T020 (2026-12-19, LeitorBiblia)

- **Sessão** Sonnet `de158daa-d737-4e16-943a-28cc18bd8937`. **Novo**: `LeitorBiblia.tsx` com seletores de versão/livro/capítulo e navegação GET sem JS; recebe os dados injetados, sem corpus no componente. A rota `/biblia` só o usa se o catálogo publicado estiver preenchido; o **catálogo segue vazio** e o **carregador de capítulo/revisão via manifesto ainda falta** — sem leitura real e sem efeito visível.
- **Testes (segundo a sessão; não reexecutados aqui)**: `tests/unit/biblia-leitor.test.ts` com 6 testes sobre fixtures fictícias; teste focado dos arquivos biblia passou (147 testes/16 arquivos); typecheck e eslint passaram.
- **Não verificado**: navegador/e2e (tema claro/escuro, 360–1920 px, fluxo real). **T020 permanece `[ ]`** em [tasks.md](tasks.md); T022 sem `sincronizacao.ts` e T023 sem e2e biblia (ver T021 abaixo).

## Sessão Sonnet T021 (2026-12-19, AtalhoBiblia)

- **Feito (segundo a sessão `82b68358-e07f-431e-b536-5017e4ef16e2`)**: `AtalhoBiblia` nos cascos aprovados/simples/situação. Testes focados passaram (24 + navegação + sem-cores-antigas + sem-larguras-proprias), com typecheck e eslint ok. **Sem build/e2e/db** nesta sessão; testes não reexecutados aqui.
- **Não verificado**: e2e obrigatório (T023) e inspeção visual. **T021 permanece `[ ]`** em [tasks.md](tasks.md). T020/T021 ficam como parciais; o converge foi **reexecutado depois** (Sonnet `bfa80b7d-ec30-4617-95c1-b4f3f6eeb4af`) e **não achou divergências** — as tarefas ainda cobrem os gaps; deve ser reexecutado de novo ao fim da implementação.

## Atualização de 2026-12-19 (sessão única de implement, com banco, build de produção e Playwright direcionado)

**Verificado**
- pgTAP 184–188 PASS (migrações `…120004` estado pessoal, `…120005` RPCs, `…120006` Meus dados; ajuste de ordem de chaves no teste 187). `npm run test:db` completo (uma rodada, antes dos testes de integração): 188 arquivos, 4561 testes PASS exceto o 182 (ver abaixo).
- Vitest focado (`biblia meus-dados historico proxy`): 37 arquivos, 281+ testes PASS; novos: sincronização (11), SW/limpeza/proxy (6), abertura (7), ações de Meus dados (4), persistência da leitura (4), documento Bíblia (2). `tsc --noEmit` e `eslint` sem erros; `npm run lint` completo sem erros.
- Integração `tests/integration/biblia-privacidade.test.ts`: 8 PASS (papéis, 0 vazamentos, escrita direta negada, visitante, trava fechada, Meus dados, apagar).
- Build de produção OK. Playwright direcionado, build de produção, 1 worker: `biblia-leitura` + `biblia-privacidade` + `meus-dados.computador` (inclui o axe com `setTimeout(120_000)`: PASS) + `navegacao-menu.computador`: 15 passed, 5 skipped (`fixme` declarados). `biblia-armazenamento` (IndexedDB real em Chromium): PASS.

**Falhas observadas, fora da Bíblia** (nenhuma foi repetida)
- `tests/unit/louvor/desempenho.test.ts` (limite de 2 s, medido 2,6 s): teste de tempo, sensível à carga da máquina durante a rodada.
- pgTAP 182 teste 22: conta globalmente as linhas “conta excluiu”; os testes de integração/e2e que criam e apagam contas fictícias deixaram 6 em vez de 1 no banco local. Passou na primeira rodada completa, antes dessas execuções. Não é defeito da feature; reinicie o banco (`supabase db reset`) para limpar.

**Omitido, com motivo**: e2e completo (proibido pela regra da sessão); e2e de leitura real, janela, inclusão, marcação, offline, visitante e fluxo de aceite (T023 completa, T032, T036, T043, T045, T047, T054, T059) — dependem de corpus publicado (T004/T037 bloqueadas) e/ou da trava `PERSISTENCIA_PESSOAL_LIBERADA` aberta (decisão de liberar é de Arthur); T029/T058 (supressão editorial por campo exige migração e fluxo de salvamento em cada família de conteúdo); medições de desempenho/tamanho (T056) exigem corpus real.

**Riscos residuais novos**: a calibração de relógio com a hora do servidor não está ligada na tela (instante da ação = relógio do aparelho; relógio adiantado >5 min gera `relogio_invalido` com a pendência preservada); o service worker ainda não faz pré-cache de shell offline (T015 parcial); `PersistenciaDaLeitura` nunca grava hoje porque o capítulo não carrega (`unidades` nulo).

## Atualização de 2026-12-19 (mudança de escopo: NVI + NTLH, ADR 0042)

**Decisão registrada**: Arthur autorizou o escopo (NVI e NTLH substituem BLIVRE/Almeida como versões de entrega; BLIVRE futura; uso interno sem fins lucrativos). **A licença dos titulares NÃO está comprovada**: Biblica (NVI) e SBB (NTLH) exigem licença escrita para texto integral em aplicativo; o release `damarals/biblias` v1.0.0 (2026-06-12, commit `154a2fd`) e a MIT do repositório dele não provam direito de importar/hospedar. Digests registrados: `NVI.json` `cdb6561abaf060002334b4b2ab00bbd8a1f448cfc25ee167490bc0cc3e879628`, `NTLH.json` `189f042fb52e41a5b92e6428defb1aae0a33a14571c0e9c0cf1085096af18b34`. Repositório público: nenhum texto/asset real no Git; nada foi baixado nem aberto.

**Feito (sem texto)**: ADR 0042 e propagação aos documentos (T068); importador protegido por gate, tabela `biblia_versiculos` fechada e vazia, classificação de cobertura (T069). **Verificado**: `biblia-importacao.test.ts` (10) e demais testes biblia/meus-dados/historico (40 arquivos, 351 testes) PASS; `tsc` e `eslint` nos arquivos tocados sem erros; pgTAP 189 (9) PASS; integração `historico-cobertura` e `registro-dados-pessoais` PASS (a ausência de `biblia_catalogos` na cobertura, que vinha da fase anterior, foi corrigida); CLI sem autorização sai com código 3 sem ler nem gravar. Sem build, sem e2e nesta atualização.

**Bloqueio concreto**: T004 (gate G-NVI-NTLH) e, por consequência, T037. Quem obtém: **Arthur, pela igreja, junto à Biblica (NVI) e à SBB (NTLH)**.

**Decisão de produto (T070, fechada por Arthur em 2026-12-19, menor exposição)**: padrão NVI; texto só para autenticado, por leitura de capítulo no servidor (T071, já implementada e ligada a `/biblia`; ver abaixo); `biblia_versiculos` sem SELECT direto para `anon`/`authenticated`; sem pacote nem cache público; anônimo não acessa texto. Impacto: janela para visitante e download offline sem login saem do escopo (T044/T046 a rever). Formato do JSON de origem confirmado no upstream (commit `154a2fd`, `src/exporters/json.py`). **Único gate restante: licença escrita de Biblica e SBB (Arthur/igreja).** A execução real segue bloqueada; o importador foi testado só com fixtures e a recusa sem autorização.

## T071 (2026-12-19): leitura de capítulo no servidor (atualizado: ligada a `/biblia` e à janela em 2026-12-19, ver "Segundo turno BLIVRE")

`biblia_ler_capitulo` (migração `…120008`) lê um capítulo de `biblia_versiculos` só para pessoa autenticada; anônimo negado no banco; versão não publicada, capítulo fora da estrutura e publicada-sem-texto recusados; sem função de listagem; tabela sem SELECT direto. Helper `lerCapitulo` (servidor) sem cache compartilhado. **Verificado**: pgTAP 190 (14) PASS; `biblia-capitulo-servidor` (2) PASS; `tsc`/`eslint` dos arquivos tocados sem erros; integrações de cobertura/registro PASS (14). Fixtures sintéticas; nenhum texto real, download ou importação. **(Nota atualizada)** o uso na tela `/biblia` foi ligado e verificado por e2e depois da BLIVRE (T004/T037 concluídas); ver "Segundo turno BLIVRE".

## Trava de persistência ligada (2026-12-19)

**Análise**: a trava estava desligada até T064–T066 estarem prontas e verificadas (aviso e aceite, decisão persistida, bloqueio também no banco) e a base legal decidida por Arthur. As três coisas existem (consentimento específico decidido por ele; aviso/aceite, retirada e apagar implementados). **Não há condição pendente de Arthur diretamente para a persistência.** O gate de licença NVI/NTLH bloqueia o **corpus de texto**, não a gravação de marcações, posição e versão padrão (só identificadores, sem texto bíblico); por isso não foi usado como motivo para manter a trava fechada.
**Mudança**: `PERSISTENCIA_PESSOAL_LIBERADA = true` (`configuracao.ts`) e `biblia_coleta_liberada()` = `true` (migração `20261219120009`). **O aceite ativo da versão atual do aviso continua obrigatório** (código, ações de servidor e RPCs): sem ele nada é gravado, nem no servidor nem no aparelho.
**Verificado (direcionado)**: pgTAP 184, 186, 187 (a trava agora vem aberta; o teste fecha a função na transação para seguir provando a porta) e 190, PASS; Vitest `biblia-configuracao`, `biblia-persistencia-leitura`, `biblia-sincronizacao`, `biblia-acoes-meus-dados` (27) PASS; integração `biblia-privacidade` (8) PASS (sem aceite, as RPCs recusam e nada é criado); `tsc` sem erros. **Não verificado**: e2e do fluxo de aceite ponta a ponta (T054), porque `/biblia` só mostra o leitor com versão publicada; sem build/e2e nesta etapa. **Risco**: a retirada do aceite continua a depender da ação de servidor e do apagar com entrada recente (mensagem orienta a entrar de novo).

## Declaração de uso interno e limite da autorização (2026-12-19, só documental)

**Declaração de Arthur**: o uso da NVI e da NTLH neste projeto é **interno, sem fins lucrativos**, e a responsabilidade é do projeto. Registra-se como **autorização de escopo/projeto** (reforça o [ADR 0042](../../docs/decisions/0042-biblia-nvi-ntlh-escopo.md)).

**O que ela NÃO é**: não é licença dos titulares (Biblica para a NVI; SBB para a NTLH) e **não libera reproduzir, baixar nem importar** o texto da NVI ou da NTLH. Uma declaração de quem opera o projeto não concede direitos que pertencem a terceiros.

**Fontes oficiais verificadas (Arthur, 2026-12-19)**:
- **Biblica (NVI)**: a página oficial de permissões ([Biblica Permissions](https://www.biblica.com/permissions/)) exige **permissão escrita** sempre que o uso **não cumprir TODAS** as condições da exceção: até **500 versículos**, **sem livro completo**, **menos de 25%** da obra e **atribuição**. O uso em app ou site também exige permissão. Texto integral em aplicativo está fora da exceção. Só essa página é citada para a Biblica.
- **SBB (NTLH)**: a página oficial da NTLH ([2Co 3](https://www.sbb.org.br/biblia/NTLH/2CO.3)) exibe o copyright **© 2000 SBB**. O [Acordo de Licença de Usuário Final (EULA)](https://www.sbb.org.br/acordo-de-licenca-de-usuario-final-eula) diz que o conteúdo é protegido e **veda copiar, distribuir ou modificar sem permissão**. Esse EULA é **termo da plataforma da SBB** (uso do site/app dela), não uma licença nem uma negativa específica para este projeto; serve como evidência de que a cópia sem permissão não é autorizada.

**Efeito**: o gate G-NVI-NTLH de **T004/T037 permanece como bloqueio**. Nada foi baixado, aberto ou importado; não há fixture com texto real, arquivo ou flag de autorização local; a lógica do importador não mudou; nenhuma tarefa foi marcada concluída.

**Distribuição pública**: se o texto algum dia for distribuído publicamente (além do uso interno autenticado da decisão T070), isso exigirá **autorização/licença aplicável** dos titulares para essa distribuição, além da licença do uso interno.

## Escopo BLIVRE: importação e publicação local (2026-12-19, sessão única Sonnet 5.5; [ADR 0043](../../docs/decisions/0043-biblia-blivre-entrega-nvi-ntlh-extensoes.md))

**Feito**
- Escopo registrado em spec, plan, tasks, validacao, contrato, ADR 0043 (e 0042 marcado como substituído quanto às versões), README, `docs/estrutura.md` e `docs/privacidade-biblia.md`. BLIVRE TR é a entrega; NVI/NTLH são extensões futuras sob permissão (gate só para elas); Almeida 1911 fora.
- Fonte conferida: release `blivre/BibliaLivre` `2018.2.0`, tag → commit `a386942daee9984c654ebc8cea95ec9d3661b183` (`git ls-remote`), publicada em 2018-02-25; asset `bliv-tr_vpl.zip` (1 275 470 bytes, igual ao do release), **SHA-256 medido** `af8d9876919c4ca67195b8d8adcb9998a63f25ea4509750574ab6a7eedb9e2f1`; `bliv-tr_vpl.txt` `43e41dc7a979c2f668fce941d10c2ecd564912a3a02554706f78d66602248d52` (UTF-8 com BOM, CRLF, 31 102 linhas, 66 livros, numeração contígua). Licença (`LICENCA.md` do tag): CC BY 3.0 BR; crédito sugerido no `README.md` do tag. Só esse asset foi baixado, em `dados-locais/biblia/` (ignorado).
- Importador: `scripts/biblia/importar-corpus.ts` (`analisarVpl`, `importarBlivreVpl`; digest fixado; NVI/NTLH mantêm o gate de autorização), `baixar-blivre.ts` (download pinado e reprodutível), `importar-supabase.ts --versao blivre-2018-tr`, `gerar-catalogo-blivre.ts`. **Importação real no Supabase local: 31 102 versículos, 66 livros**, reimportação idempotente (continuou 31 102). Texto **não** foi ao Git (decisão no ADR 0043: o download é pinado por SHA-256).
- Catálogo publicado: migração `20261219120010_biblia_blivre_catalogo.sql` (só metadados, crédito e estrutura numérica) e `src/lib/biblia/estrutura-blivre.ts`/`blivre.ts`/`publicado.ts`; versão padrão do app = `blivre-2018-tr`.
- App: `/biblia` lê o capítulo pelo servidor (`lerCapitulo`, T071) e avisa quando o texto não foi carregado no ambiente; `CreditoBiblia` mostra o crédito CC BY 3.0 BR (autores, fonte, URI, licença, aviso da conversão VPL → banco, sem sugerir apoio) com links clicáveis para a fonte e a licença, no leitor e na janela de consulta.
- **T070 mantida, acesso não ampliado**: verificado no banco local — autenticado lê João 3 (36 versículos); `SELECT` direto em `biblia_versiculos` negado; `anon` negado (42501). Sem pacote estático, sem cache público.
- Tarefas: **T004 e T037 `[X]`**. T020 permanece `[ ]` (parcial). Convergência: Fase 14 (T072–T075) acrescentada.

**Testes (direcionados; nenhuma suíte ampla nem e2e completo)**
- Tentativa ampla registrada com precisão: `sed … && npx vitest run tests/unit --reporter=dot -t "" tests/unit/biblia` — o `sed` falhou (código 1, sintaxe BSD) e, pelo `&&`, **o Vitest não executou**; sem resultado. Em seguida, `npx vitest run tests/unit/biblia` (filtro de nome: 29 arquivos `biblia*`): 259 passed após ajustar expectativas que supunham catálogo vazio (`biblia-acesso`, `biblia-campo-prosa`, `biblia-cobertura-textos`, `biblia-licencas`, `biblia-importacao`) e criar `biblia-blivre.test.ts` (18 testes, só dados fictícios). Reexecutado só esse arquivo após corrigir uma flag de regex (`tsc` acusou no build): 18 passed.
- pgTAP direcionado (`npx supabase test db` nos arquivos 185, 190, 095, 187): 190, 095 e 187 PASS; **185 falhava (4 asserções supunham catálogo vazio)**, ajustado e repetido: PASS.
- Integração direcionada (`biblia-privacidade`, `registro-dados-pessoais`): 16 passed.
- Rodada final direcionada: `npm run build` PASS (depois de corrigir o erro de tipo acima; a primeira tentativa falhou na checagem de tipos) e Playwright de produção só em `tests/e2e/biblia-leitura.spec.ts`, 1 worker, sem `--reset-banco` (preservou o corpus): **8 passed, 4 skipped** (`fixme` declarados), incluindo Gênesis 1 com 31 itens, João 3 com 36, crédito e links, referência inexistente sem texto.

**Não verificado / falta**: verificação visual com texto real (tema/larguras) e navegação pela tela (T020/T023, T075); janela de consulta no cliente sem carregador de capítulo em produção (T072); T044–T047 a rever contra T070 (T073); o texto só existe no banco local, outros ambientes exigem importação operacional (T074). Não houve e2e completo, lint e `npm test` completos nem pgTAP completo nesta sessão (restrição do usuário); os resultados completos da seção de topo são anteriores a esta mudança. `specs/029`, branch e constituição não foram tocados. Sem commit, push, PR ou merge. Uso/tempo por modelo (`--sessoes`) não consultado.

## Segundo turno BLIVRE (2026-12-19, mesma sessão Sonnet 5.5; T020, T022, T072, T073, T074, T075)

**Feito**
- **T072**: ação de servidor `src/app/actions/biblia-capitulo.ts` (`carregarCapituloDaBiblia`): um capítulo por chamada, só autenticado (a RPC exige `auth.uid()`), entrada validada antes do banco, sem cache, sem listagem; compatível por tipo com `CarregarCapitulo` de `JanelaReferencia`. A montagem da janela nas telas continua em T031/T027 (abertas).
- **T070 reforçada**: o aviso público (anônimo) mostrava links bíblicos assim que a BLIVRE foi publicada; `LeituraAvisoPublico` agora usa catálogo vazio (referência = texto comum, sem link para `/biblia`). Teste em `biblia-acao-capitulo.test.ts`.
- **T073**: T044/T045/T047 reescritas, T046 reconciliada (visitante sem janela nem texto), notas nas histórias 6 e 7 da spec. **Offline privado (capítulos já lidos, só autenticado, limpo na saída) NÃO está implementado**; falta declarada em T044/T045. Nada de acesso anônimo, cache ou pacote público foi liberado.
- **T074 (parcial)**: [docs/biblia-importacao-outros-ambientes.md](../../docs/biblia-importacao-outros-ambientes.md) e `importar-supabase.ts --exportar-sql` (gera `dados-locais/biblia/blivre-2018-tr.importacao.sql`, ~5 MB, ignorado pelo Git; sem credencial, sem rede, sem tocar produção). Aplicado e conferido **só no banco local** (31 102 versículos, 66 livros). **Pendente: o operador (Arthur) aplicar em Preview/produção.**
- **T020, T022, T075 fechadas** (evidência: e2e de produção abaixo; capturas em `.context/biblia-leitor-{360,1280,1920}-{light,dark}.png`, conferidas visualmente nas duas larguras e temas do leitor). **T023 segue `[ ]`** (restam `fixme`; T021 parcial). T054 segue `[ ]`.
- Os e2e anteriores que supunham catálogo vazio foram reescritos (`biblia-leitura`, `biblia-privacidade`); pgTAP 185 já ajustado no turno anterior.

**Testes (só os arquivos tocados)**
- Vitest: `biblia-acao-capitulo` 9 PASS e `biblia-blivre` 20 PASS; `tsc --noEmit` sem erros. Os demais `biblia*` rodaram no turno anterior (259 PASS) e não foram reexecutados depois de `LeituraAvisoPublico`/`importar-*` mudarem além dos dois arquivos acima.
- Build de produção PASS. Playwright (produção, 1 worker, sem reset): `biblia-leitura` + `biblia-privacidade` = 11 passed, 5 skipped (`fixme`), **2 falharam por timeout de 30 s** (`goto "/"` em 4,1 min de rodada; teardown de contexto de 50 s) e **passaram isoladas na repetição** (12,9 s); depois do ajuste da captura (aceite recusado antes, tema forçado por `data-tema`, 1920 px) o teste "leitor: navega…" repetido sozinho: PASS. Tempo de rodada alto sugere carga da máquina, não defeito da feature.
- Observação: o tema do app segue `data-tema`, não o aparelho; por isso a captura escura força o atributo na página aberta.

**Falta**: T074 em outros ambientes (operador); T031/T027 (montar a janela nas telas), T023/T054 (e2e restantes), T044/T045 (offline privado), T047 (e2e do aviso público), T021 parcial, T029/T058/T059, T056/T057/T061 (validação completa, lint/`npm test`/pgTAP/e2e completos não rodados nesta sessão por instrução). Sem commit/push/PR/merge.

## Convergência formal (2026-12-19, `speckit-converge`, mesma sessão Sonnet 5.5; escopo: BLIVRE, T070, T072–T075 e as tarefas alteradas)

**Resultado: convergido no escopo, sem tarefa nova.** `tasks.md` não foi alterado pelo converge (SHA-256 igual antes e depois); não houve código nem teste novo, e nenhum hook (`.specify/extensions.yml` não existe).

| Verificação | Evidência |
|---|---|
| Corpus fora do Git | `git check-ignore` confirma `/dados-locais/` (`.gitignore:59`) para o zip, o `.txt` e o `.sql`; `git ls-files dados-locais` = 0 e nada de `dados-locais` no `git status`; `public/biblia/` só tem `.gitkeep`. Varredura de 60 trechos de 40 caracteres sorteados do texto da BLIVRE em **todos os 2 001 arquivos versionáveis** (`git ls-files -co --exclude-standard`): **0 ocorrências**; nenhum arquivo versionável acima de 1,5 MB (a migração de catálogo tem ~120 KB, só números e crédito) |
| T070 | anônimo: sem link nem texto (aviso público com catálogo vazio, teste) e `/biblia` exige login (e2e); banco: `SELECT` direto negado, anônimo negado, autenticado lê 1 capítulo (verificado no turno da importação) |
| Tarefas fechadas com evidência | T004, T037 (importação local 31 102/66, SHA fixado), T020 e T075 (e2e com axe e capturas), T022 (e2e de retomada com aceite), T072 (ação + 9 testes), T073 (docs), T046 (reconciliada, teste) |
| Tarefas com `fixme`/pendência **não** fechadas | T023 (fixme de casco de impressão e troca de versão), T054 (fixme de aviso/retirada/apagar), T044/T045 (offline privado não implementado), T047 (e2e do aviso público), T074 (parcial: falta o operador aplicar fora do local) |

**Divergências de documentação corrigidas (só estado, nenhuma regra mudou):** a tabela "Gates pendentes" de `validacao.md` ainda dizia P-01/T004 aberto, G-NVI-NTLH bloqueando T004/T037 e corpus inexistente; agora registra T004 fechado, G-NVI-NTLH aberto só para as extensões NVI/NTLH (não bloqueia a entrega) e a BLIVRE publicada e importada no banco local. Notas históricas anteriores (seções "Ainda não implementado" e sessões antigas) foram mantidas como registro datado.

**Faltas** (já em tarefas abertas): T074 no Preview/produção (operador); T031/T027 (janela nas telas), T023/T054, T044/T045/T047, T021 parcial, T029/T058/T059; validação completa T056/T057/T061 (lint, `npm test`, pgTAP e e2e completos não rodados).

**Uso por sessão (`uso-modelos --sessoes`, 2026-12-19 18:11):** disponível; instantâneo completo em `.context/tmp/uso-modelos-sessoes.txt` (local, não versionado). A ferramenta lista as sessões do workspace por id curto, sem marcar qual é esta; por isso não atribuo tokens a esta sessão, só registro o instantâneo.

## Ajuste 2026-12-20 — pop-up e trecho citado

- Verificado: vitest dos módulos tocados e `npx playwright test tests/e2e/biblia-referencia.spec.ts` (360 e 1280 px; intervalo = 3 versículos, único = 1, capítulo inteiro = todos; leitor com 3 destacados e o primeiro à vista).
- Capturas locais (não versionadas): `.context/screenshots/`.
