# Matriz de permissões: Histórico de atividades

| Quem | Ler lista/detalhe | Planilha | Gravar | Alterar/apagar |
|---|---|---|---|---|
| Administrador aprovado | tudo | sim (registra) | só pelas ações do app | **nunca** |
| Líder válido | só `ministerio_id` entre os que lidera | não | só pelas ações do app | **nunca** |
| Participante, pendente, recusada | nada (`sem_permissao` = tela inexistente) | não | só pelas ações do app | **nunca** |
| Visitante (sem login) | nada | não | não | **nunca** |
| `service_role` | nada direto | — | só como "Sistema", pelas funções internas | **nunca** |
| Cada pessoa | as próprias atividades, **só** pela cópia de "Meus dados" | — | — | — |

## Sabotagens (cada uma deve falhar; viram testes)

1. Administrador: `update`/`delete`/`insert`/`truncate` em `historico_atividades` pela API, por RPC e como `service_role`.
2. Participante e líder: `select` direto na tabela (sem permissão), `historico_listar` e `historico_detalhe` de outro ministério, `historico_exportar`.
3. Pessoa autenticada: chamar `historico_gravar`, `historico_limpar`, `historico_anonimizar`, `historico_gatilho`.
4. Registro com hora do aparelho: não existe parâmetro; teste confere `criado_em` ≈ `now()`.
5. `historico_registrar_entrada` com aparelho inventado, com `auth.uid()` vazio (anônimo).
6. Líder que perde a liderança: a próxima chamada recebe `sem_permissao`.
7. Forçar falha de registro (coluna inválida em `mudancas`): a ação desfaz e nada muda.
8. Varredura: nenhum registro contém telefone, sexo, senha, código, chave, IP nem User-Agent, mesmo mudando esses campos.
9. Excluir conta: nenhum registro mantém `autor_id`/`alvo_id` dela, e nenhum e-mail ou nome.
10. Limpeza: só apaga com mais de 24 meses; chamada de pessoa comum falha.
