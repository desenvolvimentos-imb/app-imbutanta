# Contrato das rotas (020)

| Rota | Quem | Comportamento |
|---|---|---|
| `GET /relatorios` | administrador ou quem lidera ao menos um ministério ativo | Página com filtros e esqueleto; lista os escopos permitidos (`ministerios_que_lidero()` ou todos para o administrador). Quem não decide: `notFound()` (igual a página inexistente). |
| `GET /relatorios/dados?escopo=<uuid\|todos>&periodo=<chave>&de=&ate=&bloco=resumo\|detalhes` | idem | JSON do bloco. `todos` só para administrador. Erros: 404 (sem permissão ou inexistente, **igual**), 400 (`periodo_invalido`), 500 com mensagem genérica. `Cache-Control: no-store`. **Não registra** escopo, pessoa nem período em log. |
| `GET /relatorios/planilha?…` | idem | CSV UTF-8 com BOM, separador `;`, nome `relatorio-<escopo>-<de>-<ate>.csv`. **Sem** equilíbrio e sem nomes de pessoas. |
| `GET /relatorios/imprimir?…` | idem | Página limpa (sem casco/menus), `@media print`, botão "Imprimir / salvar em PDF". **Sem** equilíbrio e sem nomes de pessoas. |

Chaves de período: `este-mes`, `mes-passado`, `ultimos-3-meses`, `personalizado` (com `de` e `ate` no formato `AAAA-MM-DD`). O servidor calcula as datas (D3) e o banco revalida.

Navegação: item "Relatórios" no menu da pessoa (`quem: "decide"`), rota em `ROTAS` com área `null` e pai `/inicio`.
