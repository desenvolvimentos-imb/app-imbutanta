# Contrato: mapa de áreas

**Arquivo**: `.github/mapa-de-areas.json` · **Quem lê**: `scripts/ci/decidir-escopo.mjs`, `scripts/ci/verificar-mapa.mjs`, `tests/unit/ci/mapa.test.ts`.

## Casamento de caminhos

| Padrão | Casa |
|---|---|
| `src/lib/estudos/` (termina em `/`) | tudo dentro da pasta |
| `src/components/EditorBlocos.tsx` | esse arquivo (sem curinga = prefixo; `src/components/ItemInformativo.` com o ponto evita casar `ItemInformativoPublico`) |
| `tests/e2e/estudos-*.spec.ts` | `*` = qualquer texto **sem** `/` |
| `tests/e2e/**/*.ts` | `**` = qualquer texto, inclusive `/` |
| `src/app/(app)/estudos/` | os parênteses são **literais** (não há grupos de expressão regular) |
| `supabase/migrations/2026120412` | sem `/` no fim e sem curinga = **prefixo** do caminho |

Caminhos usam `/`, relativos à raiz, sem `./`.

## Regras de decisão (ordem)

1. Caminho em `globais` → **completa** (motivo: "mudança que afeta tudo: `<caminho>`").
2. Caminho em alguma `area.codigo` ou `area.e2e` → área tocada. Um arquivo pode ser de mais de uma área (todas contam).
3. Caminho em `semEfeito` → ignorado (só fumaça).
4. Senão → **não reconhecido → completa** (motivo: "arquivo fora do mapa: `<caminho>`").

Ordem real da decisão: **global > sem efeito > área**. Globais têm precedência sobre áreas e sobre `semEfeito`.

## Como acrescentar uma área nova (feature futura)

1. Acrescente um objeto em `areas` com `nome`, `codigo` (pastas de `src/app`, `src/lib`, componentes) e `e2e` (os arquivos de teste da área).
2. Rode `node scripts/ci/verificar-mapa.mjs`: ele lista arquivos de e2e sem área, nomes repetidos e padrões que não casam nenhum arquivo existente.
3. Se a área é de teste obrigatório pela constituição (escalas, permissões e login, quiz), `"obrigatoria": true`.
4. Preferir teste de **banco ou integração** a e2e para regra de dados (ver CONTRIBUTING, "Tempo da CI").
