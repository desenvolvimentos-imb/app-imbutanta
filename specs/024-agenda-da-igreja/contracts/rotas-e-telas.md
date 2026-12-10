# Contrato de telas e navegação: Agenda da Igreja

## 1. Navegação (`src/lib/navegacao/definicao.ts`)

- `AreaId`: `"informativos"` → `"igreja"`. `DESTINOS`: `{ id: "igreja", rotulo: "Igreja", href: "/agenda" }` na 3ª posição. Continuam **cinco** destinos.
- `ABAS.igreja`: `Agenda` (`/agenda`, primeira) e `Informativos` (`/informativos`). Informativos arquivados continua link no fim da lista.
- `ACOES_DA_AREA.igreja`: "Novo evento" (`/agenda/gerenciar/novo`, `decide`, `flutuante`, aba Agenda), "Gerenciar agenda" (`/agenda/gerenciar`, `decide`, aba Agenda), "Novo informativo" e "Gerenciar" (aba Informativos). Campo novo `abas?: string[]` (prefixos de rota) para filtrar por aba.
- Todas as rotas `/informativos…` passam a `area: "igreja"`; **endereços intactos**.

## 2. Rotas

| Padrão | Rótulo | Área | Pai | Quem |
|---|---|---|---|---|
| `/agenda` | Agenda | igreja | `/inicio` | conta aprovada |
| `/agenda/[ocorrenciaId]` | Evento | igreja | `/agenda` | quem vê (senão 404) |
| `/agenda/[ocorrenciaId]/evento.ics` | (arquivo, fora do mapa de páginas) | — | — | quem vê (senão 404) |
| `/agenda/gerenciar` | Gerenciar agenda | igreja | `/agenda` | administrador ou líder |
| `/agenda/gerenciar/novo` | Novo evento | igreja | `/agenda/gerenciar` | administrador ou líder |
| `/agenda/gerenciar/[eventoId]` | Editar evento | igreja | `/agenda/gerenciar` | quem gerencia (senão 404) |

`permissoes.ts`: `/agenda/gerenciar` em `ADMINISTRADOR_OU_LIDER`; `/agenda` e filhas, conta aprovada. Esqueleto (`forma-esqueleto.ts`): `/agenda` cartões; `/agenda/[id]` leitura; `/agenda/gerenciar` tabela; `/agenda/gerenciar/(novo|[id])` formulário.

## 3. Parâmetros de `/agenda`

| Parâmetro | Valores | Efeito |
|---|---|---|
| `mes` | `AAAA-MM` (padrão: mês atual de Brasília) | mês da grade |
| `filtro` | `todos` (padrão), `meus`, `igreja`, `m:<id>` | lista e grade |
| `dias` | 30 (padrão), 60, 90… | janela da lista a partir de hoje ("Carregar mais") |
| `anteriores` | `1` | últimos 30 dias antes de hoje |

Valor inválido cai no padrão, sem erro. A escolha Lista/Mês fica em `localStorage` (`agenda:visao`); sem escolha, CSS decide (Lista < 1024 px, Mês ≥ 1024 px).

## 4. Comportamentos de tela

- **Lista**: grupos por dia ("Hoje", "Amanhã", depois `dia da semana, dd de mês`), cartão com horário (ou "Dia inteiro"), título, tipo (símbolo + texto), local, ministério ("Igreja toda" quando nulo) e a marca "Cancelado". Vazio: texto explicativo e, para quem gerencia, "Novo evento".
- **Mês**: `role="grid"`; célula com número do dia, marca de evento (símbolo + contagem) e, em ≥ 1024 px, até 3 títulos e "+N". Setas, `Home`/`End`, `PageUp`/`PageDown`, Enter. Celular: tocar no dia abre a lista dele abaixo da grade.
- **Detalhe**: título, tipo, data e horário, local, ministério, descrição (texto + links `https`), "editado em", regra ("Repete toda semana", "A cada 2 semanas", "Todo mês no mesmo dia") e "Ocorrência de dd/mm", "Adicionar ao meu calendário", linha de reações, bloco de presença quando pedida. Ações de gestão (Editar, Cancelar, Excluir) só a quem gerencia.
- **Reações**: 5 botões `aria-pressed` com emoji e nome visível em texto; ao tocar: indicador "enviando" naquele botão, depois o total novo; falha: estado anterior + "Tentar de novo". "Quem reagiu" abre uma lista com nomes por reação.
- **Presença**: "Vou" / "Não vou" no mesmo padrão; totais para todos; "Quem respondeu" só para quem gerencia.
- **Formulário**: campos do spec; aviso fixo sobre dados de terceiros e de crianças; seletor de repetição com data final obrigatória e contador "Serão criadas N ocorrências (máximo 60)"; botão "Prévia" mostra o `DetalheDoEvento` com os valores digitados; "Avisar a igreja" desmarcado por padrão; pergunta de escopo ("Só esta ocorrência" / "Todas") ao salvar ou cancelar um evento que se repete; conflito de versão mantém o texto e oferece "Ver a versão atual" e "Salvar mesmo assim" (reaplica sobre a versão nova).
- **Início**: `CartaoProximosEventos` (até 3 em 14 dias, link "Ver agenda"; vazio: "Nenhum evento nos próximos 14 dias").

## 5. Textos de aviso (`src/lib/avisos/mensagem.ts`)

| Tipo | Frase |
|---|---|
| `evento_novo` | "Novo evento na agenda: {titulo}, {data}." |
| `evento_alterado` | "Evento alterado: {titulo}, agora {data} às {horario}." |
| `evento_cancelado` | "Evento cancelado: {titulo}, {data}." |
| `lembrete_evento_vespera` | "Amanhã: {titulo} às {horario}." (sem horário: "Amanhã: {titulo}.") |

Texto do aparelho (`texto-aparelho.ts`): genérico, só pelo tipo ("Há novidade na agenda da igreja."), nunca título nem nome.
