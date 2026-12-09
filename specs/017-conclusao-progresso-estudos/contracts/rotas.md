# Contrato: telas e ações — Conclusão e Progresso dos Estudos

## Telas
| Rota | Quem | O que mostra |
|---|---|---|
| `/estudos` (existente) | conta aprovada | no topo, `ResumoProgresso` ("X de Y concluídos", barra, nota); filtro `c` = `todos` (padrão), `nao`, `sim` (combina com `f` e `q`); marca "✓ Concluído" nos itens |
| `/estudos/meu-progresso` (nova) | conta aprovada | resumo; "Não concluídos" e depois "Concluídos"; "Carregar mais" (`?limite=`); mensagens sem estudo e sem conclusão; botão "Limpar meu progresso" |
| `/estudos/meu-progresso/limpar` (nova) | conta aprovada | confirmação ("Limpar" / "Cancelar"); executa `limpar_meu_progresso` e volta para Meu progresso com aviso |
| `/estudos/[id]` (existente) | quem pode ler | `BotaoConclusao` no fim do conteúdo, antes do quiz; estado, data e aviso "Editado depois de concluir" |
| `/inicio` (existente) | conta aprovada | card de resumo com atalho "Continuar" e link "Meu progresso" |
| `/estudos/gerenciar/[id]` (existente) | quem gerencia | `TotaisConclusao`: "9 de 31 concluíram" ou "poucas pessoas para exibir totais" |
| `/meus-dados` (existente) | a própria pessoa | seção "Estudos concluídos" |
| `/privacidade` (existente) | todos | texto atualizado |

## Ações de servidor
| Ação | Entrada | Resultado |
|---|---|---|
| `alternarConclusao` | `estudoId`, `acao` (`marcar` / `desmarcar`) | `{ ok: true, concluidoEm: string \| null }` ou `{ ok: false, erro: string }` (mensagem em português; estudo ilegível: "Este estudo não está mais disponível.") |
| `limparProgresso` | (formulário da tela de confirmação) | redireciona com `?aviso=limpo` ou `?aviso=erro` |

## Navegação
`definicao.ts`: aba "Meu progresso" na área Estudos; rotas `/estudos/meu-progresso` (pai `/estudos`) e `/estudos/meu-progresso/limpar` (pai `/estudos/meu-progresso`). `permissoes.ts`: qualquer conta aprovada.
