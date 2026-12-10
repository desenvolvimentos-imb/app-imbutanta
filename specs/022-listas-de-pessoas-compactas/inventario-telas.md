# Inventário de Telas com Listas de Pessoas (022)

Conferido no código em 2026-12-10. Todas as linhas "Alterar" são tratadas nesta funcionalidade.

| # | Tela / bloco | Arquivo | Quem vê | Ação por pessoa | Hoje | Decisão | Nova apresentação |
|---|---|---|---|---|---|---|---|
| 1 | Meus ministérios | `meus-ministerios/page.tsx` | todos | ler | nomes dentro do cartão | Alterar | Cartão-resumo |
| 2 | Participantes do ministério | `ListaParticipantes.tsx` | admin, líder, participantes | promover, rebaixar, remover, WhatsApp | cartão por pessoa | Alterar | Tabela + linha compacta + folha |
| 3 | Usuários (3 grupos) | `usuarios/lista.tsx` | admin | papel, remover/reaprovar/restaurar, WhatsApp | cartão por pessoa | Alterar | Tabela + linha compacta + folha |
| 4 | Cadastros pendentes | `aprovacoes/fila.tsx` | admin | aprovar/recusar | cartão | Alterar | Cartão com busca e Mostrar mais |
| 5 | Pedidos de entrada (Aprovações e página do ministério) | `aprovacoes/pedidos.tsx` | admin; líder | aceitar/recusar | cartão | Alterar | Cartão com busca e Mostrar mais |
| 6 | Respostas por pessoa (tabela) | `TabelaDisponibilidade.tsx` | líder, admin | ler, corrigir | linha por pessoa | Alterar | Busca e Mostrar mais |
| 7 | Preencher ou corrigir respostas | `PreencherResposta.tsx` | líder, admin | formulário | bloco por pessoa | Alterar | Fila de linhas sob demanda |
| 8 | Sexo dos participantes (Louvor) | `ListaSexoLeitura.tsx` | líder, admin | ler | linha em cartão | Alterar | Tabela + linha compacta |
| 9 | Funções e aptidões | `EditorAptidoes.tsx` | líder, admin | formulário | cartão com formulário | Alterar | Fila de linhas sob demanda |
| 10 | Buscar pessoa para adicionar | `BuscaPessoa.tsx` | líder, admin | adicionar | cartão por resultado | Alterar (leve) | Linhas compactas com "Adicionar" |
| 11 | Relatório de participações do Louvor (mês) | `TabelaRelatorio.tsx` | líder, admin | ler | já era tabela (md+); um cartão por pessoa no celular | Alterar (leve) | Linhas dentro de um cartão no celular; tabela como antes |
| 12 | Equilíbrio das escalas | `EquilibrioEscalas.tsx` | quem vê as escalas | ler | já é uma linha por pessoa, sem cartão | Sem mudança | já é compacta (não entra em planilha nem impressão) |
| — | Visão por data; grupos familiares; dependências; exceções de acúmulo | vários | líder, admin | seleção em formulário | — | Sem mudança | não são listas de pessoas com ações |
