# Contrato: Padrões de Tela e Casca

Pontos de quebra (Tailwind 4): `sm` 640 px, `md` 768 px, `lg` 1024 px, `xl` 1280 px. **Tela pequena** < `sm`, **média** `sm`–`lg`,
**larga** ≥ `lg`. Todo comportamento responsivo é **CSS** (classes `sm:`/`lg:`); nenhum componente troca de árvore por JavaScript
conforme a largura, para que redimensionar nunca apague o que foi digitado.

## 1. Casca da área logada (`CascoApp`)

| Elemento | < `lg` (pequena e média) | ≥ `lg` (larga) |
|---|---|---|
| Navegação principal | barra inferior, 5 colunas iguais, `min-h-14`, rótulo inteiro | coluna lateral fixa à esquerda (`w-56`), itens empilhados com rótulo e indicador |
| Menu da pessoa | botão com iniciais no cabeçalho, à direita | mesmo botão no cabeçalho do conteúdo, à direita (o cabeçalho acompanha o conteúdo) |
| Cabeçalho | nome da seção; botão **Voltar** em telas internas | nome da seção + **trilha** (`Início › Ministérios › Ministério › Louvor`) + Voltar |
| Abas | faixa horizontal abaixo do cabeçalho; rolagem lateral **da própria faixa** se não couber | idem, sem rolagem |
| Conteúdo | largura total com margem; reserva de altura para a barra inferior | largura restante, centrado, `max-w-[90rem]` |
| Indicadores | contagem no item; texto para leitor de tela junto | idem |

Requisitos: `aria-current="page"` no destino atual e na aba atual; marcador de forma (barra + negrito), não só cor; foco visível
(`outline-3`); alvo de toque ≥ 44 px; `lang` pt-BR herdado. Ordem de foco: link de pular para o conteúdo → navegação → cabeçalho
(voltar, menu) → abas → conteúdo.

## 2. Padrões

### `Pagina`
Contêiner do conteúdo com variante: `padrao` (`max-w-[90rem]`), `estreita` (formulários de poucos campos, `max-w-2xl`), `leitura`
(ver abaixo). Títulos: um `h1` por tela.

### `GradeDeCartoes`
`ul` com `grid gap-4 grid-cols-1 sm:grid-cols-2 xl:grid-cols-3`. Cada filho é um `li`. Usada em: informativos, estudos,
ministérios, participantes, cartões de escala, cartões de pedido de troca.

### `TabelaDeTrabalho`
- Pequena: a tabela atual, como está.
- Larga: contêiner `overflow-auto` com `max-h-[calc(100dvh-14rem)]`, `thead` com `sticky top-0` e fundo opaco, primeira coluna fixa
  nas grades largas; `<th scope="col">` / `scope="row"`, `<caption>` (pode ser `sr-only`).
Usada em: disponibilidade (tabela e grade), escalas do Louvor, relatório, limitações, aprovações, usuários.

### `FormularioEmSecoes`
`form` com `grid gap-6 lg:grid-cols-2`; cada `section` leva `fieldset`/`legend` ou título; seções largas usam `lg:col-span-2`.
Botões de ação ao final, fora da grade. Usado em: informativo, estudo, quiz, regras, cadastro, nova escala/consulta.

### `LeituraComLateral`
`lg:grid lg:grid-cols-[minmax(0,44rem)_minmax(16rem,1fr)] gap-8`: coluna do texto (`max-w-[44rem]`) e coluna lateral
(metadados, ações, índice). Mídia (vídeo, fotos) usa `lg:col-span-2` e pode passar de 44 rem. Em < `lg`, uma coluna: texto,
mídia e depois a lateral. Usado em: informativo, estudo, quiz, termos, privacidade, informativo público.

### `CentralDeArea`
Cabeçalho da central + `grupos: { titulo, opcoes: { rotulo, descricao?, href, selo? }[] }[]`. Cada grupo é uma `section` com
`h2` e um `GradeDeCartoes`. Máximo 7 opções por nível (verificado por teste da definição quando alimentado por ela).

### Confirmações e avisos
`AcaoComConfirmacao` e `MensagemErro/Info`: texto com `max-w-prose`; botões empilhados em < `sm`, lado a lado em `sm` ou mais.

## 3. Regras de migração das telas existentes
- Trocar `mx-auto max-w-xl` (e variantes) pelo padrão correspondente; **nenhuma largura de contêiner (`max-w-sm` a `max-w-7xl` ou `max-w-[…]`) fora de `src/components/padroes/` e `casco/`**
  (teste de texto confere; `max-w-none`, `max-w-full` e `max-w-prose` são permitidos).
- Nenhum rótulo, texto de conteúdo, endereço ou comportamento de ação muda.
- Cada tela migrada é conferida em 360, 768, 1280 e 1920 px e em zoom 200%.

## 4. Verificação (contrato com os testes)
- 360 px: os cinco rótulos inteiros, sem rolagem horizontal da página em nenhuma tela dos fluxos principais.
- 1280 px: coluna lateral visível, sem barra inferior, conteúdo ocupa a largura restante.
- 1920 px: conteúdo ≤ 90 rem; leitura com texto ≤ 44 rem.
- Redimensionar de 1280 para 360 com um formulário preenchido: valores preservados.
- Teclado: Tab percorre navegação, cabeçalho, abas e conteúdo em ordem; Esc fecha o menu e devolve o foco.
- axe sem violações sérias nas telas-chave, nos dois tamanhos.
