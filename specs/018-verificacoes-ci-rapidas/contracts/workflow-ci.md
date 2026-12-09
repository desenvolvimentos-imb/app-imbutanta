# Contrato: workflow de CI

Arquivo: `.github/workflows/ci.yml`.

## Gatilhos

`pull_request` (`opened`, `synchronize`, `reopened`, `labeled`, `unlabeled`) para `develop` e `main`; `push` em `develop` e `main`.

## Jobs

| Job | Depende de | Faz | Roda quando |
|---|---|---|---|
| `escopo` | — | `decidir-escopo.mjs` e `verificar-mapa.mjs` | sempre |
| `rapidas` | `escopo` | `npm ci`, lint, tipos, unitários (inclui os testes do mapa) | sempre (exceto `reaproveitar`) |
| `banco` | `escopo` | Supabase local, pgTAP, integração | sempre (exceto `reaproveitar`) |
| `e2e` (matriz `fragmento`) | `escopo` | Supabase local, build, Chromium, `playwright test <arquivos do fragmento>`, resumo | sempre (exceto `reaproveitar`); `fail-fast: false` |
| `verificar` | todos | confere resultados e escreve o tempo por etapa | sempre (`if: always()`) |

`verificar` é verde **somente se** `escopo`, `rapidas`, `banco` e `e2e` forem `success` (ou, no caso `reaproveitar=true`, `skipped`).

## Concorrência

`group: ci-<nº do PR ou ref>`; `cancel-in-progress` só em `pull_request`.

## Variáveis de ambiente e segredos

Nenhum segredo. `GITHUB_TOKEN` (somente leitura) é usado pelo `gh` na decisão de reaproveitamento. As chaves de teste dos avisos continuam geradas no próprio job.

## Artefatos

| Nome | Quando | Conteúdo |
|---|---|---|
| `duracoes-fragmento-N` | sempre | JSON de durações por arquivo (poucos KB) |
| `falha-fragmento-N` | só em falha | `resultado.json` e `trace.zip` do fragmento |
