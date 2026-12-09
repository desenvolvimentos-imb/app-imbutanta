# Pesquisa e Decisões: Verificações Automáticas Mais Rápidas

**Funcionalidade**: 018 | **Data**: 2026-12-09

## Medição de partida (o "antes")

Fonte: `gh run list/view` das execuções da CI (job único `verificar`), 2026-12-02 a 2026-12-09, e a execução do PR #32 (a última, de 2026-12-09 15:35–15:52, 17 min 02 s).

| Etapa | Duração (PR #32) |
|---|---|
| checkout + Node + `npm ci` | 15 s |
| `npm run lint` | 21 s |
| `npm run typecheck` | 14 s |
| `npm test` (unitários) | 23 s |
| Subir Supabase local | 55 s |
| pgTAP | 22 s |
| Integração | 42 s |
| Build do app | 27 s |
| Instalar Chromium (+ dependências) | 44 s |
| **e2e (≈ 505 testes, 1 worker)** | **12 min 25 s** |
| Parar Supabase e fechar | 3 s |
| **Total** | **≈ 17 min** |

Série de PRs recentes (início → fim do job): 011 → 9 min; 012 → 13 min; 013 → 11 min; 014 → 11 min; 015 → 16 min; 016 → 15 min; 017 → 17 min. **O tempo cresce ~1 min por funcionalidade**, quase todo nos e2e.
Pushes no `develop`: 8 a 16 min (a mesma suíte repetida). A meta é **PR comum ≤ 8 min** e a completa ≤ 10 min.

## D1. Mapa de áreas em JSON, casamento por prefixo e curinga simples

**Decisão**: `.github/mapa-de-areas.json` com, para cada área, `codigo` (prefixos de caminho), `e2e` (arquivos de teste), `obrigatoria` (área de teste obrigatório pela constituição, para o resumo);
mais `globais` (qualquer coincidência → suíte completa) e `semEfeito` (documentação). Padrões aceitam `*` (dentro de um nível) e `**`; um padrão terminado em `/` é prefixo de pasta.

**Por quê**: JSON se lê em Node sem biblioteca, o formato é plano e revisável, e o caminho `.github/` faz com que **editar o mapa já seja "mudança da CI"** (completa).
**Alternativas**: YAML (exige biblioteca no job de escopo); mapa dentro do `playwright.config.ts` (acopla a decisão ao código dos testes); ação de terceiros `dorny/paths-filter` (dependência externa, não conhece e2e).

## D2. A decisão de escopo é Node puro, num job leve, e falha para o lado seguro

**Decisão**: job `escopo` (sem `npm ci`; só `actions/checkout` com `fetch-depth: 0` e `node`), roda `scripts/ci/decidir-escopo.mjs`:
1. Evento `push`, ou PR com destino `main`, ou rótulo `suite-completa` → **completa**.
2. Lista os arquivos do PR (`git diff --name-status --find-renames base...head`; renomeado conta como os **dois** caminhos).
3. Qualquer arquivo em `globais`, **ou não reconhecido** (nem em área, nem em `semEfeito`) → **completa**. Lista vazia ou erro ao ler o diff → **completa**.
4. Senão: e2e = fumaça ∪ e2e das áreas tocadas.
O script nunca "pula" nada por exceção: qualquer erro termina em `completa=true`.

**Por quê**: cumpre RF-001 a RF-005. O job sem dependências leva ~10 s e não atrasa o início dos demais.

**Globais** (versão inicial): `supabase/migrations/`, `supabase/config.toml`, `supabase/seed.sql`, `package.json`, `package-lock.json`, `playwright.config.ts`, `next.config.ts`, `tsconfig.json`,
`eslint.config.mjs`, `vitest*.mts`, `.github/`, `scripts/ci/`, `src/app/layout.tsx`, `src/app/globals.css`, `src/app/(app)/layout.tsx`, `src/components/casco/`, `src/components/padroes/`,
`src/lib/navegacao/`, `src/lib/auth/`, `src/lib/supabase/`, `src/proxy.ts`, `tests/e2e/ajuda/` (ajudantes compartilhados; os específicos de uma área ficam no mapa dela), `public/` (menos `public/sw.js`, de Avisos).
Componentes em `src/components/` que não estão listados em nenhuma área **também caem em "não reconhecido" → completa**: o mapa começa conservador e vai se afinando com dados.

## D3. Fragmentos: partição gulosa por duração, unidade = arquivo

**Decisão**: `.github/duracoes-e2e.json` guarda segundos por arquivo; o script ordena do maior para o menor e põe cada arquivo no fragmento mais vazio (LPT). Arquivo sem duração → peso padrão de 30 s (**nunca fica de fora**).
Nº de fragmentos = `min(4, max(1, ceil(segundos / 150)))`; fragmento vazio nem é criado. A matriz é entregue ao `strategy.matrix` por `fromJSON`, e cada fragmento roda `npx playwright test <arquivos>`.

**Por quê**: o `--shard` nativo do Playwright divide por **quantidade** e embaralha entre execuções de escopo diferente; aqui a divisão por tempo é determinística e serve também ao filtro por área.
**Unidade = arquivo** (e não teste) porque os testes de um arquivo costumam dividir dados de preparo (`beforeAll`). Se um arquivo passar de ~25% da suíte, a tarefa de cálculo o sinaliza e ele é dividido.
**Alternativas**: `--shard=i/n` (quantidade, ignora escopo); mais de 4 fragmentos (cada um custa ~2,5 min de preparo; o ganho some).

## D4. Resultado final único com o nome `verificar`

**Decisão**: o job `verificar` (nome do job antigo, que a proteção de branch pode exigir) roda com `if: always()` e `needs: [escopo, rapidas, banco, e2e]`; falha se algum `result` for diferente de `success`,
salvo `skipped` **quando o escopo disse que aquilo não se aplica** (reaproveitamento, D9). Fragmento vazio não existe (a matriz tem sempre ≥ 1 por causa da fumaça). **Por quê**: RF-013 e "como hoje".

## D5. Cache: o que compensa e o que não compensa

| Item | Decisão | Medição / motivo |
|---|---|---|
| npm (`setup-node` `cache: npm`) | **Já existe, mantém** | `npm ci` leva 11 s com cache. |
| Chromium do Playwright | **Cache** em `~/.cache/ms-playwright`, chave = versão do `@playwright/test` (do lockfile) | Medido na CI: com cache o navegador sai em ≈ 3 s. **Achado**: rodar `install-deps` sempre levou de 10 s a **3 min** (por causa do `apt`), pior que o download; por isso, com cache, só instala os pacotes do sistema **se `ldd` achar biblioteca faltando** (3ª execução: 0 s). |
| `.next/cache` | **Cache**, chave = lockfile + hash de `src/`, `next.config.ts`; `restore-keys` pelo lockfile | O build sem cache leva 27 s; com cache espera-se ≈ 12–15 s (medido na CI e registrado no relatório). |
| Imagens do Supabase | **Não compensa** | `supabase start` (55 s) já baixa só ~9 imagens pequenas do registro da AWS, rápido dentro do GitHub; `docker save`/`load` de ~1 GB leva mais que baixar. |
| `node_modules` | **Não compensa** | `npm ci` com o cache do npm já leva 11 s. |
| Build compartilhado entre fragmentos (artefato) | **Não compensa** | Construir em cada fragmento custa ≈ 15–27 s **em paralelo**; compartilhar exige um job serial antes dos fragmentos (+ ≈ 30 s no caminho crítico) mais subir e baixar ~100 MB. Reavaliar se o build passar de 90 s. |
| `supabase start` em paralelo com o build | **Não** (simplicidade) | Ganharia ≈ 25 s; só se a meta não fechar. |

## D6. Relatório de falhas, tempos e instáveis

**Decisão**: o Playwright passa a escrever JSON (`test-results/resultado.json`) além do relator `github`. `scripts/ci/resumo-e2e.mjs` lê o JSON e escreve no `GITHUB_STEP_SUMMARY` do fragmento: duração do fragmento,
**20 testes mais lentos**, **instáveis** (`status: flaky`) com `::warning`. Em falha, sobem como artefato **só** o resultado JSON e os `trace.zip` do fragmento (nome com o número). O relator `github` já anota
a linha do teste que falhou no PR, com a mensagem; o fragmento aparece no nome do job (`e2e (fragmento 2/4)`). Todo fragmento sobe `duracoes-fragmento-N.json` (poucos KB) para `atualizar-duracoes.mjs`.
**`retries: 1` continua**; `failOnFlakyTests` **não** é usado (a regra é tornar visível, não reprovar).

## D7. Como forçar a suíte completa

**Decisão**: rótulo **`suite-completa`** no PR. O workflow passa a ouvir `labeled`/`unlabeled` além dos tipos padrão; `decidir-escopo.mjs` lê os rótulos do evento. O resumo diz "completa (a pedido: rótulo)".
**Alternativa** `workflow_dispatch` com entrada: não aparece no PR e não bloqueia merge.

## D8. Cancelar execuções antigas

**Decisão**: `concurrency: group: ci-${{ github.event.pull_request.number || github.ref }}`, `cancel-in-progress: ${{ github.event_name == 'pull_request' }}`. Em `push` não se cancela
(a execução de `develop`/`main` em andamento termina; o GitHub mantém só a mais recente na fila).

## D9. Reaproveitar a verificação já feita (só `main`)

**Decisão**: em `push` para `main`, `decidir-escopo.mjs` procura o PR que levou o commit (`gh api repos/{repo}/commits/{sha}/pulls`), compara a **árvore** (`git rev-parse <sha>^{tree}` do commit atual e do
último commit do PR) e confere que a execução de CI daquele commit, evento `pull_request`, terminou `success`. Árvore idêntica + PR com destino `main` (que **sempre** rodou a completa) → `reaproveitar=true` e os jobs pesados são pulados.
Qualquer erro, dúvida ou diferença → roda tudo. **Em `develop` não reaproveita**: o PR para `develop` rodou só por área, e o push é justamente a rede de segurança da regressão entre áreas.
As verificações rápidas e o banco rodam **em paralelo** com os e2e, então reaproveitá-las em `develop` economizaria só minutos gratuitos, não tempo de espera; **não compensa**.

## D10. Custo, limites gratuitos e o que muda se o repositório ficar privado

- **Repositório público**: runners padrão do GitHub Actions **sem custo e sem limite de minutos**; o limite que importa é de **20 jobs simultâneos** (plano gratuito). Uma execução completa usa
  `escopo + rapidas + banco + 4 fragmentos + verificar` = 8 jobs; duas execuções ao mesmo tempo (PR e push) = 16 ≤ 20. Cache: 10 GB por repositório (Chromium ≈ 150 MB, `.next/cache` ≈ 100 MB, npm ≈ 100 MB).
- **Se o repositório ficar privado**: o plano gratuito dá **2.000 min/mês** (Linux), contando cada job arredondado para cima. Hoje: ≈ 17 min × ~100 execuções/mês ≈ **1.700 min** (já no limite). Depois: PR comum ≈ 12 min de
  trabalho somado (jobs em paralelo somam mais que a espera), completa ≈ 33 min. Medidas, nessa ordem: (1) reduzir a 2 fragmentos (`MAX_FRAGMENTOS` no workflow, uma linha); (2) pushes de `develop`
  só com fumaça + áreas do PR; (3) ligar o rótulo como única forma de completa em `develop`. Nada disso exige mudar o mapa.
- **Sem segredo novo**: as variáveis do Supabase local e as chaves de teste dos avisos continuam geradas **no job**, como hoje.

## D11. Login e dados por atalho nos testes

**Decisão**: `entrarCom(page, email, senha)` passa a pedir a sessão à API de autenticação do Supabase local (`/auth/v1/token?grant_type=password`) e a gravar o **cookie de sessão** no navegador do teste
(formato do `@supabase/ssr`: `sb-<host>-auth-token`, `base64-` + JSON em base64url, em pedaços de até 3180 caracteres), depois `page.goto("/")`. A versão pela tela vira **`entrarPelaTela`** e continua usada em
`entrar.spec.ts`, `cadastro*.spec.ts`, `recuperar-senha.spec.ts`, `aprovacao*.spec.ts` e quando o teste quer **ver erro de login** (`esperarSucesso=false` ou senha errada). Isso mantém **um teste por fluxo** pela tela.
Dados: o que já usa `clienteAdmin()` segue; preparo feito pela tela e que não é o objeto do teste migra para `clienteAdmin()`/API caso a caso (lista na tarefa).
**Risco**: se a versão do `@supabase/ssr` mudar o formato do cookie, o atalho falha em **todos** os testes de uma vez, com erro claro; um teste dedicado (`entrar-atalho.spec.ts`) prova que o atalho produz uma sessão que o app aceita.

## D12. Teste que só confere API → integração; `waitForTimeout` → condição

- **Candidatos** são buscados em `tests/e2e/*.spec.ts` por uso exclusivo de `request`/`clientePublico`/`clienteAdmin` sem `page`. Cada um só é movido/removido se **um teste de integração/pgTAP cobre o mesmo risco**;
  senão o teste de integração é escrito **antes** de remover o e2e. A correspondência vai em `correspondencia-testes.md` e no PR.
- **Esperas fixas**: 3 ocorrências (`vinculacao-email.spec.ts`, `estudos-desempenho.spec.ts`, `estudos-privacidade.spec.ts`); cada uma troca por espera de condição (rede ociosa, resposta, `expect.poll`) ou, onde o
  tempo **é** o objeto do teste (provar que nada mais aparece num intervalo), vira `expect.poll` com limite — explicado no comentário.

## D13. Independência entre arquivos

Dentro de um fragmento continua 1 worker e 1 banco; **a independência** é provada de três formas: (a) a execução da suíte completa **em fragmentos** é, por si só, uma ordem diferente da de hoje; (b) o PR de teste do
`quickstart.md` roda arquivos sozinhos; (c) um arquivo que falhar isolado é corrigido para criar o que precisa (`emailNovo`, `clienteAdmin`). A fumaça e cada área rodam **sem** os arquivos de outras áreas — se dependessem, falhariam já nos PRs de área.

## Medições feitas na implementação (PR #33, 2026-12-09)

| Execução | Total | Notas |
|---|---|---|
| 1ª (4 fragmentos) | ≈ 9,5 min | 5 testes dependiam de dados de outros arquivos (corrigidos) |
| 2ª | ≈ 7,9 min | verde; `install-deps` até 3 min |
| 3ª | **≈ 4 min 46 s** | verde, sem instáveis; testes 1:55 a 2:44 por fragmento; Supabase 55–65 s; build 6–9 s |

Build compartilhado (D5): com o build em 6–9 s por fragmento, **não compensa** (confirmado). `supabase start` continua sendo a maior etapa de preparo (≈ 1 min) e não tem cache que compense.
