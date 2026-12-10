# Contrato: tokens e estilos

Fonte de verdade do **visual**: [docs/design/guia-visual.md](../../../docs/design/guia-visual.md) (capítulos 2 e 3). Este contrato fixa **os nomes e os valores que o código usa** e a tabela da troca mecânica das cores antigas. Se o guia e este contrato divergirem, **vale o guia**, e este arquivo é corrigido no mesmo PR.

## 1. Cores (em `@theme`, no `src/app/globals.css`)

| Token | Valor | Classes geradas (exemplos) | Uso |
|---|---|---|---|
| `fundo` | `#F6F3EE` | `bg-fundo` | fundo das telas |
| `superficie` | `#FFFFFF` | `bg-superficie` | cartões, campos, barras |
| `borda` | `#E5DED2` | `border-borda` | contorno de cartões e divisórias (decorativa) |
| `linha-suave` | `#EFEAE0` | `divide-linha-suave` | linhas dentro de listas (decorativa) |
| `borda-controle` | **`#918979`** | `border-borda-controle` | contorno de campo, opção e botão secundário. **Corrigido** (guia dizia `#9A9284`: 2,78:1 sobre `fundo`; este dá 3,13:1) |
| `tinta` | `#1B1B1F` | `text-tinta` | texto principal |
| `tinta-suave` | `#57534E` | `text-tinta-suave` | texto de apoio |
| `marca` | `#2C5663` | `bg-marca`, `text-marca`, `outline-marca` | botão principal, links, item atual, cartão de destaque |
| `marca-clara` | `#DCE9EC` | `bg-marca-clara` | item atual, etiqueta neutra, opção marcada |
| `marca-logo` | `#7A9FA8` | `bg-marca-logo` | **só decoração** (faixa de Entrar, círculo de ministério) |
| `texto-sobre-logo` | `#0F2A33` | `text-texto-sobre-logo` | texto sobre `marca-logo` |
| `sobre-marca` | `#D6E6EA` | `text-sobre-marca` | texto de apoio dentro do cartão `marca` |
| `sobre-marca-rotulo` | `#B9D3D9` | `text-sobre-marca-rotulo` | rótulo em maiúsculas dentro do cartão `marca` |
| `contorno-sobre-marca` | `#8DB1BA` | `border-contorno-sobre-marca` | botão secundário dentro do cartão de destaque |
| `atencao-fundo` / `atencao-texto` | `#FDEBC8` / `#7A3E00` | `bg-atencao-fundo text-atencao-texto` | pendência, "sem resposta", aviso temporário |
| `sucesso-fundo` / `sucesso-texto` | `#DCFCE7` / `#14532D` | idem | confirmada, aberta, acertou |
| `erro` | `#B42318` | `text-erro`, `border-erro`, `bg-erro` | borda e texto de erro, contador de aviso novo |
| `erro-fundo` / `erro-texto` | `#FDECEA` / `#7A1A12` | idem | mensagem de erro, "errou" |
| `trilho` | `#EAE4D9` | `bg-trilho` | fundo do controle segmentado e trilho de barra |
| `trilho-barra` | `#E5DED2` | `bg-trilho-barra` | trilho da barra de progresso |

`marca-logo` e `trilho*`, `borda`, `linha-suave` **nunca** carregam informação sozinhos.

## 2. Forma, sombra e fontes

| Token | Valor | Uso |
|---|---|---|
| `--radius-cartao` | 20 px | cartões e blocos |
| `--radius-destaque` | 24 px | cartão de destaque, tabela de trabalho |
| `--radius-controle` | 14 px | botões e campos |
| `--radius-opcao` | 16 px | opções em cartão |
| `--shadow-flutuante` | sombra suave | só o botão flutuante e a opção ativa do segmentado |
| `--font-titulo` | Montserrat (via `--fonte-titulo` do `next/font`), peso 700/800 | `h1`, `h2`, números grandes |
| `--font-corpo` | Figtree (via `--fonte-corpo`), com `system-ui` de reserva | todo o resto |

Regra base no `globals.css`: `body` usa `--font-corpo`, 16 px e `bg-fundo text-tinta`; `h1` e `h2` usam `--font-titulo` com peso 800. Foco visível de 3 px na cor `marca` (`outline-3 outline-offset-2`), já usado hoje com outra cor.

## 3. Tabela da troca mecânica das cores antigas (camada 1)

Aplicada por `scripts/identidade/trocar-cores.mjs` em `src/`, **exceto** `src/app/(impressao)/` e `src/components/ImpressaoRelatorio.tsx`. Vale também para os prefixos `hover:`, `focus:`, `aria-*:` e `disabled:`.

| Antiga | Nova | Observação |
|---|---|---|
| `text-slate-900`, `text-slate-950` | `text-tinta` | |
| `text-slate-800`, `-700`, `-600` | `text-tinta-suave` | 6,9:1 sobre `fundo` |
| `bg-white` | continua `bg-white` (o token `white` existe); componentes de base usam `bg-superficie` | |
| `bg-slate-50`, `bg-slate-100` | `bg-superficie` (e `bg-fundo` quando é estado que só acende: `hover:`, somente leitura, desativado; `cabecalho-tabela` em cabeçalho de tabela) | revisto à mão nos componentes de base |
| `bg-slate-200`, `-300`, `-400` | `bg-trilho`, `bg-trilho-barra`, `bg-borda-controle` | |
| `border-slate-300`, `-400`, `-200` | `border-borda` | decorativas |
| `border-slate-500`, `-600`, `-700` | `border-borda-controle` | contorno de controle |
| `text-blue-900`, `-950`, `-800` | `text-marca` | |
| `bg-blue-900`, `-800`, `-700`, `-950` | `bg-marca` | `hover:bg-blue-800` → `hover:bg-marca` com escurecimento por `brightness` no componente de base |
| `bg-blue-50`, `-100` | `bg-marca-clara` | |
| `border-blue-900` | `border-marca` | |
| `outline-blue-700`, `outline-white` (foco) | `outline-marca`; `outline-white` só dentro de superfícies `marca` | |
| `accent-blue-900` | `accent-marca` | |
| `text-red-800`, `-900`, `-950`; `border-red-800` | `text-erro` / `text-erro-texto`; `border-erro` | |
| `bg-red-50`, `-100` | `bg-erro-fundo` | |
| `bg-red-700`, `-800`, `-900` (botão perigoso) | `bg-erro` | |
| `text-amber-950`, `-orange-950`; `border-amber-*`, `border-orange-*` | `text-atencao-texto`; `border-atencao-texto` | |
| `bg-amber-50`, `bg-orange-50` | `bg-atencao-fundo` | |
| `text-green-900`, `-950`; `border-green-*` | `text-sucesso-texto`; `border-sucesso-texto` | |
| `bg-green-50` | `bg-sucesso-fundo` | |
| `bg-black/70`, `/80`, `bg-slate-900/50` (cortinas) | `bg-tinta/50` | folha de baixo e galerias |

Depois da troca: `tests/unit/sem-cores-antigas.test.ts` (proíbe `(slate|gray|zinc|neutral|stone|blue|sky|indigo|red|rose|amber|orange|yellow|green|emerald|teal|cyan)-\d+` em `src/`, exceto as duas exceções de impressão).

## 4. Pares de contraste conferidos por `tokens-contraste.test.ts`

| Texto / elemento | Fundo | Mínimo | Esperado |
|---|---|---|---|
| `tinta` | `fundo`, `superficie` | 4,5 | 15,5 / 17,2 |
| `tinta-suave` | `fundo`, `superficie`, `trilho`, `#FBF9F5` | 4,5 | 6,9 / 7,6 / 6,0 / 7,3 |
| `marca` | `superficie`, `fundo`, `marca-clara`, `trilho` | 4,5 | 8,0 / 7,3 / 6,5 / 6,3 |
| branco | `marca`, `erro` | 4,5 | 8,0 / 6,6 |
| `sobre-marca`, `sobre-marca-rotulo` | `marca` | 4,5 | 6,3 / 5,1 |
| `texto-sobre-logo` | `marca-logo` | 4,5 | 5,3 |
| `atencao-texto` | `atencao-fundo` | 4,5 | 7,1 |
| `sucesso-texto` | `sucesso-fundo` | 4,5 | 8,3 |
| `erro` | `superficie`, `fundo`, `erro-fundo` | 4,5 | 6,6 / 5,9 / 5,8 |
| `erro-texto` | `erro-fundo` | 4,5 | 9,3 |
| `borda-controle` (não texto) | `superficie`, `fundo` | 3,0 | 3,47 / 3,13 |
| `contorno-sobre-marca` (não texto) | `marca` | 3,0 | 3,49 |
