# Pesquisa e Decisões: Auditoria e Otimização do Projeto

**Data**: 2026-12-03 | **Plano**: [plan.md](plan.md) | **Spec**: [spec.md](spec.md)

Cada decisão segue o formato **Decisão / Motivo / Alternativas descartadas**. Não há marcadores
`NEEDS CLARIFICATION`: a spec já os resolveu e o Contexto Técnico do plano não deixou incógnitas.

Esta funcionalidade decide **como medir e como proteger**, e **não** decide o que corrigir: isso é o resultado da
Fase A e a escolha do mantenedor no portão. Por isso as decisões **8 e 9** trazem **hipóteses** (marcadas como
tal), e as decisões **13 e 14** (como um passo é feito e provado) são as de maior risco; as demais são de apoio.

Antes de decidir, foram lidos: os dois fluxos do GitHub (`ci.yml`, `migracoes.yml`), as configurações do
Playwright, do Vitest e do Next, o `proxy.ts`, `lib/auth/sessao.ts` e `lib/supabase/*`, a lista de rotas, os
índices e as políticas das migrações, a trava `scripts/louvor/destino-local.ts`, o `seed.sql`, as ADRs 0001, 0004
e 0010, os planos da 007 e da 008, a documentação do Next.js 16.4 instalada no projeto (`next analyze`) e o
histórico das últimas 54 execuções do GitHub.

---

## 1. Três fases, um portão, um branch e um PR em rascunho

**Decisão**: o trabalho segue **Fase A (medir) → portão (aprovar) → Fase B (passos) → Fase C (fechar)**.

- **Fase A** produz `docs/auditoria/relatorio.md` e `medicoes/linha-de-base.json`, sem alterar o app. O PR é
  aberto como **rascunho** ao fim dela, e o relatório é revisado ali.
- **Portão**: o mantenedor confirma ou troca a decisão de cada achado ([contracts/relatorio.md](contracts/relatorio.md)).
  Nada da Fase B começa antes (RF-013).
- **Fase B**: um passo por achado aprovado, cada um um commit ([contracts/protecoes-inalteraveis.md](contracts/protecoes-inalteraveis.md)).
- **Fase C**: repete as medições, escreve a comparação, o guia de estrutura (`docs/estrutura.md`) e o ADR 0016,
  e tira o PR de rascunho.

**Motivo**: a spec separa "auditoria somente leitura" de "correções aprovadas"; o portão é o que impede gastar
esforço (ou arriscar uma regra) no que não compensa. **O guia fica na Fase C, e não na A**, porque "peso de
contexto antes" só vale se medido antes de qualquer documento novo. Um branch e um PR seguem o fluxo da
constituição; o isolamento exigido está nos **commits** (RF-014).

**Alternativas descartadas**: dois PRs (um só de auditoria, outro de correções): daria uma revisão limpa do
relatório, mas dobra o custo de CI e separa um relatório das provas que ele cita; fica como **gatilho** se a
Fase B crescer demais (ver "Complexidade e Desvios" do plano). Fazer tudo sem portão: viola a spec.

---

## 2. Onde ficam o relatório, as medições, os scripts, o guia e o ADR

**Decisão**:

| Peça | Caminho | Por quê |
|------|---------|---------|
| Relatório de auditoria | `docs/auditoria/relatorio.md` | um arquivo só (entidade "Relatório de auditoria"); sobrevive à funcionalidade |
| Medições (máquina) | `docs/auditoria/medicoes/linha-de-base.json` e `final.json` | a comparação sai do mesmo método e dos mesmos campos |
| Instrumentos | `scripts/auditoria/` | mesmo padrão de `scripts/louvor/`; fora de `src/`, então não alteram o que o app serve (RF-001) |
| Guia de estrutura | `docs/estrutura.md` | `docs/` é onde moram os documentos; ≤ 150 linhas |
| Registro de decisão | `docs/decisions/0016-auditoria-e-otimizacao.md` | segue 0001–0015 |

**Motivo**: o relatório e as medições têm vida **depois** da 009: a feature de Estudos (e a de Quiz) pode rodar
`scripts/auditoria/` e comparar com `final.json`. Ficar em `specs/009/` os enterraria em histórico.

**Alternativas descartadas**: tudo em `specs/009-…/` (vira histórico que ninguém lê); relatório em vários
arquivos por área (mais coisas para ler: justamente o problema que a funcionalidade combate); medições só em
tabelas Markdown (a comparação feita à mão erra; o JSON permite o `comparar.ts`).

---

## 3. "Conexão móvel comum" e como cada tela é medida

**Decisão**: o perfil é **um celular Pixel 7 emulado** (o mesmo `devices["Pixel 7"]` que os testes já usam) com
a **rede e a CPU da predefinição "móvel lento" do Lighthouse**: 1,6 Mbps de descida, 750 kbps de subida, 150 ms
de latência de ida e volta e CPU 4× mais lenta. Aplicado pelo Playwright via protocolo do Chrome
(`Network.emulateNetworkConditions` e `Emulation.setCPUThrottlingRate`). Por tela, registra-se:

- **tempo**: primeiro byte (TTFB), primeira pintura com conteúdo (FCP), maior pintura (LCP) e carga completa;
- **o que é carregado no primeiro acesso**: número de requisições e bytes transferidos, com **JavaScript** à parte;
- **consultas ao banco**: decisão 5.

O perfil exato (números acima) é gravado **em cada JSON de medição**, e `comparar.ts` **recusa** comparar duas
medições de perfis diferentes (a spec: perfil diferente invalida a comparação).

**Motivo**: o Playwright e o perfil do celular já existem no projeto (nenhuma dependência nova, princípio II); o
Lighthouse como dependência traria ~50 MB de `node_modules` para uma ferramenta que só queremos usar duas vezes.
A predefinição "móvel lento" é uma **convenção pública e repetível**, e o plano não precisa inventar a sua.

**Alternativas descartadas**: Lighthouse instalado (peso e nova dependência); rede real do celular do
mantenedor (não repete e varia demais); medir sem limitar a rede (esconderia o custo de bytes, que é o que o
visitante de celular sente).

---

## 4. Onde medir, e como separar "lentidão do código" de "característica do plano gratuito"

**Decisão**: três ambientes, cada um respondendo uma pergunta diferente.

| Ambiente | Telas | Pergunta que responde |
|----------|-------|-----------------------|
| **Local**: `next build` + `next start`, Supabase local, **volume fictício** (decisão 6) | as 7 telas, com contas `@teste.local` do seed | **custo do código**: tempo de servidor, bytes, nº de idas ao Supabase (sem distância de rede) |
| **Produção, sem login** | entrada e página pública | **custo do plano**: a mesma página medida local e em produção; a diferença é distância + plano. Medida **a frio** (≥ 15 min sem acesso) e **a quente** (acessos seguintes) |
| **Desenvolvimento online** (opcional) | as telas com login | só **se o mantenedor decidir** criar contas fictícias lá (criar conta é decisão dele); não é pré-requisito |

Para estimar o que uma tela **com login** custa em produção sem entrar nela, o relatório usa um **modelo
explícito**: `tempo local + (idas seguidas ao Supabase × latência de ida e volta app↔Supabase)`. O número de
idas é **exato** (decisão 5); a latência vem da página pública (a diferença entre produção e local para uma
chamada). O modelo é **declarado como estimativa** no relatório, nunca apresentado como medição.

**Motivo**: a spec proíbe medir telas com login em produção com contas reais e exige separar código de plano.
O número de idas independe do ambiente, e é nele que o código pode agir; a latência por ida é o que o plano
impõe. Isso permite dizer, por exemplo, "esta tela faz 6 idas seguidas: com 40 ms por ida isso é 240 ms que o
código pode evitar, e os 40 ms são do plano".

**Alternativas descartadas**: medir telas logadas em produção com a conta do mantenedor (dados reais e conta
real; proibido); medir só local (esconde distância e inatividade); medir só produção (esconde a causa);
provocar de propósito a pausa do projeto gratuito por inatividade (arrisca derrubar a produção: **nunca**).

---

## 5. Consultas por tela: um registrador no servidor, não no código do app

**Decisão**: a contagem sai de um **arquivo de pré-carga do Node** (`scripts/auditoria/contar-chamadas.cjs`,
usado com `NODE_OPTIONS="--require …"` ao subir o `next start` **só durante a medição**) que envolve
`globalThis.fetch` e registra, para cada chamada ao Supabase, **método, caminho, início e fim**. O relatório
deriva, por tela:

- total de chamadas, separadas em **autenticação** (`/auth/v1/…`), **tabelas** (`/rest/v1/<tabela>`) e **funções**
  (`/rest/v1/rpc/<nome>`);
- **profundidade sequencial** (quantas chamadas aconteceram uma depois da outra, sem sobreposição): é ela que
  multiplica a latência (decisão 4);
- **repetidas**: a mesma chamada (mesmo método, caminho e parâmetros) mais de uma vez na mesma requisição.

**Motivo**: o banco responde a chamadas HTTP do servidor do Next, que o navegador **não vê**; o Playwright
sozinho não enxerga isso. A pré-carga **não altera o código do app** (RF-001) e some quando o servidor é
reiniciado sem ela. A contagem é **exata e repetível**: o mesmo clique gera as mesmas chamadas.

**Alternativas descartadas**: `pg_stat_statements` (conta **comandos SQL**, não chamadas: uma chamada do
PostgREST vira vários comandos e o resultado ficaria inflado e difícil de ligar à tela); logs do gateway local
(servem de **conferência**, mas dependem do formato do contêiner); instrumentar `src/lib/supabase/server.ts`
(altera código servido; só se a pré-carga se mostrar inviável no Next 16, e então como mudança **temporária**
revertida antes do commit).

*Conceito, para quem está aprendendo:* uma **pré-carga** é um arquivo que o Node executa **antes** do programa;
aqui ela "embrulha" a função que faz pedidos de rede para anotar cada pedido, sem tocar no programa.

---

## 6. Banco: volume fictício e `EXPLAIN`, em vez de olhar só o desenho

**Decisão**: o banco local do seed é minúsculo, então "tudo é rápido". A Fase A cria uma **massa fictícia**
(`scripts/auditoria/massa-ficticia.ts`) de tamanho **igual ao de uma igreja em ~2 anos de uso**: cerca de 200
pessoas ("Pessoa 001…", contas `@teste.local`), 8 ministérios, ~110 escalas por ano com vagas, ~100 informativos
(parte pública), respostas de disponibilidade e limitações do Louvor. O script **só roda no Supabase local**
(trava reaproveitada de `scripts/louvor/destino-local.ts`). Sobre essa massa:

1. **`EXPLAIN (ANALYZE, BUFFERS)`** das consultas e funções que cada tela chama (`explicar-consultas.ts`), **como
   o papel `authenticated` com um usuário simulado**, para incluir o custo das políticas de acesso por linha
   (como administrador, como líder e como membro);
2. **Varreduras completas**: `pg_stat_user_tables` (varreduras sequenciais × por índice) depois de percorrer as
   telas, apontando tabelas grandes lidas inteiras;
3. **Revisão das 13 políticas e das funções chamadas por linha** (hipótese do plano): conferir, no `EXPLAIN`, se
   a função roda **uma vez por consulta** ou **uma vez por linha**;
4. **Telas que buscam mais do que mostram**: comparar as colunas pedidas com as usadas no JSX, por tela.

**Regra para propor um índice**: só se o `EXPLAIN` com a massa mostrar varredura sequencial **relevante** (tempo
ou linhas lidas) numa coluna muito consultada; o relatório registra também o **custo de escrita** do índice. Sem
isso, a decisão é "não corrigir". Todo índice ou política alterada vai em **migração nova** (RF-020).

**Motivo**: índice "por precaução" é a abstração para o futuro que a spec proíbe; e política de acesso por
linha só mostra lentidão com volume. O `EXPLAIN` transforma opinião em evidência (RF-004).

**Alternativas descartadas**: medir só no seed (esconde tudo); medir no Supabase de desenvolvimento online (dados
e limites de um serviço compartilhado); usar os dados reais de novembro (proibido, ADR 0010).

*Conceito:* `EXPLAIN ANALYZE` pede ao Postgres que **execute** a consulta e explique **como** a executou (qual
índice, quantas linhas leu, quanto levou).

---

## 7. Código: tamanho, repetição e "sem uso", com comprovação antes de remover

**Decisão**:

| O quê | Como | Observação |
|-------|------|------------|
| **Tamanho** | `medir-tamanho.ts`: linhas e bytes por área (código, testes, migrações, docs) | números do antes e do depois |
| **Arquivos grandes ou com várias responsabilidades** | lista dos maiores por linhas (ex.: `louvor/gerar.ts`, `louvor/tipos-regra.ts`) + leitura de cada candidato | "grande" sozinho **não** é achado: precisa **misturar responsabilidades** e dividir deve **reduzir o que se lê numa alteração típica** (RF-024) |
| **Duplicação** | `npx jscpd` (efêmero) sobre `src/` e `tests/` | só gera **pistas**; cada uma é lida e só vira achado se a repetição for **real** e a unificação **simplificar** (RF-023) |
| **Código, arquivo e dependência sem uso** | `npx knip` (efêmero) | pista; **comprovação** obrigatória antes de remover: nenhuma referência (busca no texto, incluindo `import()` dinâmico e configuração), `lint` e `typecheck` passando, `next build` passando e todos os testes verdes (RF-022) |
| **Dependências pesadas** | `next analyze` (Turbopack, já no Next 16.4) + tamanho dos pacotes no primeiro carregamento | trocar só se o ganho **medido** justificar (RF-022); hoje são 6 de produção e 11 de desenvolvimento |
| **Verbosidade** | leitura dirigida dos maiores arquivos | comentários de intenção e de porquê **ficam** (RF-021); só sai o que repete o que a linha já diz |

**Motivo**: ferramentas automáticas erram para os dois lados (apontam código usado só por configuração e
perdem repetição "quase igual"); por isso são **pistas**, e a decisão exige leitura e comprovação. Rodar por
`npx` evita **adicionar** dependências a um projeto que quer ter menos (princípio II).

**Alternativas descartadas**: instalar `knip`/`jscpd` como dependência de desenvolvimento (cresce o
`package.json` para uma ferramenta de uso raro); confiar na saída sem leitura (removeria código usado por
`next.config` ou por testes); dividir arquivos só por tamanho.

---

## 8. Verificações automáticas: histórico, etapas, intermitência e minutos

**Decisão**: `historico-ci.ts` usa o **`gh`** (já autenticado) para ler, de forma só-leitura:

- **Tempo por etapa**: `gh run view <id> --json jobs`, que traz início e fim de cada etapa, para as **últimas 20
  execuções verdes** do fluxo "CI" (ou todas, se houver menos) e, **à parte**, as do fluxo "Migrações". Tempo por
  etapa em mediana e faixa, e **tempo de espera** (criação → início) separado do tempo de execução.
- **Falhas intermitentes** (falham e passam ao reexecutar): execuções com **tentativa > 1** e execuções que
  falharam e, **no mesmo commit** ou sem mudança de código, passaram depois. Cada falha é classificada lendo o
  trecho do erro (`gh run view --log-failed`): **do teste**, **do ambiente de teste** (por exemplo, "Rate
  exceeded" ao baixar imagens, citado nos comentários do `ci.yml`) ou **real** (o código estava errado). Só as
  duas primeiras entram na taxa. Registra-se também o efeito de `retries: 1` no Playwright em CI: ele **mascara**
  teste intermitente; o relatório diz quantos testes passaram só na segunda tentativa.
- **Trabalho repetido**: execuções do mesmo commit/conteúdo (PR e depois `push` em `develop`) e etapas que
  refazem o que outra etapa já fez.
- **Minutos**: soma das durações por mês, **arredondada por job para o minuto** (como o GitHub contabiliza), e a
  **confirmação** de que o limite se aplica ou não a este repositório público. A documentação do GitHub é a
  fonte; `gh` não mostra faturamento de repositório público.

Os dados guardados são **só** números, nomes de etapas e identificadores de execução (nada de mensagens de
commit ou de pessoas). O GitHub guarda o histórico por tempo limitado: a leitura do histórico roda **já na Fase A**.

**Motivo**: a spec pede exatamente esses números a partir do histórico recente (RF-009); o `gh` entrega etapas
com horário sem instalar nada.

**Alternativas descartadas**: cronometrar só uma execução manual (uma amostra não tem variação); medir com
ferramentas externas de CI (serviço novo); contar minutos "no olho".

---

## 9. Hipóteses de aceleração do CI e a regra de quando uma etapa pode ser dispensada

**Decisão**: as hipóteses abaixo são **candidatas**, ordenadas por provável ganho. **A Fase A mede, o
mantenedor decide.** Cada uma traz o risco que o relatório precisa pesar.

| # | Hipótese | Ganho provável | Risco / cuidado |
|---|----------|----------------|-----------------|
| H1 | Rodar o ponta a ponta sobre `next build` + `next start` em vez de `npm run dev` | alto: o servidor de desenvolvimento compila cada rota no primeiro acesso | a build custa ~1–2 min; comportamento de produção é **mais fiel**, não menos; conferir variáveis de ambiente |
| H2 | **Dividir** o ponta a ponta em N jobs paralelos (cada um com **seu** Supabase local, então sem disputa pelo mesmo banco) | alto no tempo, **mais minutos no total** | cada job paga ~1,5 min (subir Supabase + navegador); N pequeno (2–3); resultados agregados; a verificação `verificar` precisa continuar **uma só** (job final que depende dos demais) |
| H3 | Guardar em cache o navegador do Playwright | ~40 s | chave do cache = versão do Playwright |
| H4 | Rodar lint, tipos e unitários **em paralelo** com a subida do Supabase | ~40 s | nenhum |
| H5 | Dispensar o **ponta a ponta** só quando a alteração toca **somente** documentos (`*.md`, `docs/`, `specs/`) | alto nesses PRs | **a condição fica dentro do job** (risco 5 do plano); pgTAP e integração **continuam** |
| H6 | Não repetir a verificação completa no `push` em `develop` após o merge do PR | metade dos minutos | perde a conferência do "merge" real; **só se** o PR for exigido estar atualizado com a base (a configurar na proteção da branch); fica como **decisão do mantenedor** |
| H7 | Reduzir ou tirar `retries: 1` | n/a (visibilidade) | passaria a mostrar falhas intermitentes antes ocultas: pode **aumentar** falhas visíveis; ligado ao achado de intermitência |
| H8 | Cache de `node_modules` | já feito (`cache: npm`); `npm ci` leva ~11 s | ganho desprezível |

**Regra de acionamento (a mesma para qualquer hipótese)**: uma etapa só deixa de rodar quando **todos** os
arquivos alterados estão numa lista **explícita de caminhos inofensivos** (documentos); **na dúvida, roda**. A
verificação **completa** continua obrigatória em todo PR para `main`, e `pgTAP` e integração (as regras de
acesso e de escalas) **nunca** são dispensados.

**Motivo**: a medição preliminar mostra que **só o ponta a ponta importa** (754 s de 947 s): as demais
etapas somam ~3 min, então otimizá-las isoladamente rende pouco. As hipóteses H1–H3 atacam essa etapa sem
retirar teste algum. H5 e H6 são as que **retiram execução** e, por isso, exigem o cuidado e a decisão.

**Alternativas descartadas**: dispensar o ponta a ponta por **área** (por exemplo, rodar só `louvor-*` quando só
`src/lib/louvor` mudar): o risco de uma dependência compartilhada passar despercebida é maior que o ganho, e
a spec pede que acesso, escalas e quiz **sempre** rodem inteiros; trocar o Playwright por outro executor
(reescrita de 62 arquivos; não passaria no teste de "mesmos testes, mesma proteção").

---

## 10. Quanto cada grupo de testes contribui e se há teste repetido entre grupos

**Decisão**:

- **Tempo por grupo** (do CI, decisão 8): unitários, banco (pgTAP), integração, ponta a ponta. Dentro do ponta a
  ponta, **tempo por arquivo e por teste** vem do relator JSON do Playwright rodado **uma vez local** com o
  mesmo perfil; dentro dos unitários e da integração, do relator JSON do Vitest. O pgTAP leva ~10 s no total e
  não precisa de detalhamento.
- **Teste repetido**: monta-se, por **área** (login e papéis, ministérios, escalas, disponibilidade, Louvor,
  informativos, página pública), uma lista "regra → testes que a verificam, por grupo" a partir dos nomes dos
  arquivos e dos `describe`/`it`/`ok`. Classifica-se cada coincidência:
  - **camadas diferentes da mesma regra** (banco, API real e tela): **não é duplicata**: a 007 e a 008 as
    escolheram de propósito, e cada camada pega um tipo de erro que a outra não pega. **Ficam.**
  - **duplicata exata dentro do mesmo grupo** (mesma regra, mesmo nível, mesmo dado): único caso em que se pode
    unificar ou remover (RF-016), com registro no relatório de **qual regra** e **qual teste a mantém**.
  - **sobreposição parcial**: **não mexer**; entra no relatório como observação.

**Motivo**: a spec limita a remoção de teste a duplicatas exatas e proíbe enfraquecer proteção crítica por
velocidade. A suspeita de que "há muitos testes `informativos-publicos-*`" é só isso: suspeita. A lista
mostrará se são camadas (ficam) ou repetição.

**Alternativas descartadas**: apagar testes "parecidos" para ganhar tempo (viola RF-016); medir cobertura de
código (outra ferramenta e outra pergunta: aqui a pergunta é duplicação, não cobertura).

---

## 11. Peso de contexto: o que se mede e como se compara antes e depois

**Decisão**: define-se **uma vez**, em `scripts/auditoria/lib/`, (a) as **áreas** (login e papéis, ministérios,
escalas, disponibilidade, Louvor, informativos, página pública, banco e CI) e (b) **cinco tarefas típicas**:

1. alterar uma regra de escala;
2. ajustar a página pública de informativos;
3. criar uma migração do banco;
4. acrescentar ou editar uma regra do Louvor;
5. mudar uma permissão de informativos.

Para cada tarefa, o **caminho de leitura "antes"** é o que um assistente leria **sem mapa**: o `README` e o
`CONTRIBUTING`, a constituição, **todas** as especificações da(s) funcionalidade(s) relacionada(s) (spec, plano,
pesquisa, modelo de dados, contratos, tarefas e quickstart), as ADRs relevantes, o código da área e os testes da
área. O caminho "depois" é: o **guia** mais **só o que o guia manda ler**. O script soma **arquivos, linhas e
bytes** de cada caminho e estima **tokens como caracteres ÷ 4** (só para comparar antes e depois, **não** é o
número cobrado por nenhum serviço). O mesmo modelo se aplica nas duas medições.

**Motivo**: "peso de contexto" é "o que é preciso ler"; modelar o caminho de leitura de tarefas reais é mais
honesto que contar o repositório inteiro (a maior parte nunca é lida para uma tarefa). Declarar o modelo
evita que o "antes" seja inflado para parecer pior.

**Alternativas descartadas**: contar todo o repositório (não representa uma tarefa); medir tokens com a
biblioteca de um fornecedor (dependência nova e fora do custo zero para um ganho de precisão que a comparação
não exige); cronometrar uma pessoa lendo (não repete).

*Limite que o relatório deve declarar:* o caminho "antes" é um **modelo** do pior caso razoável, não uma
medição de como cada pessoa ou assistente de fato leu.

---

## 12. Guia de estrutura, consolidação de documentos e ADR 0016

**Decisão**:

- **`docs/estrutura.md`** (≤ 150 linhas, 5 minutos de leitura): (1) mapa de pastas; (2) **por área**: onde ficam
  as telas, as regras, o banco, os testes e a especificação; (3) **"para esta tarefa, leia isto"**, uma linha
  por tipo de tarefa (as cinco do item 11 e as comuns do projeto); (4) **"o que NÃO precisa ler"**: histórico
  de funcionalidades entregues (`tasks.md`, `research.md`, `quickstart.md` das 001 a 008) serve para auditoria
  e não para trabalhar; (5) onde estão a constituição, as ADRs e o fluxo de branches.
- **Ponteiros**: `AGENTS.md` ganha uma seção curta **fora do bloco `BEGIN/END nextjs-agent-rules`**, que o
  `next dev` reescreve; `README.md` troca a seção "Estrutura" por um resumo e o link; `CONTRIBUTING.md` aponta
  para o guia onde fala de documentação.
- **Consolidação**: conteúdo repetido entre documentos passa a **apontar para a fonte única** (por exemplo, o
  `README` repete resumos de cada funcionalidade que já estão nas especificações). **Nada de `docs/decisions/` é
  apagado**; histórico de especificações **fica** (git também guarda), e o guia apenas diz que não é leitura
  de trabalho.
- **ADR 0016** (`Situação: Aceita`, na Fase C): contexto (lentidão, CI, peso de contexto), decisão (o método, o
  portão e as proteções que não mudam), os passos executados e os "não corrigir", e consequências.

**Motivo**: o problema é **orientação**, não falta de documentos; um mapa curto e uma lista do que ignorar
reduzem a leitura sem apagar o histórico que a spec manda preservar.

**Alternativas descartadas**: apagar `tasks.md` e `research.md` antigos (perde histórico); mover tudo para uma
pasta `arquivo/` (muda caminhos citados em ADRs e PRs); resumir todas as especificações em um único documento
(vira outro documento longo).

---

## 13. O modelo de passo de correção

**Decisão**: todo passo da Fase B segue o **mesmo modelo** ([contracts/protecoes-inalteraveis.md](contracts/protecoes-inalteraveis.md)):

1. **Entrada**: um achado com decisão "corrigir agora" aprovada (ID `DES-01`, `BD-02`, `COD-03`, `CI-04`, `CTX-05`).
2. **Uma mudança, um commit**: mensagem em Conventional Commits em pt-BR, com o ID do achado
   (`perf(DES-01): reaproveita a sessão já lida no layout`), contendo **só** aquela correção.
3. **Verificação do passo** (local): `lint`, `typecheck`, unitários, **mais** o conjunto do passo conforme o que
   tocou: banco → pgTAP e integração; tela ou consulta → ponta a ponta e o teste de caracterização (decisão 14);
   regra de acesso → testes de acesso existentes **sem alteração** e novos se houver caso novo; CI → vale só
   depois do CI do PR (plano, item 5).
4. **Medição do passo**: repete a medição do achado com o método fixo e anota antes/depois no relatório
   (melhoria menor que a variação é registrada como "sem ganho medido").
5. **Registro**: o passo entra no relatório (ID do achado, commit, resultado, testes executados).
6. **Ordem**: **aceleradores do CI primeiro** (cada passo seguinte é verificado mais rápido), depois banco e
   telas, depois código, por último documentos. Passos com dependência entre si declaram a ordem; se não
   puderem ser separados, são **um** passo, explicado.

**Motivo**: o modelo é o que dá **reversibilidade** (CS-008) e **prova** por passo (RF-014 a RF-016) sem
inventar uma lista de passos antes dos achados.

**Alternativas descartadas**: agrupar várias correções num commit "otimizações" (não se desfaz uma sem
desfazer todas); verificar só no fim (um erro no meio contaminaria os demais); rodar o ponta a ponta completo
em **cada** passo mesmo sem tocar tela (gasto sem ganho de segurança: regra do passo escolhe o conjunto).

---

## 14. Como se prova "nada mudou para o usuário": teste de caracterização local

**Decisão**: antes de qualquer passo que mexa em consulta, em sessão ou em tela, o `medir-telas.ts --texto`
**grava o texto visível** (e os endereços dos links) de cada tela principal, com a massa fictícia, para **dois
papéis** (administrador e membro). Depois de cada passo, roda de novo e **compara**: qualquer diferença **para o
passo e vira pergunta**. As gravações ficam em `.auditoria-local/` (ignorada pelo git).

**Motivo**: os testes existentes verificam **regras** (quem pode, o que acontece), não **a tela inteira**. Uma
consulta "enxugada" que deixasse de trazer uma coluna usada num canto da tela passaria nos testes e mudaria o
que o usuário vê. É a prova direta de RF-015.

**Alternativas descartadas**: confiar só nos testes ponta a ponta (não cobrem a tela toda); gravar capturas de
tela (variam por fonte e por relógio, com falsos alertas); pôr no CI (aumentaria o tempo que se quer reduzir).

*Conceito, para quem está aprendendo:* **teste de caracterização** (ou "golden test") não diz o que está
certo: diz **o que o sistema faz hoje** e avisa se mudar. É a ferramenta certa para uma refatoração que **não
deve** mudar comportamento.

*Cuidados:* o texto de tela tem hora e data relativas ("há 3 min"): o script fixa o relógio do navegador e usa a
mesma massa; o que ainda variar é excluído **explicitamente e por nome** (nunca "ignorar tudo que mudar").

---

## 15. Dados fictícios e travas

**Decisão**:

- Todos os scripts que **escrevem** no banco (`massa-ficticia.ts`) validam o destino com
  `validarDestinoLocal` (reaproveitada) **antes de qualquer chamada**.
- Os scripts de medição **leem** só o seed e a massa fictícia, e **nenhum** lê `dados-locais/`.
- Contas usadas: as do seed (`admin@teste.local`, `lider@teste.local`, `membro@teste.local`, com a senha pública
  do seed, que existe só no ambiente local).
- **Antes de entregar** o relatório e os JSON: busca automática por nomes reais (a lista de referência é a de
  `dados-locais/`, lida localmente e **nunca copiada** para o repositório) e conferência de que só aparecem
  `@teste.local` e "Pessoa NN".
- **`db reset`**: autorizado pelo mantenedor em 2026-12-03 **só no Supabase local**, onde há apenas dados de
  teste (risco 1 do plano); se aparecer dado que não seja do seed, parar e perguntar.

**Motivo**: o repositório é público (ADR 0004) e a ADR 0010 manda que dados reais fiquem só locais (CS-016).
A trava já existe e foi testada na 005; reaproveitá-la evita uma segunda regra a manter.

**Alternativas descartadas**: gerar a massa por SQL colado à mão no painel (sem trava); pseudonimizar dados reais
(ainda são derivados de pessoas).

---

## 16. Limites do plano gratuito: o que o relatório descreve, sem aplicar

**Decisão**: se a Fase A atribuir lentidão ao plano gratuito, o relatório descreve **a causa, as opções dentro do
custo zero e o que o mantenedor decide**, sem aplicar nenhuma. Opções que o relatório deve avaliar (todas a
**confirmar** nos limites vigentes de cada serviço no momento da auditoria):

| Causa possível | Opção dentro do custo zero (a avaliar) | Quem decide / cuidado |
|----------------|-----------------------------------------|-----------------------|
| Distância entre a função da Vercel e o banco do Supabase | escolher, quando o plano permitir, a **região** da função mais perto da região do projeto Supabase | mantenedor, na configuração da Vercel (fora do repositório) |
| Primeiro acesso após inatividade (função "adormecida") | nenhuma garantida no plano gratuito; reduzir o trabalho do primeiro acesso é do código | só descrever |
| Pausa do projeto Supabase por inatividade | **pings agendados** por fluxo do GitHub; tem custo de confiança (aperta o uso do limite; fluxos agendados podem ser desligados por inatividade do repositório) | mantenedor; a spec pede só descrever |
| Cache de páginas públicas na CDN | conflita com a ADR 0015 (retirada em até 5 min); **só imagem** hoje | decisão registrada na 008; não alterar nesta funcionalidade |

**Motivo**: a spec (RF-030) pede a descrição, não a aplicação; mudar a configuração de um serviço de terceiros
fica fora do repositório e fora do alcance desta funcionalidade.

**Alternativas descartadas**: aplicar a região ou o ping como "otimização" (altera infraestrutura sem decisão do
mantenedor); migrar de serviço (fora do escopo; a spec só aceita como opção descrita).

---

## 17. Como a aprovação acontece e fica registrada

**Decisão**: o relatório termina a Fase A com uma **tabela de achados** (ID, área, resumo, impacto, risco,
**decisão proposta**, **decisão final**, **data**). O mantenedor responde, **no chat ou no PR em rascunho**, com a
decisão de cada achado (ou "aprovo todas as propostas", ou uma lista de trocas). Quem implementa **grava a
decisão final e a data** na tabela (não deixa em branco para depois) e só então escreve os passos da Fase B no
`tasks.md`. Achado "adiar" ou "não corrigir" mantém o **motivo** e, quando fizer sentido, a **condição para
reavaliar**.

**Motivo**: o portão tem de ser **verificável**: a spec diz "só o que for aprovado é executado" (RF-013), e o
registro com data permite conferir depois que nada foi feito sem aprovação.

**Alternativas descartadas**: aprovação implícita ("se não disse nada, vale a proposta"); aprovar item por item em
conversas separadas sem registro.

---

## 18. Testes dos próprios scripts de medição

**Decisão**: a **lógica pura** dos scripts tem testes Vitest em `tests/unit/auditoria/`, escritos **junto** dos
scripts (princípio IV): mediana e faixa; recusa de comparar perfis diferentes; comparação antes/depois; soma de
linhas e bytes por área; classificação de falha intermitente a partir de uma lista de execuções fictícia;
cálculo de profundidade sequencial a partir de uma lista de chamadas com início e fim; e arredondamento de
minutos por job. O que fala com serviços (Playwright, `gh`, `psql`) **não** tem teste automatizado: é validado
pelo [quickstart.md](quickstart.md) (e o CI não precisa de internet, nem de `gh` para isso).

**Motivo**: o relatório vale tanto quanto os números, e uma mediana ou um arredondamento errado produziria uma
"melhoria" falsa; essas funções são pequenas, puras e fáceis de testar. Testar o que depende de rede e de
serviços **no CI** daria falhas intermitentes: justo o que se quer reduzir.

**Alternativas descartadas**: sem testes (um erro silencioso invalidaria a prova); testar os scripts de ponta a
ponta no CI (frágil e lento).
