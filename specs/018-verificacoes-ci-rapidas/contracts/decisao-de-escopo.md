# Contrato: decisão de escopo

## Entradas

| Entrada | De onde |
|---|---|
| Evento (`pull_request`, `push`) e branch de destino | variáveis do GitHub (`GITHUB_EVENT_NAME`, `GITHUB_BASE_REF`, `GITHUB_REF_NAME`) |
| Rótulos do PR | `github.event.pull_request.labels.*.name` (passados em `ROTULOS`) |
| Arquivos alterados | `git diff --name-status --find-renames <base>...<head>` |
| Mapa e durações | `.github/mapa-de-areas.json`, `.github/duracoes-e2e.json` |

## Tabela de decisão

| Situação | `completa` | e2e que rodam |
|---|---|---|
| `push` em `develop` ou `main` | sim | todos |
| PR para `main` | sim | todos |
| PR para `develop` com rótulo `suite-completa` | sim | todos |
| PR para `develop`, algum arquivo **global** | sim | todos |
| PR para `develop`, algum arquivo **não reconhecido** | sim | todos |
| PR para `develop`, falha ao listar arquivos / lista vazia | sim | todos |
| PR para `develop`, só áreas conhecidas | não | fumaça + e2e das áreas tocadas |
| PR para `develop`, só `semEfeito` | não | só a fumaça |

Verificações rápidas, pgTAP e integração rodam **em todos os casos**.

## Resumo exibido (modelo)

```text
## Escopo dos testes ponta a ponta
Resultado: **parcial** — áreas tocadas: estudos, quiz
| Grupo | Rodou? | Por quê |
|---|---|---|
| Verificações rápidas (lint, tipos, unitários) | sim | sempre |
| Banco (pgTAP) e integração | sim | sempre |
| Fumaça (4 arquivos) | sim | todo PR |
| Área estudos (9 arquivos) | sim | arquivos alterados: src/lib/estudos/editor.ts |
| Área escalas (3 arquivos) | não | nenhum arquivo alterado nela |
Fragmentos: 2 (estimativa 118 s e 121 s). Para rodar tudo, ponha o rótulo `suite-completa` no PR.
```

## Falha segura

Qualquer exceção do script termina com `completa=true` e o motivo "não foi possível decidir: <erro>". O job `escopo` **não** é opcional: se ele próprio falhar, o `verificar` falha.
