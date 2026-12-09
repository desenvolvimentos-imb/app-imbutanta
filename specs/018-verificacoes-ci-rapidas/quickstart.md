# Guia de Validação: Verificações Automáticas Mais Rápidas

## Pré-requisitos

Node 22, `gh` autenticado, Docker + Supabase local para os passos 4 e 5.

## 1. Os testes da decisão e do mapa (local, segundos)

```bash
npm test -- tests/unit/ci
node scripts/ci/verificar-mapa.mjs
```
Esperado: verde; o segundo comando lista 0 arquivos de e2e sem área e 0 caminhos inexistentes.

## 2. Decisões de escopo, sem CI (simulação local)

```bash
node scripts/ci/decidir-escopo.mjs --simular --base origin/develop --head HEAD
node scripts/ci/decidir-escopo.mjs --simular --arquivos "src/lib/estudos/editor.ts"          # parcial: estudos
node scripts/ci/decidir-escopo.mjs --simular --arquivos "supabase/migrations/x.sql"          # completa (global)
node scripts/ci/decidir-escopo.mjs --simular --arquivos "src/lib/inventada/novo.ts"          # completa (fora do mapa)
node scripts/ci/decidir-escopo.mjs --simular --arquivos "docs/estrutura.md"                  # só fumaça
```

## 3. Fragmentos equilibrados

```bash
node scripts/ci/decidir-escopo.mjs --simular --completa
```
Esperado: 4 fragmentos, estimativas com diferença ≤ 20% entre o maior e o menor, todos os arquivos `tests/e2e/**/*.spec.ts` presentes exatamente uma vez.

## 4. Um fragmento, local

```bash
npx supabase start && npm run build
CI=1 npx playwright test $(node scripts/ci/decidir-escopo.mjs --simular --completa --so-fragmento 1)
node scripts/ci/resumo-e2e.mjs test-results/resultado.json
```
Esperado: passa; o resumo mostra os 20 mais lentos e a lista de instáveis (vazia).

## 5. Na CI (PRs de teste, descartáveis)

| PR de teste | Esperado |
|---|---|
| muda só `src/lib/estudos/…` | parcial: fumaça + estudos; tempo ≈ metade do de hoje |
| muda uma migração (arquivo novo e vazio com comentário) | completa, 4 fragmentos |
| acrescenta `src/lib/nova-coisa/x.ts` | completa, motivo "arquivo fora do mapa" |
| muda só `docs/` | só fumaça |
| PR de `develop` para `main` | completa |
| rótulo `suite-completa` num PR parcial | passa a completa |
| dois commits seguidos | o primeiro é cancelado |
| quebra de propósito um e2e de uma área | `verificar` vermelho, anotação com fragmento e teste |

## 6. Relatório

Abrir `docs/ci/relatorio-tempos.md`: "antes", "depois", meta e se foi atingida.
