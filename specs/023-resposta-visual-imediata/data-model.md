# Modelo de Dados: Resposta Visual Imediata

Nenhuma tabela, coluna, função ou migração muda, e nada novo é guardado. O registro de dados pessoais e a página de privacidade não mudam.

## Estado só na tela (não persiste)

| Estado | Onde vive | Valores | Transições |
|---|---|---|---|
| Item tocado | atributo `data-carregando` no `<a>` | ausente / presente (um só por vez) | clique válido liga; novo clique válido troca; mudança de caminho/busca, `pagehide` ou teto de 60 s desliga |
| Fase da navegação | `data-fase` da barra e conteúdo da região de status | `parada` → `espera` (0–150 ms) → `avancando` → `completando` → `parada` | clique válido inicia; mudança de caminho/busca completa; novo clique reinicia sem passar por `parada` |
| Envio de botão | `useFormStatus` ou `useTransition` | repouso / enviando / resultado (`Confirmado`, `Concluído`) / erro | toque válido → enviando; resposta ok → resultado; falha → erro e volta a repouso; toque durante enviando é ignorado |

## Regras de validação (lógica pura em `src/lib/navegacao/carregamento.ts`)

- `ehNavegacaoInterna(evento, ancora, atual)`: verdadeiro só para clique primário, sem Ctrl/Meta/Shift/Alt, mesmo site, sem `target` externo nem `download`, destino diferente do atual (caminho + busca) e sem `aria-current="page"`.
- `proximaFase(fase, passo)`: tabela de transições acima.
- Textos fixos: `"Carregando a próxima tela"` e `"Tela carregada"`.
