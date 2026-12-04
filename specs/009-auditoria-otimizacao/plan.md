# Plano de Implementação: Auditoria e Otimização do Projeto

**Branch**: `009-auditoria-otimizacao` | **Data**: 2026-12-03 | **Spec**: [spec.md](spec.md)

**Entrada**: Especificação em `specs/009-auditoria-otimizacao/spec.md`

## Resumo

Nona funcionalidade do app IM Butantã, e a primeira que **não cria nada para quem usa o app**: ela **mede onde
está o excesso, corrige só o que o mantenedor aprovar e prova o resultado**, para que Estudos e Quiz nasçam
sobre uma base enxuta. A stack **não muda** (Next.js 16 + Supabase + Vercel) e **nenhuma dependência entra** no
`package.json`.

O plano trata o trabalho como **três fases separadas por um portão**:

```text
Fase A  Auditoria (somente leitura)      → linha de base + relatório com os achados
   ▼
Portão  Aprovação do mantenedor           → decisão por achado: corrigir agora / adiar / não corrigir
   ▼
Fase B  Passos de correção                → um achado aprovado = um passo = um commit reversível
   ▼
Fase C  Fechamento                        → mesmas medições, comparação, guia de estrutura, ADR 0016
```

Pontos centrais (detalhes em [research.md](research.md)):

- **Primeiro medir, depois mudar.** A linha de base sai **antes de qualquer commit de correção**, inclusive antes
  do guia de estrutura (senão o "peso de contexto antes" já viria alterado). O método de medição é fixo e
  versionado ([contracts/medicoes.md](contracts/medicoes.md)): o mesmo perfil de celular e de rede, no mínimo
  **5 repetições**, valor típico (mediana) e variação. Uma diferença menor que a variação **não conta**.
- **Medir sem dependência nova.** Tempo de tela com o Playwright que o projeto já tem (celular Pixel 7 emulado,
  rede 1,6 Mbps / 150 ms, CPU 4× mais lenta); consultas por tela por um **instrumento que registra cada
  chamada do servidor ao Supabase** (fora do código servido); histórico do CI pelo `gh`; banco por `EXPLAIN` com
  volume fictício; tamanho e peso de contexto por script. Ferramentas de análise de código (`knip`, `jscpd`)
  rodam **de forma efêmera** (`npx`) e apenas geram **pistas**: nada é removido sem comprovação (RF-022).
- **Separar "código" de "plano gratuito" por comparação, não por palpite.** Contagem de idas ao Supabase é
  exata e independe do ambiente; a mesma página pública é medida **local** e **em produção** (a quente e a frio);
  a diferença é o que o plano e a distância custam. Telas com login só são medidas **local, com dados
  fictícios** (decisão 4).
- **Hipóteses já visíveis, nenhuma decidida** (observações preliminares abaixo): o teste ponta a ponta é ~80%
  do tempo do CI; cada requisição logada faz **várias idas seguidas** ao serviço de autenticação e ao banco antes
  da consulta da própria tela; as políticas de acesso por linha chamam funções por linha. A Fase A confirma,
  corrige ou descarta cada uma.
- **Proteções que nenhum passo pode tocar** ([contracts/protecoes-inalteraveis.md](contracts/protecoes-inalteraveis.md)):
  testes de banco e de integração **sempre inteiros**; teste ponta a ponta só pode ser dispensado em alteração
  **só de documentos**; verificação completa obrigatória no PR para `main`; nome e obrigatoriedade da
  verificação `verificar` na proteção da branch; aprovação manual das migrações em produção.
- **"Nada mudou para o usuário" é provado, não suposto**: além dos testes existentes, um **teste de
  caracterização** local grava o texto de cada tela principal com dados fictícios antes e compara depois de
  cada passo que mexe em consulta ou tela (decisão 14).
- **Aceleradores primeiro.** Na Fase B, os passos que aceleram a verificação (CI) vêm antes dos demais: cada
  passo seguinte é verificado mais rápido.
- **Um branch, um PR em rascunho.** O PR é aberto como rascunho ao fim da Fase A (o relatório é revisado
  nele), e os passos entram como commits no mesmo PR (decisão 1). A lista de passos da Fase B é escrita no
  `tasks.md` **no portão**, um por achado aprovado (ver "Complexidade e Desvios").

## Contexto Técnico

**Linguagem/Versão**: TypeScript 5.x em Node.js 22 LTS (scripts de medição, `tsx` já instalado); SQL (Postgres 17
do Supabase local); YAML do GitHub Actions; Markdown e JSON para relatório e medições

**Dependências principais**: as de sempre (Next.js 16.4, React 19, `@supabase/supabase-js`, Tailwind CSS 4, Zod;
Playwright, Vitest, `tsx`). **Nenhuma dependência nova.** `knip` e `jscpd` só via `npx`, fora do
`package.json` e do `package-lock.json`.

**Armazenamento**: arquivos no repositório (`docs/auditoria/relatorio.md`, `docs/auditoria/medicoes/*.json`).
Banco: **nenhuma tabela ou política nova prevista**; só entram **migrações novas** se um achado de índice ou de
política for aprovado (nunca editando as existentes). Ver [data-model.md](data-model.md)

**Testes**: todos os existentes, sem mudar o que verificam (Vitest 56 arquivos, pgTAP 96, integração 9, ponta a
ponta 62); **Vitest novo só para a lógica pura dos scripts** (mediana e variação, comparação, soma por área,
classificação de falha intermitente). O que fala com serviços (Playwright, `gh`, `psql`) é validado pelo
[quickstart.md](quickstart.md)

**Plataforma alvo**: a mesma do app (celulares modernos; PWA). As medições emulam um celular de desempenho médio

**Tipo de projeto**: aplicação web única (Next.js com o Supabase como backend); esta funcionalidade acrescenta
**documentação e ferramentas de medição** e altera, **se aprovado**, o código, o banco e o CI

**Metas de desempenho** (referências da spec, substituíveis por justificativa aprovada): −20% de tempo ou de
volume por tela com achado aprovado (CS-002); −30% de tempo das verificações (CS-004); −30% de leitura por área
(CS-010); consultas por tela **não aumentam** (CS-003)

**Restrições**: custo zero; pt-BR; **nenhuma regra, permissão, texto ou fluxo muda**; só dados fictícios; os
dados reais locais do Louvor (`dados-locais/`) **nunca** entram em medição, relatório ou commit; nenhuma migração
existente é editada; o CI não pode perder nenhuma proteção

**Escala/Escopo**: 7 telas principais (57 rotas no total); código `src/` ≈ 18,8 mil linhas; testes ≈ 23,8 mil
linhas (unitários 6,4 mil, integração 1,1 mil, ponta a ponta 7,0 mil, pgTAP 9,3 mil); 58 migrações (7,7 mil
linhas); especificações ≈ 14,4 mil linhas (1,3 MB); 15 ADRs. **Cinco áreas de auditoria**, estimativa de
**10 a 25 achados** e **5 a 12 passos de correção**

### Observações preliminares (hipóteses; NÃO são a linha de base)

Obtidas durante o planejamento só para orientar o método. A Fase A mede de verdade e pode contradizê-las.

| Área | Observação | Hipótese que levanta |
|------|------------|----------------------|
| Verificações | Última execução de PR (008): job `verificar` em **947 s**. Etapas: `npm ci` 11 s, lint 13 s, tipos 10 s, unitários 18 s, `supabase start` 54 s, pgTAP 10 s, integração 15 s, instalar navegador 41 s, **ponta a ponta 754 s (80%)** | o ponta a ponta é a única alavanca grande; o resto soma ~3 min |
| Verificações | O Playwright roda com **1 worker**, sem paralelismo, e **sobre o servidor de desenvolvimento** (`npm run dev`, que compila cada rota no primeiro acesso) | rodar sobre o build de produção e/ou dividir em jobs paralelos reduz o tempo; o 1 worker existe porque os testes compartilham um banco |
| Verificações | 54 execuções em 14 dias; **cada alteração roda duas vezes** (no PR e depois no `push` em `develop`); 5 execuções do CI falharam; 2 tiveram tentativa > 1; `retries: 1` no CI | há trabalho repetido e possíveis falhas intermitentes escondidas pela nova tentativa |
| Verificações | O repositório é **público** (ADR 0004) | o limite mensal de minutos pode nem se aplicar (a confirmar) |
| Aplicação | Em toda tela logada: o `proxy.ts` chama `getUser()` (ida ao serviço de autenticação); o layout chama `getUser()` de novo e lê `perfis` e a liderança; `listarMinisteriosDoFiltro` repete `getUser()` e `perfis` | **4 ou mais idas seguidas** antes da consulta da própria tela, e algumas repetidas |
| Banco | 13 políticas de acesso por linha; **126** usos de `auth.uid()` nas migrações, **nenhum** no formato `(select auth.uid())`; várias políticas chamam funções por linha (`pode_ler_informativo`, `eh_participante_de`) | a avaliação por linha pode ser repetida em tabelas grandes; só o `EXPLAIN` com volume diz |
| Banco | ~35 índices já existem | o volume fictício pode mostrar poucos faltantes; "não corrigir" é resultado provável para vários |
| Contexto | `AGENTS.md` tem só o bloco do Next.js; `README.md` tem 222 linhas e uma "Estrutura" de 7 linhas; `specs/` tem 1,3 MB, e os `tasks.md` somam ~2,9 mil linhas de histórico | falta um mapa curto; quem trabalha lê histórico que não precisa |

### Limites gratuitos e o que acontece ao ultrapassar (constituição VI)

Nenhum serviço novo. O que a funcionalidade faz com os limites:

| Serviço | Limite relevante | Impacto desta funcionalidade |
|---------|------------------|------------------------------|
| GitHub Actions | em repositório **público**, executores padrão sem cobrança por minuto (a confirmar na auditoria, RF-009); em repositório privado o plano gratuito tem uma cota mensal de minutos | dividir o CI em jobs paralelos **soma mais minutos no total** (cada job sobe o próprio Supabase local) mas **reduz o tempo de espera**. Se o repositório deixasse de ser público, a conta muda: o relatório registra o consumo mensal para essa decisão |
| Vercel (plano Hobby) | banda, execuções de função e região da função | as medições em produção são **2 páginas públicas × cerca de 7 acessos**, desprezível. Opções de região ou de cache **não são aplicadas** aqui: entram no relatório como opção, para decisão do mantenedor |
| Supabase (plano gratuito) | pausa do projeto por inatividade; 500 MB; 5 GB de saída | a auditoria **não acorda nem tenta pausar** o projeto de produção de propósito; o primeiro acesso após inatividade é medido só quando ele ocorre naturalmente ou após ≥ 15 min sem acesso (não após dias). O volume fictício roda **só no Supabase local** |

Se o relatório concluir que parte da lentidão é do plano gratuito, as opções dentro do custo zero e a decisão
do mantenedor ficam descritas no relatório (RF-030), nunca aplicadas por esta funcionalidade.

## Verificação da Constituição

*Portão: deve passar antes da Fase 0. Reavaliado após o design da Fase 1.*

| Princípio | Avaliação | Como o plano atende |
|-----------|-----------|---------------------|
| I. Mobile-first, PWA, pt-BR, WCAG AA | ✅ | Nenhuma tela muda de aparência, texto ou fluxo. Toda medição usa **celular emulado** (o mesmo Pixel 7 dos testes). As verificações de acessibilidade (axe) existentes continuam e fazem parte do conjunto que cada passo precisa passar |
| II. Simplicidade e YAGNI | ✅ | É o princípio central da funcionalidade. **Nenhuma dependência nova**; unificar só repetição real que simplifica; dividir arquivo só se reduz a leitura de uma alteração típica; sem abstração "para o futuro". Os scripts de medição são os mínimos para **repetir** a medição (RF-002, RF-028) |
| III. Robustez onde importa | ✅ | Nenhuma regra crítica é enfraquecida para ganhar velocidade (RF-017, RF-019); achado cujo ganho exigiria isso vira "não corrigir". Os scripts recusam rodar fora do local quando mexem em banco e falham com mensagem clara |
| IV. Testes automatizados | ✅ | Todos os testes existentes passam após cada passo; teste só sai se for **duplicata exata** (registrada). Acesso e escalas rodam **inteiros sempre**. A lógica pura dos scripts tem testes Vitest. O **teste de caracterização** (decisão 14) prova "mesma informação na tela". Conceitos novos explicados em [research.md](research.md) (decisões 5, 6 e 14) |
| V. Privacidade/LGPD | ✅ | **Só dados fictícios** (contas de teste e "Pessoa 01…" do seed); trava local reaproveitada de `scripts/louvor/destino-local.ts`; `dados-locais/` nunca lido pelos scripts; nada de dado real em relatório, medição ou commit. Regras de acesso inalteradas |
| VI. Custo zero | ✅ | Nenhum serviço novo; limites registrados acima; opções fora do custo zero aparecem só como informação |
| VII. Documentação pt-BR | ✅ | **ADR 0016** na Fase C; guia `docs/estrutura.md`; comentários com o porquê preservados (RF-021); README e CONTRIBUTING atualizados e ainda suficientes para rodar sem ajuda (CS-012) |
| Migrações automatizadas (constituição 1.3.0) | ✅ | Se um índice ou política for aprovado: **migração nova** pelo `migracoes.yml`, compatível com o código anterior, aprovação manual em produção mantida; nenhuma migração existente é editada |
| Fluxo de branches | ✅ | Branch `009-auditoria-otimizacao` criada a partir de `origin/develop` (que contém a 008, PR #21); PR para `develop`. Ver "Complexidade e Desvios" sobre o tamanho do PR |
| Fluxo Spec Kit | ✅ com ressalva | specify → **plan** (este) → tasks → implement. A Fase B só pode ser detalhada **depois** da Fase A: ver "Complexidade e Desvios" |

**Resultado do portão**: aprovado, sem violações.

**Reavaliação pós-design (Fase 1)**: mantida a aprovação. O design acrescentou **7 scripts** (e uma pasta
`lib/`) em `scripts/auditoria/`, 2 arquivos JSON de medições, 1 guia e 1 ADR, e **nenhuma dependência**. As duas escolhas
que **fogem do padrão** do projeto estão em "Complexidade e Desvios".

## Estratégia de proteção e prova de "nada mudou" (exigência deste plano)

A spec exige que as velocidades melhorem **sem** mudar regra, permissão, texto ou fluxo, e sem perder proteção
([contracts/protecoes-inalteraveis.md](contracts/protecoes-inalteraveis.md)). Como o plano atende, em resumo:

1. **Conjunto crítico sempre inteiro**: testes de banco (pgTAP, todos) e de integração (todos) rodam em
   **toda** verificação, por serem baratos (~25 s no CI) e por cobrirem acesso e escalas. O único teste caro,
   o ponta a ponta, só pode ser dispensado quando a alteração toca **somente documentos**; na dúvida, roda.
2. **Cada passo passa por uma lista fixa** (modelo de passo, decisão 13): lint, tipos, unitários; o conjunto do
   passo (banco e integração se tocou o banco; ponta a ponta se tocou tela ou consulta); o teste de
   caracterização, se mexeu em consulta ou tela; e, se tocou regra de acesso, **os testes de acesso
   existentes rodam sem alteração** e novos entram no mesmo passo se surgir caso novo.
3. **Teste só sai se for duplicata exata**: duas camadas (pgTAP, API real, tela) que verificam a mesma regra em
   lugares diferentes **não são duplicatas** (a 008 as escolheu de propósito) e ficam. Só se unifica teste
   idêntico no **mesmo** grupo, e o relatório registra qual regra e qual teste permanece.
4. **Reversibilidade comprovada**: no fechamento, desfaz-se isoladamente (`git revert`, em cópia de trabalho
   descartável) uma **amostra de ao menos três passos** e confere-se que os demais seguem intactos e passando
   (CS-008).
5. **Mudança de CI só é validada no GitHub**: cada alteração do `ci.yml` vai em passo próprio, no PR em
   rascunho, e só vale depois de o CI do PR terminar verde **e** de uma segunda execução confirmar o tempo
   (uma execução isolada pode ser sorte ou azar de fila).

## Estrutura do Projeto

### Documentação (esta funcionalidade)

```text
specs/009-auditoria-otimizacao/
├── plan.md                             # Este arquivo
├── research.md                         # Fase 0: 18 decisões (método, hipóteses, proteções)
├── data-model.md                       # Fase 1: relatório, achado, medição, passo, guia
├── quickstart.md                       # Fase 1: como medir, verificar um passo e fechar
├── contracts/
│   ├── relatorio.md                    # Estrutura do relatório e do achado; como se aprova
│   ├── medicoes.md                     # Perfil de medição, repetições, formato dos JSON
│   └── protecoes-inalteraveis.md       # O que nenhum passo pode enfraquecer + modelo de passo
├── checklists/requirements.md
└── tasks.md                            # Fase 2 (/speckit-tasks): Fases A e C completas; B no portão
```

### Código-fonte e documentos do repositório (acréscimos e, se aprovado, mudanças)

```text
docs/
├── auditoria/
│   ├── relatorio.md                    # NOVO: o Relatório de auditoria (único, pt-BR, dados fictícios)
│   └── medicoes/
│       ├── linha-de-base.json          # NOVO (Fase A): medições antes de qualquer correção
│       └── final.json                  # NOVO (Fase C): as mesmas medições depois
├── estrutura.md                        # NOVO (Fase C): guia curto, ≤ 150 linhas (RF-025)
└── decisions/
    └── 0016-auditoria-e-otimizacao.md  # NOVO (Fase C): contexto, decisão, consequências

scripts/auditoria/                      # NOVO: instrumentos de medição, fora do código servido ao usuário
├── medir-telas.ts                      # Playwright + perfil de rede: tempo, recursos e texto das telas
├── contar-chamadas.cjs                 # pré-carga do Node: registra cada chamada do servidor ao Supabase
├── explicar-consultas.ts               # EXPLAIN das consultas das telas, com o volume fictício
├── massa-ficticia.ts                   # gera volume fictício (só Supabase local, com trava)
├── historico-ci.ts                     # `gh` → tempo por etapa, falhas, intermitência, execuções repetidas
├── medir-tamanho.ts                    # linhas, dependências e peso de contexto por área
├── comparar.ts                         # antes/depois → tabela em Markdown
└── lib/                                # estatística, perfil de rede, definição das áreas e das tarefas típicas

tests/unit/auditoria/                   # NOVO: Vitest da lógica pura dos scripts (sem rede, sem banco)

AGENTS.md                               # AJUSTE (Fase C): ponteiro para docs/estrutura.md, FORA do bloco gerado pelo Next
README.md, CONTRIBUTING.md              # AJUSTE (Fase C): apontam para o guia; sem perder o "como rodar"

# Só se o achado correspondente for APROVADO (Fase B), cada um em passo próprio:
.github/workflows/ci.yml                # tempo das verificações (decisão 9)
playwright.config.ts                    # servidor e paralelismo do ponta a ponta
src/proxy.ts, src/lib/auth/*, src/lib/*/consultas.ts   # idas repetidas ao Supabase
supabase/migrations/<nova>.sql          # índice ou política, sempre migração nova
```

**Decisão de estrutura**: os instrumentos ficam em `scripts/auditoria/` (separados de `src/`, então **nada do
que o app serve muda por causa deles**, RF-001), seguindo o padrão de `scripts/louvor/`. O relatório e as
medições ficam em `docs/auditoria/`, e não em `specs/`, porque **sobrevivem** à funcionalidade: a próxima
funcionalidade (Estudos) pode repetir as medições e comparar com elas.

## Complexidade e Desvios (a justificar)

| Desvio | Por que é necessário | Alternativa mais simples rejeitada porque |
|--------|----------------------|-------------------------------------------|
| **7 scripts novos** em `scripts/auditoria/` | RF-002 e RF-028 pedem a **mesma** medição antes e depois; só um script torna isso repetível e comparável | medir "à mão" no navegador não repete e não tem variação registrada; mas os scripts ficam **no mínimo**: um por tipo de medição |
| **`tasks.md` em dois momentos** (A e C completas; B escrita no portão) | A lista de passos de correção **depende dos achados aprovados**, que só existem depois da Fase A. O Spec Kit gera um `tasks.md` antes de implementar | inventar agora 12 passos "genéricos" tornaria o plano falso e violaria "só o aprovado é executado" (RF-013). O plano define o **modelo de passo** e as classes de hipótese |
| **Um PR com muitos commits** (em vez de PRs pequenos) | O isolamento exigido pela spec é **por commit** (RF-014), e um PR em rascunho permite revisar o relatório antes dos passos | um PR por passo multiplicaria execuções de CI de ~15 min. **Gatilho para dividir**: se passar de ~12 passos ou se a Fase B tocar áreas muito diferentes, abrir PRs por área, sempre a partir do `develop` |
| **Teste de caracterização local** que **não** entra no CI | "Mesma informação na tela" não é provada pelos testes existentes (que verificam regras, não a tela inteira) | pôr no CI aumentaria o tempo que a funcionalidade quer reduzir e viraria teste de manutenção cara (YAGNI); local e por passo basta |

## Riscos e pontos de atenção para a implementação

1. **O `db reset` apaga o que estiver no banco local.** **Autorizado pelo mantenedor em 2026-12-03**: o banco
   local guarda só dados de teste, então `npx supabase db reset` pode ser rodado sem nova pergunta. A
   autorização vale **só para o Supabase local** (nunca desenvolvimento online nem produção) e para dados de
   teste: se, ao rodar, aparecerem dados que **não** sejam do seed (por exemplo, nomes reais carregados por
   `louvor:carregar-local`), parar e perguntar. A medição deve rodar sobre um banco **só com seed e volume
   fictícios** (tarefa de pré-requisito da Fase A).
2. **Medição barulhenta.** Rede, CPU da máquina e fila do GitHub variam. Por isso: ≥ 5 repetições, mediana e
   faixa, sem outras tarefas pesadas rodando, e a primeira (fria) registrada à parte. Melhoria menor que a
   variação **não é melhoria**.
3. **Medir sobre o servidor certo.** O `npm run dev` compila sob demanda e não representa produção: as telas
   são medidas sobre `next build` + `next start`, **com o servidor de desenvolvimento parado** (os dois
   compartilham a pasta `.next`).
4. **O CI só se testa no GitHub.** Erro no `ci.yml` pode deixar a branch sem verificação ou travar o PR. Cada
   mudança de CI em passo próprio, com o nome e a obrigatoriedade da verificação `verificar` preservados (a
   proteção da branch depende desse nome) e reversão por `git revert`.
5. **Dispensar etapas dentro do job, não no fluxo.** Se o fluxo inteiro deixar de rodar por filtro de caminho,
   a verificação obrigatória nunca reporta e o PR **fica preso**. Qualquer condição fica **dentro** do job.
6. **Cache que esconde falha.** Reaproveitar `node_modules`, navegador ou imagens só vale se a chave do cache
   mudar quando as dependências mudarem. Resultado de teste **nunca** é reaproveitado.
7. **Segurança da sessão.** Reduzir as idas repetidas ao serviço de autenticação toca o login. O `getUser()`
   do proxy valida o token e **renova a sessão**; trocá-lo é decisão de segurança e só entra com a matriz de
   acesso existente passando sem alteração e a decisão registrada no ADR. Se enfraquecer, "não corrigir".
8. **Next.js 16 não é o que se conhece.** Antes de mexer em `proxy`, cache ou configuração, ler a
   documentação em `node_modules/next/dist/docs/` (exigência do `AGENTS.md`). Ela já traz o `next analyze`
   (Turbopack) para medir o tamanho dos pacotes, sem instalar nada.
9. **Migração em produção só com aprovação manual.** Passo de banco aprovado só tem medição final de produção
   depois da liberação; até lá o relatório marca "pendente" (spec, casos limite).
10. **Dados reais podem escapar por acidente.** Antes de commitar relatório e JSON, procurar nomes reais (os
    arquivos de `dados-locais/` são a referência de busca) e conferir que só aparecem contas `@teste.local`
    e "Pessoa NN".
