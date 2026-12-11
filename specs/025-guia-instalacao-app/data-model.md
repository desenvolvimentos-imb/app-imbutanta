# Modelo de Dados: Guia de Instalação do App

## No banco (1 tabela)

### `instalacao_contadores`

| Coluna | Tipo | Regra |
|---|---|---|
| `dia` | date | dia de Brasília (`hoje_sp()`) |
| `sistema` | text | `android`, `ios`, `outro` (`check`) |
| `navegador` | text | `chrome`, `safari`, `samsung`, `firefox`, `edge`, `opera`, `embutido`, `outro` (`check`) |
| `evento` | text | `guia_visto`, `instalacao_confirmada` (`check`) |
| `total` | integer | ≥ 0, no máximo 300 por linha |

Chave primária `(dia, sistema, navegador, evento)`. **Nenhuma coluna de pessoa, conta, aparelho, endereço de rede ou texto do navegador.** RLS ligada, sem política e sem permissão para `anon` e `authenticated`: só as funções (security definer) leem e escrevem.
Classificação em `registro.ts`: `SEM_DADOS_PESSOAIS`.

## No aparelho (`localStorage`, chave `imbutanta:instalacao:v1`)

| Campo | Tipo | Significado |
|---|---|---|
| `dispensadoEm` | data/hora ISO ou vazio | quando a pessoa dispensou o cartão (volta após 30 dias) |
| `naoQuero` | boolean | escolheu "Não quero instalar" (nunca mais volta) |
| `instalado` | boolean | o app foi aberto em tela cheia (ou o navegador avisou a instalação) |
| `confirmacaoVista` | boolean | a mensagem "Pronto!" já foi mostrada |
| `confirmacaoEnviada` | boolean | a instalação já foi contada |

Valor inválido ou ausente = estado vazio.

## Transições do convite

`visível` → (dispensar) → `escondido 30 dias` → `visível`; qualquer estado → (Não quero instalar | instalação confirmada) → `nunca mais`.
