# Plano de Implementação: Verificações Automáticas Mais Rápidas

**Branch**: `018-verificacoes-ci-rapidas` | **Data**: 2026-12-09 | **Status**: Planejada | **Spec**: [spec.md](spec.md)

**Entrada**: Especificação em `specs/018-verificacoes-ci-rapidas/spec.md`

## Resumo

Décima oitava funcionalidade, **sem nenhuma mudança no app**: só a forma de verificar. Hoje a CI é **um job sequencial de ~17 min** (medido em `15:35–15:52` de 2026-12-09): 1,5 min de
lint/tipos/unitários, ~1 min para subir o Supabase, ~1 min de pgTAP + integração, ~0,5 min de build, ~0,7 min instalando o Chromium e **12,4 min de e2e** (≈ 505 testes, um depois do outro, num único banco).

O desenho tem três alavancas, em ordem de ganho:

1. **Paralelismo por fragmentos**: a suíte e2e vira 4 jobs (cada um com seu Supabase e seu build), balanceados **por duração**; as verificações rápidas e os testes de banco/integração rodam
   **ao mesmo tempo**, em jobs próprios. O caminho crítico cai de ~17 min para ≈ 2,5 min de preparo + ≈ 3,2 min de e2e + ≈ 0,5 min de fechamento.
2. **Testes por área**: em PR para `develop`, só os e2e das áreas tocadas (+ fumaça) rodam; `main`, push e mudanças que afetam tudo rodam a suíte completa. Na dúvida, **completa**.
3. **Testes mais baratos**: login por atalho (cookie de sessão gerado pela API, sem digitar na tela), dados criados direto no banco, e2e que só conferem API passam para integração, esperas fixas viram esperas por condição.

> **O centro do desenho é: nenhuma proteção diminui.** Por isso o plano trata a **decisão de escopo** como código crítico (tem teste unitário, falha para o lado seguro, e um mapa com erro **reprova o PR**
> em vez de reduzir testes em silêncio), e o resultado final continua sendo **um único job obrigatório** com o nome de sempre (`verificar`), para a proteção de branch não precisar mudar.

Pontos centrais (detalhes em [research.md](research.md)):

- **Mapa de áreas** (D1) em `.github/mapa-de-areas.json`: áreas → caminhos de código, de banco e e2e; mais a lista dos caminhos "globais" (suíte completa) e dos "sem efeito no app" (documentação).
- **Decisão de escopo** (D2) em Node puro, **sem dependências** (`scripts/ci/`): roda num job leve **sem `npm ci`**, devolve `completa`, as áreas, os fragmentos e o resumo legível.
- **Fragmentos** (D3): partição gulosa por duração (maior primeiro) a partir de `.github/duracoes-e2e.json`; arquivo sem duração conhecida entra com um peso padrão; nº de fragmentos = ⌈segundos / 150⌉, de 1 a 4.
- **Resultado final único** (D4): job `verificar` com `needs` em todos e `if: always()`; só é verde se todos passaram (ou foram pulados **por desenho**).
- **Cache** (D5): Chromium (chave = versão do Playwright), `.next/cache` (chave = lockfile + fontes), npm (já existia). Imagens do Supabase e build compartilhado entre fragmentos: **registrados como "não compensa"** (medição em research.md).
- **Relatório** (D6): resumo de cada fragmento no `GITHUB_STEP_SUMMARY` (tempo, 20 mais lentos, **instáveis**), anotações `::warning` para instáveis, e tempo por etapa no job final.
- **Rótulo** `suite-completa` (D7) força a completa; **`concurrency`** cancela execuções antigas de PR (D8); push em `main` reaproveita a completa do PR quando a **árvore do commit é idêntica** (D9).

## Contexto Técnico

**Linguagem/Versão**: JavaScript (módulos `.mjs`, Node.js 22 LTS, **sem dependências**) para os scripts da CI; YAML do GitHub Actions; TypeScript 5.x para os testes. **Nada em `src/`.**

**Dependências principais**: as de sempre. **Nenhuma dependência nova.** Ações do GitHub: `actions/checkout@v4`, `actions/setup-node@v4`, `actions/cache@v4`, `actions/upload-artifact@v4` (todas oficiais e gratuitas) e `supabase/setup-cli@v1` (já usada).

**Armazenamento**: arquivos versionados: `.github/mapa-de-areas.json` e `.github/duracoes-e2e.json`. Cache do GitHub Actions (gratuito, 10 GB por repositório, expira em 7 dias sem uso).

**Testes**: Vitest para a decisão de escopo, a partição, o mapa (`tests/unit/ci/`); o resto é provado **rodando a própria CI** (PRs de teste do `quickstart.md`). Os e2e existentes continuam sendo o que prova o app.

**Plataforma alvo**: GitHub Actions, `ubuntu-latest` (hoje 4 vCPU, 16 GB, em repositório público).

**Tipo de projeto**: infraestrutura de verificação de uma aplicação web única (Next.js + Supabase).

**Metas de desempenho** (CS-001 a CS-003): PR comum ≤ 8 min (hoje 12–17); suíte completa ≤ 10 min; desvio entre fragmentos ≤ 20%.

**Restrições**: custo zero; nenhum segredo novo; pt-BR; **nenhum teste apagado sem cobertura equivalente**; migrações e produção não mudam; o job final mantém o nome `verificar`.

**Escala/Escopo**: ~105 arquivos e2e (≈ 505 testes), 154 arquivos pgTAP, 24 de integração, ≈ 20 áreas no mapa, 1 workflow reescrito, 5 scripts pequenos, 1 ADR, 1 relatório.

## Verificação da Constituição

*Portão: passar antes da pesquisa; reavaliar depois do desenho.*

| Princípio | Avaliação |
|---|---|
| I. Usabilidade, mobile-first e computador | **Sem efeito**: nenhuma tela muda (RF-033). Os e2e de celular **e** de computador continuam; o mapa lista os dois. |
| II. Simplicidade e YAGNI | **Atende, com um custo justificado**: scripts novos em Node puro (sem biblioteca, sem `npm ci` no job de escopo) em vez de uma ação de terceiros de "filtro de caminhos" (dependência externa que não entende o mapa de e2e). Sem abstração além do necessário. |
| III. Robustez onde importa | **Atende**: a decisão de escopo falha para o lado **seguro** (qualquer dúvida → suíte completa) e erro no mapa **reprova** o PR. |
| IV. Testes para regras críticas | **Atende**: a decisão de escopo é regra crítica da CI e tem teste unitário (arquivo desconhecido → completa; migração → completa; docs → só fumaça; partição cobre todos os arquivos). Conceitos (fragmento, cache, fumaça) são explicados no ADR e no CONTRIBUTING. |
| V. Privacidade | **Sem efeito**: nenhum dado novo; relatórios guardam só nomes de teste e tempos. |
| VI. Custo zero | **Atende**: só minutos gratuitos do GitHub (repositório público); a conta e o que muda se ficar privado estão em [research.md](research.md) D10. |
| VII. Documentação em pt-BR | **Atende**: ADR 0027, `docs/estrutura.md`, CONTRIBUTING, checklist do PR, relatório de tempos. |

Reavaliação depois do desenho: **sem violações**; Complexity Tracking vazio.

## Estrutura do Projeto

### Documentação (esta funcionalidade)

```text
specs/018-verificacoes-ci-rapidas/
├── plan.md
├── research.md                 # decisões D1 a D12, números medidos, o que não compensa
├── data-model.md               # formatos: mapa de áreas, durações, saída do escopo
├── quickstart.md               # como provar que funciona (PRs de teste e comandos)
├── contracts/
│   ├── mapa-de-areas.md        # esquema e regras do mapa
│   ├── decisao-de-escopo.md    # entradas, saídas e tabela de decisão
│   └── workflow-ci.md          # jobs, dependências, resultado final, rótulo
├── correspondencia-testes.md   # (criado na implementação) teste movido ↔ teste que cobre o mesmo risco
└── tasks.md
```

### Código-fonte (raiz do repositório)

```text
.github/
├── workflows/ci.yml            # reescrito: escopo → (rapidas ‖ banco ‖ e2e[1..4]) → verificar
├── mapa-de-areas.json          # NOVO: a fonte de verdade de "o que roda quando"
├── duracoes-e2e.json           # NOVO: segundos por arquivo e2e (equilibra os fragmentos)
└── pull_request_template.md    # NOVO: checklist do PR (inclui "área nova no mapa" e o rótulo)
scripts/ci/                     # NOVO: Node puro, sem dependências
├── lib/escopo.mjs              # funções puras: casar caminhos, decidir escopo, particionar
├── decidir-escopo.mjs          # lê o diff do Git, escreve outputs e o resumo
├── verificar-mapa.mjs          # confere mapa × arquivos existentes × e2e sem área
├── resumo-e2e.mjs              # tempos, 20 mais lentos e instáveis de um fragmento
├── resumo-tempos.mjs           # tempo por job e por etapa de uma execução
└── atualizar-duracoes.mjs      # refaz duracoes-e2e.json a partir dos resultados das execuções
tests/unit/ci/                  # NOVO: escopo.test.ts, mapa.test.ts, particao.test.ts
tests/e2e/ajuda/login.ts        # entrarCom passa a usar o atalho; entrarPelaTela mantém o caminho da tela
playwright.config.ts            # relator json + github em CI
docs/
├── decisions/0027-verificacoes-por-area.md
└── ci/relatorio-tempos.md      # antes × depois × meta
```

**Decisão de estrutura**: nada de pasta nova em `src/`; os scripts da CI ficam em `scripts/ci/` (ao lado de `scripts/auditoria/`) e a configuração (mapa, durações) em `.github/`, para que **qualquer
mudança neles conte como "mudança da CI" e rode a suíte completa** (D2).

## Acompanhamento de Complexidade

Sem violações a justificar.
