# Modelo de dados: Acabamento visual e padronização das telas

**Nenhuma tabela, coluna, função, política ou migração é criada ou alterada.** Esta funcionalidade só muda apresentação.

## Dado guardado no aparelho (não no servidor)

| Chave (`localStorage`) | Valores | Padrão | Quem grava | Quem lê |
|---|---|---|---|---|
| `im-butanta:tema` | `claro`, `escuro`, `automatico` | ausente = `claro` | `SeletorDeTema` (Conta) | script em linha do `<head>` (antes do primeiro quadro) e `AplicarTema` |

- Valor desconhecido ou `localStorage` indisponível (navegação privativa, bloqueio) → tratado como `claro`.
- Não vai para a conta, não aparece em "Meus dados" e não entra em `src/lib/meus-dados/registro.ts` (não é dado ligado a uma pessoa no servidor); a página de privacidade ganha uma linha dizendo que a preferência fica só no aparelho.
- O resultado aplicado fica no atributo `data-tema` (`claro` | `escuro`) do `<html>`; `automatico` nunca aparece nesse atributo, é sempre resolvido.

## Dados removidos

- Propriedade `simbolo` do retorno de `rotuloItem` (`src/lib/quiz/pontuacao.ts`): era só um valor em memória, nunca lido por tela; não há coluna `simbolo` no banco.

## Dados reinterpretados (sem mudar o armazenamento)

- `DADOS_DO_TIPO` (`src/lib/agenda/tipos.ts`): `simbolo` (caractere) vira `icone` (nome de ícone). O tipo de evento guardado no banco (`culto`, `reuniao`, `estudo`, `especial`, `outro`) não muda.

## Entidades de apresentação (sem persistência)

- **Opção de filtro**: `{ rotulo, href, atual }`, montada no servidor a partir das mesmas funções de endereço de hoje.
- **Coluna do relatório**: `{ rotulo, numerica?, largura? }`, usada por `EnvelopeDeTabela`.
