# Modelo de Dados: Verificações Automáticas Mais Rápidas

Nenhuma tabela, coluna ou migração: esta funcionalidade **não toca o banco do app**. Os "dados" são três arquivos versionados e as saídas de um job.

## 1. Mapa de áreas — `.github/mapa-de-areas.json`

```jsonc
{
  "versao": 1,
  "fumaca": ["tests/e2e/entrar.spec.ts", "..."],        // roda em TODO PR (login, início, uma escala, um estudo)
  "globais": ["supabase/migrations/", "package.json"],   // qualquer coincidência → suíte completa
  "semEfeito": ["docs/", "specs/", "*.md"],              // não afeta o app: só fumaça + verificações rápidas
  "areas": [
    {
      "nome": "estudos",
      "obrigatoria": false,                                // true: escalas, permissões e login, quiz (constituição IV)
      "codigo": ["src/app/(app)/estudos/", "src/lib/estudos/", "src/components/EditorBlocos.tsx"],
      "banco":  ["supabase/tests/097", "..."],             // informativo: pgTAP e integração rodam sempre, inteiros
      "e2e":    ["tests/e2e/estudos-*.spec.ts"]
    }
  ]
}
```

Regras de validação (`verificar-mapa.mjs`, também no `npm test`): `nome` único; todo `codigo`/`e2e` casa **pelo menos um** arquivo existente; **todo arquivo `tests/e2e/**/*.spec.ts` casa em
pelo menos uma área**; toda entrada de `fumaca` existe; nenhum caminho global é também de área (evita decisão ambígua).

## 2. Durações — `.github/duracoes-e2e.json`

```json
{ "gerado_em": "2026-12-09", "padrao_segundos": 30, "arquivos": { "tests/e2e/entrar.spec.ts": 12.4 } }
```

Segundos medidos por arquivo (soma dos testes, tentativas incluídas). Arquivo ausente → `padrao_segundos`. Reescrito por `atualizar-duracoes.mjs`.

## 3. Saída do job `escopo`

| Saída | Tipo | Significado |
|---|---|---|
| `completa` | `true`/`false` | Roda a suíte e2e inteira |
| `motivo` | texto | Por quê (uma linha), para o resumo |
| `areas` | JSON (lista) | Áreas tocadas |
| `matriz` | JSON `{"include":[{"fragmento":1,"total":4,"arquivos":"a b c","estimativa":181}]}` | Entrada do `strategy.matrix` do e2e |
| `reaproveitar` | `true`/`false` | Pular tudo (só `push` em `main`, ver research D9) |

Mais um resumo em Markdown (`GITHUB_STEP_SUMMARY`) — formato em [contracts/decisao-de-escopo.md](contracts/decisao-de-escopo.md).
