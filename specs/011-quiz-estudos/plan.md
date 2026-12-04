# Plano de Implementação: Quiz dos Estudos

**Branch**: `011-quiz-estudos` | **Data**: 2026-12-04 | **Status**: Implementada | **Spec**: [spec.md](spec.md)

**Entrada**: Especificação em `specs/011-quiz-estudos/spec.md`

## Resumo

Décima primeira funcionalidade do app IM Butantã: quem gerencia um estudo acrescenta a ele um **quiz de múltipla escolha**
(até 20 perguntas, de 2 a 5 alternativas, uma correta, explicação opcional) e os leitores o respondem no celular, vendo na
hora "Você acertou X de Y" com a correção de cada pergunta. O quiz é ferramenta de estudo: pode ser refeito sem limite, não
tem ranking nem tempo, e cada pessoa vê **só o próprio resultado**; quem gerencia vê apenas um resumo (pessoas e média),
mostrado só a partir de três respostas.

A stack **não muda** (Next.js 16 + Supabase + Vercel) e **nenhuma dependência nova** entra. O quiz **herda** o acesso do estudo
da 010 (a regra de leitura é a mesma função `pode_ler_estudo`, sem segunda cópia) e acrescenta o que é **novo**:

> **(1) Um gabarito que o leitor não consegue ler nem pela API. (2) Uma correção e uma pontuação calculadas só no banco, com
> envio idempotente e recusa limpa quando o quiz muda. (3) Resultados que pertencem só à pessoa, com resumo anônimo.** Por isso
> o plano trata o **sigilo do gabarito**, a **integridade da pontuação** e a **privacidade dos resultados** como o centro do
> desenho, e a constituição já classifica o quiz como **área de teste obrigatória**.

Pontos centrais (detalhes em [research.md](research.md)):

- **Gabarito em tabela fechada** (D1): a alternativa correta e a explicação ficam em `gabaritos_quiz`, **sem permissão de leitura
  para ninguém**; só funções `security definer` a leem. Não há "permissão por coluna" para alguém desfazer sem querer.
- **Correção no banco** (D2): `enviar_tentativa_quiz` recebe as respostas, confere, calcula e grava só a **pontuação**; o app
  nunca guarda quais alternativas foram marcadas.
- **"O quiz mudou" = versão** (D3, D7): `versao` (uuid) muda em todo salvamento, publicação e despublicação; o envio compara a
  versão sob trava (`for share` × `for update`), então nada é contado contra perguntas que já não existem.
- **Envio idempotente** (D6): o identificador da tentativa nasce no aparelho e é a chave primária; reenvio e duplo toque contam uma vez.
- **Privacidade** (D8, D14): `tentativas_quiz` só é legível pelo dono (nem administrador); `resumo_quiz` devolve números apenas com
  **3 ou mais pessoas** (da versão atual), senão só `suficiente = false`.
- **Respostas em andamento no aparelho** (D9): `localStorage` preso a pessoa + quiz + versão, apagado ao enviar, ao mudar o quiz e ao sair.
- **Prévia = mesma tela** (D12): `corrigir_previa_quiz` corrige sem gravar; os componentes de responder e de resultado são **os mesmos**.
- **Edição "tudo ou nada"** (D4): `salvar_quiz` regrava o quiz inteiro na mesma transação; só em rascunho; completude exigida só ao publicar.
- **Prova do acesso em três camadas** a partir dos **mesmos 13 papéis** da 010 ([contracts/matriz-permissoes.md](contracts/matriz-permissoes.md)),
  mais **24 regras novas (Q1 a Q24)** e **7 sabotagens**.

## Contexto Técnico

**Linguagem/Versão**: TypeScript 5.x em Node.js 22 LTS; SQL (Postgres 15+ do Supabase), igual à 001 a 010

**Dependências principais**: as da 001 a 010 (Next.js 16, React 19, `@supabase/supabase-js`, `@supabase/ssr`, Tailwind CSS,
Zod). **Nenhuma dependência nova**, nem extensão no banco: botões de opção nativos, `localStorage` do navegador, `uuid` pelo
`crypto.randomUUID()` do navegador.

**Armazenamento**: Supabase Postgres: 5 tabelas, 1 tipo, 1 visão e 10 funções novas (8 públicas e 2 internas) (ver [data-model.md](data-model.md)). Nada em
Storage, nada em disco. No aparelho: `localStorage` (respostas em andamento, sem texto das alternativas).

**Testes**: Vitest (lógica do editor, validação, pontuação, rascunho local, erros), pgTAP via `supabase test db` (matriz de
acesso, correção, privacidade, ciclo de vida), Vitest com sessões reais do `supabase-js` (acesso pela API, gabarito
inalcançável, corrida e idempotência), Playwright (fluxos e acesso nas telas, celular emulado, axe).

**Plataforma alvo**: navegadores móveis modernos (Chrome Android, Safari iOS) e desktop; PWA

**Tipo de projeto**: aplicação web única (Next.js com o Supabase como backend)

**Metas de desempenho** (CS-010): primeira pergunta em ≤ 2 s depois do toque em "Fazer quiz" e resultado em ≤ 2 s depois do
envio, em conexão móvel comum: **uma** consulta traz as perguntas e alternativas (≤ 100 linhas); o envio é **uma** chamada a
uma função (≤ 20 respostas)

**Restrições**: custo zero; somente online (o quiz não funciona sem conexão, mas **não perde** as respostas); pt-BR; WCAG AA;
mobile-first (360 px sem rolagem lateral); dados mínimos (único dado pessoal novo: a pontuação de cada tentativa com a data e
a pessoa dona; `criado_por` é só referência); datas no formato brasileiro e fuso America/Sao_Paulo; **o gabarito nunca sai do
banco antes do envio**

**Escala/Escopo**: dezenas de ministérios, centenas de pessoas, ~40 estudos por ano, no máximo 20 perguntas × 5 alternativas por
quiz; 3 telas novas, 1 tela ajustada (estudo) e 1 ajustada (gestão do estudo); **sem rota nova no menu**

### Limites gratuitos e o que acontece ao ultrapassar (constituição VI)

Nenhum serviço novo. Os limites da 001 continuam valendo. Impacto, **bem menor que o dos estudos** (só texto e números):

| Serviço | Limite relevante | Impacto desta funcionalidade |
|---------|------------------|------------------------------|
| Supabase Postgres (500 MB) | espaço do banco | Quiz típico (10 perguntas × 4 alternativas) ≈ **8 KB**; pior caso (20 × 5, explicações cheias) ≈ 40 KB. Tentativa ≈ **100 bytes**. Estimativa exagerada: 300 pessoas × 40 quizzes por ano × 5 tentativas = 60 mil linhas ≈ **6 MB por ano**; o esperado é menos de 1 MB. Sem gatilho de espaço necessário; conferir "Uso do banco" junto com a revisão trimestral que a 010 já previu. Ao estourar de fato, o Supabase pausa escritas (o alerta da 010, ~300 MB, vem bem antes) |
| Supabase (tráfego de saída, 5 GB/mês) | banda | Só texto: ≈ 10 KB por abertura de quiz e < 2 KB por envio. 300 pessoas × 3 aberturas × 40 quizzes por ano ≈ 36 MB por ano. Irrelevante |
| Vercel Hobby | tempo de execução das funções | Duas chamadas curtas por tentativa (abrir e enviar), ≈ 50 ms de banco cada; sem processamento pesado |
| Navegador (`localStorage`, ≈ 5 MB por origem) | espaço local | Cada resposta em andamento ≈ 400 bytes (ids e índice); sem risco. Se estiver indisponível, o quiz funciona e o app avisa |

## Verificação da Constituição

*Portão: deve passar antes da Fase 0. Reavaliado após o design da Fase 1.*

| Princípio | Avaliação | Como o plano atende |
|-----------|-----------|---------------------|
| I. Mobile-first, PWA, pt-BR, WCAG AA | ✅ | Bloco "Quiz" em **2 toques** (início → Estudos → estudo, no fim da página; máx. 3). Uma pergunta por tela, botões de opção nativos com alvo ≥ 44 px, progresso em texto com `aria-live`, foco no enunciado ao trocar e no título do resultado, **acerto e erro por símbolo + texto + cor**, editor com **subir/descer** em vez de arrastar, rótulos visíveis e erro junto do campo; teste axe e só teclado nos testes (D17) |
| II. Simplicidade e YAGNI | ✅ | **Sem dependência nova**, sem serviço novo, sem área nova no menu: o quiz é uma peça do estudo; sem ranking, tempo, limite de tentativas, embaralhar, outros tipos de pergunta, certificado ou exportação; sem tarefa agendada. As peças fora do padrão da 010 (tabela de gabarito, versão, idempotência por chave do cliente) estão justificadas em "Complexidade" |
| III. Robustez onde importa | ✅ | Salvamento **atômico** (`salvar_quiz`); transições fechadas e com `for update`; correção e pontuação **só no banco**; envio **idempotente** e **sob trava** contra a mudança do quiz (D6, D7); erros com código estável em pt-BR; **nada se perde** na tela em falha, nem as respostas no aparelho; excluir apaga tudo por cascata |
| IV. Testes automatizados | ✅ | **Quiz é área obrigatória.** Matriz de 13 papéis × 8 quizzes em 3 camadas, controle positivo em toda negação, prova de que o teste roda como a pessoa, **24 regras novas** e **7 sabotagens** antes do PR (ver "Estratégia de testes"). Os conceitos novos (sabotagem, controle positivo, simultaneidade) são explicados abaixo e em [matriz-permissoes.md](contracts/matriz-permissoes.md) |
| V. Privacidade/LGPD | ✅ | Dado pessoal novo: a **pontuação de cada tentativa com data e dono**, justificado na spec (RF-020, RF-033) e **só visível ao dono**; **não guarda quais alternativas** foram marcadas; resumo anônimo só com ≥ 3 pessoas **no banco**; exclusão da conta apaga os resultados (`on delete cascade`); sem ranking nem comparação; respostas em andamento só no aparelho e apagadas ao sair; acesso por papel **no banco**; conta pendente nunca lê |
| VI. Custo zero | ✅ | Nenhum serviço novo; consumo **estimado e desprezível** na tabela acima; nada de mídia |
| VII. Documentação pt-BR | ✅ | ADR 0019 (gabarito em tabela fechada, versão do quiz, resultados do dono e resumo com mínimo de três) a escrever na implementação; comentários com o porquê; `docs/estrutura.md` e README atualizados |
| Migrações automatizadas (constituição 1.3.0) | ✅ | 8 migrações novas pelo workflow `migracoes.yml` (ADR 0005); **nenhuma migração existente é editada** e **nenhuma função existente é redefinida** (reaproveita `exigir_gestor_estudo` e `pode_ler_estudo` da 010) |
| Fluxo de branches | ✅ | A 010 já foi mesclada em `develop` (PR #24, squash `fa906c8`, conferido em 2026-12-04). A branch `011-quiz-estudos` ainda **não foi criada**: sai de `develop` ao começar a implementação (as pastas de spec já criadas vão junto). Nada em `main` |
| Fluxo Spec Kit | ✅ | specify → **plan** (este) → tasks → implement |

**Resultado do portão**: aprovado, sem violações e sem pontos abertos.

**Reavaliação pós-design (Fase 1)**: mantida a aprovação. O design acrescentou 5 tabelas, 1 visão e 10 funções e **três peças
fora do padrão da 010** (tabela de gabarito separada, versão do quiz, chave de tentativa vinda do cliente), todas justificadas em
"Complexidade". O ponto de maior risco é a **integridade do sigilo do gabarito** (R1) e a **corrida envio × mudança do quiz**
(R2), ambos com teste dedicado.

## Estratégia de testes

Quiz e permissões são áreas de teste obrigatório. A matriz completa está em
[contracts/matriz-permissoes.md](contracts/matriz-permissoes.md): **13 atores**, **8 quizzes**, a tabela de gestão, a de
privacidade, regras **Q1 a Q24** e mudanças no tempo **T1 a T10**. Conceitos (para o mantenedor que está aprendendo,
constituição IV):

- **pgTAP** testa dentro do banco, **como cada pessoa** (papel e JWT do ator), nunca como dono do banco, que ignora a RLS.
- **RLS não dá erro, ela some com as linhas**: por isso o teste compara um mapa de quem vê (✓) e quem não vê (✗), e cada
  negação tem um **controle positivo** (a mesma consulta, feita por quem pode, devolve a linha), senão "não vi nada" poderia
  significar "o teste está quebrado".
- **Teste do teste (sabotagem)**: estragar de propósito a regra (7 sabotagens, §8 da matriz) e ver o teste **ficar vermelho**.
  Um teste que nunca falha não protege ninguém.
- **Teste de simultaneidade**: dispara duas chamadas **ao mesmo tempo** (envio duplo; envio × despublicar) para provar que a
  tentativa conta uma vez e que nada é contado depois da mudança. Uma corrida real, não simulada.
- **Teste do que a rede mostra**: o Playwright lê as respostas da rede enquanto o leitor responde e confere que a alternativa
  correta e a explicação **não aparecem** antes do envio.
- **Exemplos fixos da pontuação**: um quiz de teste com gabarito conhecido e conjuntos de respostas de 0, parcial e total, para
  o banco **e** o texto da tela concordarem com o resultado esperado ("nota errada" é o risco que a constituição cita).

| Camada | Arquivos novos |
|--------|----------------|
| pgTAP | `106_restricoes_quiz`, `107_rls_quiz`, `108_enviar_tentativa_quiz`, `109_gestao_permissoes_quiz`, `110_salvar_e_publicar_quiz`, `111_ciclo_quiz`, `112_pontuacoes_quiz`, `113_privacidade_quiz`, `114_mudancas_acesso_quiz` + `fixtures/quiz_matriz.inc` |
| Vitest unitário | `editor-quiz` (adicionar, mover, remover e validar; os **mesmos casos** do banco), `validacao-quiz` (Zod e limites), `pontuacao-quiz` (última e melhor, mensagens), `rascunho-local-quiz` (guardar, ler, limpar, sem `localStorage`), `erros-quiz` |
| Vitest integração | `quiz-acesso-api` (gabarito inalcançável e privacidade pela API, com sessão de cada ator), `quiz-enviar-concorrente` (envio duplo e envio × despublicar) |
| Playwright | `quiz-responder`, `quiz-resultado`, `quiz-criar-publicar`, `quiz-acesso`, `quiz-privacidade`, `quiz-mudou` + acessibilidade das telas novas em `acessibilidade.spec.ts` |

A 009 pediu que testes de **acesso e de quiz** rodem **inteiros** em toda mudança; o CI já roda `supabase test db` e a integração
inteiros e o ponta a ponta sobre o build de produção, então os testes novos entram **sem mudar o desenho do CI**; só somam o
tempo de cada arquivo novo.

## Estrutura do Projeto

### Documentação (esta funcionalidade)

```text
specs/011-quiz-estudos/
├── plan.md                    # Este arquivo
├── research.md                # Fase 0: 19 decisões e alternativas
├── data-model.md              # Fase 1: tabelas, visão, estados, limites
├── quickstart.md              # Fase 1: como rodar e validar de ponta a ponta
├── contracts/
│   ├── matriz-permissoes.md   # 13 papéis × 8 quizzes; privacidade; Q1 a Q24; T1 a T10; sabotagens
│   ├── banco-rpc.md           # Leitura por RLS e funções (RPC) e seus erros
│   └── rotas.md               # Telas, ações do servidor e mensagens
├── checklists/
│   └── requirements.md        # Qualidade da especificação
└── tasks.md                   # Fase 2 (gerado por /speckit-tasks, não por este comando)
```

### Código-fonte (acréscimos e mudanças sobre a 001 a 010)

```text
supabase/
├── migrations/
│   ├── 20261205120001_quiz_tabelas.sql            # tipo, 5 tabelas, restrições (FK composta do gabarito), índices
│   ├── 20261205120002_quiz_acesso.sql             # RLS e permissões (gabarito fechado) (US1, US6)
│   ├── 20261205120003_quiz_responder.sql          # corrigir_quiz_interna, enviar_tentativa_quiz (US1)
│   ├── 20261205120004_quiz_escrita.sql            # salvar_quiz, ler_quiz_para_edicao, corrigir_previa_quiz (US2)
│   ├── 20261205120005_quiz_publicar.sql           # validar_quiz_para_publicar, publicar_quiz (US2)
│   ├── 20261205120006_quiz_estados.sql            # despublicar_quiz, excluir_quiz (US3)
│   ├── 20261205120007_quiz_pontuacoes.sql         # visão minhas_pontuacoes_quiz (US4)
│   └── 20261205120008_quiz_resumo.sql             # resumo_quiz (US5)
├── tests/                                          # pgTAP 106 a 114 + fixtures/quiz_matriz.inc
└── seed.sql                                        # AJUSTA: um estudo fictício com quiz publicado e outro sem quiz

src/
├── app/(app)/estudos/
│   ├── [id]/
│   │   ├── page.tsx                                # AJUSTA: bloco Quiz no fim da leitura
│   │   └── quiz/
│   │       ├── page.tsx                            # NOVO: responder e resultado
│   │       └── acoes.ts                            # NOVO: enviarTentativa
│   └── gerenciar/[id]/
│       ├── page.tsx                                # AJUSTA: cartão Quiz (estado, resumo, Adicionar/Editar)
│       └── quiz/
│           ├── page.tsx                            # NOVO: editor, estado, resumo, excluir
│           ├── acoes.ts                            # NOVO: salvarQuiz, mudarEstadoQuiz, excluirQuiz, corrigirPrevia
│           └── previa/page.tsx                     # NOVO: prévia
├── lib/
│   ├── quiz/
│   │   ├── consultas.ts                            # NOVO: quiz, perguntas, pontuações, edição, resumo
│   │   ├── validacao.ts                            # NOVO: esquemas Zod (forma do JSON, limites)
│   │   ├── editor.ts                               # NOVO: lógica pura (adicionar, mover, remover, validar → pergunta e campo)
│   │   ├── pontuacao.ts                            # NOVO: texto das pontuações, última e melhor, mensagens do resultado
│   │   ├── rascunho-local.ts                       # NOVO: respostas em andamento no aparelho (D9)
│   │   ├── limites.ts                              # NOVO: 20, 5, 300, 150, 500 (uma fonte; o banco repete e o teste compara)
│   │   └── erros.ts                                # NOVO: tradução dos códigos do banco
│   └── auth/
│       └── mensagens-erro.ts                       # AJUSTA: códigos novos do quiz
└── components/                                     # NOVOS: BlocoQuiz, QuizResponder, ResultadoQuiz, ResumoQuiz, EditorQuiz,
                                                    #   PerguntaEditor, AcoesQuiz, CartaoQuizGestao, ContinuarQuiz, BotaoSairCliente, QuizIndisponivel
                                                    #   AJUSTA: BotaoSair (apaga as respostas em andamento do aparelho),
                                                    #   AvisoSair (reaproveitado como está), LeituraEstudo (recebe o bloco no fim)

tests/
├── unit/          # ver "Estratégia de testes"
├── integration/   # quiz-acesso-api, quiz-enviar-concorrente
├── e2e/           # quiz-*.spec.ts
└── ...

docs/
├── decisions/     # NOVA: 0019 (gabarito em tabela fechada, versão do quiz, resultados do dono e resumo com mínimo de três)
└── estrutura.md   # AJUSTA: linha da área Quiz nas seções 2 e 3 (e a de Estudos, que ganha o cartão)
```

**Decisão de estrutura**: aplicação web única já existente; mantém a organização por funcionalidade (`lib/<área>`, rotas em
`app/(app)`). O quiz fica **dentro** das rotas de estudo (`/estudos/[id]/quiz`, `/estudos/gerenciar/[id]/quiz`), porque é uma
peça do estudo e herda seu acesso. A tela de responder e a de prévia usam **os mesmos componentes** (`QuizResponder`,
`ResultadoQuiz`), para a prévia nunca divergir do que o leitor vê. Nenhuma função do banco existente muda.

## Complexidade e Desvios (a justificar)

| Desvio do padrão | Por que é necessário | Alternativa mais simples descartada |
|------------------|----------------------|-------------------------------------|
| **Tabela separada para o gabarito** (`gabaritos_quiz`, sem permissão de leitura) em vez de uma coluna `correta` | RF-012: o gabarito não pode chegar ao leitor "nem por acesso direto ao servidor", e a proteção precisa **não depender de lembrar** de listar colunas ou de revogar uma permissão | Coluna `correta` com permissão por coluna: um `select *`, uma visão nova ou um `grant` futuro a expõem sem aviso |
| **Chave da tentativa gerada no aparelho** (PK vinda do cliente) | RF-019: reenvio e duplo toque contam uma vez, e a garantia precisa ser **do banco** | Botão desabilitado (não cobre reenvio por falha de rede); chave por pessoa + quiz + versão (impede refazer) |
| **`versao` do quiz com travas `for share` × `for update`** | RF-021: "nada é contado se o quiz mudou"; sem trava, um envio pode conferir a versão, o quiz mudar e a pontuação ser gravada contra perguntas que já não existem | Comparar a versão sem trava (corrida rara, mas é exatamente o erro silencioso que o princípio III quer evitar) |
| **Regravar o quiz inteiro** a cada `salvar_quiz` | Simples e atômico (RF-030); o banco não guarda alternativas marcadas, então apagar e recriar perguntas não deixa nada órfão | Uma função por operação: muito mais chamadas, estados intermediários e pontos de falha |
| **Resumo calculado por função `security definer`** com mínimo de três pessoas no banco | RF-031 e RF-032: nenhum papel lê resultados individuais, e o anonimato precisa valer mesmo sem a tela | Política que deixa gestor ler tentativas e a tela esconder (contradiz RF-031) |
| **Editor de cliente com estado em memória** (e não `<form action>`) | Várias perguntas e alternativas, reordenação e "nada se perde" exigem estado de cliente (mesmo motivo do editor da 010) | Formulário nativo: não segura vários itens e reordenação sem perder a tela |

## Riscos e pontos de atenção para a implementação

1. **R1: sigilo do gabarito.** Qualquer **função de leitura nova** ou **visão futura** que junte `gabaritos_quiz` a algo legível
   reabre o vazamento. Mitigação: o teste Q11 enumera, pelo catálogo do banco, tudo o que `authenticated` pode ler e confere
   que não há gabarito nem explicação; e a sabotagem 1 prova que o teste falha se a permissão for dada. Registrar a regra na ADR 0019:
   *novo objeto que lê `gabaritos_quiz` exige novo teste*.
2. **R2: corrida envio × mudança do quiz.** As travas `for share` e `for update` precisam estar **na mesma ordem** em todas as
   funções para não gerar impasse (deadlock). Teste de integração com chamadas simultâneas (Q20) e leitura do plano de execução
   das funções; sempre travar `quizzes` e só depois consultar perguntas.
3. **R3: o app e o banco duplicam as regras de "quiz completo" e os limites** (`editor.ts` e `validar_quiz_para_publicar`;
   `limites.ts` e as restrições). Mitigação: **os mesmos casos** nos dois testes (Q2) e um teste que lê as restrições do
   catálogo do banco e as compara com `limites.ts`.
4. **R4: `localStorage` em aparelho compartilhado ou em aba privada.** A chave inclui a pessoa; **Sair** limpa tudo; sem
   `localStorage` o quiz funciona e avisa. O roteiro manual (quickstart passo 7 e 17) confere em aparelho real: não dá para
   provar por teste automático o comportamento de todo navegador móvel.
5. **R5: média e quantidade do resumo.** Com apenas três pessoas, uma delas poderia deduzir o resultado das outras pela média
   se souber o seu e o das duas outras, o que é inerente a qualquer resumo e **aceito**: a spec fixa o mínimo de três. O
   resumo não guarda histórico e só considera a versão atual. Registrar na ADR 0019.
6. **R6: acessibilidade da correção.** O resultado traz muita informação por pergunta; a ordem de leitura (marcada, correta,
   explicação) e o foco no título precisam ser verificados com leitor de tela real (quickstart passo 18). O teste automático (axe)
   cobre estrutura e contraste, não a **clareza** da leitura.
7. **R7: dependência da 010.** O quiz usa `exigir_gestor_estudo`, `pode_ler_estudo`, a tela de leitura e a de gestão do estudo.
   A 010 já está em `develop` (PR #24), então a 011 parte dela. As migrações 2 a 5 só **chamam** as funções da 010, sem
   redefini-las; se um dia elas mudarem de nome, os testes de acesso (106 a 114) falham antes do merge.
8. **R8: voltar a rascunho invalida respostas em andamento, mesmo sem mudar nada.** Decisão registrada (D3) e avisada na
   confirmação. Teste T3 prova o comportamento, para ninguém "consertar" isso depois sem decidir de novo.
9. **R9: `docs/estrutura.md` e README.** Atualizar na implementação; o guia é o mapa de contexto que a 009 criou e não pode
   ficar defasado.
10. **R10: Next 16.** O `AGENTS.md` avisa que a versão tem mudanças: **ler os guias de Server Actions e de renderização no
    servidor em `node_modules/next/dist/docs/` antes de codificar** as telas e as ações (mesma regra da 010).
