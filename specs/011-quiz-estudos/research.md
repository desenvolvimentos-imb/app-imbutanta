# Pesquisa (Fase 0): Quiz dos Estudos

**Data**: 2026-12-04 | **Spec**: [spec.md](spec.md) | **Plano**: [plan.md](plan.md)

Nenhum item do contexto técnico ficou como "NEEDS CLARIFICATION": a stack é a da 001 a 010. As decisões abaixo são as
escolhas de desenho que a especificação deixou em aberto. Cada uma traz **decisão**, **por quê** e **alternativas
descartadas**.

## D1. O gabarito e a explicação ficam em uma tabela que ninguém lê direto

- **Decisão**: o texto das perguntas e das alternativas fica em `perguntas_quiz` e `alternativas_quiz` (legíveis pelos
  leitores, por RLS). A alternativa correta **e a explicação** ficam em outra tabela, `gabaritos_quiz`, sem permissão de
  leitura para `anon` nem `authenticated`: só funções `security definer` a leem.
- **Por quê**: o RF-012 exige que o gabarito não chegue ao leitor "nem por acesso direto ao servidor". Com a coluna
  `correta` na própria tabela de alternativas, bastaria uma consulta à API (`select=*`) para ler a resposta; uma
  permissão por coluna resolveria, mas é uma proteção que um `select *` mal escrito, uma visão nova ou um `grant` futuro
  desfazem sem ninguém notar. Com a tabela separada **não há permissão para desfazer**: o teste de acesso prova que a
  consulta direta é negada para os 13 papéis. A **explicação** vai junto porque costuma entregar a resposta (a spec só a
  libera depois do envio).
- **Alternativas descartadas**: (a) coluna `correta` com `revoke select (correta)`: frágil, como dito; (b) visão sem a
  coluna: continua dependendo de quem ler a tabela base; (c) gabarito no código do app: o gabarito precisa ser editável
  e a correção precisa valer também quando alguém chama o banco direto.

## D2. A correção é feita no banco, em uma função, e o servidor do app só repassa

- **Decisão**: `enviar_tentativa_quiz` recebe as respostas (pares pergunta → alternativa), confere tudo, calcula a
  pontuação e devolve a correção. Nada de pontuação vem do cliente.
- **Por quê**: RF-013 (regra no servidor) e porque "nota errada" é um dos riscos que a constituição (IV) cita para
  tornar o quiz área de teste obrigatório. Ter **uma só** implementação do cálculo evita divergência entre tela, API e
  teste.
- **Alternativas descartadas**: calcular na Server Action (a API do banco ficaria aberta a quem a chamasse direto, sem
  a conferência de acesso e de versão) ou no navegador (revelaria o gabarito antes do envio).

## D3. "O quiz mudou" é uma versão (uuid) que muda a cada salvamento, publicação e despublicação

- **Decisão**: `quizzes.versao` é um `uuid` novo a cada `salvar_quiz`, `publicar_quiz` e `despublicar_quiz`. O leitor
  recebe a versão ao abrir e a devolve ao enviar; diferente (ou quiz fora de "publicado") → `quiz_mudou`, nada é contado.
  A tentativa guarda a versão em que foi feita.
- **Por quê**: a spec define "alterado ou voltou a rascunho" como motivo de recusa, e a premissa registrou que
  republicar sem mudar nada também invalida. Um `uuid` torna isso uma comparação de igualdade, sem depender de relógio
  (duas gravações no mesmo instante teriam o mesmo carimbo) e sem contador que precise de trava.
- **Alternativas descartadas**: carimbo `atualizado_em` (colisão de relógio; e o carimbo da tabela muda por outros
  motivos); comparar o conteúdo das perguntas (caro e sem ganho); permitir editar o publicado "sem invalidar" (a spec
  proíbe: perguntas só mudam em rascunho).

## D4. Salvar o quiz é "tudo ou nada": o quiz inteiro é regravado por `salvar_quiz`

- **Decisão**: `salvar_quiz(estudo, perguntas jsonb)` cria o quiz (se não existir) e **substitui todas as perguntas,
  alternativas e gabaritos** na mesma transação, com a linha do quiz travada. Os identificadores de pergunta e
  alternativa vêm do editor (uuid gerado no cliente) e a ordem do array é a ordem do quiz. Só funciona com o quiz em
  rascunho (`quiz_publicado` caso contrário). O rascunho **pode ser salvo incompleto**; a completude é exigida só ao
  publicar.
- **Por quê**: no máximo 20 perguntas × 5 alternativas; regravar tudo é pequeno, simples e atômico (RF-030), e como o
  banco **não guarda as alternativas marcadas pelos leitores**, apagar e recriar perguntas não deixa nada órfão.
  Seguir o mesmo "salvar por inteiro" dos estudos mantém uma só ideia para quem mantém o código.
- **Alternativas descartadas**: uma função por operação (adicionar pergunta, mover, remover...): muito mais chamadas,
  estados intermediários e pontos de falha; salvamento automático por pergunta: a 010 já decidiu não ter.

## D5. Validação em duas camadas: o editor mostra o campo, o banco é a garantia

- **Decisão**: `src/lib/quiz/editor.ts` (lógica pura) valida o que a spec pede e devolve **pergunta e campo** para a
  mensagem ("Pergunta 3: falta o enunciado"). `publicar_quiz` repete as regras e, se algo falhar, levanta `quiz_invalido`
  com o detalhe `pergunta=3;campo=enunciado` (a interface o transforma na mesma mensagem). As alternativas **iguais** na
  mesma pergunta (sem diferenciar maiúsculas, acento ou espaços nas pontas) são recusadas na publicação.
- **Por quê**: RF-026 pede mensagem "que indique o campo"; o banco precisa garantir mesmo sem a tela. Duas
  implementações pedem um teste que as compare com os mesmos casos (risco R5).
- **Alternativas descartadas**: validar só no cliente (burlável); só no banco (mensagem sem campo, ou erro genérico).

## D6. Enviar uma tentativa é idempotente pelo identificador gerado no aparelho

- **Decisão**: o aparelho gera um `uuid` da tentativa **antes** do primeiro envio e o guarda junto com as respostas
  em andamento. `tentativas_quiz.id` é essa chave primária; `insert … on conflict do nothing` faz o reenvio contar uma
  vez. Se o identificador já existir **para outra pessoa**, a função devolve `tentativa_invalida` sem revelar nada. Se a
  tentativa já existir da mesma pessoa, a função devolve a pontuação **já guardada** (e a correção, se a versão ainda for
  a atual; senão só a pontuação).
- **Por quê**: RF-019. Chave primária fornecida pelo cliente é o jeito mais simples de a garantia ser **do banco**
  (vale mesmo com duas abas, ou duas chamadas simultâneas) e não de um botão desabilitado. O `uuid` só serve a quem o
  gerou: nada nele identifica pessoa.
- **Alternativas descartadas**: desabilitar o botão (não cobre reenvio por falha de rede); chave única por pessoa +
  quiz + versão (impede refazer, que é o objetivo); deduplicar por conteúdo e janela de tempo (frágil).

## D7. Trava para a corrida "enviar × mudar o quiz"

- **Decisão**: `enviar_tentativa_quiz` lê a linha do quiz com `for share`; `salvar_quiz`, `publicar_quiz`,
  `despublicar_quiz` e `excluir_quiz` a travam com `for update`. Um envio simultâneo a uma despublicação ou é contado
  inteiro **antes** da mudança, ou é recusado **depois** dela; nunca no meio.
- **Por quê**: RF-021 ("nada é contado" se o quiz mudou). Sem trava, um envio poderia conferir a versão, a mudança
  acontecer e o envio gravar uma pontuação contra perguntas que já não existem. Há teste de integração com chamadas
  simultâneas (como o `estudos-salvar-concorrente` da 010).
- **Alternativas descartadas**: nível de isolamento serializável (mais pesado e exige repetição); confiar na ordem
  provável (corrida real, rara, mas é exatamente a classe de erro silencioso que o princípio III quer evitar).

## D8. Privacidade do resultado: dono único por política, resumo por função, limite de três pessoas no banco

- **Decisão**: `tentativas_quiz` tem uma política de `select` **só** `pessoa_id = auth.uid()` (nem administrador lê as
  dos outros) e **nenhuma** política de escrita (só a função). O resumo para quem gerencia é `resumo_quiz(quiz)`,
  `security definer`, que só devolve números quando **três ou mais pessoas** têm tentativa da versão atual; senão
  devolve `suficiente = false` **sem quantidade nem média**. A pontuação "última e melhor" de cada pessoa vem de uma visão
  `minhas_pontuacoes_quiz` (`security_invoker`, herda a política do dono).
- **Por quê**: RF-031 a RF-034. O limite de três **no banco** (e não na tela) impede que um acesso direto contorne o
  anonimato. Mostrar a quantidade só a partir de três também impede deduzir "só uma pessoa respondeu".
- **Ataque de diferença** (tirar um resultado da média ao voltar e comparar): descartado como risco, porque a média só
  considera a **versão atual** e cada republicação a zera; com três pessoas no mínimo e sem histórico de médias
  guardado, não há duas leituras comparáveis de um mesmo conjunto. Registrado como limite conhecido na ADR 0019.
- **Alternativas descartadas**: mostrar a média com qualquer quantidade (identifica quem respondeu em turmas
  pequenas); ocultar só na tela (contornável); permitir ao administrador ver tudo "para suporte" (a spec veda).

## D9. Respostas em andamento ficam no `localStorage`, presas à pessoa, ao quiz e à versão

- **Decisão**: chave `imbutanta:quiz:<pessoa>:<quiz>` com `{ versao, tentativaId, respostas, indice }`. Gravada a cada
  toque, lida ao abrir. Apagada: ao enviar com sucesso, quando o servidor diz `quiz_mudou` ou `sem_permissao`, quando a
  versão guardada difere da que o servidor entregou, e **no "Sair"** (apaga tudo com o prefixo `imbutanta:quiz:`). Se o
  `localStorage` não existir ou estiver cheio (aba privada em alguns aparelhos), o quiz funciona igual, e uma frase
  curta avisa que as respostas **não** ficarão guardadas.
- **Por quê**: RF-017. É o único lugar que não envia nada ao servidor (a spec: o app não guarda as alternativas
  marcadas) e que sobrevive a fechar a tela. `sessionStorage` morre ao fechar a aba; IndexedDB é mais pesado do que
  50 números pedem.
- **Alternativas descartadas**: salvar o rascunho de respostas no servidor (guardaria alternativas marcadas, contra
  RF-033); `sessionStorage` (perde ao fechar o navegador do celular); cookie (viaja em toda requisição).
- **Cuidado**: aparelho compartilhado. Por isso a chave inclui a pessoa **e** o sair limpa tudo; e o texto das
  alternativas **não** é guardado, só ids e o índice da pergunta.

## D10. Quem pode ver o quiz: política herdada do estudo; rascunho só para quem gerencia

- **Decisão**: `quizzes` tem uma política de `select` com `exists` sobre `estudos` (que passa pela política
  `estudos_ler` e, portanto, por `pode_ler_estudo`) **e** (`situacao = 'publicado'` **ou** `pode_gerir_estudo(escopo)`).
  Perguntas e alternativas herdam da política do quiz. A regra do estudo é escrita **uma vez** (a da 010) e não ganha
  segunda cópia.
- **Por quê**: RF-006 a RF-011. Estudo em rascunho, de outro ministério, excluído ou de ex-participante some junto com o
  quiz, **sem código novo**. Estudo arquivado continua legível (RF-009) porque a regra do estudo já o permite.
- **Resposta uniforme**: como na 010, a RLS devolve 0 linhas tanto para quiz inexistente quanto para o sem acesso; as
  funções devolvem `sem_permissao` aos não-administradores quando o quiz não existe.
- **Alternativas descartadas**: política própria do quiz com a regra de ministério repetida (dois lugares para
  esquecer ao mudar um).

## D11. Ministério desativado: o quiz se alinha ao estudo, sem gatilho novo

- **Decisão**: estudos publicados do ministério desativado passam a arquivados (gatilho da 010, ADR 0018), e o quiz
  segue o estudo: continua legível. **Publicar** quiz de estudo de ministério desativado → `ministerio_inativo`
  (como `publicar_estudo`). Rascunho de quiz, despublicar e excluir seguem permitidos.
- **Por quê**: a spec manda o quiz herdar as regras do estudo, e a 010 já fixou o que acontece com ministério
  desativado; o quiz não precisa de gatilho próprio porque nada nele muda ao desativar o ministério.
- **Alternativas descartadas**: despublicar o quiz ao desativar o ministério (mudaria dado sem necessidade e
  invalidaria respostas em andamento de quem lê um estudo arquivado).

## D12. Prévia: correção sem gravar, pela mesma tela do leitor

- **Decisão**: o modo prévia usa **o mesmo componente** de responder e de resultado do leitor (`QuizResponder`,
  `ResultadoQuiz`), com `modo="previa"`. Em vez de `enviar_tentativa_quiz`, chama `corrigir_previa_quiz(quiz,
  respostas)`, que exige **gestor**, funciona em qualquer estado do quiz, **não grava nada** e devolve a mesma forma de
  correção. As perguntas vêm de `ler_quiz_para_edicao`, para a prévia mostrar o rascunho salvo.
- **Por quê**: RF-027: "exatamente como o leitor". Compartilhar o componente impede a prévia de divergir. Não gravar é
  garantido pela função (que não tem `insert`), e há teste de que o número de linhas em `tentativas_quiz` não muda.
- **Alternativas descartadas**: calcular a correção no navegador com o gabarito (a prévia não provaria o caminho
  real); gravar a tentativa e filtrar depois (dado a mais, contra RF-033).

## D13. Pontuação "melhor" e "última" calculadas em uma visão

- **Decisão**: visão `minhas_pontuacoes_quiz` (por quiz da própria pessoa): `ultima_*` (a mais recente por data e
  desempate pelo identificador) e `melhor_*` (maior proporção `acertos/total`; empate: a mais recente). Lida com
  `security_invoker`, então herda a política de dono.
- **Por quê**: o bloco "Quiz" de cada estudo precisa das duas pontuações; fazer isso em uma consulta por estudo evita
  trazer todas as tentativas. Totais diferentes entre tentativas (quiz refeito) ficam comparáveis pela proporção.
- **Alternativas descartadas**: guardar "melhor" em coluna (dado redundante a manter em sincronia); calcular no
  componente (traz todas as linhas).

## D14. Média do resumo: proporção, última tentativa da versão atual de cada pessoa

- **Decisão**: `resumo_quiz` considera, por pessoa, a **última tentativa da versão atual**; a média é
  `sum(acertos) / sum(total)` em percentual inteiro. A quantidade de pessoas é a de quem tem tentativa da versão atual.
- **Por quê**: ver premissa da spec. A proporção (e não "média de acertos" absoluta) continua válida mesmo se, no
  futuro, as versões tiverem totais diferentes; limitar à versão atual faz o resumo descrever o quiz que existe hoje.
- **Alternativas descartadas**: todas as tentativas (quem mais repete pesa mais); melhor tentativa (infla a média e
  contradiz "ferramenta de estudo, não prova").

## D15. Estrutura de telas: o quiz entra nas telas que já existem, sem área nova no menu

- **Decisão**: leitor: bloco no fim de `/estudos/[id]` e a tela `/estudos/[id]/quiz`. Gestão: a tela de edição do
  estudo (`/estudos/gerenciar/[id]`) ganha um cartão "Quiz" com a ação "Adicionar quiz" ou "Editar quiz", que leva a
  `/estudos/gerenciar/[id]/quiz` (editor, estado, resumo, excluir) e a `…/quiz/previa`. **Nada novo na tela inicial nem no
  menu**: o bloco é alcançado por início → Estudos → estudo (2 toques, no máximo 3 exigidos).
- **Por quê**: RF-014, RF-023 e "sem novidade que o mantenedor precise aprender": o quiz é uma peça do estudo.
- **Alternativas descartadas**: área "Quizzes" própria (duplicaria lista, filtro e permissões); mostrar o quiz dentro do
  editor do estudo (o editor do estudo é de cliente, com estado grande e aviso de sair; misturar as duas edições
  dificultaria "nada se perde" de cada uma).

## D16. Editor de quiz: componente de cliente com estado em memória, reaproveitando padrões do editor de blocos

- **Decisão**: `EditorQuiz` (cliente) guarda o quiz em memória, com subir/descer para perguntas e alternativas, botão
  remover (sem confirmação para alternativa; com confirmação para pergunta que já tem texto), "marcar correta" por botão de
  opção (um só por pergunta), contagem de caracteres, aviso ao sair (reaproveita `AvisoSair`) e nada perdido em falha.
  A lógica pura (adicionar, mover, remover, validar) vive em `src/lib/quiz/editor.ts`.
- **Por quê**: mesmos motivos da 010 (estado de cliente para o "nada se perde"); a lógica pura é testável sem
  navegador e vira a fonte das mensagens de campo.
- **Alternativas descartadas**: `<form action>` nativo (não segura vários itens e reordenação sem perder a tela).

## D17. Acessibilidade do responder: grupo de opções nativo, foco e anúncios

- **Decisão**: cada pergunta é um `<fieldset>` com `<legend>` (o enunciado) e **botões de opção nativos** (`<input
  type="radio">` estilizado) com alvo de toque ≥ 44 px de altura; o progresso é um texto ("Pergunta 3 de 10") em
  região `aria-live="polite"`; ao trocar de pergunta o foco vai para o enunciado; "Enviar" mostra, se faltar, uma lista
  de links "Ir para a pergunta N". No resultado, cada pergunta traz um rótulo textual ("Acertou" ou "Errou") com símbolo
  (✓ / ✗, `aria-hidden`) e a alternativa marcada e a correta nomeadas por texto; o título do resultado recebe o foco.
- **Por quê**: RF-018 e RF-037 (leitor de tela, teclado, nunca só cor); controles nativos dão teclado e leitor de tela
  sem código extra.
- **Alternativas descartadas**: botões personalizados com `role="radio"` (mais código e mais risco de falhar no leitor
  de tela).

## D18. Nenhuma dependência nova, nenhum serviço novo

- **Decisão**: só o que já existe (Next.js 16, React 19, Supabase, Zod, Tailwind, Vitest, Playwright, pgTAP).
- **Por quê**: princípio II e VI. O volume é minúsculo (um quiz típico: 10 perguntas × 4 alternativas ≈ 8 KB; uma
  tentativa ≈ 100 bytes).
- **Custo (princípio VI)**: com ~300 pessoas e ~40 quizzes por ano, mesmo com 20 tentativas por pessoa por quiz seriam
  ≈ 240 mil linhas de ~100 bytes ≈ **24 MB** no pior caso exagerado; o esperado é menos de 1 MB por ano. Sem tráfego
  relevante (só texto).

## D19. Versão de cada quiz **não** altera o estudo

- **Decisão**: criar, editar, publicar ou excluir o quiz não toca em `estudos.editado_em` nem `atualizado_em`.
- **Por quê**: premissa da spec: o quiz é opcional e separado; "editado em" é do conteúdo do estudo (RF-035 da 010).
  Também evita que um líder mexendo no quiz faça o estudo parecer "alterado".
- **Alternativas descartadas**: atualizar `editado_em` (induziria leitores a reler o estudo sem motivo).
