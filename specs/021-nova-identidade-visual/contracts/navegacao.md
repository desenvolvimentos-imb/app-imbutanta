# Contrato: navegação, abas e ações da área

Continua valendo tudo de [docs/navegacao-e-padroes.md](../../../docs/navegacao-e-padroes.md) e do contrato da 012. **Os cinco destinos, a ordem, os itens do menu da pessoa, os endereços e quem vê o quê não mudam.** `src/lib/navegacao/definicao.ts` continua sendo a **fonte única**; nenhuma tela guarda lista própria de links.

## 1. `ABAS` (antes e depois)

| Área | Hoje | Depois | Controle |
|---|---|---|---|
| `escalas` | Minhas escalas · Pedidos de troca · Disponibilidade | **igual**, com `rotuloCurto`: "Minhas", "Trocas", "Disponibilidade" | segmentado de 3 |
| `ministerios` | Meus ministérios · Todos os ministérios | **igual**, com `rotuloCurto`: "Meus", "Todos" | segmentado de 2 |
| `informativos` | Informativos · **Arquivados** | **só** Informativos | nenhum (1 opção) |
| `estudos` | Estudos · Trilhas · Meu progresso · **Arquivados** | Estudos · Trilhas · Meu progresso | segmentado de 3 |

Regra: **no máximo 3 abas por área** (a "regra de agrupamento" do documento da 012 ganha este limite). Mais que isso → as raras viram **link no fim da lista**.

### Links "Ver … arquivados"

- `/informativos`: no fim da lista, link-ação "Ver informativos arquivados" → `/informativos/arquivados`.
- `/estudos`: no fim da lista, link-ação "Ver estudos arquivados" → `/estudos/arquivados`.
- Os endereços **são os mesmos de hoje**; endereços salvos e antigos continuam abrindo a mesma tela.

## 2. `ROTAS`

| Padrão | Antes | Depois |
|---|---|---|
| `/informativos/arquivados` | `area: informativos`, `pai: /inicio` | `area: informativos`, **`pai: /informativos`** |
| `/estudos/arquivados` | `area: estudos`, `pai: /inicio` | `area: estudos`, **`pai: /estudos`** |

Consequência: `abasDe("/informativos/arquivados")` deixa de devolver abas; essas duas telas passam a ser **internas** (Voltar com o nome da lista, sem controle segmentado). O Voltar e a trilha continuam vindo do mapa, sem código extra. As demais linhas **não mudam**.

## 3. `ACOES_DA_AREA`

| Ação | `quem` | `flutuante` (novo) | Apresentação |
|---|---|---|---|
| "Novo informativo" | `decide` | **sim** | < 1024 px: botão flutuante com ícone e texto · ≥ 1024 px: botão primário na linha do título |
| "Gerenciar" (informativos e estudos) | `decide` | não | ≥ 1024 px: botão secundário ao lado de "Novo" · < 1024 px: link-ação na linha do título |
| "Novo estudo" | `decide` | **sim** | como "Novo informativo" |
| "Gerenciar trilhas" | `decide` | não | como "Gerenciar" |
| "Novo ministério" | `administra` | não | botão primário na linha do título, em qualquer largura |

`acoesDaArea(area, contexto)` (`menu.ts`) **não muda**: devolve só o que a pessoa vê hoje. Esconder não é segurança; o banco decide.

## 4. Nomes acessíveis (não mudam)

| Elemento | Nome acessível |
|---|---|
| Navegação principal | `nav` "Principal"; cada destino com o rótulo completo; atual com `aria-current="page"` |
| Abas | `nav` "Abas de Escalas" / "Abas de Ministérios" / "Abas de Estudos"; cada opção com o **nome completo** (`aria-label`), mesmo quando o texto visível é curto |
| Ações | links "Novo informativo", "Novo estudo", "Novo ministério", "Gerenciar", "Gerenciar trilhas" |
| Menu da pessoa | botão com as iniciais e `aria-expanded`; itens e "Sair" como hoje |
| Sino | link para `/avisos` com texto equivalente do contador |

## 5. Subseletores

"Próximas / Passadas" em `/minhas-escalas` passa a usar `Segmentado` de 2 opções, **mantendo** `<nav aria-label="Período">`, os textos e o `aria-current`. O mesmo vale para "Todos / Não lidos" em Avisos (que já é um filtro, não uma aba).

## 6. Barra fixa de ação × barra inferior

A `<nav aria-label="Principal">` fica oculta **abaixo de 1024 px** quando existe um elemento `[data-barra-de-acao]` na tela (CSS `:has()`, sem JavaScript e sem lista de rotas). Telas que renderizam `BarraDeAcao`: leitura (estudo, informativo, trilha, termos e privacidade), formulários de criar e editar, resposta de disponibilidade, quiz (pergunta e resultado) e cadastro. A partir de 1024 px a coluna lateral continua e a barra de ação vira a fileira de botões no fim do formulário.
