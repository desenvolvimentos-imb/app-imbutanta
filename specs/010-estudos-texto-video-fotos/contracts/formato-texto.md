# Contrato do Formato de Texto: Estudos

É o [formato da 007](../../007-informativos-igreja-ministerios/contracts/formato-texto.md) **mais duas formatações**
(título e itálico). Este arquivo só descreve a **diferença**; tudo o que não está aqui (limpeza, endereços permitidos,
texto hostil, idempotência) **vale igual**. O texto de cada **bloco de texto** segue este contrato; o **resumo** e a
**legenda** são texto simples (sem formatação).

## Subconjunto aceito

| Formatação | Como se escreve | Como aparece | Novo? |
|-----------|-----------------|--------------|-------|
| Parágrafo | linhas seguidas; linha em branco separa | `<p>` | não |
| Negrito | `**texto**` | `<strong>` | não |
| Itálico | `*texto*` | `<em>` | **sim** |
| Título | linha começando com `## ` | `<h2>` | **sim** |
| Lista com marcadores | linhas começando com `- ` | `<ul><li>` | não |
| Lista numerada | linhas começando com `1. ` | `<ol><li>` | não |
| Link | `[texto](endereço)` e endereço solto | `<a>` (nova aba, `rel="noopener noreferrer"`) | não |

Não há outros níveis de título, listas aninhadas, imagens no texto, tabelas, citações nem código: o que não é do
subconjunto aparece como **texto puro**, nunca como erro e nunca como HTML.

## Regras do que é novo

- **Título**: só no início da linha, exatamente `## ` (dois `#` e um espaço) seguido de texto. `#` isolado, `###` e
  `##` sem espaço ficam como texto. Um título vale **uma linha**; o texto de um título aceita negrito, itálico e link
  (nunca outro título). Um título **vazio** (`## ` sem texto) vale como vazio e não conta como texto legível.
- **Itálico**: `*texto*` com ao menos um caractere que não seja espaço logo depois do primeiro `*` e logo antes do segundo,
  na **mesma linha**. `**` continua sendo negrito (processado **antes**). Asterisco solto (`2 * 3`, `a*b`) fica como
  texto. Itálico dentro de negrito e negrito dentro de itálico são aceitos em **um nível**; combinações mais
  profundas (como `***a***`) só precisam gerar **texto seguro**, em qualquer árvore, nunca algo fora do conjunto conhecido.
- O **resumo** da lista **não** usa formatação: o que a pessoa digitar aparece como texto, com as marcas literais.

## Como é implementado (para a tarefa não reinventar)

- `src/lib/informativos/texto.ts` ganha a opção `interpretarTexto(texto, { titulos?: boolean; italico?: boolean })`,
  **desligada por padrão**: a página pública e os informativos continuam exatamente como estão. Um **teste de
  caracterização** garante que, com as opções desligadas, a saída para um conjunto fixo de textos (incluindo `## x` e
  `*x*`) é **idêntica** à de hoje.
- `limparTexto` é a **mesma função** (remove HTML, esquemas executáveis, caracteres invisíveis): não precisa mudar.
- `src/lib/estudos/texto.ts` só **reexporta** com as opções ligadas (`interpretarTextoEstudo`).
- No banco, `texto_estudo_valido` repete `texto_informativo_valido` e, na etapa "sobra algo para ler", também retira o
  marcador de título vazio `(^|\n)##[ ]*(?=\n|$)`.

## Casos de teste obrigatórios (`tests/unit/texto-estudo.test.ts` e `texto-hostil`)

1. Os 6 formatos aceitos geram exatamente a árvore esperada.
2. `## Título` vira título; `### x`, `##x` e `#` ficam como texto; `## ` vazio é recusado como vazio.
3. `*a*` vira itálico; `2 * 3 * 4`, `a*b` e `**a**` não viram itálico (este último é negrito).
4. **Os mesmos textos hostis** da 007 (`<script>`, `onerror=`, `javascript:`, `data:`, HTML mal formado, caracteres
   invisíveis e de direção) continuam **inertes** com as opções ligadas.
5. Texto que mistura título, itálico, negrito, lista e link na mesma linha ou em linhas vizinhas gera árvore **sem
   nenhum nó fora do conjunto conhecido** (verificação estrutural: só os tipos previstos).
6. Caracterização: com as opções **desligadas**, a saída para os mesmos textos é igual à gravada no teste da 007.
7. Limite: 10.000 caracteres aceitos, 10.001 recusados; texto só com marcas (`## `, `**  **`, `-`) recusado.
