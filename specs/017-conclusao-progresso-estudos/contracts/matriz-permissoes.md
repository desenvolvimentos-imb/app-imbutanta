# Matriz de permissões: Conclusão e Progresso dos Estudos

A fonte de verdade é o **banco**. Atores de teste (os mesmos da 010/011): administrador, líder do ministério do estudo, participante do ministério, participante de **outro** ministério, líder de outro ministério, ex-participante, pendente, recusada, acesso removido, visitante.

## §1 Conclusões (dado pessoal)
| Ação | Dona | Outra pessoa (inclui líder e administrador) | Visitante/pendente |
|---|---|---|---|
| Ler as próprias conclusões | ✅ | — | ❌ (nada) |
| Ler conclusões de outra pessoa (tabela, visão, função, `meus_dados`) | — | ❌ (0 linhas) | ❌ |
| Inserir/alterar/apagar direto na tabela | ❌ | ❌ | ❌ |
| Marcar (estudo publicado que pode ler) | ✅ | — | ❌ |
| Marcar estudo que não pode ler / inexistente | ❌ `estudo_indisponivel` (igual) | — | ❌ |
| Desmarcar / limpar | só as próprias | só as próprias (nunca de outra pessoa) | ❌ |

## §2 Progresso
| Situação do estudo para a pessoa | Aparece na lista? | Conta no total? | Conclusão |
|---|---|---|---|
| Publicado, pode ler | sim | sim | conta nos concluídos |
| Rascunho / arquivado | não | não | guardada |
| Excluído | não | não | apagada |
| Exclusivo de ministério que a pessoa deixou | não | não | guardada; volta ao retornar |
| De outro ministério | não (nunca o título) | não | — |

## §3 Totais da liderança
| Quem | Vê |
|---|---|
| Administrador | totais de qualquer estudo |
| Líder do ministério do estudo | totais dos estudos do seu ministério |
| Líder de outro ministério / participante / demais | `sem_permissao` |
| Qualquer um | nunca nomes, lista, progresso individual ou ranking |
| Estudo com < 5 pessoas com acesso | `{"suficiente": false}` sem nenhum número |

## §4 Regras testáveis
- **C1** só a dona lê (inclui administrador e líder; controle positivo: a dona lê).
- **C2** marcar exige estudo publicado e legível; negativas idênticas (inexistente × proibido × rascunho × arquivado).
- **C3** marcar duas vezes, ou em paralelo, deixa uma linha e a data da primeira.
- **C4** desmarcar só apaga a própria.
- **C5** limpar só apaga as próprias.
- **C6** totais: só gestor do estudo; < 5 sem números; `concluiram <= com_acesso`; sem nomes.
- **C7** progresso muda com rascunho, arquivar, excluir, sair e voltar ao ministério (conclusão preservada).
- **C8** excluir estudo e excluir conta apagam as conclusões.
- **C9** nenhuma escrita direta na tabela.
- **C10** nenhum gatilho, aviso, visão ou função (além das deste contrato) lê `conclusoes_estudo`.
- **C11** `meus_dados()` traz só as da própria pessoa; título só do que ela pode ler.
- **C12** `estudos_com_progresso` e `resumo_progresso` nunca revelam título ou contagem de estudo ilegível.

## §5 Camadas de prova
pgTAP 147 a 153 (tabela e acesso; marcar/desmarcar/limpar; progresso e mudanças de acesso; totais e limiar; privacidade e `meus_dados`; varredura C10; compatibilidade), integração com sessões reais (`tests/integration/progresso-*.test.ts`: acesso pela API, concorrência), e2e (`tests/e2e/progresso-*.spec.ts`).

## §6 Sabotagens (o teste TEM de ficar vermelho)
- **S1** tirar `pessoa_id = auth.uid()` da política → C1 falha.
- **S2** tirar o filtro `situacao = 'publicado'` / `pode_ler_estudo` de `marcar_conclusao_estudo` → C2 falha.
- **S3** baixar o limiar de 5 para 1 → C6 falha.
- **S4** tirar o `on delete cascade` do estudo ou da pessoa → C8 falha.
- **S5** `meus_dados()` sem checar `pode_ler_estudo` → C11 falha.
