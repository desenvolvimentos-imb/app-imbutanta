# Contrato de textos e símbolos

## Texto antes de ativar as notificações no aparelho (RF-020)

Exatamente (aspas retas externas fazem parte do texto no final):

> Vamos mostrar uma notificação curta na tela quando algo acontecer com você, como uma escala nova ou um pedido de troca. Ela diz só o assunto; os detalhes ficam no app. Para desligar, use "Remover".

Fica em `AtivarNotificacoesNoAparelho.tsx` (função `Explicacao`). Não contém nome de pessoa nem título (promessa: só o assunto). Teste: o e2e `notificacoes-aparelho.spec.ts` confere o texto; unitário de varredura confere "só o assunto" e ausência de variáveis de nome/título.

## Frases removidas (RF-019)

Não podem existir em `src/` (varredura): "continua funcionando por inteiro", "continua funcionando pelo navegador", "você já usa o app pelo navegador". Lugares: `instalar/page.tsx`, `lib/instalacao/mensagens.ts` (`conviteCorpo`, `computadorCorpo`). O que fica: o que a pessoa ganha ao instalar e como fazer; o título "O guia é para celular e tablet" e "Instale o app no seu aparelho" continuam.

## Tipos de evento (RF-021)

| Tipo | Antes | Ícone |
|---|---|---|
| culto | ◆ | `cruz` |
| reuniao | ● | `pessoas` |
| estudo | ■ | `livro` |
| especial | ★ | `estrela` |
| outro | ▲ | `calendario` |

Aparece na lista (`CartaoEvento`), no mês (`GradeDoMes`), no detalhe (`DetalheDoEvento`) e na gestão (`agenda/gerenciar`); o `<option>` do formulário fica só com o nome. O ícone é decorativo (`aria-hidden`); o nome do tipo continua em texto onde já estava e ganha `sr-only` onde havia só o símbolo.

## Demais símbolos (RF-022)

| Onde | Antes | Depois |
|---|---|---|
| Trilhas (gestão, "Comece por aqui") | ★ | `Icone estrela` + texto |
| Reação minha, presença minha | ✓ | `Icone confirmar` + texto/`aria-pressed` já existentes |
| Visão geral dos ministérios | ⓘ | `Icone informacao` |
| Regras (obrigatória / preferência) | ■ / ◇ | dois ícones distintos + texto "Obrigatória"/"Preferência" |
| `rotuloItem` do quiz | "✓"/"✗" em `simbolo` | campo removido (nunca lido) |

Varredura: nenhum `◆ ● ■ ▲ ★ ✓ ✗ ⓘ ◇` em `.ts/.tsx` de `src/`, exceto em comentários.
