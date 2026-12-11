# Contrato do banco: contadores de instalação

## `registrar_evento_instalacao(p_sistema text, p_navegador text, p_evento text) → boolean`

- `security definer`, `search_path = public`; execução só para `authenticated`; exige conta aprovada (`auth.uid()` com perfil aprovado), senão `sem_permissao`.
- Valores fora do conjunto da tabela → `valor_invalido` (nada é gravado).
- Soma 1 em `(hoje_sp(), sistema, navegador, evento)` (`insert … on conflict do update`). **Teto**: 300 por linha e 2 000 no dia; acima disso devolve `false` e não grava. Devolve `true` ao contar.
- Não recebe nem guarda identificador de pessoa, aparelho, endereço de rede nem texto do navegador.

## `relatorio_instalacao_app() → table (sistema text, navegador text, evento text, total integer)`

- `security definer`; começa por `exigir_acesso_relatorio(null)` (só administrador; líder, participante, pendente e visitante recebem `sem_permissao`).
- Soma, por `(sistema, navegador, evento)`, os últimos 30 dias de Brasília (`dia >= hoje_sp() - 29`), em ordem fixa (evento, sistema, navegador).

## Matriz de acesso

| Ator | `registrar_evento_instalacao` | `relatorio_instalacao_app` | Tabela direta |
|---|---|---|---|
| Administrador | ✅ | ✅ | ❌ |
| Líder / participante aprovado | ✅ | ❌ `sem_permissao` | ❌ |
| Conta pendente / recusada | ❌ `sem_permissao` | ❌ | ❌ |
| Visitante (`anon`) | ❌ | ❌ | ❌ |

Regras de teste: **A1** valores fora do previsto são recusados; **A2** teto por linha; **A3** teto do dia; **A4** só administrador lê; **A5** `anon` e pendente não gravam; **A6** a tabela não tem permissão para ninguém. **Sabotagens**: S1 (trocar a conferência de administrador na leitura), S2 (remover o teto), S3 (dar `select` na tabela a `authenticated`): cada uma deve deixar um teste vermelho.
