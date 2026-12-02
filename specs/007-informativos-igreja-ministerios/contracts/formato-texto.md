# Contrato do Formato do Texto: Informativos

O texto de um informativo é **texto simples com um subconjunto de Markdown**, guardado como o autor
escreveu (já limpo) e **desenhado como elementos React**, nunca como HTML
([research, decisão 4](../research.md)). Este contrato é o que o interpretador
(`lib/informativos/texto.ts`), o editor, a limpeza e a restrição do banco devem seguir.

## O que é aceito

| Formatação | Como se escreve | Como aparece |
|------------|-----------------|--------------|
| Parágrafo | linhas separadas por **uma linha em branco** | `<p>`; quebra de linha simples dentro do parágrafo vira quebra visual |
| Negrito | `**texto**` | `<strong>` |
| Lista com marcadores | linhas começando por `- ` | `<ul><li>` |
| Lista numerada | linhas começando por `1. `, `2. ` … | `<ol><li>` |
| Link | `[texto do link](https://endereço)` | `<a>` com `rel="noopener noreferrer"` e `target="_blank"`, com a indicação "(abre em nova aba)" para leitor de tela |
| Endereço solto | `https://…` ou `http://…` no meio do texto | vira link, como acima |

Dentro de itens de lista e de links, o negrito é aceito; listas **dentro de** listas não (YAGNI).

## Endereços de link permitidos

Só `https://`, `http://` e `mailto:`. Qualquer outro esquema (`javascript:`, `data:`, `vbscript:`, `file:`,
endereço relativo ou sem esquema) **não vira link**: o texto do link é mostrado como texto simples.

## O que é descartado ao salvar (RF-009)

| Entrada | Resultado salvo |
|---------|-----------------|
| `<script>…</script>`, `<style>…</style>` | removidos **junto com o conteúdo** |
| Qualquer outra marca de HTML (`<b>`, `<img onerror=…>`, `<iframe>`, `<a href=…>` etc.) | a marca é removida; o texto entre marcas permanece |
| Comentários de HTML e declarações (`<!-- -->`, `<!DOCTYPE>`) | removidos |
| Entidades de HTML (`&lt;`) | permanecem como texto puro, sem virar caractere especial |
| Caracteres de controle e de direção de texto invisíveis (exceto quebra de linha e tabulação) | removidos |
| Várias linhas em branco seguidas | uma só |
| Espaços e linhas em branco nas pontas | removidos |

O texto limpo é o que o banco grava. Se uma chamada direta tentar gravar texto **com marcas de HTML**, a
restrição do banco recusa (`texto_invalido`).

## Trecho da lista

Primeiros ~160 caracteres do texto **sem** marcas (`**`, `- `, `1. `, `[texto](url)` → `texto`), cortados em
fim de palavra, com reticências quando cortados. O banco entrega os primeiros 400 caracteres
(`trecho`); o corte e a limpeza são do app.

## Editor

`<textarea>` com três botões, todos com `aria-label` e alvo ≥ 44 px:

- **Negrito**: envolve a seleção em `**`;
- **Lista**: prefixa cada linha selecionada com `- `;
- **Link**: pede o texto e o endereço e insere `[texto](endereço)`.

Sem os botões, o autor pode digitar as marcas. Há contador de caracteres (limite 10.000) e a ação
**Visualizar** mostra o resultado exatamente como os leitores o veriam (mesmo interpretador).

## Casos de teste obrigatórios (Vitest, `tests/unit/texto-informativo.test.ts`)

1. Texto com `<script>alert(1)</script>` perde a marca **e** o conteúdo; nada executável sai na árvore.
2. `<img src=x onerror=alert(1)>` e `<iframe>` somem; o texto em volta fica.
3. `[clique](javascript:alert(1))` e `[x](data:text/html,…)` não viram link.
4. `[ok](https://exemplo.org)` e `[ok](mailto:a@b.c)` viram link seguro (`noopener`).
5. `**negrito**`, listas e parágrafos viram a árvore esperada; texto estranho vira texto puro, não erro.
6. Texto colado de editor externo (tabulações, caracteres invisíveis) é normalizado.
7. O resultado **nunca** contém `dangerouslySetInnerHTML` (teste sobre o código do componente: grep).
8. Trecho: corta em fim de palavra, sem marcas, com reticências.
