# Contrato do telefone: validação, mensagens e normalização

Vale para o cadastro, "Complete seu cadastro" e "Minha conta". Código em `src/lib/telefone/` (app) e função `validar_telefone` (banco); as duas devem concordar (teste de
exemplos por país, [research D5](../research.md)).

## 1. Entrada e formato guardado

- **Modo brasileiro (padrão)**: a pessoa digita ou cola; o campo mostra `(11) 95673-2628`. Guardado: `+5511956732628`, país `BR`.
- **Modo "Meu número é de outro país"**: a pessoa escolhe o país (lista com `+código`, Brasil primeiro, depois ordem alfabética em português) e digita o número
  nacional completo (com código local, se o país usar). Guardado: `+<código do país><número nacional>`, país ISO escolhido.
- Colar: aceita espaços, traços, pontos, parênteses e o prefixo `+55`, `0055` ou `55` quando sobra para um DDD válido (ver §3); no modo internacional, aceita colar com o `+`
  e o código do país (se o código colado confere com o país escolhido, é removido do campo; se confere com outro país, a mensagem de "país" é dada).
- Alternar de modo **preserva** o texto de cada modo (estado local por modo, RF-017).

## 2. Regras

### Brasil

| Regra | Detalhe |
|---|---|
| Só dígitos | letras e símbolos fora a pontuação aceita → `formato` |
| Tamanho | 11 dígitos no nacional (DDD + 9 + 8); outro tamanho → `tamanho` |
| DDD | um dos DDDs existentes: 11–19, 21, 22, 24, 27, 28, 31–35, 37, 38, 41–49, 51, 53–55, 61–69, 71, 73–75, 77, 79, 81–89, 91–99 (lista única em `ddds-br`) → senão `ddd` |
| Celular | terceiro dígito `9`; começando por 2 a 8 é fixo → `fixo` |
| Repetidos | todos os dígitos iguais (ex.: 11 99999-9999) ou o número de 8 dígitos todo igual → `repetido` |

### Outros países

| Regra | Detalhe |
|---|---|
| País existe | `ddi` em `paises_telefone` → senão `pais` |
| Tamanho possível | nacional com tamanho dentre os possíveis do país → senão `numero` (ou `codigo_local` quando os dígitos iniciais não formam um código de área ou de operadora válido para o país) |
| Celular | se `distingue_celular`, casa o padrão de celular → senão `fixo` |

O app decide entre `codigo_local` e `numero` com a biblioteca (`isPossible` e `getType`); o banco devolve o motivo geral `numero` (o código fino é só mensagem de tela, não regra).

## 3. Mensagens (português, sempre com o exemplo do formato)

| Motivo | Mensagem (modelo) |
|---|---|
| `formato` | "O telefone só pode ter números. Exemplo: (11) 95673-2628." |
| `tamanho` (BR) | "Faltam ou sobram dígitos. Use o DDD e o número com 9 dígitos. Exemplo: (11) 95673-2628." |
| `ddd` | "O DDD informado não existe. Confira os dois primeiros números. Exemplo: (11) 95673-2628." |
| `fixo` (BR) | "Este parece um telefone fixo. Informe o celular que você usa no WhatsApp, com o 9 na frente. Exemplo: (11) 95673-2628." |
| `repetido` | "Este número não parece verdadeiro (dígitos repetidos). Exemplo: (11) 95673-2628." |
| `pais` | "Escolha o país do número na lista." |
| `codigo_local` | "O código de área ou de operadora não existe nesse país. Confira o começo do número. Exemplo: +351 912 345 678." (exemplo do país escolhido) |
| `numero` | "O número não tem o tamanho ou o formato usado em <país>. Exemplo: <exemplo do país>." |
| `fixo` (internacional) | "Este número parece fixo. Informe o celular que você usa no WhatsApp." |
| vazio | "Informe o seu telefone (WhatsApp). Ele é necessário para os líderes falarem com você sobre escalas." |

O exemplo de cada país vem da biblioteca (`getExampleNumber`, tipo celular), formatado.

## 4. Exibição

- Brasil: `(11) 95673-2628`. Outros países: formato internacional da biblioteca (`+351 912 345 678`).
- Link do WhatsApp: `https://wa.me/<E.164 sem o +>` (ex.: `https://wa.me/5511956732628`).

## 5. Acessibilidade do campo

- Rótulo visível ("Telefone (WhatsApp)"), `type="tel"`, `inputmode="numeric"` no modo brasileiro, `autocomplete="tel-national"`.
- O exemplo e a explicação ("para que serve e quem vê") ligados por `aria-describedby`; o erro por `aria-describedby` e `aria-invalid`, anunciado (`role="alert"` no resumo).
- A máscara só **reformata** o texto ao digitar/colar; **não** bloqueia as teclas de edição (Backspace, Delete, setas, Tab, Ctrl/Cmd+A/C/V) e preserva a posição do cursor.
- A lista de países é um `<select>` nativo com rótulo "País do número".
- A caixa "Meu número é de outro país" é um `checkbox` com rótulo; ao marcá-la o foco permanece nela e o campo novo é anunciado.
