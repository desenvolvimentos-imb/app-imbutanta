# Relatório de auditoria: 2026-12-03

Funcionalidade 009 (auditoria e otimização). **A Fase A (seções 1 a 5) foi somente leitura**: as medições e as fichas
foram feitas antes de qualquer alteração em `src/`, `supabase/`, `.github/` ou `playwright.config.ts`. As decisões abaixo eram **propostas**,
e a coluna "Decisão final" da seção 5 foi preenchida no portão de 2026-12-03. **As seções 6 a 9 registram a Fase B (os cinco passos
aprovados) e a Fase C (medição final e comparação)**; as seções 1 a 4 mostram o quadro **como estava antes**, com os números da linha de base.

Os números das tabelas são **gerados** de [`medicoes/linha-de-base.json`](medicoes/linha-de-base.json)
(`npx tsx scripts/auditoria/tabelas-do-relatorio.ts`); os demais citam o `id` da medição. Só dados fictícios
("Pessoa NN", `@teste.local`).

## 1. Resumo

1. **O que mais pesa para quem usa o app é a fila de chamadas ao Supabase, não o tamanho do código.** Toda tela
   logada faz **4 chamadas em fila** antes da própria consulta (login no `proxy`, login de novo, perfil, liderança);
   as telas têm de **5 a 9** em fila (`tela.*.quente.chamadas.sequenciais`). No servidor local cada chamada custa
   ~0 ms, então o tempo local é igual em todas as telas (LCP ≈ 0,5 s, carga ≈ 1,2 s). Online, uma chamada custou
   **≈ 0,25 a 0,29 s** (medida na página pública, com uma chamada). Isso dá **≈ 1,3 a 2,6 s** de espera do servidor nas
   telas logadas (**estimativa**, seção 2.4).
2. **Três propostas atacam essa fila sem mudar tela nem regra** (DES-01, DES-02 e DES-03; DES-04 não tem ganho de tempo):
   tirar chamadas da fila pode render **−1 a −4 chamadas em fila** por tela, ou **≈ −0,25 a −1,2 s** (estimativa).
3. **A região dos serviços é parte da causa e não é do código** (DES-05): a borda atende em São Paulo (`gru1`), a
   função roda em Washington (`iad1`) e o banco está em `us-west-2`. **Mover só a função para São Paulo, sem mover o banco,
   tende a piorar** as telas com muitas chamadas (cada chamada atravessaria o continente): medir antes de redeployar (seção 8).
   O **início a frio** também é do plano gratuito: a primeira visita depois de 16 min sem acesso levou **+1,6 a +1,9 s**
   de carga em produção e no desenvolvimento online (DES-09).
4. **Banco:** com o volume fictício (219 contas, 111 informativos, 115 escalas) a consulta mais lenta leva **7,5 ms**.
   Há avaliação por linha em 10 das 12 políticas e 29 chaves sem índice, mas **nada que justifique mexer em regra de
   acesso agora**: propostas "adiar", com condição de revisão (BD-01, BD-02).
5. **Código:** 72 mil linhas, **6 dependências de produção e 13 de desenvolvimento, nenhuma sem uso**. Só **3 itens
   comprovadamente sem uso** (COD-01). Arquivos grandes são coesos; duplicação é 1,4% (quase toda em preparação de teste).
6. **Verificações automáticas:** as 5 últimas execuções verdes levaram **850 s (476–947)**, das quais o ponta a ponta
   é **59% (39–81%)**. Rodar o ponta a ponta sobre o **build de produção em vez do servidor de desenvolvimento** levou
   **599 s → 292 s (−51%)** em uma rodada local de cada, antes de somar ~45 s de build (CI-01). O repositório é público: **não há limite de minutos
   a gastar** (seção 8).
7. **Contexto:** sem mapa, as 5 tarefas típicas exigem ler de **69 a 187 arquivos (150 a 462 mil tokens~)**. Propõe-se o
   guia `docs/estrutura.md` e a ADR 0016 (CTX-01). A repetição entre especificações é só 1,6% (texto padrão): não consolidar (CTX-02).
8. **Fica de fora, por decisão proposta:** paginação de telas de administração, troca de `zod`, divisão de arquivos
   grandes, unificação de `chamar`, índices e reescrita de políticas, execução em paralelo do ponta a ponta. Cada um
   tem motivo e condição de revisão na ficha.
9. **Limites:** `publica` só pôde ser medida na `develop` (a `main` ainda não tem a página pública); as telas logadas
   não foram medidas online (não existe conta de teste em produção e conta real é proibida): seus tempos online são
   **estimativa**. Ver "Limites do método".

**Resultado (Fases B e C, seções 6 a 9).** Cinco passos aprovados, cinco commits, **nenhum teste, migração ou dependência alterados**:

- **Telas logadas: de 5–9 para 4–5 chamadas em fila** (início 6→4, início de administrador 8→4, Louvor 9→4, escalas, disponibilidade e
  informativos −1). O tempo local **não muda** (banco local ≈ 0 ms). **Depois do merge** (2026-12-04, `develop` com a função em `pdx1`):
  as telas logadas, medidas online pela primeira vez, carregam em **LCP de 1,08 a 1,17 s**, e cada chamada ao banco custa **≈ 0,04 s**
  (era ≈ 0,29 s em `iad1`; seção 9.2). Quase toda a queda vem da **região**, que o mantenedor mudou fora do repositório; o ganho das
  consultas em paralelo, sozinho, vale hoje **≈ 0,04 a 0,22 s por tela** (estimativa) e **não há medição "antes" online** das telas logadas.
- **Ponta a ponta no CI**: **672 s → 218 e 243 s** nas duas execuções do PR (e, no computador, 598,5 s → 269 a 325 s); total do CI **850 s → 373 e 527 s** (CI-01, seção 9.3).
- **Código**: 3 itens sem uso removidos (−31 linhas) e `src/` com saldo zero de linhas; o repositório **cresce 145 linhas**, todas do guia, da ADR e dos ponteiros.
- **Contexto**: o guia reduz o que se lê **de 89% a 98%** nas cinco tarefas típicas; o teste cego chegou aos arquivos certos nas cinco.
- **Do plano gratuito:** o início a frio **não melhorou** (seção 8). A região função × banco **melhorou por decisão do mantenedor**: o
  `develop` responde com a função em `pdx1` (Portland, junto do banco), não em São Paulo (seções 8.1 e 8.3).
- **Achado no caminho:** a primeira versão do DES-03 devolvia 500 em vez de 404 no Louvor de um ministério sem regras; o ponta a
  ponta pegou e a caracterização não (seção 6).

## 2. Método

### 2.1 Perfil de medição e ambientes

- **Perfil** (igual na linha de base e na final; o `comparar` recusa perfis diferentes): celular Pixel 7, rede
  1600/750 kbps com 150 ms, CPU 4× mais lenta, **5 repetições**, **mediana e faixa (mín–máx)**. Só conta como
  melhora a diferença entre medianas **maior que as duas faixas**; contagens exatas (chamadas, requisições) dispensam faixa.
- **Local:** `next build` + `next start` (servidor de **produção**, não o de desenvolvimento), Supabase local com a
  **massa fictícia** (219 contas, 8 ministérios, 452 participações, 115 escalas, 111 informativos), uma tela por vez.
  "Fria" = primeira visita à tela depois de subir o servidor (depois de uma requisição de aquecimento a `/termos`);
  "quente" = visitas seguintes. Cada visita usa um navegador novo, **sem cache**.
- **Chamadas ao Supabase:** contadas no servidor por um registrador (`scripts/auditoria/contar-chamadas.cjs`) que só
  guarda método, caminho e horário. `sequenciais` = a maior cadeia de chamadas sem sobreposição; `repetidas` = mesma
  chamada mais de uma vez na mesma requisição.
- **Banco:** só o Supabase **local** (trava de destino no script). Cada consulta de tela roda em transação como
  `authenticated`/`anon` com a identidade simulada, com `EXPLAIN (ANALYZE, BUFFERS)` e contagem de chamadas de função,
  e termina em `rollback`.
- **Online:** só páginas **sem login**. `entrada` na **produção** (`main`); `entrada` e `publica` no ambiente online de
  **desenvolvimento** (`develop`), porque a `main` ainda não tem a página pública (responde redirecionamento). No
  desenvolvimento online a Vercel injeta uma barra de comentários (`vercel.live`) que não existe em produção: ela foi
  **bloqueada** na medição. Ids próprios: `producao.tela.*` e `preview.tela.*`, para não se misturarem aos locais.
  Duas rodadas: **quente** (5 visitas seguidas) e **fria** (4 visitas, cada uma ≥ 16 min depois da anterior e da última visita antes dela).
- **Histórico do GitHub:** execuções do fluxo `CI` lidas com `gh` (somente leitura); tempo por etapa dos jobs.
- **Código:** `git ls-files` (sem `package-lock.json` nem as próprias medições; a área "auditoria" fica fora do total);
  `knip` (código sem uso), `jscpd` (duplicação) e `next analyze` (peso por pacote), usados como **pistas**, e cada
  pista comprovada por busca no código.
- **Contexto:** modelo de leitura **sem mapa**: para cada tarefa típica, os arquivos de código, teste, banco e
  especificação que a pessoa precisaria abrir (`scripts/auditoria/lib/areas.ts`); tokens ≈ caracteres ÷ 4. O "depois"
  só existe quando o guia existir (Fase C).

### 2.2 Limites do método (leia antes de comparar números)

1. **Rede emulada = latência mínima.** O Chrome aplica os 150 ms como **mínimo** entre pedido e resposta: uma espera
   real menor que 150 ms **some** da medição. Online, a rede real soma-se à emulada.
2. **TTFB chega antes do conteúdo.** Em páginas que o Next envia em partes, o TTFB mede a chegada dos **cabeçalhos**, que
   pode vir antes do HTML. Por isso o relatório usa **LCP e carga** como "o que a pessoa espera", e o TTFB só como apoio.
   (Explicação provável, não verificada à parte.)
3. **O banco local responde em ~0 ms**, então melhorias de chamadas **não aparecem em ms** no local. A evidência local
   de DES-01 a DES-04 são as **contagens exatas** (`chamadas.sequenciais`, `.repetidas`); o tempo online é estimado.
4. **Telas logadas não foram medidas online** (não há conta de teste em produção, e conta real é proibida).
5. **Primeiro acesso depois de inatividade (online):** 4 visitas por tela, sem controle do tráfego real do site
   durante os 16 min de espera; só se testou 16 min. Amostra pequena, marcada como tal no JSON. Na rodada fria do
   desenvolvimento online, `entrada` não era fria (visitada logo depois de `publica`) e foi descartada (seção 3.2).
6. **Navegador sem cache:** mede quem chega pela primeira vez; quem volta baixa menos.
7. Node 24 no computador de medição e **Node 22 na CI**; imagens do seed não carregam localmente, então o LCP local de
   `publica` e `informativos` é de texto, enquanto o online pode ser de imagem.
8. **Teste de caracterização ("nada mudou"):** texto e links de 37 telas, gravados localmente. Datas calculadas no
   servidor mudam com o dia e com o reinício do banco: na Fase B a caracterização é **regravada do estado anterior à
   mudança, no mesmo dia**, antes de comparar.

### 2.3 Hipóteses do plano: confirmadas, corrigidas ou descartadas

| Hipótese (plan.md, "Observações preliminares") | Resultado | Evidência |
|---|---|---|
| Ponta a ponta é ~80% do tempo e a única alavanca grande | **Corrigida.** 80% foi a última execução; a mediana das últimas 20 verdes é 59% (39–81%). Continua sendo a única alavanca grande: o resto das etapas soma ~2,6 min | `ci.grupo.e2e.participacao`, `ci.recente.etapa.*` |
| 1 worker e servidor de desenvolvimento; build de produção reduz o tempo | **Confirmada** (`playwright.config.ts:8,17`). Em uma rodada local de cada: 599 s → 292 s. Dividir em jobs paralelos: **não testada** | `testes-locais.json` (`e2e-next-dev`, `e2e-next-start`) |
| Cada alteração roda duas vezes; há falhas escondidas pelo retry | **Confirmada em parte.** 20 das 45 execuções repetem conteúdo já verificado. Intermitência: 12% (3 de 25 conteúdos), **todas do ambiente** (2× `supabase start`, 1× outra etapa de preparação), **nenhuma de teste**. Teste intermitente escondido pelo `retries: 1` **não é visível** no histórico (só aparece no relatório do Playwright) | `ci.repetidas`, `ci.intermitencia.*` |
| Repositório público: limite mensal pode nem se aplicar | **Confirmada** (ADR 0004 e documentação do GitHub: executores padrão sem cobrança em repositório público). Uso medido: 158 min em novembro e 98 em dezembro (até hoje) | `ci.minutos.2026-11`, `ci.minutos.2026-12` |
| 4 ou mais idas seguidas antes da consulta da tela, algumas repetidas | **Confirmada**: login, login, perfil, liderança, sempre nessa ordem. A repetição de `getUser()` em `listarMinisteriosDoFiltro` **não se confirmou** (só o `perfis?select=papel` repetido aparece) | `tela.*.chamadas.sequenciais`, `--chamadas` |
| 13 políticas, 126 usos de `auth.uid()` sem `(select …)`, funções por linha | **Corrigida:** são **12** políticas (28 tabelas com RLS; acesso por funções), 127 usos de `auth.uid()` (nenhum embrulhado) e **10 políticas** chamam função por linha. O custo, no volume fictício, é ≤ 7,5 ms | `banco.politicas.funcaoPorLinha`, `banco.informativos.lista.*` |
| ~35 índices; "não corrigir" provável para vários | **Corrigida:** são **66** índices (com chaves primárias e únicas); **29 chaves estrangeiras sem índice**, e "não corrigir/adiar" é de fato o resultado | `banco.chavesSemIndice` |
| `AGENTS.md` mínimo, `README` de 222 linhas, `specs/` com 1,3 MB e ~2,9 mil linhas de `tasks.md` | **Confirmada**: `AGENTS.md` 10 linhas (só o bloco do Next.js); `README` 223 (a "Estrutura" tem 7 linhas); `specs/` 1,25 MB; `tasks.md` de 001–008 somam 2.585 linhas | `codigo.especificacoes.*`, `contexto.*` |

### 2.4 Separação "do código" × "do plano gratuito" (critério)

Aplicado a cada lentidão de tela:

1. **Local × online da página pública.** Se a lentidão só aparece online, não é só código. Com a rede emulada igual, a
   diferença local → online de uma tela é distância e infraestrutura.
2. **Fria × quente.** Se a primeira visita depois de ≥ 16 min sem acesso é mais lenta online mas não local, a diferença
   é início a frio do plano gratuito. (Resultado: seção 3.2.)
3. **Chamadas em fila × latência por chamada** (estimativa, declarada):
   `tempo online ≈ tempo local + chamadas.sequenciais × latência por chamada`. A latência por chamada vem da diferença
   entre `publica` (1 chamada) e `entrada` (0 chamadas), ambas no mesmo ambiente online: **LCP +288 ms, carga +276 ms,
   e +257 ms no primeiro byte medido com `curl`** (345–371 ms → 602–628 ms), descontada a diferença local (+8 e +37 ms).
   Fica **≈ 0,25 a 0,29 s por chamada**, a partir de **uma única chamada observada** (o conteúdo das duas páginas também
   difere); trate como ordem de grandeza.

   | Tela | Em fila | Espera estimada do servidor online (0,25–0,29 s por chamada) |
   |---|---|---|
   | início | 6 | 1,5 a 1,7 s |
   | início (admin) | 8 | 2,0 a 2,3 s |
   | minhas escalas | 5 | 1,3 a 1,5 s |
   | escalas do ministério | 6 | 1,5 a 1,7 s |
   | disponibilidade | 5 | 1,3 a 1,5 s |
   | Louvor | 9 | 2,3 a 2,6 s |
   | informativos | 6 | 1,5 a 1,7 s |

   O que **é do código**: o **número** de chamadas em fila (DES-01 a DES-03). O que **é do plano/configuração**: o
   **custo de cada chamada** (distância entre função e banco, DES-05) e o início a frio (seção 3.2). Cada ficha de
   desempenho declara a causa.

## 3. Linha de base

### 3.1 Telas (local) e telas sem login (online)

Local, servidor de produção, perfil acima. `Em fila` = `chamadas.sequenciais`; `Repetidas` = `chamadas.repetidas`.

Telas: `inicio` (`/inicio`, membro), `inicio-admin` (`/inicio`, administrador), `escalas` (`/minhas-escalas`),
`escalas-lider` (escalas do ministério, líder), `disponibilidade`, `louvor` (painel do Louvor, líder), `informativos`,
`publica` (`/informativos-publicos`, sem login) e `entrada` (`/entrar`, sem login). Nas tabelas o ponto é separador
decimal (`151.7` = 151,7); entre parênteses, a faixa mínimo–máximo.

<!-- telas: gerado de docs/auditoria/medicoes/linha-de-base.json (perfil: Pixel 7, 1600/750 kbps, 150 ms, CPU 4×, 5 repetições) -->
| Tela (estado) | TTFB ms | LCP ms | Carga ms | Requisições | KB | JS KB | Chamadas | Em fila | Repetidas |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| inicio (fria) | 151.7 (151.4–153.3) | 508 (492–528) | 1196 (1182.5–1212.1) | 12 | 151.6 | 140.2 | 7 | 6 | 1 |
| inicio (quente) | 152.3 (151.5–154.2) | 508 (488–524) | 1195.4 (1183.5–1201.7) | 12 | 151.6 | 140.2 | 7 | 6 | 1 |
| inicio-admin (fria) | 152.3 (151.5–200.3) | 508 (476–536) | 1203.2 (1179.3–1231.5) | 12 | 151.8 | 140.2 | 9 | 8 | 1 |
| inicio-admin (quente) | 151.6 (151.3–154.7) | 506 (484–520) | 1197.1 (1177.6–1208) | 12 | 151.8 | 140.2 | 9 | 8 | 1 |
| escalas (fria) | 151.6 (151.4–151.7) | 500 (500–516) | 1200 (1194.8–1211.6) | 12 | 152.4 | 141.1 | 5 | 5 | 1 |
| escalas (quente) | 151.6 (151.4–152.2) | 502 (468–528) | 1196.6 (1190.5–1213.1) | 12 | 152.4 | 141.1 | 5 | 5 | 1 |
| escalas-lider (fria) | 151.6 (151.4–153.5) | 508 (496–516) | 1181.2 (1173.3–1197.2) | 11 | 150.9 | 139.4 | 8 | 6 | 2 |
| escalas-lider (quente) | 151.7 (151.4–153.5) | 508 (492–532) | 1183.4 (1176.9–1194.3) | 11 | 150.9 | 139.4 | 8 | 6 | 2 |
| disponibilidade (fria) | 151.7 (151.4–153.5) | 508 (500–524) | 1180.3 (1174.6–1200) | 11 | 150.1 | 139.4 | 5 | 5 | 1 |
| disponibilidade (quente) | 151.5 (151.4–157.2) | 500 (492–520) | 1181.9 (1170–1198.6) | 11 | 150.1 | 139.4 | 5 | 5 | 1 |
| louvor (fria) | 151.5 (151.3–151.7) | 600 (588–612) | 1170.8 (1168.6–1193.8) | 11 | 150.8 | 139.4 | 9 | 9 | 1 |
| louvor (quente) | 151.4 (151.4–154.1) | 520 (508–540) | 1180 (1172.1–1196.1) | 11 | 150.8 | 139.4 | 9 | 9 | 1 |
| informativos (fria) | 151.6 (151.5–152.3) | 500 (492–508) | 1227 (1218.9–1234.7) | 18 | 155.9 | 140.2 | 7 | 6 | 1 |
| informativos (quente) | 151.6 (151.3–158.1) | 508 (492–524) | 1234.7 (1221–1269.3) | 18 | 155.9 | 140.2 | 7 | 6 | 1 |
| publica (fria) | 151.6 (151.1–153.4) | 508 (488–508) | 1240.4 (1232.7–1248.1) | 19 | 154.7 | 141.3 | 1 | 1 | 0 |
| publica (quente) | 151.4 (151.3–151.7) | 506 (488–524) | 1236.9 (1234.4–1242.6) | 19 | 154.7 | 141.3 | 1 | 1 | 0 |
| entrada (fria) | 151.5 (151.4–152.2) | 496 (488–524) | 1196.2 (1188–1213.3) | 12 | 151.7 | 141 | 0 | 0 | 0 |
| entrada (quente) | 151.5 (151.2–152.1) | 498 (488–516) | 1199.6 (1193.3–1213.7) | 12 | 151.7 | 141 | 0 | 0 | 0 |

Sem login, lado a lado (local, produção, desenvolvimento online). Todas as visitas com o mesmo perfil; online a rede real
soma-se à emulada (limite 1).

<!-- online: gerado de docs/auditoria/medicoes/linha-de-base.json (perfil: Pixel 7, 1600/750 kbps, 150 ms, CPU 4×, 5 repetições) -->
| Tela (estado) | Onde | Visitas | TTFB ms | LCP ms | Carga ms | Requisições | KB |
| --- | --- | --- | --- | --- | --- | --- | --- |
| entrada (fria) | local | 5 | 151.5 (151.4–152.2) | 496 (488–524) | 1196.2 (1188–1213.3) | 12 | 151.7 |
| entrada (fria) | produção (main) | 4 | 297.4 (238.4–478.9) | 2350 (2248–2488) | 2859.8 (2731.6–2984.8) | 11 | 151.9 |
| entrada (quente) | local | 10 | 151.5 (151.2–152.1) | 498 (488–516) | 1199.6 (1193.3–1213.7) | 12 | 151.7 |
| entrada (quente) | produção (main) | 5 | 200.2 (170.1–273.7) | 572 (556–1696) | 1270.5 (1214.3–1965.3) | 11 | 151.9 |
| entrada (quente) | desenvolvimento online (develop) | 5 | 171.8 (170.1–265.7) | 848 (772–924) | 1489.2 (1406.5–1563.5) | 12 | 155.2 |
| publica (fria) | local | 5 | 151.6 (151.1–153.4) | 508 (488–508) | 1240.4 (1232.7–1248.1) | 19 | 154.7 |
| publica (fria) | desenvolvimento online (develop) | 4 | 246.1 (213–410.8) | 3162 (2876–3572) | 3642.3 (3432.2–4074.6) | 13 | 154.3 |
| publica (quente) | local | 10 | 151.4 (151.3–151.7) | 506 (488–524) | 1236.9 (1234.4–1242.6) | 19 | 154.7 |
| publica (quente) | desenvolvimento online (develop) | 5 | 171.6 (168.9–255.8) | 1136 (1096–1388) | 1765 (1730–1999.8) | 13 | 154.4 |

Leitura: no local todas as telas ficam em LCP ≈ 0,5 s e carga ≈ 1,2 s, **mesmo com 0 ou 9 chamadas**: o que domina é a
rede emulada e os ~140 KB de JavaScript, iguais em todas as telas. Online, `entrada` (sem chamada ao banco) fica perto do
local (+0,07 s de LCP em produção), e `publica` (1 chamada) acrescenta ~0,3 s sobre `entrada`.

### 3.2 Primeiro acesso depois de inatividade (online)

Primeira visita depois de **≥ 16 min sem acesso** (4 visitas por tela; a espera de 16 min vem antes de cada visita).
"Quente" são as visitas seguidas da seção 3.1. "Diferença" é fria − quente, em ms; **faixas se cruzam** = a diferença não
passa da regra do projeto (maior que as duas faixas) e **não conta**.

<!-- fria: gerado de docs/auditoria/medicoes/linha-de-base.json (perfil: Pixel 7, 1600/750 kbps, 150 ms, CPU 4×, 5 repetições) -->
| Tela | Onde | Visitas (quente / fria) | LCP quente | LCP fria | Diferença | Carga quente | Carga fria | Diferença |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| entrada | local | 10 / 5 | 498 (488–516) | 496 (488–524) | -2 (faixas se cruzam) | 1199.6 (1193.3–1213.7) | 1196.2 (1188–1213.3) | -3.4 (faixas se cruzam) |
| entrada | produção (main) | 5 / 4 | 572 (556–1696) | 2350 (2248–2488) | +1778 | 1270.5 (1214.3–1965.3) | 2859.8 (2731.6–2984.8) | +1589.3 |
| publica | local | 10 / 5 | 506 (488–524) | 508 (488–508) | +2 (faixas se cruzam) | 1236.9 (1234.4–1242.6) | 1240.4 (1232.7–1248.1) | +3.5 (faixas se cruzam) |
| publica | desenvolvimento online (develop) | 5 / 4 | 1136 (1096–1388) | 3162 (2876–3572) | +2026 | 1765 (1730–1999.8) | 3642.3 (3432.2–4074.6) | +1877.3 |

Leitura:

- **Local:** sem diferença (até 4 ms, faixas se cruzam): o servidor local está sempre "acordado".
- **Online:** depois de 16 min sem acesso, a primeira visita levou **+1,8 s de LCP e +1,6 s de carga** na `entrada` em
  produção (0 chamadas ao banco) e **+2,0 s e +1,9 s** na `publica` do desenvolvimento online. As faixas não se cruzam.
  É o **início a frio da função** (DES-09).
- O TTFB mostra pouco disso (produção: 297 ms na fria e 200 ms na quente, faixas que se cruzam), pelo limite 2: os
  cabeçalhos chegam antes do HTML.
- Nada indica banco pausado: a `publica` fria carregou com as mesmas 13 requisições e quase os mesmos KB da quente.
  A auditoria não tentou provocar pausa.
- **Descartado:** na rodada fria do desenvolvimento online, `entrada` foi visitada logo depois de `publica` (mesma função,
  já acordada), então **não era fria**; essas 7 medições foram removidas do JSON. O resultado limpo da `entrada` fria é o da produção.

### 3.3 Banco

Consultas de cada tela, no volume fictício. `Linhas lidas` e `Chamadas de função` vêm do plano; `Varreduras` =
tabelas lidas por varredura completa.

<!-- banco: gerado de docs/auditoria/medicoes/linha-de-base.json (perfil: Pixel 7, 1600/750 kbps, 150 ms, CPU 4×, 5 repetições) -->
| Tela/consulta | Tempo ms | Linhas lidas | Chamadas de função | Varreduras |
| --- | --- | --- | --- | --- |
| inicio.perfil-da-sessao | 0 (0–0.1) | 1 | 0 | 0 |
| inicio.pendencias-de-escala | 0.2 (0.2–2.5) | 0 | 16 | 0 |
| inicio.consultas-pendentes | 0.4 (0.3–2.3) | 0 | 30 | 1 |
| inicio-admin.perfil-da-sessao | 0 (0–0) | 1 | 0 | 0 |
| inicio-admin.pedidos-pendentes | 0.2 (0.1–1.6) | 0 | 3 | 2 |
| inicio-admin.contas-novas | 1.1 (0.9–1.8) | 219 | 218 | 1 |
| inicio-admin.pendencias-de-escala | 0.2 (0.2–2.1) | 0 | 6 | 0 |
| inicio-admin.consultas-pendentes | 0.3 (0.3–1.8) | 0 | 9 | 0 |
| escalas.perfil-da-sessao | 0 (0–0) | 1 | 0 | 0 |
| escalas.minhas-escalas | 0.4 (0.3–2.3) | 0 | 8 | 1 |
| escalas-lider.perfil-da-sessao | 0 (0–0.1) | 1 | 0 | 0 |
| escalas-lider.ministerio | 0 (0–0) | 1 | 0 | 0 |
| escalas-lider.escalas-do-ministerio | 0.4 (0.4–2.4) | 0 | 6 | 1 |
| escalas-lider.ministerios-que-lidero | 0.1 (0.1–1.1) | 0 | 1 | 0 |
| escalas-lider.minhas-participacoes | 0.1 (0–0.3) | 2 | 1 | 0 |
| disponibilidade.perfil-da-sessao | 0 (0–0) | 1 | 0 | 0 |
| disponibilidade.minhas-consultas | 1.4 (1.3–3.8) | 0 | 153 | 11 |
| louvor.perfil-da-sessao | 0 (0–0) | 1 | 0 | 0 |
| louvor.ministerio | 0 (0–0) | 1 | 0 | 0 |
| louvor.ministerio-tem-geracao | 0.2 (0.2–1.5) | 0 | 5 | 0 |
| louvor.dados-de-apoio | 2.4 (2.1–6.2) | 0 | 14 | 5 |
| louvor.dados-do-mes | 3.1 (2.6–7) | 0 | 21 | 111 |
| louvor.conjunto-de-regras | 0.4 (0.3–1.8) | 0 | 10 | 0 |
| informativos.perfil-da-sessao | 0 (0–0) | 1 | 0 | 0 |
| informativos.lista | 7.5 (7–9.5) | 111 | 551 | 1 |
| informativos.papel-da-pessoa | 0 (0–0.1) | 1 | 0 | 0 |
| informativos.ministerios-do-filtro | 0 (0–0.1) | 6 | 0 | 0 |
| publica.lista-publica | 0.6 (0.5–1.5) | 0 | 156 | 1 |

| Medição | Valor | Unidade |
| --- | --- | --- |
| banco.varreduras.tabelas | 10 | tabelas |
| banco.politicas.funcaoPorLinha | 10 | políticas |
| banco.chavesSemIndice | 29 | colunas |

### 3.4 Código, dependências e pacotes

<!-- codigo: gerado de docs/auditoria/medicoes/linha-de-base.json (perfil: Pixel 7, 1600/750 kbps, 150 ms, CPU 4×, 5 repetições) -->
| Área | Arquivos | Linhas | KB |
| --- | --- | --- | --- |
| auditoria | 47 | 7138 | 402.1 |
| informativos-publicos | 32 | 2553 | 139.1 |
| informativos | 57 | 6853 | 355.2 |
| louvor | 146 | 17978 | 1379 |
| escalas | 55 | 5947 | 341.3 |
| disponibilidade | 43 | 3597 | 214.3 |
| ministerios | 38 | 4029 | 205.9 |
| login-e-papeis | 86 | 4726 | 231.7 |
| componentes-compartilhados | 106 | 5900 | 282.6 |
| especificacoes | 80 | 13907 | 1250.9 |
| decisoes | 15 | 776 | 51.4 |
| ci-e-ferramentas | 10 | 731 | 26.1 |
| documentacao-geral | 5 | 544 | 31.2 |
| assistente-e-speckit | 27 | 4671 | 211.4 |
| outros | 5 | 91 | 2.5 |
| total | 705 | 72303 | 4722.3 |

| Medição | Valor |
| --- | --- |
| dependências de produção | 6 |
| dependências de desenvolvimento | 13 |
| maior arquivo (linhas) | 756 |
| pacote compartilhado do navegador (bytes comprimidos, estimado) | 164656 |

Peso do primeiro carregamento (`codigo.pacotes.primeiroCarregamento.*`): **164.656 bytes comprimidos são comuns a todas as
telas** (framework) e cada tela acrescenta só ~12 a 14 KB; as rotas de formulário acrescentam `zod` (35.259 bytes
comprimidos). Maiores arquivos: `src/lib/louvor/gerar.ts` (756 linhas), `tipos-regra.ts` (531), `dados.ts` (385).

### 3.5 Verificações automáticas (GitHub, fluxo CI)

<!-- ci: gerado de docs/auditoria/medicoes/linha-de-base.json (perfil: Pixel 7, 1600/750 kbps, 150 ms, CPU 4×, 5 repetições) -->
| Etapa | Últimas 5 verdes (s) | Últimas 20 verdes (s) |
| --- | --- | --- |
| npm-ci | 10 (6–12) | 10 (6–12) |
| lint | 12 (8–13) | 6.5 (3–13) |
| tipos | 10 (6–10) | 5.5 (3–10) |
| unitarios | 17 (10–18) | 1 (1–18) |
| supabase-start | 54 (38–58) | 55.5 (38–86) |
| pgtap | 10 (5–10) | 5 (3–19) |
| integracao | 14 (5–15) | 9.5 (5–15) |
| navegador | 20 (16–41) | 19.5 (13–183) |
| e2e | 672 (341–754) | 171.5 (76–754) |
| outras | 10 (8–43) | 11.5 (7–43) |

| Medição | Valor | Unidade |
| --- | --- | --- |
| ci.recente.total (últimas 5 verdes) | 850 (476–947) | s |
| ci.total (últimas 20 verdes) | 288 (195–947) | s |
| ci.recente.espera | 4 (3–6) | s |
| ci.grupo.e2e.participacao (últimas 20) | 59.2 (39–80.8) | % |
| ci.intermitencia.taxa | 12 | % |
| ci.intermitencia.doAmbiente | 3 | conteúdos |
| ci.intermitencia.doTeste | 0 | conteúdos |
| ci.falhasReais | 3 | conteúdos |
| ci.repetidas | 20 | execuções |
| ci.execucoes.janela | 45 | execuções |
| migracoes.aplicar.total | 15 (15–19) | s |
| ci.minutos.2026-11 | 158 | min |
| ci.minutos.2026-12 | 98 | min |

Contribuição de cada grupo, numa rodada local (`testes-locais.json`; só o tempo **relativo** vale): ponta a ponta
**243 testes em 62 arquivos**; `acessibilidade.spec.ts` sozinho é 55 s de 292 s (19%) sobre o build e 98 s de 599 s
sobre o servidor de desenvolvimento. Unitários: 754 testes, 20 s somados. **Nenhum teste duplicado exato** foi
encontrado entre grupos (banco, integração e ponta a ponta cobrem camadas diferentes da mesma regra, o que **não** é
duplicata): **nenhum teste será removido**.

### 3.6 Peso de contexto

<!-- contexto: gerado de docs/auditoria/medicoes/linha-de-base.json (perfil: Pixel 7, 1600/750 kbps, 150 ms, CPU 4×, 5 repetições) -->
| Tarefa típica | Arquivos (antes) | Linhas (antes) | Tokens~ (antes) | Linhas (depois) | Tokens~ (depois) |
| --- | --- | --- | --- | --- | --- |
| alterar-regra-de-escala | 82 | 10378 | 180973 | — | — |
| ajustar-pagina-publica-de-informativos | 69 | 8355 | 150652 | — | — |
| criar-migracao-do-banco | 187 | 20660 | 340869 | — | — |
| editar-regra-do-louvor | 175 | 22952 | 462262 | — | — |
| mudar-permissao-de-informativos | 88 | 10612 | 184365 | — | — |

"Antes" = modelo de leitura sem mapa. A coluna "depois" fica vazia até existir `docs/estrutura.md` (Fase C).

## 4. Achados

Legenda de causa: **código** = o repositório resolve; **plano gratuito** = depende de região, plano ou configuração fora do
repositório.

### Desempenho da aplicação

### DES-01 — Perfil e liderança são lidos em fila, mas são independentes

- **Área**: desempenho
- **Causa**: código (critério: seção 2.4, item 3; a fila existe também no servidor local)
- **Evidência**: `tela.*.quente.chamadas.sequenciais` (5 a 9); chamadas em ordem (`medir-telas.ts --chamadas`):
  login → login → `perfis` → `ministerios_que_lidero`, em todas as telas logadas. Código: `src/lib/auth/sessao.ts:13-34`
  (`obterSessao`: o comentário diz que a função do banco "já confere" a aprovação, então a liderança não precisa esperar o perfil)
- **Impacto estimado**: **−1 chamada em fila em todas as telas logadas** (≈ −0,25 a −0,29 s por tela, estimativa da seção 2.4)
- **Risco**: baixo. Mesmos dados e mesma decisão (a liderança só vale para conta aprovada, aplicada depois das duas
  respostas). Perto: `obterSessao` e os testes de acesso/papéis (ponta a ponta de login e permissões, pgTAP de liderança)
- **Proposta**: pedir perfil e liderança ao mesmo tempo e só descartar a liderança se a conta não estiver aprovada
- **Decisão proposta**: corrigir agora — ganho em toda tela logada, sem mudar regra
- **Decisão final**: corrigir agora (aprovada pelo mantenedor no chat) (2026-12-03)

### DES-02 — O login é verificado de novo na rotina de sessão, logo depois do `proxy` já ter verificado

- **Área**: desempenho
- **Causa**: código (mas o ganho depende de uma configuração do projeto Supabase)
- **Evidência**: as duas primeiras chamadas de toda tela logada são `GET /auth/v1/user` (`chamadas.repetidas ≥ 1`
  em todas as telas logadas). Código: `src/lib/supabase/proxy.ts:30` e `src/lib/auth/sessao.ts:17`
- **Impacto estimado**: **−1 chamada em fila em todas as telas logadas** (≈ −0,25 a −0,29 s), **somado** a DES-01
- **Risco**: médio. Toca a leitura da sessão. Perto: o `proxy` continua verificando o token no serviço de
  autenticação em **toda** requisição (inclusive revogação), então a segunda verificação é redundante; mas a alternativa
  (`getClaims()`, disponível no `@supabase/supabase-js` 2.119.2) só evita a ida à rede se o projeto usa **chaves de
  assinatura assimétricas**; com a chave antiga simétrica ela volta a chamar o serviço e **não ganha nada**
- **Proposta**: depois de confirmar o tipo de chave no painel do Supabase de cada ambiente, ler a identidade do token já
  verificado pelo `proxy`, mantendo o `proxy` como único ponto que consulta o serviço de autenticação
- **Decisão proposta**: adiar — depende de configuração fora do repositório. **Condição de revisão**: confirmar chaves assimétricas nos dois projetos
- **Decisão final**: adiar (como proposto) (2026-12-03)

### DES-03 — Telas com várias consultas próprias independentes as fazem em fila (Louvor e início)

- **Área**: desempenho
- **Causa**: código (a fila existe também no local)
- **Evidência**: `tela.louvor.quente.chamadas.sequenciais` = 9 de 9 chamadas, e `tela.inicio.quente.chamadas.sequenciais` = 6
  de 7. Em Louvor, `ministerios` → `ministerio_tem_geracao` → `listar_dados_apoio` → `ler_dados_louvor` →
  `ler_conjunto_regras` começam cada uma depois da anterior, todas só com o id da URL. Código:
  `src/app/(app)/ministerios/[id]/louvor/page.tsx:20-46`. No início, `listar_informativos` espera as duas contagens
- **Impacto estimado**: Louvor **9 → 5 em fila (−4, ≈ −1,0 a −1,2 s)**; início **6 → 5 (−1)**
- **Risco**: baixo. Só leituras; a ordem das decisões `notFound()` e do `try/catch` de `ErroDadosLouvor` é mantida
  (decide-se depois das respostas). Perto: o teste de caracterização das telas e os ponta a ponta do Louvor. Custo: em
  um id inválido, as outras consultas rodam à toa
- **Proposta**: pedir as consultas independentes juntas e decidir depois, mantendo o mesmo resultado na tela
- **Decisão proposta**: corrigir agora
- **Decisão final**: corrigir agora (aprovada pelo mantenedor no chat) (2026-12-03)

### DES-04 — Chamadas repetidas que rodam ao lado de outras (escalas do ministério e informativos)

- **Área**: desempenho
- **Causa**: código
- **Evidência**: `tela.escalas-lider.quente.chamadas.repetidas` = 2 (`ministerios_que_lidero` pedida duas vezes);
  informativos lê `perfis?select=papel` que a sessão já trouxe (`src/lib/informativos/consultas.ts:133`)
- **Impacto estimado**: **−1 chamada por tela, e 0 em fila** (as repetidas rodam em paralelo com a consulta da tela):
  ganho de tempo ≈ 0
- **Risco**: baixo, mas toca o filtro de informativos (regra de leitura por ministério)
- **Proposta**: reaproveitar o dado já lido
- **Decisão proposta**: não corrigir — sem ganho de tempo. **Condição de revisão**: se o plano passar a limitar chamadas por mês
- **Decisão final**: não corrigir (como proposto) (2026-12-03)

### DES-05 — Função em Washington, banco no Oregon, pessoas no Brasil

- **Área**: desempenho
- **Causa**: **plano gratuito / configuração fora do repositório** (critério: seção 2.4; o custo por chamada só aparece online)
- **Evidência**: cabeçalho `x-vercel-id: gru1::iad1::…` na produção e no desenvolvimento (borda `gru1`, função `iad1`);
  banco em `us-west-2` (informado pelo mantenedor); `entrada` (0 chamadas) leva ~0,22 s até o primeiro byte, provavelmente
  quase todo na ida e volta até a função (não decomposto); 1 chamada acrescenta ≈ 0,26 s (seção 2.4)
- **Impacto estimado**: **não medido**: cada chamada paga a distância entre a função e o banco. Se a função fosse para
  São Paulo e o banco continuasse no Oregon, a distância por chamada **tende a aumentar** (hipótese, a medir): com 5 a
  9 chamadas em fila isso **piora** as telas logadas, enquanto só melhora as páginas sem banco
- **Risco**: alto se aplicado sem medir (piora as telas mais usadas)
- **Proposta**: nada no código; a decisão e as opções estão na seção 8
- **Decisão proposta**: não corrigir no código (vai para a seção 8). **Condição de revisão**: antes de qualquer redeploy com outra região
- **Decisão final**: não corrigir (como proposto) (2026-12-03)

### DES-06 — O JavaScript compartilhado é 93% do primeiro carregamento de cada tela

- **Área**: desempenho
- **Causa**: código (piso do framework)
- **Evidência**: `codigo.pacotes.compartilhado` = 164.656 bytes comprimidos de ~177 mil por tela
  (`codigo.pacotes.primeiroCarregamento.*`); `next` é o pacote dominante; o código do projeto soma ~12 a 14 KB por rota
- **Impacto estimado**: nenhum a ganhar no código do projeto
- **Risco**: baixo (nada a mudar)
- **Proposta**: nenhuma
- **Decisão proposta**: não corrigir — é o custo do framework, sem alavanca no repositório
- **Decisão final**: não corrigir (como proposto) (2026-12-03)

### DES-07 — `zod` entra no navegador nas telas de formulário

- **Área**: desempenho
- **Causa**: código
- **Evidência**: no peso por pacote da rota mais pesada (`/ministerios/[id]/louvor/regras/editar/[codigo]`), `zod` =
  35.259 bytes comprimidos (111 KB brutos); as rotas de formulário somam ~46 KB a mais que as de leitura
- **Impacto estimado**: ≈ −35 KB comprimidos, **≈ −0,18 s** a 1,6 Mbps, **só nas telas de formulário de líderes e administração**
- **Risco**: médio: a validação de formulários é regra de negócio; trocar a biblioteca exigiria reescrever esquemas e testes
- **Proposta**: nenhuma agora
- **Decisão proposta**: não corrigir — "dependência pesada só é trocada quando o ganho medido justifica": 0,18 s em poucas telas de poucas pessoas não justifica. **Condição de revisão**: se a leitura dos formulários virar tela de uso diário
- **Decisão final**: não corrigir (como proposto) (2026-12-03)

### DES-08 — Telas de administração mostram tudo de uma vez

- **Área**: desempenho
- **Causa**: código
- **Evidência**: `/usuarios` mostra as contas em uma página só (1.534 linhas de texto, ~25 KB); `/ministerios/<id>/funcoes`
  tem ~83 KB de texto e links (reproduzível com `medir-telas.ts --texto`, que grava só localmente)
- **Impacto estimado**: não medido em tempo; páginas fora das sete telas pedidas
- **Risco**: alto: paginar ou esconder linhas **muda a tela** (fluxo de uso), proibido nesta funcionalidade
- **Proposta**: nenhuma
- **Decisão proposta**: não corrigir. **Condição de revisão**: quando o número de contas passar de ~1.000 ou alguma delas ficar lenta
- **Decisão final**: não corrigir (como proposto) (2026-12-03)

### DES-09 — A primeira visita depois de inatividade espera ≈ 2 s a mais

- **Área**: desempenho
- **Causa**: **plano gratuito** (critério: seção 2.4, item 2: no local não há diferença entre fria e quente; online as faixas
  se separam, com a mesma página e **0 chamadas ao banco** em `entrada`)
- **Evidência**: `producao.tela.entrada.fria.lcp` × `producao.tela.entrada.quente.lcp` (+1.778 ms) e `.carga` (+1.589 ms);
  `preview.tela.publica.fria.carga` × `.quente.carga` (+1.877 ms); local: `tela.*.fria` × `tela.*.quente` sem diferença
- **Impacto estimado**: **+1,6 a +1,9 s** (carga) na primeira visita depois de ≥ 16 min sem acesso
- **Risco**: baixo (nada a mudar no código)
- **Proposta**: nada no código; opções e decisão na seção 8.2
- **Decisão proposta**: não corrigir no código (vai para a seção 8). **Condição de revisão**: o mantenedor querer investigar o que a função carrega ao partir
- **Decisão final**: não corrigir (como proposto) (2026-12-03)

### Banco de dados

### BD-01 — Avaliação por linha de função nas políticas de acesso

- **Área**: banco
- **Causa**: código
- **Evidência**: `banco.politicas.funcaoPorLinha` = 10 de 12 políticas chamam função por linha. Maiores casos:
  `banco.informativos.lista.chamadasDeFuncao` = **551 chamadas para 111 linhas lidas** (7,5 ms, a consulta mais lenta de
  todas as telas); `banco.inicio-admin.contas-novas` = 218 chamadas para 219 linhas (1,1 ms);
  `banco.disponibilidade.minhas-consultas` = 153 chamadas (1,4 ms); `banco.publica.lista-publica` = 156 (0,6 ms)
- **Impacto estimado**: **0 a −7 ms** no volume fictício; cresce com o número de linhas (linear)
- **Risco**: **alto**: são as regras de **quem lê e quem altera** (ADR 0013 e 0015). Reescrever política ou função exige
  nova migração em produção e a bateria completa de testes de acesso
- **Proposta**: nenhuma agora
- **Decisão proposta**: adiar — o ganho de tempo é desprezível e a regra de acesso não pode ser enfraquecida para ganhá-lo. **Condição de revisão**: `informativos.lista` passar de 50 ms ou a tabela passar de ~1.000 linhas
- **Decisão final**: adiar (como proposto) (2026-12-03)

### BD-02 — 29 chaves estrangeiras sem índice

- **Área**: banco
- **Causa**: código
- **Evidência**: `banco.chavesSemIndice` = 29 colunas; `banco.varreduras.tabelas` = 10 tabelas lidas por varredura completa.
  Pior consulta de tela afetada: `banco.louvor.dados-do-mes` = 3,1 ms (111 varreduras de tabelas pequenas)
- **Impacto estimado**: ≈ 0 ms hoje (tabelas de até 452 linhas); índice a mais **custa** em cada escrita
- **Risco**: médio: migração nova em produção (aprovação manual mantida); índice não muda regra
- **Proposta**: nenhuma agora
- **Decisão proposta**: adiar — sem ganho medido. **Condição de revisão**: `participacoes_ministerio` ou `escalas` passarem de ~10× o volume atual, ou uma consulta de tela passar de 50 ms
- **Decisão final**: adiar (como proposto) (2026-12-03)

### Código

### COD-01 — Código sem uso comprovado

- **Área**: código
- **Causa**: código
- **Evidência**: busca por cada nome em `src/`, `tests/`, `scripts/` e `docs/` **sem nenhuma referência** além da definição:
  `src/lib/supabase/client.ts` (10 linhas, nenhum `import`), `minhasAptidoes` (`src/lib/escalas/consultas.ts:50`) e
  `listarRegras` (`src/lib/louvor/dados.ts:79`). O `knip` também apontou 52 exportações e 49 tipos "sem uso", mas
  quase todos são usados no próprio arquivo ou em testes: **não entram**. As funções do banco `minhas_aptidoes` e
  `listar_regras` **continuam** (têm teste de banco)
- **Impacto estimado**: **−3 itens, ≈ −25 linhas** (e o tipo que só `minhasAptidoes` usa, se ficar sem uso)
- **Risco**: baixo: sem referência, a checagem de tipos e os testes provam
- **Proposta**: remover os três itens
- **Decisão proposta**: corrigir agora
- **Decisão final**: corrigir agora (aprovada pelo mantenedor no chat) (2026-12-03)

### COD-02 — O auxiliar `chamar` existe em 4 arquivos

- **Área**: código
- **Causa**: código
- **Evidência**: `src/lib/escalas/consultas.ts:20`, `disponibilidade/consultas.ts:19`, `informativos/consultas.ts:186` e
  `louvor/dados.ts:24`: mesma forma, mas cada um com **classe de erro e prefixo de log próprios**
- **Impacto estimado**: ≈ −30 linhas
- **Risco**: baixo
- **Proposta**: unificar passando erro e prefixo como parâmetros
- **Decisão proposta**: não corrigir — a unificação troca 4 trechos curtos por um auxiliar com parâmetros: não deixa o código mais simples, e esse é o critério. **Condição de revisão**: um quinto uso igual
- **Decisão final**: não corrigir (como proposto) (2026-12-03)

### COD-03 — Arquivos grandes

- **Área**: código
- **Causa**: código
- **Evidência**: `codigo.maiorArquivo.linhas` = 756 (`src/lib/louvor/gerar.ts`, ~13 funções e uma exportada), 531
  (`tipos-regra.ts`), 385 (`dados.ts`). Duplicação: 36 trechos, 486 de 34.358 linhas (1,4%), quase todos em preparação
  de testes ponta a ponta e de integração
- **Impacto estimado**: dividir **não reduz** o que se lê para uma alteração típica (o motor de geração é lido inteiro
  para ser alterado)
- **Risco**: médio: o motor tem testes de propriedade e de equivalência
- **Proposta**: nenhuma
- **Decisão proposta**: não corrigir — arquivos coesos; dividir só quando reduz a leitura. **Condição de revisão**: o arquivo passar de ~1.000 linhas ou ganhar uma segunda responsabilidade
- **Decisão final**: não corrigir (como proposto) (2026-12-03)

Sem achado em **dependências**: 6 de produção e 13 de desenvolvimento, **nenhuma sem uso** (`knip`) e só o `zod` é
"pesado" no navegador (DES-07).

### Verificações automáticas

### CI-01 — Ponta a ponta roda sobre o servidor de desenvolvimento

- **Área**: verificações
- **Causa**: código (configuração do repositório)
- **Evidência**: `ci.grupo.e2e.participacao` = 59% (39–81%); `playwright.config.ts:17` (`command: "npm run dev"`) e
  `.github/workflows/ci.yml:59`. Rodada local de cada: `e2e-next-dev` **598,5 s (1 falha)** × `e2e-next-start`
  **292,1 s (0 falha)**, 243 testes. A falha (axe, `document-title`) só ocorreu sobre o servidor de desenvolvimento
- **Impacto estimado**: **≈ −306 s no ponta a ponta (−51%)** e **≈ −250 s líquidos** depois de somar o build (~45 s sem cache:
  16 s de compilação e 24 s de tipos, medidos localmente), **≈ −29% do total de 850 s**; a confirmar na CI (1 rodada local
  de cada; a CI usa outro processador)
- **Risco**: médio: o ponta a ponta passa a testar o **build** (mais perto da produção); o build precisa das variáveis
  do Supabase local, que hoje são escritas **antes** do ponta a ponta; o nome do job (`verificar`) e a proteção da
  branch **não mudam**. Perto: todos os 62 arquivos ponta a ponta continuam rodando, inteiros
- **Proposta**: em CI, o servidor de testes passa a ser `npm run build && npm run start` (em vez de `npm run dev`), com o
  tempo limite do servidor aumentado para caber o build
- **Decisão proposta**: corrigir agora — maior ganho de todo o relatório
- **Decisão final**: corrigir agora (aprovada pelo mantenedor no chat) (2026-12-03)

### CI-02 — Cada alteração é verificada duas vezes (PR e `push`)

- **Área**: verificações
- **Causa**: código (configuração do repositório)
- **Evidência**: `ci.repetidas` = 20 de `ci.execucoes.janela` = 45 execuções repetem conteúdo; `ci.yml:6-9` (`pull_request` e `push`)
- **Impacto estimado**: **0 s de espera** (as duas rodam em paralelo com o trabalho); só **minutos** de executor, e
  **minutos são gratuitos** no repositório público (seção 8)
- **Risco**: médio: mexe na proteção da branch (a verificação depois do merge também protege `main` e `develop`)
- **Proposta**: nenhuma
- **Decisão proposta**: não corrigir — sem ganho de tempo e o limite de minutos não se aplica. **Condição de revisão**: o repositório deixar de ser público
- **Decisão final**: não corrigir (como proposto) (2026-12-03)

### CI-03 — Etapas de preparação: sem ganho seguro

- **Área**: verificações
- **Causa**: código/ambiente
- **Evidência**: `ci.recente.etapa.supabase-start` = 54 s (38–58) e `ci.recente.etapa.navegador` = 20 s (16–41); `npm ci`
  já usa cache (`ci.yml:20`). `supabase start` já deixa de subir 9 serviços (`ci.yml:42`)
- **Impacto estimado**: ≤ −15 s (cache do navegador), ≈ 2% de 850 s
- **Risco**: baixo (cache) / médio (imagens do Supabase, onde ocorreram as falhas de ambiente)
- **Proposta**: nenhuma
- **Decisão proposta**: não corrigir — ganho pequeno frente ao risco de reintroduzir as falhas de `supabase start`
- **Decisão final**: não corrigir (como proposto) (2026-12-03)

### CI-04 — Dividir o ponta a ponta em jobs paralelos

- **Área**: verificações
- **Causa**: código (configuração do repositório)
- **Evidência**: 1 worker porque os testes **compartilham o banco** (`playwright.config.ts:7-8`); `ci.recente.espera` = 4 s
- **Impacto estimado**: não medido; depois de CI-01 o ponta a ponta tem ~5 min
- **Risco**: alto: cada job precisaria do **próprio** Supabase local e os testes assumem banco único
- **Proposta**: nenhuma agora
- **Decisão proposta**: adiar. **Condição de revisão**: depois de CI-01, se o ponta a ponta continuar sendo mais da metade do tempo
- **Decisão final**: adiar (como proposto) (2026-12-03)

### CI-05 — Falhas intermitentes

- **Área**: verificações
- **Causa**: código/ambiente (ver critério abaixo)
- **Evidência**: `ci.intermitencia.taxa` = 12% (3 de 25 conteúdos); `ci.intermitencia.doAmbiente` = 3 (2× `supabase start`,
  1× outra etapa de preparação) e `ci.intermitencia.doTeste` = 0; `ci.falhasReais` = 3 (falharam e **nunca** passaram
  com o mesmo conteúdo: erro real de código, fora da taxa). Critério: o mesmo conteúdo falhou e passou
- **Impacto estimado**: 12% das verificações exigem nova execução manual (≈ +10 min cada)
- **Risco**: baixo
- **Proposta**: nenhuma no código (as causas são do registro de imagens e da rede, ver comentário em `ci.yml:38-40`)
- **Decisão proposta**: não corrigir. **Condição de revisão**: a taxa passar de 20% ou aparecer falha "do teste"
- **Decisão final**: não corrigir (como proposto) (2026-12-03)

### Contexto do projeto

### CTX-01 — Falta um mapa curto do projeto

- **Área**: contexto
- **Causa**: código (documentação)
- **Evidência**: `contexto.tarefa.*.antes.*`: **69 a 187 arquivos, 8.355 a 22.952 linhas, 150 a 462 mil tokens~** por
  tarefa típica; `AGENTS.md` tem 10 linhas (só o bloco do Next.js) e o `README` tem 7 linhas de "Estrutura"
- **Impacto estimado**: **meta** (a medir na Fase C com os mesmos ids): o guia (≤ 150 linhas, ~3 mil tokens~) mais os
  arquivos que ele indica, em vez da área inteira
- **Risco**: baixo (só documentação)
- **Proposta**: criar `docs/estrutura.md` (≤ 150 linhas: o que há em cada pasta, onde ficam as regras de cada área, que
  documentos ler por tipo de tarefa, e que `specs/NNN` são histórico), apontá-lo de `AGENTS.md` e `README`, e registrar
  a ADR 0016
- **Decisão proposta**: corrigir agora
- **Decisão final**: corrigir agora (aprovada pelo mantenedor no chat) (2026-12-03)

### CTX-02 — Texto repetido entre especificações

- **Área**: contexto
- **Causa**: código (documentação)
- **Evidência**: 90 arquivos `.md` em `specs/`, 16.132 linhas (1,25 MB). Só **50 linhas distintas** (≥ 60 caracteres)
  repetem-se em 3 ou mais funcionalidades (257 ocorrências = **1,6%**): são o modelo do Spec Kit (listas de
  verificação, "Portão…", legenda de tarefas)
- **Impacto estimado**: ≈ −257 linhas, 1,6% do volume
- **Risco**: baixo, mas apaga estrutura que o Spec Kit espera encontrar
- **Proposta**: não consolidar texto histórico; o ganho de leitura vem do guia (CTX-01), que diz para ler só a funcionalidade em curso
- **Decisão proposta**: não corrigir — 1,6% não justifica editar o histórico
- **Decisão final**: não corrigir (como proposto) (2026-12-03)

## 5. Tabela de decisões

**Portão (2026-12-03).** O mantenedor respondeu no chat: "implemente as melhorias que forem pertinentes e você sugere". Foram aprovadas as propostas **corrigir agora** (DES-01, DES-03, COD-01, CI-01, CTX-01); as demais ficam como propostas (adiar ou não corrigir), sem troca de decisão. DES-02 volta à pauta se o mantenedor confirmar chaves assimétricas no Supabase (seção 8.3).

| ID | Área | Resumo | Impacto | Risco | Proposta | Decisão final | Data |
|----|------|--------|---------|-------|----------|---------------|------|
| DES-01 | desempenho | perfil e liderança em paralelo | −1 em fila em toda tela logada (≈ −0,25 a −0,29 s) | baixo | corrigir agora | corrigir agora — verificado | 2026-12-03 |
| DES-02 | desempenho | login verificado duas vezes | −1 em fila em toda tela logada | médio | adiar (confirmar tipo de chave) | adiar | 2026-12-03 |
| DES-03 | desempenho | consultas independentes em fila (Louvor, início) | Louvor −4 (≈ −1,0 a −1,2 s); início −1 | baixo | corrigir agora | corrigir agora — verificado | 2026-12-03 |
| DES-04 | desempenho | chamadas repetidas ao lado de outras | −1 chamada, 0 em fila | baixo | não corrigir | não corrigir | 2026-12-03 |
| DES-05 | desempenho | região: função × banco × pessoas | não medido; pode piorar | alto | não corrigir no código (seção 8) | não corrigir | 2026-12-03 |
| DES-06 | desempenho | JS compartilhado = piso do framework | nenhum | baixo | não corrigir | não corrigir | 2026-12-03 |
| DES-07 | desempenho | `zod` nos formulários | −35 KB, ≈ −0,18 s em poucas telas | médio | não corrigir | não corrigir | 2026-12-03 |
| DES-08 | desempenho | telas de administração mostram tudo | não medido | alto | não corrigir | não corrigir | 2026-12-03 |
| DES-09 | desempenho | início a frio da função (plano gratuito) | +1,6 a +1,9 s na 1ª visita após ≥ 16 min | baixo | não corrigir no código (seção 8) | não corrigir | 2026-12-03 |
| BD-01 | banco | função por linha nas políticas | 0 a −7 ms | alto | adiar | adiar | 2026-12-03 |
| BD-02 | banco | 29 chaves sem índice | ≈ 0 ms | médio | adiar | adiar | 2026-12-03 |
| COD-01 | código | 3 itens sem uso | −3 itens, ≈ −25 linhas | baixo | corrigir agora | corrigir agora — verificado | 2026-12-03 |
| COD-02 | código | `chamar` em 4 arquivos | ≈ −30 linhas | baixo | não corrigir | não corrigir | 2026-12-03 |
| COD-03 | código | arquivos grandes | nenhum | médio | não corrigir | não corrigir | 2026-12-03 |
| CI-01 | verificações | ponta a ponta sobre o build | ≈ −250 s líquidos (−51% do ponta a ponta antes do build) | médio | corrigir agora | corrigir agora — verificado (local e CI do PR) | 2026-12-03 |
| CI-02 | verificações | execução dupla (PR e push) | 0 s; minutos gratuitos | médio | não corrigir | não corrigir | 2026-12-03 |
| CI-03 | verificações | preparação (Supabase, navegador) | ≤ −15 s | médio | não corrigir | não corrigir | 2026-12-03 |
| CI-04 | verificações | ponta a ponta em jobs paralelos | não medido | alto | adiar | adiar | 2026-12-03 |
| CI-05 | verificações | falhas intermitentes | 12% das execuções | baixo | não corrigir | não corrigir | 2026-12-03 |
| CTX-01 | contexto | guia `docs/estrutura.md` e ADR 0016 | meta: guia + arquivos indicados | baixo | corrigir agora | corrigir agora — verificado | 2026-12-03 |
| CTX-02 | contexto | texto repetido entre especificações | −257 linhas (1,6%) | baixo | não corrigir | não corrigir | 2026-12-03 |

Resumo das propostas: **corrigir agora: 5** (DES-01, DES-03, COD-01, CI-01, CTX-01); **adiar: 4** (DES-02, BD-01, BD-02,
CI-04); **não corrigir: 12**.

## 6. Passos executados

Cinco passos, **um commit cada**, na ordem do contrato (aceleradores do CI, telas, código, documentos). Cada passo que
tocou `src/` rodou, **inteiros**: lint, tipos, 763 testes unitários, pgTAP (96 arquivos, 2.041 testes), integração
(9 arquivos, 183 testes), ponta a ponta com `CI=true` sobre o build (242 passando, 1 ignorado) e a caracterização das
37 telas ("igual"). **Nenhum teste foi alterado, removido ou acrescentado**; nenhuma migração, nenhuma dependência.

| Passo | Achado | Commit | O que mudou | Verificação | Estado |
|---|---|---|---|---|---|
| 1 | CI-01 | `5a006b7` | `ci.yml` ganha o passo `npm run build`; `playwright.config.ts` usa `npm run start` quando `CI` existe (local continua `npm run dev`) | ponta a ponta local com `CI=true`: 242 passando, 0 falhas, **283 s** (antes, no servidor de desenvolvimento: 598,5 s) | verificado: local e **duas execuções seguidas no CI do PR (373 s e 527 s, verdes)**, ver 9.3 |
| 2 | DES-01 | `cc7d787` | `obterSessao` pede `perfis` e `ministerios_que_lidero` juntos; a liderança continua valendo só para conta aprovada | tudo acima, ponta a ponta em 277 s; `--chamadas` mostra as duas começando juntas (+19 ms) | verificado |
| 3 | DES-03 | `b126436` | Louvor: as cinco leituras só do id partem juntas (`Promise.allSettled`); início: contagens e lista de informativos partem juntas | tudo acima; ponta a ponta em 325 s (1 intermitência, abaixo) | verificado |
| 4 | COD-01 | `c0fa30b` | remove `supabase/client.ts`, `minhasAptidoes` e `listarRegras` (e seus dois tipos): −31 linhas | tudo acima, mais busca por texto (só a definição e menções históricas em `specs/*/tasks.md`) e `next build`; ponta a ponta em 279 s | verificado |
| 5 | CTX-01 | `11407a3`, `a858482` | guia `docs/estrutura.md` (75 linhas), ponteiros no `AGENTS.md` (fora do bloco do Next), `README.md` e `CONTRIBUTING.md`, ADR 0016; ajuste do guia depois do teste das cinco tarefas | teste cego: ver abaixo; peso de contexto: 9.4 | verificado |

**O que a verificação encontrou no caminho** (e o que mudou por causa disso):

1. **DES-03 teve uma regressão e o ponta a ponta a pegou.** A primeira versão pedia as leituras do Louvor com
   `Promise.all`. Num ministério **sem regras de geração** o banco recusa as leituras de dados (`geracao_sem_regras`),
   então a página devolvia **500 em vez de 404** (`louvor-acesso.spec.ts`, "ministério que não é de geração… não tem as
   telas"). A caracterização das 37 telas **não cobre essa URL**, por isso não viu. A versão commitada usa
   `Promise.allSettled` e só deixa o erro de uma leitura valer **depois** de decidir que a tela existe, a mesma ordem de
   antes. Todos os testes foram rodados de novo do zero. Lição para os próximos passos: a caracterização prova "as telas
   que existem não mudaram", e o ponta a ponta prova "o que não deve aparecer continua sem aparecer"; um não substitui o outro.
2. **Uma intermitência**: na segunda rodada do DES-03, `minhas-escalas.spec.ts` estourou os 30 s e passou na segunda
   tentativa (4,4 s). Repetido 10 vezes depois (20 execuções), passou **20 de 20**; as demais rodadas completas (4)
   não tiveram nenhuma. Tratada como falha do ambiente de medição, sem relação com as telas alteradas; fica registrada.
3. **A caracterização precisa ser regravada de novo a cada recarga do banco.** Cada verificação completa reinicia o
   banco e recarrega a massa, e a hora da carga e as datas relativas entram nas telas (por exemplo, "Pedido em
   03/12/2026, 23:56" virou "04/12/2026, 00:07"). Por isso, antes de cada passo, o texto das telas foi regravado do
   estado anterior (stash, build, gravação, build do passo, comparação) e só então comparado. Sem isso, 14 telas
   apareciam "diferentes" por causa da data, não do código.
4. **Teste cego do guia (T054).** Um assistente sem contexto, com **só** `docs/estrutura.md`, listou os arquivos certos nas
   cinco tarefas típicas e nenhum caminho citado no guia estava errado. Apontou cinco dúvidas (a regra de escala vale na tela
   e no banco; o caminho completo de `CabecalhoPublico.tsx`; os nomes completos de migração e de pgTAP dos exemplos; os
   arquivos de IA externa do Louvor; qual é a fonte de verdade das permissões de informativos), todas corrigidas no
   guia (`a858482`).

## 7. Testes removidos ou unificados

Nenhum, e **nenhum teste foi alterado ou acrescentado** nesta funcionalidade. Não foi encontrada duplicata exata entre
testes do mesmo grupo (seção 3.5).

## 8. Limites dos planos gratuitos

Esta funcionalidade **não aplica** nada abaixo; descreve o que existe a custo zero e o que o mantenedor precisaria decidir.

| Serviço | Limite relevante | O que se observou |
|---|---|---|
| GitHub Actions | em repositório **público**, executores padrão sem cobrança por minuto | Uso medido: 158 min (novembro) e 98 min (dezembro até hoje). **O limite mensal não se aplica** (ADR 0004). Se o repositório fosse privado, valeria a cota do plano gratuito (2.000 min por mês, a confirmar na página de cobrança): o uso medido seria ~8%. Dividir o ponta a ponta em jobs (CI-04) **soma minutos** e só faria sentido com o repositório público |
| Vercel (Hobby) | região da função, banda, execuções, desligamento sem acessos | Borda `gru1`, função `iad1`; início a frio de ≈ 2 s. Ver 8.1 e 8.2 |
| Supabase (gratuito) | pausa por inatividade (7 dias), 500 MB, região fixa na criação do projeto | Banco em `us-west-2`. A auditoria **não tentou** pausar nada; as visitas online foram só às páginas sem login |

### 8.1 Região da função × região do banco (DES-05)

- **Causa**: configuração fora do repositório. Cada chamada que a função faz ao banco paga a distância entre as duas
  regiões; uma página sem banco paga só a distância até a função.
- **Medido**: função em `iad1`, banco em `us-west-2`: **≈ 0,25 a 0,29 s por chamada** (seção 2.4, uma chamada observada).
- **Atualização (2026-12-04, depois do merge):** o mantenedor deixou a região em **`pdx1`** (não em São Paulo), e o deploy do merge a aplicou (`x-vercel-id` do
  `develop`: `gru1::pdx1`; a `main`, que não foi redeployada, segue em `iad1`). **Medido** (seção 9.2): ≈ **0,044 s por chamada ao banco**, contra ≈ 0,29 s em `iad1`. A hipótese
  abaixo (São Paulo pioraria) **não foi testada**, porque São Paulo não chegou a ser usado; a opção 3 (aproximar função e banco) é a que foi aplicada e funcionou.
- **Não medido (antes do merge)**: o efeito de trocar a região da função. O mantenedor informou que a mudança para São Paulo foi
  configurada, mas ainda **não foi aplicada** (precisa de novo deploy). **Hipótese a verificar, não afirmação:** com o
  banco no Oregon, a função em São Paulo teria mais distância por chamada (de São Paulo ao Oregon é mais longe que de
  Washington ao Oregon); com 5 a 9 chamadas em fila, as telas logadas ficariam **mais lentas**, e só as páginas sem
  banco melhorariam.
- **Opções a custo zero** (o mantenedor decide; nenhuma foi aplicada):
  1. **Manter** a função na região atual e reduzir a fila no código (DES-01 a DES-03).
  2. **Testar antes de decidir**: redeployar só o ambiente de desenvolvimento com a região nova e repetir
     `medir-telas.ts --producao <url desenvolvimento> --rotulo preview` (a `publica` tem 1 chamada, então mostra o custo por chamada). A
     região da Vercel vale para o projeto inteiro, então o teste deve ser feito **antes** do deploy de produção.
  3. **Aproximar função e banco** (região da função mais perto do Oregon): diminui o custo por chamada e é o oposto de São Paulo.
  4. **Mover o banco para São Paulo** (Supabase: a região é fixa na criação do projeto, então seria **um projeto novo**,
     com migração de dados e usuários; o plano gratuito limita projetos ativos, a confirmar no painel). Só compensa se
     função e banco ficarem **juntos**.
- **A decidir pelo mantenedor**: se vale medir antes (opção 2), e qual par de regiões usar.

### 8.2 Início a frio e pausa por inatividade

- **Causa**: plano gratuito / infraestrutura sem servidor. A função é desligada quando não há acessos e a primeira visita
  paga o religamento: **+1,6 a +1,9 s de carga** (seção 3.2), com o mesmo código e a mesma página sem banco (`entrada`).
- **Não medido**: o menor intervalo sem acesso que já causa isso (só testei 16 min) e quanto do religamento depende do
  tamanho do que a função carrega ao partir.
- **Opções a custo zero** (nenhuma foi aplicada):
  1. **Aceitar**: é característica do plano. Atinge a primeira pessoa depois de uma pausa; quem entra em seguida
     encontra a função quente.
  2. **Investigar o que a função carrega ao partir** (tamanho do pacote do servidor): pode reduzir o religamento, sem
     garantia. Seria uma funcionalidade própria, com medição antes e depois.
  3. **Um acesso agendado de tempos em tempos** (por exemplo, um fluxo agendado do GitHub Actions, gratuito em repositório
     público) para manter a função acordada: **não aplicado**. Gasta execuções do plano da Vercel e é preciso conferir se
     os termos do plano Hobby aceitam esse uso (a conferir).
  4. **Função sempre ligada** ("escala mínima"): existe em plano pago (a confirmar), fora do custo zero.
- **Pausa do Supabase por inatividade** (7 dias no plano gratuito): não ocorreu nem foi provocada. O risco existe só se
  o app ficar uma semana inteira sem nenhum acesso; um acesso semanal ao banco o evitaria (o mantenedor decide se vale automatizar).
- **A decidir pelo mantenedor**: aceitar o início a frio (opção 1) ou abrir uma investigação (opções 2 ou 3).

### 8.3 Configurações sugeridas para o plano gratuito

**Atualização (2026-12-04): o item 1 da Vercel (região `pdx1`) foi aplicado pelo mantenedor e confirmado por medição** (seções 8.1 e 9.2). O restante abaixo
**continua sem aplicar**: são sugestões, em ordem de prioridade, para o mantenedor decidir. O que não pude confirmar
sem acesso aos painéis está marcado "a confirmar". Com o custo por chamada em ≈ 0,044 s, a sugestão 1 do Supabase (chaves assimétricas, para o DES-02) perdeu
prioridade (vale ≈ 0,04 s).

**Vercel (Hobby)**

1. **Região da função: junto do banco, não em São Paulo.** O banco está em `us-west-2` (Oregon). A região da Vercel `pdx1`
   (Portland) fica na mesma região da AWS, então cada chamada ao banco ficaria mais curta que hoje (`iad1`, Washington:
   ≈ 0,25 a 0,29 s por chamada) e muito mais curta que a partir de São Paulo. A opção `sfo1` (São Francisco) é a segunda
   escolha. Onde mudar: *Settings → Functions → Function Region* ou `"regions": ["pdx1"]` em `vercel.json`. No Hobby só cabe
   **uma** região por projeto; se `pdx1` estiver disponível no Hobby é **a confirmar** (a lista de regiões do painel mostra).
   A mudança já feita no painel para São Paulo **só vale no próximo deploy**, ou seja, no merge deste PR: convém trocá-la
   **antes** do merge, senão a nova medição misturaria duas mudanças (as consultas em paralelo e a região).
2. **Antes de decidir, medir no ambiente de desenvolvimento** (opção 2 da seção 8.1): a `publica` tem uma chamada ao banco, então o
   custo por chamada aparece sozinho.
3. **Fluid compute ligado** (*Settings → Functions*). É o padrão em projetos criados depois de 23/04/2025; se o projeto é mais
   antigo, o botão pode estar desligado (**a confirmar**). Ele reaproveita a mesma função entre requisições e reduz o
   início a frio; sem custo extra no Hobby.
4. **Início a frio**: não há ajuste gratuito que o elimine (seção 8.2). Um acesso agendado para manter a função acordada
   **não está sugerido**: gasta execuções e é preciso conferir os termos do Hobby (uso pessoal e sem fins comerciais).
5. **Deploys de preview**: cada branch gera um; os de desenvolvimento servem para testar região e medições, e o único que
   conta como "produção" para a Vercel é o da `main`.

**Supabase (gratuito)**

1. **Chaves de assinatura do login (JWT Signing Keys) assimétricas.** Sem isso, a verificação rápida do token (`getClaims()`) volta a
   perguntar ao serviço de login, e a proposta DES-02 (−1 chamada em fila em toda tela logada) não rende nada. Conferir em
   *Project Settings → JWT Keys* nos **dois** projetos (desenvolvimento e produção): se aparece "Legacy JWT Secret" como chave
   em uso, a migração está disponível no painel (**a confirmar** os passos e se é reversível). Confirmando, DES-02 volta à pauta.
2. **Região**: é fixa na criação do projeto. Mover o banco (por exemplo, para São Paulo) é um projeto novo, com migração de
   dados e contas; só vale se a função da Vercel for para a mesma região. Hoje a combinação mais barata é aproximar a
   **função** (item 1 da Vercel), não mover o banco.
3. **Pausa por inatividade**: o plano gratuito pausa o projeto após 7 dias sem atividade, e o limite é de 2 projetos ativos
   (produção e desenvolvimento já ocupam os dois, **a confirmar no painel**). O projeto de **desenvolvimento** é o que mais corre
   esse risco (pode ficar semanas parado): antes de depender dele, conferir no painel se está ativo; nada foi automatizado.
4. **500 MB de banco por projeto**: o uso atual está longe disso (os informativos guardam imagem em tabela; acompanhar o
   crescimento, como já pede o ADR 0015 para a banda).
5. **Manter** o fluxo atual de migrações (`migracoes.yml`, aprovação manual em produção): é a proteção que a auditoria não tocou.

**GitHub**

1. **Exigir o resultado `verificar` antes do merge** em `develop` e `main` (*Settings → Rules → Rulesets* ou *Branches*).
   Hoje **não há nenhuma proteção** (a consulta à API devolveu "não encontrado" para as duas): o merge só espera o resultado
   por hábito. Em repositório público é gratuito. Com a proposta CI-01 aplicada, o resultado é mais rápido, então a espera custa menos.
2. Os minutos do Actions não são problema (seção 8): repositório público.

## 9. Comparação antes e depois

Gerada de `medicoes/linha-de-base.json` e `medicoes/final.json` pelo mesmo perfil (Pixel 7, 1600/750 kbps, 150 ms, CPU 4×, 5
repetições, massa de 219 contas, 8 ministérios, 115 escalas e 111 informativos; Node 24.15, Next 16.4.6). O comando é
`npx tsx scripts/auditoria/comparar.ts docs/auditoria/medicoes/linha-de-base.json docs/auditoria/medicoes/final.json`; abaixo estão **só as linhas
dele** que respondem às perguntas da especificação (a saída completa tem 531 linhas: 35 "melhorou", 51 "piorou", 345
"sem ganho medido" e 98 sem par, explicadas em 9.5). `final.json` tem as mesmas medições locais, mais banco, pacotes, código e
contexto; **não tem** as medições online nem as do CI (9.3 e 9.6).

### 9.1 Consultas ao banco por tela (contagens exatas, sem faixa)

`chamadas.sequenciais` é a fila: o que cada pessoa espera, uma chamada depois da outra. O total de chamadas **não muda**
(só passaram a andar juntas), e a repetição também não.

| Medição | Unidade | Antes | Depois | Variação | Veredito |
|---|---|---|---|---|---|
| tela.inicio.quente.chamadas.total | chamadas | 7 | 7 | 0% | sem ganho medido |
| tela.inicio.quente.chamadas.sequenciais | chamadas | 6 | 4 | -33.3% | melhorou |
| tela.inicio-admin.quente.chamadas.total | chamadas | 9 | 9 | 0% | sem ganho medido |
| tela.inicio-admin.quente.chamadas.sequenciais | chamadas | 8 | 4 | -50% | melhorou |
| tela.escalas.quente.chamadas.total | chamadas | 5 | 5 | 0% | sem ganho medido |
| tela.escalas.quente.chamadas.sequenciais | chamadas | 5 | 4 | -20% | melhorou |
| tela.escalas-lider.quente.chamadas.total | chamadas | 8 | 8 | 0% | sem ganho medido |
| tela.escalas-lider.quente.chamadas.sequenciais | chamadas | 6 | 5 | -16.7% | melhorou |
| tela.disponibilidade.quente.chamadas.total | chamadas | 5 | 5 | 0% | sem ganho medido |
| tela.disponibilidade.quente.chamadas.sequenciais | chamadas | 5 | 4 | -20% | melhorou |
| tela.louvor.quente.chamadas.total | chamadas | 9 | 9 | 0% | sem ganho medido |
| tela.louvor.quente.chamadas.sequenciais | chamadas | 9 | 4 | -55.6% | melhorou |
| tela.informativos.quente.chamadas.total | chamadas | 7 | 7 | 0% | sem ganho medido |
| tela.informativos.quente.chamadas.sequenciais | chamadas | 6 | 5 | -16.7% | melhorou |
| tela.publica.quente.chamadas.total | chamadas | 1 | 1 | 0% | sem ganho medido |
| tela.publica.quente.chamadas.sequenciais | chamadas | 1 | 1 | 0% | sem ganho medido |
| tela.entrada.quente.chamadas.total | chamadas | 0 | 0 | — | sem ganho medido |
| tela.entrada.quente.chamadas.sequenciais | chamadas | 0 | 0 | — | sem ganho medido |

Telas **logadas**: de 5–9 chamadas em fila para 4–5. `publica` e `entrada` não mudaram (não usam a sessão).

### 9.2 Tempo de carregamento por tela

**Local (medido): sem ganho.** O banco local responde em ~0 ms (seção 2.2, item 3), então tirar chamadas da fila não aparece em milissegundos.
Note que **`entrada` e `publica`, que não mudaram, também aparecem 3 a 4% mais lentas**: é a variação da máquina de
medição entre as duas rodadas, e dá a medida do ruído de hoje.

| Medição | Unidade | Antes | Depois | Variação | Veredito |
|---|---|---|---|---|---|
| tela.inicio.quente.lcp | ms | 508 (488–524) | 532 (516–796) | +4.7% | sem ganho medido |
| tela.inicio.quente.carga | ms | 1195.4 (1183.5–1201.7) | 1227.3 (1204.4–1486) | +2.7% | sem ganho medido |
| tela.inicio-admin.quente.lcp | ms | 506 (484–520) | 536 (496–608) | +5.9% | sem ganho medido |
| tela.inicio-admin.quente.carga | ms | 1197.1 (1177.6–1208) | 1215.7 (1196.6–1344.1) | +1.6% | sem ganho medido |
| tela.escalas.quente.lcp | ms | 502 (468–528) | 534 (508–560) | +6.4% | sem ganho medido |
| tela.escalas.quente.carga | ms | 1196.6 (1190.5–1213.1) | 1236.2 (1212.4–1305.6) | +3.3% | sem ganho medido |
| tela.escalas-lider.quente.lcp | ms | 508 (492–532) | 520 (504–548) | +2.4% | sem ganho medido |
| tela.escalas-lider.quente.carga | ms | 1183.4 (1176.9–1194.3) | 1205.7 (1186.3–1239.9) | +1.9% | sem ganho medido |
| tela.disponibilidade.quente.lcp | ms | 500 (492–520) | 530 (508–772) | +6% | sem ganho medido |
| tela.disponibilidade.quente.carga | ms | 1181.9 (1170–1198.6) | 1210.9 (1197.7–1349.5) | +2.4% | sem ganho medido |
| tela.louvor.quente.lcp | ms | 520 (508–540) | 544 (540–640) | +4.6% | sem ganho medido |
| tela.louvor.quente.carga | ms | 1180 (1172.1–1196.1) | 1205.7 (1192.1–1247.6) | +2.2% | sem ganho medido |
| tela.informativos.quente.lcp | ms | 508 (492–524) | 528 (508–568) | +3.9% | sem ganho medido |
| tela.informativos.quente.carga | ms | 1234.7 (1221–1269.3) | 1268.1 (1248.4–1316.7) | +2.7% | sem ganho medido |
| tela.publica.quente.lcp | ms | 506 (488–524) | 522 (508–560) | +3.2% | sem ganho medido |
| tela.publica.quente.carga | ms | 1236.9 (1234.4–1242.6) | 1274.5 (1247.8–1307.4) | +3% | sem ganho medido |
| tela.entrada.quente.lcp | ms | 498 (488–516) | 516 (508–536) | +3.6% | sem ganho medido |
| tela.entrada.quente.carga | ms | 1199.6 (1193.3–1213.7) | 1217.1 (1202.1–1240.8) | +1.5% | sem ganho medido |

**Online (estimativa, não medida):** `tempo online ≈ tempo local + chamadas em fila × 0,25 a 0,29 s` (seção 2.4, com os limites que lá
estão). Aplicado às contagens acima:

| Tela | Em fila antes → depois | Espera estimada do servidor antes | depois | Diferença estimada |
|---|---|---|---|---|
| início | 6 → 4 | 1,5 a 1,7 s | 1,0 a 1,2 s | −0,5 a −0,6 s |
| início (admin) | 8 → 4 | 2,0 a 2,3 s | 1,0 a 1,2 s | −1,0 a −1,2 s |
| escalas | 5 → 4 | 1,3 a 1,5 s | 1,0 a 1,2 s | −0,25 a −0,3 s |
| escalas do ministério | 6 → 5 | 1,5 a 1,7 s | 1,3 a 1,5 s | −0,25 a −0,3 s |
| disponibilidade | 5 → 4 | 1,3 a 1,5 s | 1,0 a 1,2 s | −0,25 a −0,3 s |
| Louvor | 9 → 4 | 2,3 a 2,6 s | 1,0 a 1,2 s | −1,25 a −1,45 s |
| informativos | 6 → 5 | 1,5 a 1,7 s | 1,3 a 1,5 s | −0,25 a −0,3 s |

**Essa estimativa vale para a região antiga (`iad1`).** O que foi medido depois do deploy está logo abaixo.

#### Online, medido depois do merge (2026-12-04)

O merge do PR #22 trouxe o deploy do `develop`, e a função passou a rodar em **`pdx1`** (conferido no cabeçalho `x-vercel-id`: `gru1::pdx1`; antes
`gru1::iad1`). A região é um ajuste do projeto na Vercel, **fora do repositório**: o que mudou entre a linha de base e agora foi
**o código e a região, juntos**. Mesmo perfil de medição, tela quente, 5 visitas, contas de teste do ambiente de desenvolvimento
(`medir-telas.ts --producao <url do develop> --logado`, só leitura; mediana e faixa, ms):

| Tela | LCP | Carga | Em fila antes → agora | Espera estimada antes (`iad1`) | Espera medida agora (LCP da tela − LCP da `entrada`) |
|---|---|---|---|---|---|
| início | 1080 (1036–1164) | 1738 (1679–1813) | 6 → 4 | 1,5 a 1,7 s | ≈ 0,15 s |
| início (admin) | 1116 (1092–1424) | 1741 (1719–2064) | 8 → 4 | 2,0 a 2,3 s | ≈ 0,19 s |
| escalas | 1084 (996–1164) | 1706 (1676–1813) | 5 → 4 | 1,3 a 1,5 s | ≈ 0,16 s |
| escalas do ministério | 1148 (1056–1168) | 1782 (1692–1792) | 6 → 5 | 1,5 a 1,7 s | ≈ 0,22 s |
| disponibilidade | 1116 (1012–1200) | 1752 (1653–1835) | 5 → 4 | 1,3 a 1,5 s | ≈ 0,19 s |
| Louvor | 1172 (1024–1488) | 1821 (1657–2123) | 9 → 4 | 2,3 a 2,6 s | ≈ 0,24 s |
| informativos | 1100 (1080–1168) | 1740 (1714–1820) | 6 → 5 | 1,5 a 1,7 s | ≈ 0,17 s |

`entrada` (sem login), medida na mesma rodada: LCP 928 (872–1016), carga 1545 (1495–1675). `publica`: LCP 980 (912–1036), carga 1623 (1574–1766).
Contra a linha de base (função em `iad1`), `publica` caiu 156 ms de LCP e 142 ms de carga e `entrada` subiu 80 e 56 ms; **nenhuma das diferenças supera a
largura das faixas** (regra da seção 2.1), então nenhuma conta como melhora nem como piora (as duas telas não foram alteradas pelo PR).

**O que isso mostra**

- **Custo por chamada ao banco: ≈ 0,044 s** (mediana das sete telas; de 0,034 a 0,061 s), dividindo a diferença para a `entrada` pelas
  chamadas em fila. É um **teto** (a página logada também tem mais conteúdo). Na linha de base, em `iad1`, uma chamada custava ≈ 0,29 s
  (`publica` 1136 ms contra `entrada` 848 ms). A distância função × banco era o maior custo e **não era do código**.
- **Ordem de grandeza da divisão do ganho** (estimativa, com esse custo por chamada): as chamadas que o PR tirou da fila valem hoje
  **≈ 0,04 s em escalas, escalas do ministério, disponibilidade e informativos, ≈ 0,09 s no início, ≈ 0,18 s no início de administrador e ≈ 0,22 s no Louvor**. O resto da queda da
  espera estimada (≈ 1,4 s no início, ≈ 2 s no Louvor) é a **região**. Com a função em `iad1` as mesmas chamadas valeriam de 0,25 a 1,45 s: o PR rende menos
  porque a região já resolveu a maior parte.
- **Não há "antes" online das telas logadas.** O "antes" da tabela é a estimativa da seção 2.4 (`iad1`); só a coluna "agora" foi medida. Um antes real exigiria redeployar o
  commit anterior ao PR com a região atual; com ≈ 0,04 a 0,22 s de diferença e faixas de 100 a 400 ms em 5 visitas, a medição provavelmente não resolveria a diferença. **Não foi feito.**
- **Consequência para as propostas adiadas:** com ≈ 0,044 s por chamada, tirar mais uma chamada em fila vale ≈ 0,04 s. **DES-02 deixa de compensar** o trabalho de trocar as
  chaves de assinatura do login, e reduzir chamadas em fila deixa de ser a prioridade.
- **Início a frio** (DES-09) **não foi remedido** nas telas logadas; só a visita quente.

### 9.3 Verificações automáticas

- **Medido localmente** (o que o CI-01 muda; CI de verdade pode diferir, a CI usa outro processador): ponta a ponta de 243 testes em **598,5 s** (servidor de
  desenvolvimento, linha de base, com 1 falha de acessibilidade só ali) para **269 a 325 s** sobre o build (5 rodadas
  completas com `CI=true`: 283, 277, 269 [havia 1 falha, o 500 do Louvor, já corrigida], 325 [1 intermitência] e 279 s),
  fora ~45 s do build que o CI passa a fazer.
- **No CI do PR #22 (medido):** duas execuções seguidas da mesma alteração, **ambas verdes**, contra a linha de base
  (as 5 últimas execuções verdes antes da mudança, mediana e faixa; segundos):

  | Execução | Total | npm ci | lint | tipos | unitários | Supabase start | pgTAP | integração | build | navegador | **ponta a ponta** |
  |---|---|---|---|---|---|---|---|---|---|---|---|
  | linha de base (5 últimas verdes) | 850 (476–947) | 10 | 12 | 10 | 17 | 54 | 10 | 14 | — | 20 | **672 (341–754)** |
  | PR, execução 1 | **373** | 7 | 7 | 6 | 10 | 55 | 7 | 11 | 12 | 22 | **218** |
  | PR, execução 2 (nova tentativa) | **527** | 8 | 10 | 8 | 13 | 66 | 8 | 14 | 16 | 122 | **243** |

  A etapa que o CI-01 muda caiu de 672 s para **218 e 243 s (−64% e −68%)**, **abaixo do menor valor da linha de base (341 s)**, já somado o
  build de 12 a 16 s; o total caiu **56% e 38%** em relação à mediana de 850 s (meta CS-004: 30%). A execução 2 ficou mais
  lenta no que **não** é do código: a instalação do navegador levou 122 s contra 22 s (a variação do ambiente do GitHub, que
  a linha de base também mostra: 16–41 s), e mesmo assim o total ficou abaixo da mediana antiga. pgTAP (7–8 s) e integração
  (11–14 s) rodaram **inteiros** nas duas. Duas execuções são pouco para uma faixa: as 10 seguintes depois do merge fecham a conta.
- **Depois do merge:** as 10 execuções seguintes (`historico-ci.ts`) fecham a comparação de `ci.total` e `ci.etapa.*`. **A primeira** (a do próprio `push`
  do merge no `develop`, execução 47266804289) ficou **verde**: total **516 s**, `npm ci` 10, lint 14, tipos 11, unitários 17, Supabase start 46, pgTAP 10, integração 17,
  build 24, navegador 34 e **ponta a ponta 323 s** (contra 672 s, mediana da linha de base; mas acima dos 218 e 243 s do PR). Uma execução ainda não faz faixa: **faltam 9**.

### 9.4 Código, dependências e peso de contexto

| Medição | Unidade | Antes | Depois | Variação | Veredito |
|---|---|---|---|---|---|
| codigo.auditoria.arquivos | arquivos | 47 | 48 | +2.1% | piorou |
| codigo.auditoria.linhas | linhas | 7138 | 7992 | +12% | piorou |
| codigo.auditoria.bytes | bytes | 411789 | 480836 | +16.8% | piorou |
| codigo.louvor.arquivos | arquivos | 146 | 146 | 0% | sem ganho medido |
| codigo.louvor.linhas | linhas | 17978 | 17985 | 0% | piorou |
| codigo.louvor.bytes | bytes | 1412056 | 1412735 | 0% | piorou |
| codigo.escalas.arquivos | arquivos | 55 | 55 | 0% | sem ganho medido |
| codigo.escalas.linhas | linhas | 5947 | 5941 | -0.1% | melhorou |
| codigo.escalas.bytes | bytes | 349469 | 349133 | -0.1% | melhorou |
| codigo.login-e-papeis.arquivos | arquivos | 86 | 85 | -1.2% | melhorou |
| codigo.login-e-papeis.linhas | linhas | 4726 | 4725 | 0% | melhorou |
| codigo.login-e-papeis.bytes | bytes | 237225 | 237680 | +0.2% | piorou |
| codigo.decisoes.arquivos | arquivos | 15 | 16 | +6.7% | piorou |
| codigo.decisoes.linhas | linhas | 776 | 827 | +6.6% | piorou |
| codigo.decisoes.bytes | bytes | 52633 | 56741 | +7.8% | piorou |
| codigo.documentacao-geral.arquivos | arquivos | 5 | 6 | +20% | piorou |
| codigo.documentacao-geral.linhas | linhas | 544 | 630 | +15.8% | piorou |
| codigo.documentacao-geral.bytes | bytes | 31905 | 40294 | +26.3% | piorou |
| codigo.total.arquivos | arquivos | 705 | 706 | +0.1% | piorou |
| codigo.total.linhas | linhas | 72303 | 72448 | +0.2% | piorou |
| codigo.total.bytes | bytes | 4835648 | 4849697 | +0.3% | piorou |
| codigo.dependencias.producao | pacotes | 6 | 6 | 0% | sem ganho medido |
| codigo.dependencias.desenvolvimento | pacotes | 13 | 13 | 0% | sem ganho medido |

- **Código** (sem a auditoria): `src/` teve **+77 e −77 linhas, saldo zero**: −31 do COD-01 (3 itens sem uso) e +31 de
  comentários e organização nos passos de desempenho (as leituras em paralelo explicam o que é independente e por que).
  O **total do repositório sobe 145 linhas**, todas de documentação nova: guia (75), ADR (51) e ponteiros. Esse "piorou" é o
  preço do guia; o código do aplicativo **não cresceu**.
- **Dependências**: 6 de produção e 13 de desenvolvimento, **iguais** (`package.json` e `package-lock.json` intactos).
- **Peso de contexto** (modelo da seção 2.1, "sem mapa" × "só com o guia"):

  | Tarefa típica | Arquivos (antes) | Linhas (antes) | Tokens~ (antes) | Linhas (depois) | Tokens~ (depois) |
  | --- | --- | --- | --- | --- | --- |
  | alterar-regra-de-escala | 82 | 10378 | 181032 | 1345 | 19455 |
  | ajustar-pagina-publica-de-informativos | 69 | 8361 | 150795 | 899 | 15893 |
  | criar-migracao-do-banco | 188 | 20723 | 342107 | 417 | 6467 |
  | editar-regra-do-louvor | 175 | 22965 | 462571 | 1506 | 28497 |
  | mudar-permissao-de-informativos | 88 | 10618 | 184562 | 1010 | 20094 |

  O "antes" é o de cada tarefa **sem o guia**; o "depois" é o que o guia manda ler. A queda é de **89 a 98%** por tarefa
  (meta: 30%), e o teste cego chegou aos arquivos certos nas cinco (seção 6, item 4). Os arquivos que o guia cita só "se
  for o caso" (por exemplo `prompt-ia.ts`) não entram na conta.

### 9.5 O que a comparação não mede e por que alguns "piorou" não são piora

- **`bytes` +7** por tela e `banco...chamadasDeFuncao` 16 → 14: são **conteúdo**, não código. A massa foi recarregada em outro dia
  (datas e contagens de pendência mudam) e os números de pedidos e escalas pendentes dependem da data.
- **133 linhas sem par** (eram 98 antes do merge): 63 só na linha de base (as medições **online fria** e as de **produção**, e as do **CI**, que dependem de
  eventos fora do computador: acesso depois de inatividade, liberação da `main` e execuções novas) e 70 só no final: 21 do contexto (que só existem
  com o guia) e **49 das telas logadas medidas online depois do merge**, que não têm "antes" porque a linha de base não pôde medi-las (9.2). As 14 medições
  quentes de `entrada` e `publica` online **passaram a ter par** e deram "sem ganho medido".
- **Medições de banco** (`banco.*`): repetidas sem alteração de banco; mesmas conclusões da seção 3.3.

### 9.6 O que ficou pendente, e por quê

| Medição | Por que está pendente | Como fechar |
|---|---|---|
| ~~Tempo online das telas **sem login** (`entrada`, `publica`), depois do merge~~ | **Feito em 2026-12-04, só no `develop`, tela quente** (9.2): sem diferença medida. Falta a **produção** (a `main` não tem o PR nem a página pública) e a visita **fria** | `medir-telas.ts --producao <url> --rotulo preview|producao` nas mesmas condições, depois de promover `develop` para `main` |
| ~~Tempo online das telas **logadas**~~ | **Feito em 2026-12-04, só no `develop`, tela quente, só o código novo** (9.2), com 3 contas de teste criadas pelo mantenedor no projeto de desenvolvimento e senha passada pelo ambiente (`--logado`). **Não há "antes" online** e não será feito (9.2). Faltam a **produção** e a visita **fria** | contas de teste em produção (decisão do mantenedor, depois da promoção) |
| CI: as 10 execuções **depois do merge** (`ci.total`, `ci.etapa.*`, intermitência) | **1 de 10**: a do `push` do merge, verde, 516 s (9.3). Faltam 9, que só existem em alterações futuras | `historico-ci.ts --saida` nas execuções posteriores (CS-007) |
| README em clone limpo (CS-012), só a etapa `supabase start` | já havia um Supabase local rodando nas mesmas portas (9.7) | repetir em uma máquina sem o Supabase local ligado |

### 9.7 Reversibilidade e clone limpo

- **Reversibilidade (CS-008).** Em `git worktree` descartável (já apagado), `git revert --no-commit` de **três passos, cada um sozinho**:
  `5a006b7` (CI-01: toca só `ci.yml` e `playwright.config.ts`), `cc7d787` (DES-01: só `sessao.ts`) e `b126436` (DES-03: só os três
  arquivos do Louvor e do início). Em cada um: lint, tipos e **763 unitários verdes**; nenhum outro arquivo foi tocado.
- **Clone limpo (CS-012), parcial.** Um `git clone` da branch em outra pasta, só com o que o Git versiona: `npm ci` (7,7 s),
  `.env.local` copiado de `.env.example`, `npm run build` e `next start` responderam `200` em `/entrar`. **Não foi repetido** o
  `npx supabase start` do README, porque já havia um Supabase local rodando nas mesmas portas; essa parte continua só como
  está escrita.

### 9.8 Por área: o que melhorou, o que não melhorou e por quê

| Área | Melhorou | Não melhorou | Por quê |
|---|---|---|---|
| **Desempenho da aplicação** | Fila de chamadas ao banco nas telas logadas: de 5–9 para 4–5 (DES-01 e DES-03); as contagens são exatas | O **tempo medido** não mudou (local: sem ganho, banco local ≈ 0 ms; online: não medido, só estimativa de −0,25 a −1,45 s). Ficam como estão: região função × banco (DES-05), início a frio (DES-09), JavaScript compartilhado (DES-06), `zod` (DES-07), telas de administração (DES-08) | A espera restante é do **plano e da região** (≈ 0,25 a 0,29 s por chamada; +1,6 a +1,9 s no início a frio), e o JavaScript é o piso do framework (≈ 140 KB por tela). Nada disso se corrige no código; as opções de custo zero estão na seção 8 |
| **Banco de dados** | Nada (nenhuma alteração de banco) | Índices das 29 chaves sem índice (BD-02) e função por linha nas políticas (BD-01) | Com o volume fictício a consulta mais lenta leva 7,5 ms, e o ganho possível é ≈ 0; mexer em política de acesso tem risco alto. Voltam à pauta quando o volume crescer (condição de revisão nas fichas) |
| **Código** | 3 itens sem uso (COD-01, −31 linhas); `src/` com saldo zero (as leituras em paralelo ganharam comentários) | Arquivos grandes (COD-03), o auxiliar `chamar` em 4 arquivos (COD-02) e `zod` (DES-07). O total do repositório **subiu 145 linhas** | Os arquivos grandes são coesos; unificar `chamar` rende ≈ −30 linhas e criaria uma abstração nova; e as 145 linhas são o guia, a ADR e os ponteiros (documentação que o próprio plano pediu) |
| **Verificações automáticas** | Ponta a ponta sobre o build: de 672 s para **218–243 s no CI** do PR (e 598,5 s → 269–325 s no computador), total de 850 s para 373–527 s (CI-01) | As 10 execuções depois do merge (pendente, 9.3); preparação (CI-03, ≤ −15 s), execução dupla em PR e push (CI-02), jobs paralelos (CI-04) e as falhas intermitentes (CI-05, 12%, do ambiente) | Os demais ganhos são pequenos ou arriscam a proteção; o repositório é público, então os **minutos do plano não são um limite** (seção 8). A intermitência observada é de `supabase start`, não de teste |
| **Peso de contexto** | De 69–188 arquivos para 6–13 por tarefa típica (**−89% a −98%** de leitura), com teste cego aprovado | Texto repetido entre as especificações (CTX-02: 1,6% do volume); o guia precisa ser mantido por quem cria áreas novas | Consolidar histórico de especificação não paga o risco (o Spec Kit espera essa estrutura); o ganho vem de **dizer o que ler**, não de apagar o que existe. A manutenção do guia está no CONTRIBUTING |

