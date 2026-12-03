---

description: "Lista de tarefas da funcionalidade Página Pública de Informativos"
---

# Tarefas: Página Pública de Informativos

**Entrada**: documentos de design em `specs/008-pagina-publica-informativos/`

**Pré-requisitos**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/](contracts/), [quickstart.md](quickstart.md)

**Testes**: INCLUÍDOS e obrigatórios. Acesso de quem não tem login é área crítica da constituição (princípio IV). Os testes são escritos **antes** da implementação e cada um deve ser visto **falhando (vermelho)** antes de a regra ser implementada (verde). O centro do plano é a **matriz de acesso público** de [contracts/matriz-acesso-publico.md](contracts/matriz-acesso-publico.md) (14 recursos × 4 atores × 5 saídas) e a **fotografia dos privilégios do visitante**: nenhuma célula pode ser omitida.

**Organização**: tarefas agrupadas por história de usuário (ver [spec.md](spec.md)) para permitir implementar e testar cada uma de forma independente.

## Formato: `[ID] [P?] [História] Descrição`

- **[P]**: pode rodar em paralelo (arquivos diferentes, sem dependência de tarefa incompleta)
- **[USn]**: história de usuário a que a tarefa pertence (Preparação, Fundação e Acabamento não têm rótulo)
- Todo texto de código, comentários e commits em pt-BR (constituição VII); comentários explicam o porquê
- **Antes de escrever qualquer página, rota de arquivo ou metadado**, consultar o guia do Next.js 16 em `node_modules/next/dist/docs/` (regra do `AGENTS.md`): `params` e `searchParams` são `Promise`.
- **Só dados fictícios** em seeds, testes, commits e PR (repositório público, ADR 0004 e 0010).

## Convenções de caminho

Projeto único Next.js na raiz do repositório: `src/`, `supabase/`, `tests/`, `docs/` (estrutura em [plan.md](plan.md)).

**Migrações** (`<data e hora>_<nome>.sql`, nunca editar uma já aplicada). **Nenhuma tabela, coluna, tipo, visão ou política é criada**; nenhuma migração anterior é alterada:

| Arquivo | Conteúdo | Tarefa |
|---------|----------|--------|
| `20261203120001_informativos_publicos_leitura.sql` | função interna `informativo_esta_publico`, índice parcial, `listar_informativos_publicos`, `ler_informativo_publico`, permissões | T010 |
| `20261203120002_informativos_publicos_imagem.sql` | `ler_imagem_informativo_publica`, permissões | T030 |

**Testes pgTAP** continuam a numeração da 007 (`092` em diante). **Esta lista ajusta a divisão prevista no plano**: as transições T1 a T14 da matriz ficam num arquivo próprio, `096`, na História 4 (o plano as listava junto da `092`).

| Arquivo pgTAP | Conteúdo | História |
|---------------|----------|----------|
| `092_regra_publico_informativos` | matriz §3: 14 recursos × (lista, leitura) × 4 atores; controle positivo; função interna fechada (A9) | Fundação |
| `093_listar_ler_publicos` | colunas exatas, ordem, limite (A11), `trecho`, `fixado` não vaza, `id` nulo | Fundação |
| `094_imagem_publica_informativos` | imagem pública × não pública, sem imagem, tamanho inválido (A12), imagem some com o informativo | US2 |
| `095_anon_acesso_minimo` | **a fotografia de privilégios** do visitante (A1 a A13) | Fundação (fica vermelha até a T030) |
| `096_transicoes_publico_informativos` | matriz §5: T1 a T14 | US4 |

Todo teste que depende de data redefine `agora_sp()` dentro da própria transação (revertida no `rollback`; relógio fixo em `2026-12-10`). Todo teste de acesso usa a auxiliar `pg_temp.como(ator)` da massa da 007, que confere `current_user` e o `sub` do JWT; para o visitante, o papel é `anon`.

---

## Fase 1: Preparação

**Objetivo**: conferir o ponto de partida e eliminar os riscos do plano antes de construir em cima deles.

- [X] T001 Conferir que a branch `008-pagina-publica-informativos` parte de `origin/develop` com a 007 (`git log --oneline -3`) e que `npm run lint`, `npm run typecheck`, `npm test` e `npx supabase test db` passam **antes** de qualquer mudança (linha de base verde)
- [X] T002 [P] Ler no guia do Next.js 16 (`node_modules/next/dist/docs/01-app/`) as páginas de **Route Handlers** (`route.ts`, resposta binária e cabeçalhos), **`generateMetadata`** (`metadataBase`, `openGraph`, `twitter`, `robots`), **`notFound()` e `not-found.tsx`** (status 404 e streaming), **`error.tsx`**, `searchParams` como `Promise`, **`headers()`**, e o componente `Link` com `scroll={false}`; anotar em "Notas de implementação" ao final deste arquivo qualquer diferença em relação ao que a 007 já usa
- [X] T003 [P] **Spike descartável** (não commitar), no Supabase local: (a) uma função que devolve `bytea`, chamada pela API com `Accept: application/octet-stream`, entrega os **bytes direto** (e, se o `supabase-js` da versão em uso não aceita o cabeçalho, se `.rpc(...).setHeader(...)` ou uma chamada `fetch` direta resolve); anotar o método que funciona, ou que **só o formato hexadecimal** funciona (plano, risco 2); (b) dentro de um teste pgTAP, `set local role anon` funciona e `has_function_privilege('anon', 'nome(args)', 'execute')` e `has_table_privilege`/`has_column_privilege` respondem como esperado; (c) **levantar o inventário atual do visitante**: tabelas e colunas com `select`/`insert`/`update`/`delete` para `anon` e as funções executáveis por `anon` (consultar `information_schema.role_table_grants`, `role_column_grants` e `has_function_privilege` sobre `pg_proc` do esquema `public`); gravar a saída em "Notas de implementação" (é a base do teste 095, T008); (d) confirmar que a visão `informativos_leitura` e as tabelas `informativos` e `imagens_informativo` **não** têm nenhuma permissão para `anon` hoje
- [X] T004 [P] Ler, para repetir o estilo: `supabase/migrations/20261202120002_informativos_acesso.sql` (funções `security definer`, `revoke` e `grant`), `supabase/tests/fixtures/informativos_matriz.inc` e `supabase/tests/077_rls_informativos.test.sql` (auxiliares `como`, `mapa`, `esperado`, `tenta`), `tests/integration/informativos-acesso-api.test.ts` (sessões reais), `tests/e2e/ajuda/informativos.ts` (`criarInformativoDireto` já aceita `publico`) e `tests/e2e/informativos-desempenho.spec.ts`

---

## Fase 2: Fundação (pré-requisitos bloqueantes)

**Objetivo**: a regra única de "público" no banco, o acesso mínimo do visitante provado, e a base de código (cliente sem sessão, endereços, leitura, proxy e layout) que todas as histórias usam.

**⚠️ CRÍTICO**: nenhuma história começa antes desta fase.

### Testes da Fundação (escrever primeiro; devem FALHAR antes da migração)

- [X] T005 [P] Criar a massa de teste da matriz em `supabase/tests/fixtures/informativos_publicos.inc` (extensão `.inc`, para o `supabase test db` não a executar como teste; incluída por `\ir` depois de `informativos_matriz.inc`): **apaga os informativos da massa da 007 dentro da transação** (para a lista pública ter só os 14 abaixo) e cria os **14 recursos** P1 a P4, R1, R2, G1, A1, V1, X1, X2, XA, D1 e N1 conforme a [matriz §2](contracts/matriz-acesso-publico.md) (D1 criado e **excluído**; N1 é só um `uuid` fixo que nunca existiu; ministério X da massa da 007; JPEGs mínimos válidos nas imagens indicadas; P3 com validade `2026-12-11`, V1 com validade `2026-12-09`, "hoje" = `2026-12-10` por `agora_sp()` redefinida na transação; P2 fixado; P1 com `editado_em`; P4 passado por arquivado e republicado); IDs fixos por recurso (`pg_temp.pub(codigo)`), só dados fictícios; auxiliares `pg_temp.lista_publica(ator)` e `pg_temp.le_publico(ator, codigo)` que chamam as funções **com o papel e o JWT do ator** (visitante = `anon`)
- [X] T006 [P] Escrever `supabase/tests/092_regra_publico_informativos.test.sql` (pgTAP, **vermelho antes da T010**): para os **4 atores** (ANO, MEM, ADM, PEN) e para **cada um dos 14 recursos**, a lista conterá **exatamente** P1, P2, P3 e P4 (P2 primeiro, depois P1/P3/P4 por data de publicação, mais recente primeiro) e `ler_informativo_publico` devolve 1 linha para os quatro e **0 linhas** para os outros dez (inclusive D1 e N1); antes, **controle positivo** (P1 aparece na mesma consulta onde se afirma que G1, R1, A1, V1 e X1 não aparecem) e confirmação de que `como(ator)` está mesmo no papel esperado (`anon` ou `authenticated`); **o resultado é o mesmo para os 4 atores** (a tese da matriz); A9: nem `anon` nem `authenticated` conseguem executar `informativo_esta_publico`; a regra devolve `falso` com qualquer entrada nula
- [X] T007 [P] Escrever `supabase/tests/093_listar_ler_publicos.test.sql` (pgTAP, **vermelho antes da T010**): o retorno de `listar_informativos_publicos` tem **exatamente** as colunas `id, titulo, trecho, publicado_em, imagem_alt, imagem_versao` e o de `ler_informativo_publico` **exatamente** `id, titulo, texto, publicado_em, editado_em, imagem_alt, imagem_versao` (ler pelo catálogo: `pg_get_function_result`), portanto **sem** `ministerio_id`, `situacao`, `validade`, `fixado`, `publico`, `criado_por`; `p_limite` nulo → 10, 0 → 1, 10000 → no máximo 101 (A11, usar uma massa de mais de 101 públicos criada na transação); `trecho` com no máximo 400 caracteres; fixados no topo mesmo sem a coluna `fixado` na resposta; `ler_informativo_publico(null)` → 0 linhas; título e texto devolvidos **sem alteração**
- [X] T008 [P] Escrever `supabase/tests/095_anon_acesso_minimo.test.sql` (pgTAP; **a fotografia de privilégios**, [matriz §4 A1 a A13](contracts/matriz-acesso-publico.md)): pelo catálogo, o `anon` (a) **não** tem `select` em `informativos`, `informativos_leitura`, `imagens_informativo` nem em **nenhuma outra tabela ou visão** do esquema `public`, **exceto** as 4 colunas de `ministerios` (`id, nome, descricao, ativo`, da 002); (b) **não** tem `insert`, `update` nem `delete` em tabela alguma; (c) executa **somente** as funções do inventário da T003 (lista fixa escrita no teste, com o motivo de cada uma) **mais exatamente** `listar_informativos_publicos`, `ler_informativo_publico` e `ler_imagem_informativo_publica`; (d) `informativo_esta_publico` **não** é executável por `anon`, `authenticated` nem `public`; (e) `authenticated` executa as 3 funções públicas; (f) as permissões da 007 em `informativos`, `imagens_informativo` e `informativos_leitura` para `authenticated` **continuam idênticas** (colunas sem `publico` e `criado_por`). Fica vermelho em (c) e (e) até a T030 (função da imagem): comentar isso no próprio teste
- [X] T009 [P] Escrever `tests/unit/url-publica.test.ts` (Vitest, **vermelho antes da T012**): `ehUuid` aceita UUID e recusa lixo, vazio e tentativas (`../`, `%00`, `1 or 1=1`); `lerLimitePublico` devolve 10 para ausente, lixo, negativo e zero, mantém múltiplos de 10 de 10 a 100 e limita acima disso a 100 (valores quebrados como `15` sobem ao próximo múltiplo de 10); `caminhoInformativoPublico(id)` e `caminhoImagemPublica(id, tamanho, versao)` montam `/informativos-publicos/<id>` e `/informativos-publicos/<id>/imagem?t=...&v=...` (versão com caracteres especiais é codificada); `ehRotaPublicaDeInformativos` é verdadeira para `/informativos-publicos`, `/informativos-publicos/<id>` e `/informativos-publicos/<id>/imagem`, e **falsa** para `/informativos`, `/informativos/<id>`, `/informativos-publicosx` e `/x/informativos-publicos`; `baseDaRequisicao` usa `x-forwarded-proto` e `x-forwarded-host` (ou `host`) e cai em `http://localhost:3000` sem cabeçalhos

### Implementação da Fundação

- [X] T010 Criar `supabase/migrations/20261203120001_informativos_publicos_leitura.sql` conforme [contracts/banco-rpc.md](contracts/banco-rpc.md) e [data-model.md](data-model.md): função interna `informativo_esta_publico(p_ministerio, p_publico, p_situacao, p_validade)` (`security definer`, `search_path = public`, geral **e** público **e** `situacao_efetiva_informativo(...) = 'publicado'`, `coalesce(..., false)`); índice parcial `informativos_publicos_idx` em `(fixado desc, publicado_em desc, id)` onde `ministerio_id is null and publico and situacao = 'publicado'`; `listar_informativos_publicos(p_limite integer default 10)` (colunas, ordem e limite do contrato; `trecho = left(texto, 400)`) e `ler_informativo_publico(p_id uuid)`, ambas `security definer` com `search_path` fixo e **só leitura**; **permissões**: `revoke all on function ... from public, anon, authenticated` em **todas** as funções novas (a permissão padrão do Supabase é concedida automaticamente a `anon` e `authenticated`), depois `grant execute` das duas públicas a `anon` e `authenticated`, e **nenhum** `grant` para a interna; comentários em pt-BR explicando o porquê (T006 e T007 ficam verdes)
- [X] T011 [P] Criar `src/lib/supabase/anonimo.ts`: cliente do Supabase com a chave pública e **sem sessão** (`persistSession: false`, `autoRefreshToken: false`, `detectSessionInUrl: false`; nenhum cookie é lido ou gravado), criado a cada chamada; cabeçalho de comentário explicando por que as páginas públicas **não** usam `criarClienteServidor` (quem está logado deve ver a página como visitante, RF-009 e RF-023)
- [X] T012 [P] Criar `src/lib/informativos/url-publica.ts`: `CAMINHO_PUBLICO = "/informativos-publicos"`, `ehUuid`, `lerLimitePublico` (padrão 10, passos de 10, teto 100), `caminhoInformativoPublico`, `caminhoImagemPublica`, `ehRotaPublicaDeInformativos(pathname)` e `baseDaRequisicao(headers)` (T009 fica verde)
- [X] T013 Criar `src/lib/informativos/publicas.ts` (leituras do visitante pelo cliente sem sessão, **sem lógica de regra**; a regra é do banco): tipos `ItemPublico` e `InformativoPublico` (só os campos do contrato), `ErroConsultaPublica` (mensagem segura: "Não foi possível carregar os informativos agora."; o detalhe técnico vai só para o log do servidor), `listarPublicos(limite)` (pede `limite + 1` à função e devolve `{ itens, temMais }`) e `lerPublico(id)` embrulhada em `cache` do React (para a página e os metadados usarem uma só consulta); `id` que não é UUID devolve `null` **sem consultar o banco**
- [X] T014 Ajustar `src/proxy.ts`: no início de `proxy`, para `ehRotaPublicaDeInformativos(pathname)` devolver `NextResponse.next()` **sem** chamar `renovarSessao` e sem exigir login (decisão 9 da pesquisa: evita uma ida ao serviço de login por requisição e impede `Set-Cookie`, que impediria o cache da imagem); acrescentar o caminho também a `ROTAS_PUBLICAS`; comentário explicando o porquê; nenhuma outra rota muda
- [X] T015 [P] Criar `src/components/CabecalhoPublico.tsx` (nome "Igreja Metodista no Butantã" e botão **"Entrar"** para `/entrar`, alvo ≥ 48 px, foco visível; o "Ir para o app" entra na T054), `src/app/informativos-publicos/layout.tsx` (cabeçalho, `<main>` com largura de leitura para celular, `RodapeLegal` ao final) e `src/app/informativos-publicos/error.tsx` (componente de cliente: "Não foi possível carregar os informativos agora." com botão **"Tentar de novo"** que chama `reset`)
- [X] T016 Rodar `npx supabase db reset`, `npx supabase test db` (092 e 093 verdes; 095 vermelho **só** em (c) e (e), por falta da função da imagem), `npm test` (T009) e `npm run lint && npm run typecheck`

**Ponto de verificação**: o banco entrega ao visitante só o que a página mostra, a regra de "público" está provada nos 14 recursos, e a base de código está pronta. As histórias podem começar.

---

## Fase 3: História 1 - Visitante lê a lista de informativos públicos (Prioridade: P1) 🎯 MVP

**Objetivo**: a página `/informativos-publicos` com os informativos públicos (fixados no topo, mais recentes primeiro), 10 por vez com "Carregar mais", item com título, data, trecho e miniatura, e nada de autor ou ministério.

**Teste Independente**: com informativos públicos criados direto no banco (sem usar nenhuma tela), abrir a página em um navegador **sem sessão** e conferir a lista.

### Testes da História 1 (escrever primeiro; devem FALHAR antes da implementação)

- [X] T017 [P] [US1] Ajustar `tests/e2e/ajuda/informativos.ts` se preciso: conferir que `criarInformativoDireto` aceita `publico`, `fixado`, `situacao`, `validade`, `publicadoEm` e `comImagem` (já aceita `publico`); acrescentar o que faltar **sem mudar** os usos atuais; criar `criarInformativosPublicosEmLote(n)` (usado pelo desempenho e pela paginação)
- [X] T018 [P] [US1] Escrever `tests/e2e/informativos-publicos-lista.spec.ts` (Playwright, celular, **contexto limpo e sem sessão**, com axe): lista só os públicos, fixado no topo e depois do mais recente ao mais antigo; cada item mostra título, "Publicado em …", trecho e miniatura (se houver); **nada** de autor, ministério, "Novo", "Fixado" ou "Público"; 25 públicos → 10 itens, "Carregar mais" traz 10 (`?limite=20`) **sem repetir nem pular** e sem rolar para o topo, e na última página o link some; mudança entre dois cliques (um informativo é despublicado) não gera erro nem repetição; lista vazia mostra "Não há informativos no momento." sem botão de carregar; nome da igreja e botão "Entrar" no topo; um único `h1` "Informativos"; sem rolagem horizontal a 360 px; axe sem violações
- [X] T019 [P] [US1] Escrever `tests/e2e/informativos-publicos-desempenho.spec.ts` (CS-002, no estilo de `informativos-desempenho.spec.ts`): 200 públicos (metade com imagem); a primeira dezena fica utilizável em até 3 s (orçamento); a segunda visita à lista não baixa de novo as miniaturas em cache

### Implementação da História 1

- [X] T020 [P] [US1] Ajustar `src/components/MiniaturaInformativo.tsx` para aceitar o endereço-base da imagem (propriedade opcional; o padrão continua `/informativos/<id>/imagem` e **nenhum uso atual muda**) e criar `src/components/ItemInformativoPublico.tsx` (**um único link** de alvo grande para `caminhoInformativoPublico(id)`, com título, data por extenso (`formatarDataInformativo`), `gerarTrecho(trecho)` e a miniatura pelo endereço público com o `alt` do informativo, `loading="lazy"`; sem selos)
- [X] T021 [US1] Criar `src/app/informativos-publicos/page.tsx`: `searchParams` como `Promise`; `lerLimitePublico`; `listarPublicos`; `h1` "Informativos"; lista de `ItemInformativoPublico`; link **"Carregar mais"** só se `temMais`, para `?limite=<+10>`, com `scroll={false}`; mensagem de lista vazia; `metadata.title = "Informativos"` (a prévia completa entra na T050)
- [X] T022 [US1] Acrescentar ao `supabase/seed.sql` informativos gerais **fictícios** para a página: público publicado e fixado com imagem, público publicado sem imagem, geral publicado **não** público, rascunho marcado público, arquivado marcado público e um de ministério; atualizar o cabeçalho do arquivo com a lista (nenhum dado real, ADR 0010)
- [X] T023 [US1] Rodar `npx supabase db reset`, `npm test`, `npm run lint && npm run typecheck` e `npm run test:e2e -- informativos-publicos-lista informativos-publicos-desempenho` até ficarem verdes (cenários 4.1 do [quickstart.md](quickstart.md))

**Ponto de verificação**: a lista pública funciona para o visitante. As miniaturas só aparecem depois da História 2 (a rota de imagem); até lá o item continua completo, sem a imagem.

---

## Fase 4: História 2 - Visitante abre o informativo completo e o link público (Prioridade: P1)

**Objetivo**: o informativo completo, a imagem pública, o link permanente e **a mesma tela "não disponível" para qualquer informativo não público**.

**Teste Independente**: abrir, sem login, o link de um informativo público e os dos 10 recursos não públicos da matriz.

### Testes da História 2 (escrever primeiro; devem FALHAR antes da implementação)

- [X] T024 [P] [US2] Escrever `supabase/tests/094_imagem_publica_informativos.test.sql` (pgTAP, **vermelho antes da T030**): para os 4 atores, `ler_imagem_informativo_publica` devolve **bytes** (começam com a assinatura JPEG) para P1, P3 e P4 nos dois tamanhos e **nulo** para P2 (sem imagem), R1, G1, A1, V1, X1, XA, D1 e N1; `p_tamanho` nulo, vazio ou `'original'` → nulo; `p_id` nulo → nulo; **controle positivo** (P1 devolve bytes na mesma chamada); excluir um público (T8) faz a imagem deixar de existir; os bytes devolvidos são os do tamanho pedido (`leitura` maior que `miniatura`)
- [X] T025 [P] [US2] Escrever `tests/unit/texto-hostil-publico.test.ts` (Vitest; RF-025, CS-008): desenha `TextoInformativo` (com `renderToStaticMarkup`, via `createElement`) com uma lista de **amostras hostis** gravadas "por fora" (`<script>alert(1)</script>`, `<img src=x onerror=alert(1)>`, `[x](javascript:alert(1))`, `[x](data:text/html,<script>)`, `<iframe src=...>`, `"><svg onload=...>`, `[x](  JaVaScRiPt:alert(1))`, `<a href="javascript:...">`) e confere que a saída **não contém** `<script`, `<iframe`, `onerror=`, `onload=` nem `href="javascript:`/`data:` e que o texto aparece **escapado**; e um caso com texto bom (negrito, lista, link `https`) que continua formatado; a prova de que o teste não é vácuo: a mesma amostra, desenhada como HTML bruto, **conteria** a marca (afirmar o contrário do que se espera de `TextoInformativo`)
- [X] T026 [P] [US2] Escrever `tests/unit/cache-imagem-publica.test.ts` (Vitest, **vermelho antes da T031**): `CACHE_CONTROL_IMAGEM_PUBLICA` é `public, max-age=60, s-maxage=240`; `max-age + s-maxage ≤ TEMPO_MAXIMO_DE_CACHE_SEGUNDOS` (300, RF-015); a resposta de "não encontrado" usa `no-store`; nenhuma constante de cache é maior que 300
- [X] T027 [P] [US2] Escrever `tests/integration/informativos-publicos-api.test.ts` (Vitest com a **API real** do Supabase, estilo de `informativos-acesso-api.test.ts`): cria a massa dos 14 recursos pelo cliente de serviço e atua como **ANO** (chave pública, sem JWT) e como **MEM, ADM e PEN com login de verdade**; para cada um, chama as 3 funções pela API e compara com a [matriz §3](contracts/matriz-acesso-publico.md) (resultado **idêntico** para os 4); A1 a A8: `select` por `/rest/v1/informativos`, `informativos_leitura`, `imagens_informativo`, `perfis` etc., colunas `publico` e `criado_por`, `insert`/`update`/`delete` e chamadas às funções de gestão e de escrita da 007 **recusados ao visitante**; A9 (função interna recusada); A11 (`p_limite` 10000 devolve no máximo 101); A12 (tamanho inválido → nulo); A13 (as 4 colunas de `ministerios` seguem legíveis, como na 002); com `Accept: application/octet-stream` (ou o método achado na T003) a imagem chega como **binário JPEG**
- [X] T028 [P] [US2] Escrever `tests/e2e/informativos-publicos-leitura.spec.ts` (Playwright, celular, sem sessão, com axe): tocar em um item abre o informativo completo com título, "Publicado em …", texto com a formatação (negrito, lista, link) e a imagem de leitura com o `alt`; "Editado em …" só quando editado; link do texto abre em **nova aba** com `rel="noopener noreferrer"`; sem autor, ministério, "Novo", "Fixado" ou "Público"; o mesmo endereço aberto em outro contexto mostra o mesmo conteúdo; editar o título **não muda o endereço** e o conteúdo novo aparece; imagem que falha ao carregar deixa o texto e a descrição; `h1` único; sem rolagem horizontal a 360 px; axe sem violações (com e sem imagem)
- [X] T029 [P] [US2] Escrever `tests/e2e/informativos-publicos-indisponivel.spec.ts` (Playwright): para os **10 recursos "não"** da matriz (R1, R2, G1, A1, V1, X1, X2, XA, D1, N1) **e** um `id` mal formado (`/informativos-publicos/abc`), a página responde **HTTP 404** e o **HTML normalizado é idêntico entre todos** (compara o corpo depois de remover o que é por requisição); mostra "Informativo não disponível" e o botão "Ver informativos públicos" que leva à lista; a imagem de cada um (`/imagem?t=leitura` e `?t=miniatura`) responde **404 com o mesmo corpo e `Cache-Control: no-store`**; a imagem de um público responde 200 com `Content-Type: image/jpeg`, `Cache-Control: public, max-age=60, s-maxage=240`, `X-Content-Type-Options: nosniff` e **sem `Set-Cookie`**; **controle positivo** (o público abre na mesma execução); axe sem violações na tela "não disponível"

### Implementação da História 2

- [X] T030 [US2] Criar `supabase/migrations/20261203120002_informativos_publicos_imagem.sql`: `ler_imagem_informativo_publica(p_id uuid, p_tamanho text) returns bytea` (`security definer`, `search_path = public`, só leitura; devolve `leitura` ou `miniatura` de `imagens_informativo` **somente** se `informativo_esta_publico(...)` do informativo for verdadeiro; qualquer outro caso, inclusive `p_tamanho` fora de `leitura`/`miniatura` e `p_id` nulo → nulo); mesmas permissões das outras públicas (`revoke` de `public`, `anon`, `authenticated`; `grant execute` a `anon` e `authenticated`); comentários em pt-BR (T024 e **T008 (095)** ficam verdes)
- [X] T031 [US2] Em `src/lib/informativos/publicas.ts`, acrescentar `lerImagemPublica(id, tamanho)` (valida `id` e `tamanho` antes de consultar; chama a função pelo método achado na T003, preferindo `application/octet-stream`; devolve `Buffer | null`, `null` para "não público" e `ErroConsultaPublica` só para falha do banco) e as constantes `TEMPO_MAXIMO_DE_CACHE_SEGUNDOS = 300` e `CACHE_CONTROL_IMAGEM_PUBLICA = "public, max-age=60, s-maxage=240"`, com comentário explicando a conta (CDN 4 min + navegador 1 min) (T026 fica verde)
- [X] T032 [US2] Criar a rota de arquivo `src/app/informativos-publicos/[id]/imagem/route.ts`: valida `id` e `t` (`leitura` padrão ou `miniatura`), `lerImagemPublica`; **404 igual** (corpo e cabeçalhos fixos, `Cache-Control: no-store`, `X-Content-Type-Options: nosniff`) para tudo que não seja imagem pública; sucesso: `200`, `image/jpeg`, `CACHE_CONTROL_IMAGEM_PUBLICA`, `X-Content-Type-Options: nosniff`, **sem** `Set-Cookie`; falha do banco: **503** com `no-store` (diferente do 404); ignora `?v=` (só chave de cache); `export const dynamic = "force-dynamic"` se o guia do Next 16 (T002) indicar que é necessário para a rota não ser pré-gerada
- [X] T033 [P] [US2] Criar `src/components/InformativoIndisponivel.tsx` (`h1` "Informativo não disponível"; texto "Este informativo não está disponível no momento."; botão "Ver informativos públicos" para a lista; **o texto não pode variar por caso**, comentário explicando que é RF-013) e `src/app/informativos-publicos/[id]/not-found.tsx` que a usa
- [X] T034 [P] [US2] Criar `src/components/LeituraInformativoPublico.tsx` (`<article>`: `h1` com o título; "Publicado em …" e "· Editado em …" quando houver; imagem de leitura pelo endereço público com `alt`, `h-auto`, `max-h` e `object-contain` (as mesmas classes da leitura interna); `TextoInformativo`; link "Ver todos os informativos públicos" ao final; **sem** selos, autor nem ministério)
- [X] T035 [US2] Criar `src/app/informativos-publicos/[id]/page.tsx`: `params` como `Promise`; `lerPublico(id)`; `null` → `notFound()` (**sem `loading.tsx`** na rota, plano risco 3); senão `LeituraInformativoPublico`; falha do banco cai no `error.tsx` da área
- [X] T036 [US2] Rodar `npx supabase db reset`, `npx supabase test db` (agora **095 verde**), `npm test`, `npm run test:integracao -- informativos-publicos-api` e `npm run test:e2e -- informativos-publicos-leitura informativos-publicos-indisponivel informativos-publicos-lista` até ficarem verdes (cenários 4.2 do [quickstart.md](quickstart.md)); conferir que as miniaturas da lista (T021) agora aparecem

**Ponto de verificação**: um visitante lê a lista e cada informativo, o link é permanente e o "não disponível" tem uma só cara, tudo provado nas três camadas. **Esta é a entrega mínima útil (MVP)**: o administrador já consegue marcar "público" pela 007 e compartilhar o endereço à mão.

---

## Fase 5: História 3 - Administrador marca como público e copia o link (Prioridade: P1)

**Objetivo**: o aviso novo ao marcar "público" (com a variante "já publicado"), e a ação "Copiar link público" na gestão.

**Teste Independente**: com uma conta de administrador, marcar informativos e copiar links, conferindo em um navegador sem login o que aparece.

### Testes da História 3 (escrever primeiro; devem FALHAR antes da implementação)

- [X] T037 [P] [US3] Escrever `tests/e2e/informativos-publicos-compartilhar.spec.ts` (Playwright, celular, com axe): (a) o administrador marca "público" em informativo **novo/rascunho** e vê o texto "ficará visível na internet, a qualquer pessoa, assim que for publicado" **e** a recomendação de não incluir dados pessoais; a marcação só é gravada depois de "Marcar como público"; "Cancelar" não grava; (b) em informativo **já publicado**, o aviso diz que ele **já está publicado** e que passa a aparecer na página pública; confirmar o faz aparecer na página pública (janela sem sessão) em até 5 min (esperado imediato) e **o "editado em" não muda**; (c) em **arquivado**, a variante "assim que for publicado de novo"; (d) rascunho público **não** aparece na página pública e **aparece depois de publicado**; (e) na gestão, "Copiar link público" existe **somente** em informativo geral, público e publicado (e **não** em rascunho, arquivado, vencido, de ministério ou não público); com a permissão da área de transferência concedida, o clique copia `<origem>/informativos-publicos/<id>` e mostra "Link copiado." (região `role="status"`); **sem** a permissão, mostra o endereço num campo de texto para copiar à mão; o nome acessível do botão contém o título; (f) líder e membro **não** veem o botão (nem a opção "público"); (g) o link copiado, aberto em contexto sem sessão, mostra o informativo
- [X] T038 [P] [US3] Atualizar os testes da 007 que citam o aviso e o rótulo antigos: `tests/e2e/informativos-publico.spec.ts` (rótulo `"Público (poderá ser visto sem login no futuro)"` passa a `"Público (visível na internet, sem login)"` e o texto do aviso muda) e **qualquer outro** que os cite (`grep -rn "sem login no futuro\|quando a página pública existir" tests src`); nenhuma outra asserção muda

### Implementação da História 3

- [X] T039 [US3] Ajustar `src/components/ConfirmarPublico.tsx`: nova propriedade `situacao` (`"novo" | "rascunho" | "publicado" | "arquivado"`); rótulo da caixa **"Público (visível na internet, sem login)"**; texto do aviso por variante ([contracts/rotas.md §5](contracts/rotas.md)): novo/rascunho "…assim que for publicado.", publicado "Este informativo já está publicado. Ao confirmar, ele passa a aparecer na página pública, visível na internet a qualquer pessoa, em poucos minutos.", arquivado "…assim que for publicado de novo."; em todas, a recomendação de **não incluir dados pessoais** (telefones, endereços, nomes de crianças); o resto do comportamento (foco inicial em "Cancelar", campo oculto só depois de confirmar, desmarcar sem confirmação) **não muda**
- [X] T040 [US3] Ajustar `src/components/FormularioInformativo.tsx` para passar a situação do informativo ao `ConfirmarPublico` (`novo` na criação; a situação guardada na edição); conferir que o `key` do componente continua forçando a recriação depois de gravar
- [X] T041 [P] [US3] Criar `src/components/CopiarLinkPublico.tsx` (componente de cliente): propriedades `id` e `titulo`; monta o endereço com `window.location.origin` e `caminhoInformativoPublico(id)`; tenta `navigator.clipboard.writeText`; sucesso → "Link copiado." em `role="status"`; falha ou recusa → campo de texto somente leitura, já selecionado, com o rótulo "Copie o link abaixo"; botão com alvo ≥ 48 px e nome acessível "Copiar link público: <título>"
- [X] T042 [US3] Ajustar `src/app/(app)/informativos/gerenciar/page.tsx`: em cada item com `ministerio_id === null && item.publico && item.situacao_efetiva === "publicado"` e a pessoa administradora (`perfil.papel === "administrador"`), mostrar `CopiarLinkPublico` junto das ações; nenhum outro item o mostra
- [X] T043 [US3] Rodar `npm test`, `npm run lint && npm run typecheck` e `npm run test:e2e -- informativos-publicos-compartilhar informativos-publico informativos-gestao` até ficarem verdes (cenários 4.3 do [quickstart.md](quickstart.md))

**Ponto de verificação**: o administrador marca com consciência do que isso significa e copia o link com um toque.

---

## Fase 6: História 4 - Informativo que deixa de ser público some da página e do link (Prioridade: P1)

**Objetivo**: provar que **toda forma de deixar de ser público** tira o informativo da lista, do link e da imagem, e que nada de cache de dados foi introduzido nas páginas.

**Teste Independente**: deixar de ser público um informativo de cada forma possível e conferir, sem login, lista, link e imagem.

### Testes da História 4 (escrever primeiro; a maior parte já nasce verde, pois a regra é calculada a cada leitura)

- [X] T044 [P] [US4] Escrever `supabase/tests/096_transicoes_publico_informativos.test.sql` (pgTAP, como `anon`, com a **massa da T005** e a administradora pelas funções da 007 via `como('ADM')`): **T1 a T14** da [matriz §5](contracts/matriz-acesso-publico.md), cada passo conferindo lista, leitura e imagem **antes** (controle positivo ou negativo) e **depois**: marcar em publicado (entra), marcar em rascunho e depois publicar, desmarcar (sai), arquivar (sai), voltar a publicar (volta **no mesmo `id`**), validade vencendo (redefinir `agora_sp()` para dois dias depois), nova validade/remover validade, excluir (some e a imagem deixa de existir), editar conteúdo (o conteúdo novo aparece e `editado_em` preenchido; o `id` igual), trocar a imagem (`imagem_versao` muda), fixar (sobe ao topo sem aparecer o campo), tornar público um de ministério (recusado pela 007: `publico_so_geral`), voltar a rascunho forçado no banco (sai), três mudanças seguidas (vale a última)
- [X] T045 [P] [US4] Escrever `tests/e2e/informativos-publicos-retirada.spec.ts` (Playwright, **sem sessão** para o visitante e outra janela com a administradora): para **cada** forma — desmarcar "público" **pela tela**, arquivar **pela tela**, validade vencida (informativo criado com validade ontem direto no banco), excluir **pela tela** e voltar a rascunho (forçado no banco) — o informativo **sai da lista, o link dá 404 com a tela "não disponível" e a imagem dá 404**, **imediatamente** (sem esperar); depois, voltar a publicar o arquivado traz de volta **no mesmo link**; um visitante com o informativo aberto, ao atualizar depois da retirada, vê "não disponível"; **controle positivo** em cada passo (aparecia antes)
- [X] T046 [P] [US4] Escrever `tests/unit/sem-cache-publico.test.ts` (Vitest; guarda do plano): lê os arquivos de `src/app/informativos-publicos/**` e confere que **nenhum** contém `export const revalidate`, `"use cache"`, `'use cache'`, `unstable_cache` nem `generateStaticParams` (as páginas são dinâmicas, decisão 4 da pesquisa), que **não existe** `loading.tsx` em `src/app/informativos-publicos/[id]/` (plano, risco 3), e que `next.config.ts` **não** liga `cacheComponents`; mensagens de erro explicando o porquê de cada regra (alguém que as quebre precisa saber o que está arriscando: a retirada em 5 minutos)

### Implementação da História 4

- [X] T047 [US4] Rodar `npx supabase test db` (096), `npm test` (T046) e `npm run test:e2e -- informativos-publicos-retirada` (cenários 4.4 do [quickstart.md](quickstart.md)); **se algum teste revelar atraso ou resquício**, corrigir a causa (nunca afrouxar o teste) e registrar em "Notas de implementação"; conferir à mão no navegador que a imagem de um informativo retirado responde 404 com `no-store`

**Ponto de verificação**: a retirada é imediata no servidor e limitada a 5 minutos na imagem de CDN; os testes impedem que alguém introduza cache nas páginas sem perceber.

---

## Fase 7: História 5 - Prévia do link em aplicativos de mensagem (Prioridade: P2)

**Objetivo**: ao colar o link, a prévia mostra título, trecho e imagem (quando houver), só de conteúdo público; link não público dá prévia genérica.

**Teste Independente**: ler os metadados do HTML recebido sem JavaScript (como um aplicativo de mensagem) para links públicos e não públicos.

### Testes da História 5 (escrever primeiro; devem FALHAR antes da implementação)

- [X] T048 [P] [US5] Escrever `tests/e2e/informativos-publicos-previa.spec.ts` (Playwright, usando `request` **sem executar JavaScript**): para um **público com imagem**: `<title>` e `og:title` = título; `og:description` = trecho (~160 caracteres, **sem** formatação nem marcas); `og:image` é **absoluta** (`http://localhost:3000/informativos-publicos/<id>/imagem?t=leitura&v=...`, com a base da requisição), `og:image:alt` = descrição, `twitter:card` = `summary_large_image`; `og:type` = `article`, `og:site_name` = "IM Butantã", `og:locale` = `pt_BR`, `og:url` = o próprio endereço; a imagem referenciada responde 200 `image/jpeg`; **sem imagem**: `twitter:card` = `summary` e **sem** `og:image`; **não público** (todos os 10 "não" + `id` mal formado): título "Informativo não disponível", **sem** `og:description` nem `og:image`, `robots` = `noindex`, e **nenhum** trecho, título ou imagem do informativo no HTML; a lista tem a própria prévia (título "Informativos", descrição "Avisos e comunicados da Igreja Metodista no Butantã."); **nenhum** campo de autor, ministério ou membro em nenhuma prévia; com cabeçalhos `x-forwarded-host`/`x-forwarded-proto` a base absoluta muda de acordo

### Implementação da História 5

- [X] T049 [US5] Em `src/app/informativos-publicos/[id]/page.tsx`, acrescentar `generateMetadata({ params })`: usa `lerPublico(id)` (mesma consulta da página, por `cache`) e `baseDaRequisicao(await headers())` para definir `metadataBase`; público → título, descrição (`gerarTrecho`, 160), `openGraph` (`type: "article"`, `siteName`, `locale`, `url`, `publishedTime`, `images` com a imagem de leitura e o `alt`) e `twitter` (`summary_large_image` com imagem, `summary` sem); não público → título "Informativo não disponível", **sem** descrição nem imagem, `robots: { index: false }`; **nunca** lança erro (falha do banco devolve a versão genérica)
- [X] T050 [US5] Em `src/app/informativos-publicos/page.tsx`, acrescentar `metadata` da lista (título "Informativos", descrição "Avisos e comunicados da Igreja Metodista no Butantã.", `openGraph` com `siteName` e `locale`, `metadataBase` pela base da requisição quando o Next exigir)
- [X] T051 [US5] Rodar `npm test`, `npm run lint && npm run typecheck` e `npm run test:e2e -- informativos-publicos-previa informativos-publicos-leitura informativos-publicos-indisponivel` até ficarem verdes (a conferência no WhatsApp real é a T064)

**Ponto de verificação**: os metadados saem corretos no HTML; falta só a validação manual no aplicativo de mensagem, que exige a Vercel no ar.

---

## Fase 8: História 6 - Entradas e saídas entre a página pública e o app (Prioridade: P2)

**Objetivo**: link "Ver informativos públicos" na tela de entrada; botão "Entrar"; "Ir para o app" para quem está logado, que continua vendo a página como visitante.

**Teste Independente**: partir da tela de entrada, da página sem sessão e da página com sessão ativa.

### Testes da História 6 (escrever primeiro; devem FALHAR antes da implementação)

- [X] T052 [P] [US6] Escrever `tests/e2e/informativos-publicos-entradas.spec.ts` (Playwright, celular, com axe): (a) `/entrar` mostra o link **"Ver informativos públicos"** (abaixo de "Criar conta") que leva à lista; (b) na lista pública sem sessão, "Entrar" leva a `/entrar`; (c) com **membro aprovado logado**, a página pública mostra **"Ir para o app"** (no lugar de "Entrar") que leva ao início do app, e a **lista é idêntica à do visitante** (sem informativos de ministério, sem rascunho); (d) com conta **pendente** e **recusada**, a página mostra "Ir para o app" (que as leva à tela da situação delas) e a lista pública normalmente; (e) **administrador logado** abre o link de um informativo **não público** (de ministério, rascunho, geral não público) e vê **exatamente a mesma** tela "não disponível" (HTML idêntico ao do visitante) e a imagem dá 404; (f) administrador logado abre um **público** e vê o que o visitante vê, **sem** nenhum dado de gestão; (g) sair do app e voltar mostra "Entrar" de novo

### Implementação da História 6

- [X] T053 [US6] Em `src/lib/auth/sessao.ts`, acrescentar `estaLogado(): Promise<boolean>` (cria o cliente com cookies, só pergunta se há usuário; **não** consulta perfil, liderança nem ministérios; sem cookie de login não há chamada de rede); comentário explicando por que **não** se reaproveita `obterSessao` (três consultas, aqui só se precisa de um sim ou não)
- [X] T054 [US6] Ajustar `src/components/CabecalhoPublico.tsx` (e o `layout.tsx` da área, que o torna assíncrono) para escolher o botão por `estaLogado()`: logado → **"Ir para o app"** (`/`, que já encaminha pela situação da conta); não logado → **"Entrar"** (`/entrar`); **o conteúdo da página não muda** em nenhum dos casos
- [X] T055 [US6] Ajustar `src/app/(publico)/entrar/page.tsx`: acrescentar, depois do parágrafo "Ainda não tem conta? Criar conta", o link **"Ver informativos públicos"** para `/informativos-publicos`, com o mesmo estilo dos outros links; conferir `tests/e2e/entrar.spec.ts` (nada deve quebrar)
- [X] T056 [US6] Rodar `npm run lint && npm run typecheck` e `npm run test:e2e -- informativos-publicos-entradas entrar` até ficarem verdes (cenários 4.5 do [quickstart.md](quickstart.md))

**Ponto de verificação**: as seis histórias estão completas.

---

## Fase 9: Acabamento e preocupações transversais

**Objetivo**: privacidade comprovada, documentação, sabotagem dos testes, rodada completa e validação manual.

- [X] T057 [P] Escrever `tests/e2e/informativos-publicos-privacidade.spec.ts` (Playwright, **contexto limpo**, RF-024 e CS-007): abre a lista, um público, um "não disponível" e a imagem; confere que **nenhum cookie** foi gravado (`context.cookies()` vazio), que **toda requisição** (`page.on("request")`) vai para o **mesmo domínio** (nada de analítico, fonte, script ou imagem externa), que nenhum recurso de rastreamento é carregado e que o `localStorage` e o `sessionStorage` ficam vazios; repete com um membro logado e confere que a **página pública não grava nada novo** além do que o app já grava
- [X] T058 [P] Revisar `src/app/(legal)/privacidade/page.tsx` e `tests/e2e/paginas-legais.spec.ts`: acrescentar, se não houver, a informação de que a **página pública de informativos** pode ser lida sem conta e que **nada é coletado nem rastreado** de quem a visita (sem cookies de acompanhamento, sem registro de acessos) e que o conteúdo marcado "público" fica visível na internet; atualizar o teste da página legal se ele conferir o texto
- [X] T059 [P] Escrever `docs/decisions/0015-informativos-publicos-acesso-por-funcoes.md` (contexto, decisão, consequências, no formato das ADRs 0013 e 0014): visitante lê por **3 funções** e **nenhuma permissão de tabela**; regra única em função interna; cliente sem sessão e `proxy.ts` sem renovar sessão; páginas dinâmicas **sem Cache Components** e cache de CDN **só na imagem** (4 min + 1 min); link permanente pelo `id`; "não disponível" com 404 único; a fotografia de privilégios (`095`); o número de limites e o alerta mensal; **a alavanca** se o plano gratuito apertar e que ela muda o RF-015 (decisão do administrador); situação "Aceita e implementada"
- [X] T060 [P] Atualizar o `README.md` (seção de informativos: a página pública, o endereço `/informativos-publicos`, o que é público, como retirar, os comandos de teste e o **alerta mensal** de Egress do Supabase e banda da Vercel, com o limite de ~2,5 GB para agir) e o comentário de `next.config.ts` (as páginas públicas também são dinâmicas; **não** ligar `cacheComponents`: ver ADR 0015; sem mudar a configuração)
- [X] T061 **Teste do teste** (sabotagem), antes do PR, conforme a [matriz §7](contracts/matriz-acesso-publico.md): para cada linha da tabela (remover a condição `publico`; remover a checagem de validade; devolver `ministerio_id` na lista; `grant select on informativos to anon`; esquecer o `revoke` da função interna; trocar o cliente sem sessão por `criarClienteServidor`; subir o cache da imagem para 1 hora; criar `loading.tsx` em `[id]`; adicionar `export const revalidate` na lista) **alterar de propósito** (migração alterada ou arquivo editado), rodar `db reset` e o teste indicado, **ver quebrar**, **restaurar** e rodar de novo até voltar a ficar verde; conferir com `git diff` que nada ficou alterado; registrar o resultado (quantas falhas em cada teste) em "Notas de implementação" e no PR
- [X] T062 Rodada completa em um banco recém-resetado: `npx supabase db reset`, `npm run lint`, `npm run typecheck`, `npm test`, `npm run test:db`, `npm run test:integracao`, `npm run test:e2e` (suíte inteira, para pegar regressão da 001 a 007) e `npm run build` (confirma que rotas, metadados e a rota de arquivo compilam); falha que também ocorre isolada é regressão e se corrige; falha que só ocorre na suíte inteira e passa isolada é anotada em "Notas de implementação" (como a instabilidade já conhecida de `regras-editar.spec.ts`)
- [X] T063 Validação manual do [quickstart.md](quickstart.md) §4 a §7 **em celular real** (ou emulado, anotando qual): lista, informativo, "não disponível", marcar e copiar o link, retirada, entradas e saídas, privacidade e o checklist de acessibilidade (360 px sem rolagem horizontal, teclado, leitor de tela, contraste); registrar o que foi e o que **não** foi conferido em "Notas de implementação" e no PR (constituição IV)
- [ ] T064 Depois do PR aberto e do *preview* da Vercel no ar: conferir o [quickstart.md](quickstart.md) §5 (cabeçalhos da imagem na Vercel: `cache-control: public, max-age=60, s-maxage=240`, `x-vercel-cache: HIT` na segunda busca, **sem `set-cookie`**; o "Copiar link público" copia o endereço do próprio *preview*) e §6 (a **prévia no WhatsApp real**: público com imagem, público sem imagem e link não público); anotar no PR o tamanho do arquivo se alguma imagem não aparecer (plano, risco 4)
- [ ] T065 **Checklist de release** no PR ([quickstart.md](quickstart.md) §8): o administrador **revisou os informativos já marcados como "público"** (a gestão mostra o selo) porque, ao subir esta funcionalidade, **os que estão publicados passam a aparecer na internet**; o alerta mensal de Egress/banda está anotado; a Política de Privacidade menciona a página pública; ADR 0015 e README prontos; descrever no PR o contexto, a mudança e a motivação (constituição VII)
- [X] T066 Fechamento: marcar `specs/008-pagina-publica-informativos/spec.md` como **Status: Implementada**; marcar as tarefas concluídas aqui; conferir o [checklists/requirements.md](checklists/requirements.md); atualizar a ordem das funcionalidades no que o repositório documentar (README) com a 8 como entregue

---

## Dependências e ordem de execução

### Entre fases

- **Fase 1 (Preparação)** → **Fase 2 (Fundação)** → histórias. A T003 (inventário do visitante e método do binário) alimenta as T008, T027, T031 e T032.
- A **Fundação bloqueia tudo**: sem a migração da T010, a regra, as leituras e a lista não existem.
- **US1 (lista)** e **US2 (leitura, link, imagem)** são a dupla P1 que forma o **MVP**; a US2 depende da US1 só pela miniatura da lista (T020 e T032).
- **US3 (administrador)** depende só da Fundação (e da US2 para o link copiado abrir algo): os testes da T037 abrem o link.
- **US4 (retirada)** depende da Fundação e da US2 (imagem); quase só tem testes.
- **US5 (prévia)** depende da US2 (a página `[id]`).
- **US6 (entradas)** depende da Fundação (cabeçalho, T015); é independente das outras.
- **Acabamento** depende de tudo.

```text
T001 → T003 ─┐
T002 ────────┤
T004 ────────┴→ T005, T006, T007, T008, T009 (testes, [P]) → T010 (migração) → T016
                                          T011, T012, T015 ([P]) → T013 → T014
US1:  T017, T018, T019 ([P]) → T020 → T021 → T022 → T023
US2:  T024..T029 ([P]) → T030 → T031 → T032 ; T033, T034 ([P]) → T035 → T036
US3:  T037, T038 ([P]) → T039 → T040 ; T041 ([P]) → T042 → T043
US4:  T044, T045, T046 ([P]) → T047
US5:  T048 → T049 → T050 → T051
US6:  T052 → T053 → T054 → T055 → T056
Fim:  T057..T060 ([P]) → T061 → T062 → T063 → T064 → T065 → T066
```

### Oportunidades de paralelismo

- **Testes da Fundação** (T005 a T009): cinco arquivos diferentes, em paralelo (a T005 é pré-requisito de T006 a T008 só pela massa).
- **Código-base** (T011, T012, T015): três arquivos independentes.
- **Testes da US2** (T024 a T029): seis arquivos, todos em paralelo.
- **US3, US5 e US6** podem andar em paralelo entre si depois da US2 (arquivos diferentes), exceto pelo `CabecalhoPublico.tsx`, tocado só na US6 (T054) depois da T015.
- **Acabamento** (T057 a T060): quatro frentes independentes.

### Exemplo: abrir a Fundação em paralelo

```text
Tarefa: T006  supabase/tests/092_regra_publico_informativos.test.sql
Tarefa: T007  supabase/tests/093_listar_ler_publicos.test.sql
Tarefa: T008  supabase/tests/095_anon_acesso_minimo.test.sql
Tarefa: T009  tests/unit/url-publica.test.ts
```

---

## Estratégia de implementação

1. **MVP = Fundação + US1 + US2** (T001 a T036): o visitante lê a lista e cada informativo, o link é permanente, o "não disponível" tem uma só cara, e o **acesso mínimo está provado** nas três camadas. É o trecho de maior risco (privacidade), por isso vem primeiro. O administrador já pode marcar "público" pela 007 e passar o endereço.
2. **Entrega 2 = US3 + US4**: o aviso novo, "Copiar link público" e a prova da retirada rápida (a terceira história P1 e a quarta).
3. **Entrega 3 = US5 + US6**: prévia nos aplicativos de mensagem e as entradas e saídas.
4. **Acabamento** com a sabotagem dos testes de acesso (T061) antes de abrir o PR.
5. **Um PR único** da funcionalidade para `develop` (constituição: ajustes da mesma funcionalidade seguem no mesmo PR); commits pequenos por tarefa ou grupo de tarefas, em pt-BR e Conventional Commits.
6. **Atenção ao lançamento**: antes de levar a `main`, cumprir o checklist da T065 (revisar o que já está marcado "público").

## Notas de implementação

*(Preencher durante a implementação.)*

- **Spike T003**: (a) o PostgREST só entrega bytes diretos com `Accept: application/octet-stream` se a função retorna um **domínio** chamado `"application/octet-stream"` (sobre `bytea`); `bytea` puro dá 406. Por isso a T030 cria o domínio, e a T031 mantém o hexadecimal (`\x...`) em JSON como reserva. (b) `set local role anon` e `has_*_privilege` funcionam em pgTAP. (c) Inventário do visitante hoje: nenhuma tabela/visão com `select` inteiro; só 4 colunas de `ministerios` (`ativo, descricao, id, nome`); nenhuma escrita; funções executáveis por `anon` (permissão padrão do banco): as 13 listadas no teste 095 (gatilhos e utilitários, nenhuma devolve dado de tabela ao visitante).
- **Guia do Next.js 16 (T002)**: `params` e `searchParams` são `Promise`; `proxy.ts` no lugar de `middleware`; `error.tsx` recebe `{ error, retry }` (como o `src/app/error.tsx` existente); sem `cacheComponents`, `revalidate` ou `use cache` nas páginas públicas (dinâmicas, status 404 preservado).
- **Sabotagem (T061)**: feita em 2026-12-03, cada estrago desfeito e conferido (`diff` com a cópia). Resultado:
  1. sem a condição `publico` na regra: pgTAP 092 quebra (lista dos 4 atores, controle positivo e leitura de G1);
  2. sem a checagem de validade: 092 quebra (listas e leitura de V1);
  3. `ministerio_id` na lista: 093 quebra (2 testes: colunas exatas e "sem ministério");
  4. `grant select on informativos to anon`: pgTAP 095 quebra (3 testes) e o 091 (E19); na API real, só a coluna `publico` falha (A4); as linhas continuam vazias porque a **RLS** da 007 segura (defesa em camadas, o que é bom);
  5. sem o `revoke` da função interna: 092 (A9, 2 testes) e 095 (3 testes) quebram;
  6. trocar o cliente sem sessão por `criarClienteServidor`: o teste e2e de entradas **continua verde** (as funções públicas devolvem o mesmo aos dois papéis; por isso a matriz §7 estava imprecisa). Para não ficar sem rede de proteção, foi criada a guarda `sem-cache-publico.test.ts` ("usam o cliente SEM sessão"), que quebra;
  7. cache da imagem de 1 hora: `cache-imagem-publica.test.ts` quebra (3 testes);
  8. `loading.tsx` em `[id]`: e2e indisponível e prévia quebram (status 200 em vez de 404) e a guarda unitária também;
  9. `export const revalidate` na lista: a guarda `sem-cache-publico` quebra.
- **Rodada completa (T062)**, 2026-12-03, banco recém-resetado: lint e typecheck limpos; Vitest 575 passando; pgTAP 96 arquivos, 2041 testes, PASS; integração 183 passando; `npm run build` compila e as 3 rotas públicas saem dinâmicas (ƒ); e2e inteiro: 241 passaram, 1 pulado (o caso do administrador único, já pulado antes) e 1 falhou, `informativos-criar-publicar.spec.ts:228` (`page.goto` abortado por timeout na suíte inteira), que **passa isolado** (8/8). Logo depois de um `db reset`, a API pode devolver `PGRST001` por alguns segundos e derrubar testes de integração ao acaso: esperar antes de rodar.
- **Verificação manual (T063)**: feita só no navegador do app, em tela emulada de celular (375 px): lista pública conferida visualmente e o 404 e a imagem por `curl`. **Não foi conferido**: celular real, leitor de tela, zoom e teclado à mão (cobertos só pelo axe), e o checklist de acessibilidade manual.
- **WhatsApp e Vercel (T064)**, **checklist de release (T065)**: ficam para depois do PR e do *preview* da Vercel; **não conferidos**.

## Fase 10: Convergência

- [X] T067 Cobrir com testes a falha do banco na página pública (`tests/unit/falhas-publicas.test.ts`): `listarPublicos`, `lerPublico` e `lerImagemPublica` lançam `ErroConsultaPublica` com a mensagem segura e sem o detalhe técnico; a rota de imagem responde 503 com `no-store` (diferente do 404); `error.tsx` mostra a mensagem em português e "Tentar de novo" sem expor o erro, per RF-028 (partial)
