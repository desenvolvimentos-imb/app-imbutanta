# Contrato de Interface: sinais de carregamento

Não há API nova. Este contrato fixa o que outras telas e os testes podem usar.

## Atributos e classes
| Nome | Quem põe | Efeito |
|---|---|---|
| `data-carregando` | `SinalDeNavegacao` (no `<a>` tocado) | CSS: fundo "pressionado" e indicador giratório no canto; sem mudar tamanho |
| `data-sem-marca` | quem escreve o link | exclui o link da marca (por exemplo, links dentro de texto corrido) |
| `data-fase` na barra (`data-testid="barra-de-navegacao"`) | `SinalDeNavegacao` | `parada`, `espera`, `avancando`, `completando` |
| `data-testid="esqueleto"` | `Esqueleto` | raiz de todo esqueleto (`aria-hidden`, `inert`) |
| `role="status"` `data-testid="anuncio-de-navegacao"` | `SinalDeNavegacao` | região `sr-only` com os dois textos fixos |

## Componentes
- `BotaoDeAcao({ ocupado, textoOcupado })`: botão de ação com `useTransition`/estado próprio; ignora toque enquanto ocupado.
- `Girando({ tamanho? })`: indicador giratório, `aria-hidden`, parado e visível como arco fixo com movimento reduzido.
- `formaDoEsqueleto(caminho)`: `cartoes` (padrão) | `tabela` | `leitura` | `formulario` | `numeros`; `EsqueletoDaForma({ forma })` desenha.
- `Esqueleto*`: `EsqueletoListaDeCartoes`, `EsqueletoTabela`, `EsqueletoLeitura`, `EsqueletoFormulario`, `EsqueletoNumeros`, `EsqueletoPadrao`; todos sem texto.
- `BotaoEnviar({ textoEnviando? })`: padrão "Enviando...". Os nomes acessíveis em repouso não mudam.
- `useLarguraEstavel(pendente)`: devolve `{ ref, style }` para manter a largura do botão enquanto envia.

## Garantias testáveis
1. Primeiro sinal em ≤ 100 ms após o clique (e2e).
2. Navegação < 150 ms: barra permanece `parada` e nada é anunciado.
3. `prefers-reduced-motion: reduce`: nenhuma `animation` calculada nos sinais novos.
4. Toda tela de `(app)` tem uma forma de esqueleto válida (`formaDoEsqueleto`), e nenhum `loading.tsx` existe em `src/app` (teste de varredura).
5. O esqueleto não tem texto (teste de renderização estática).
