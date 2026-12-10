# Pesquisa e Decisões: Nova Identidade Visual e Usabilidade das Telas

Cada decisão segue o formato **Decisão · Motivo · Alternativas consideradas**. Não restou nenhum ponto "a esclarecer": os três pontos em aberto do checklist da spec estão resolvidos em D11 (validação do cadastro), D10 (Pedir troca) e D14/D15 (como medir).

## D1. Tokens semânticos em pt-BR no `@theme` do Tailwind 4

**Decisão**: definir as cores do guia (seção 2.1) como `--color-*` em `@theme` no `globals.css`, com os nomes do guia (`fundo`, `superficie`, `borda`, `linha-suave`, `borda-controle`, `tinta`, `tinta-suave`, `marca`, `marca-clara`, `marca-logo`, `sobre-marca`, `atencao-*`, `sucesso-*`, `erro`, `erro-*`, `trilho`). Geram as classes `bg-fundo`, `text-tinta`, `border-borda-controle`, `bg-marca`… Raios, sombras e fontes também viram variáveis (`--radius-cartao`, `--radius-controle`, `--shadow-flutuante`, `--font-titulo`, `--font-corpo`). Lista completa em [contracts/tokens-e-estilos.md](contracts/tokens-e-estilos.md).

**Motivo**: o Tailwind 4 já é CSS-first; os tokens ficam num só lugar, o nome diz **para que** a cor serve (e não "azul 900"), e trocar a identidade depois é mexer num arquivo. É o que o guia já pede.

**Alternativas**: (a) *remapear a paleta padrão* (`--color-blue-900: #2C5663`): rápido, mas o nome mente (azul que é verde-azulado) e confunde quem mantiver; (b) *variáveis CSS soltas e `style=`*: perde as classes do Tailwind e o autocompletar; (c) *biblioteca de componentes* (shadcn, MUI): dependência nova, estilos que brigam com a identidade e custo de manutenção (princípio II).

## D2. Migração das cores antigas: comando único e teste que impede a volta

**Decisão**: na camada 1, um script único (`scripts/identidade/trocar-cores.mjs`, mantido só durante a funcionalidade) troca as classes da paleta antiga pelos tokens, pela tabela de [contracts/tokens-e-estilos.md](contracts/tokens-e-estilos.md) (`text-slate-900 → text-tinta`, `bg-blue-900 → bg-marca`, `border-red-800 → border-erro`, `bg-amber-50 → bg-atencao-fundo`…). Fora da troca: `src/app/(impressao)/` e `ImpressaoRelatorio.tsx` (impressão continua preto no branco). Depois, o teste `tests/unit/sem-cores-antigas.test.ts` falha se alguma classe `*-(slate|blue|red|amber|green|orange|gray|…)-NNN` aparecer em `src/` fora dessas exceções.

**Motivo**: são **1.765 ocorrências em 235 arquivos** (52 classes diferentes); fazer à mão na ordem das telas deixaria o app com duas paletas durante semanas e viraria erro. A troca mecânica deixa o app todo **coerente já na camada 1**, e as camadas seguintes só refinam estrutura. As classes mais comuns: `text-slate-900` (178), `text-slate-800` (176), `outline-blue-700` (133), `bg-slate-100` (119), `border-slate-500` (116).

**Regras de mapeamento (heurística)**: texto `slate-900/950 → tinta`; `slate-800/700/600 → tinta-suave`; fundo `slate-50/100/200 → fundo` ou `superficie` conforme o contexto (revisado na camada 2); borda `slate-300/400 → borda`, `slate-500/600/700 → borda-controle`; `blue-900/800/700 → marca`; `blue-50/100 → marca-clara`; `outline-blue-700 → outline-marca`; `red-* → erro/erro-fundo/erro-texto`; `amber/orange → atencao-*`; `green → sucesso-*`. Onde a heurística errar (por exemplo, uma borda `slate-400` que era de controle), **os componentes de base refeitos à mão (camada 2) prevalecem**; o resto é conferido na camada 6.

**Alternativas**: (a) trocar tela a tela ao longo das camadas (inconsistência longa); (b) remapear a paleta no `@theme` (D1-a); (c) manter as cores antigas (a spec exige nenhum resto do visual anterior, RF-001).

## D3. `borda-controle` passa de `#9A9284` para `#918979`

**Decisão**: o guia dá 3,1:1 para `#9A9284` **sobre branco**, mas o campo também faz fronteira com o **fundo creme** (`#F6F3EE`), e sobre ele o contraste é **2,78:1**, abaixo dos 3:1 da WCAG 1.4.11. `#918979` dá **3,47:1 sobre branco** e **3,13:1 sobre o fundo** e continua combinando com a paleta. O guia (seção 2.1) foi atualizado; as telas de referência em HTML mantêm o valor antigo (são só desenhos; vale o guia).

**Conferência feita neste plano** (razão de contraste, fórmula WCAG): `tinta` sobre `fundo` 15,5; `tinta-suave` sobre `fundo` 6,89; `marca` sobre branco 8,02; branco sobre `marca` 8,02; `marca` sobre `marca-clara` 6,46; `sobre-marca` 6,25 e 5,11 sobre `marca`; texto `#0F2A33` sobre `marca-logo` 5,25; `atencao` 7,11; `sucesso` 8,30; `erro` sobre branco 6,57 e sobre `erro-fundo` 5,75; `marca` sobre o segmentado `#EAE4D9` 6,34; contorno `#8DB1BA` sobre `marca` 3,49. `marca-logo` sobre branco dá 2,86: **só decoração**, como o guia já diz.

**Alternativas**: manter `#9A9284` e exigir campo sempre sobre branco (frágil: um campo sobre `fundo` voltaria a reprovar); engrossar a borda (não resolve a razão de contraste).

## D4. Fontes: `next/font/google` (build) com reserva `next/font/local`

**Decisão**: no `layout.tsx`, `Montserrat({ weight: ["700","800"], subsets: ["latin"], display: "swap", variable: "--fonte-titulo" })` e `Figtree({ subsets: ["latin"], display: "swap", variable: "--fonte-corpo" })` (variável: sem listar pesos). As variáveis alimentam `--font-titulo` e `--font-corpo` no `@theme`; `body` usa a de corpo e `h1`/`h2` a de título por uma regra base. `adjustFontFallback` fica no padrão (evita salto de layout). O subconjunto `latin` cobre os acentos do português.

**Motivo**: o guia pede `next/font`; a documentação do Next confirma que as fontes são **baixadas no build e servidas junto com os arquivos estáticos, sem pedido ao Google do navegador**, o que cumpre o princípio VI (custo zero) e a privacidade (nenhuma chamada externa em uso).

**Cuidado**: o **build precisa de internet** na primeira vez para baixar as fontes (o CI tem). Se algum dia for preciso compilar sem rede, a reserva é `next/font/local` com os arquivos `.woff2` no repositório (as duas famílias são livres, licença OFL). Ler `node_modules/next/dist/docs/01-app/03-api-reference/02-components/font.md` antes de escrever o código (aviso do `AGENTS.md`).

**Alternativas**: `<link>` para o Google Fonts (pede a fonte ao Google a cada visita: rejeitado); fonte do sistema (sem identidade); Montserrat variável completa (mais pesada; só 700 e 800 são usados).

## D5. Ícones: componente `Icone` com SVG próprio

**Decisão**: `src/components/base/Icone.tsx` recebe `nome` e devolve um `<svg>` de 24×24, traço de 1,75 a 2, `currentColor`, `aria-hidden="true"` por padrão. Os desenhos ficam num mapa no mesmo arquivo (casa, calendário, informativos, livro, pessoas, sino, mais, seta, voltar, ✓, ✕, ?, relógio, alerta, informação, olho…). Botão só com ícone leva `aria-label` no botão. **Emoji**: a busca achou símbolos em `ListaDeAvisos.tsx`, `SeloVersaoRegras.tsx`, `TextoRegra.tsx` e `EditorTexto.tsx`; a camada 5/6 troca por `Icone` onde for emoji decorativo e mantém o que for texto de conteúdo (símbolos dentro de regras do Louvor, por exemplo, não mudam: texto de conteúdo).

**Motivo**: o app usa ~20 ícones; um arquivo resolve, sem peso de biblioteca e sem dependência nova (princípio II). Emoji muda de aparência em cada aparelho.

**Alternativas**: `lucide-react` (dependência nova para 20 ícones; rejeitada); arquivos `.svg` soltos (mais arquivos, sem `currentColor` fácil).

## D6. Barra inferior some quando há barra fixa de ação, só por CSS

**Decisão**: `BarraDeAcao` (em `padroes/`) renderiza `<div data-barra-de-acao class="fixed inset-x-0 bottom-0 z-30 … lg:static …">`. O `CascoApp` põe `group/casco` no contêiner e a `<nav>` principal ganha `group-has-[[data-barra-de-acao]]/casco:max-lg:hidden`. Resultado: **abaixo de 1024 px** a barra inferior some quando a tela tem barra de ação; **a partir de 1024 px** a coluna lateral continua e a barra de ação vira a fileira de botões no fim do formulário (`lg:static`, sem fundo nem borda), como o `AcoesDoFormulario` já fazia.

**Motivo**: a regra do projeto proíbe `matchMedia` e trocar componentes por JavaScript; a regra "some nas telas de leitura/formulário/quiz" não deve virar uma lista de rotas escrita à mão (poderia sair de sincronia). Quem renderiza a barra de ação é quem sabe que ela existe.

**Risco (R3)**: navegador sem `:has()` mostra as duas barras; a de ação tem `z-30` contra `z-20` da inferior, então cobre a de baixo. Aceitável.

**Teclado do aparelho (R6)**: a barra é `fixed`; as telas com ela ganham `pb-28` e `scroll-padding-bottom` para o campo focado rolar para cima dela. Conferir num celular real na camada 7.

**Alternativas**: lista de rotas em `definicao.ts` (duplica informação); `usePathname` no casco (acopla o casco às telas); esconder a barra inferior por JavaScript conforme a tela (remonta ao girar o aparelho).

## D7. Abas viram controle segmentado; "Arquivados" vira link

**Decisão** ([contracts/navegacao.md](contracts/navegacao.md)): `ABAS.informativos` fica só com a própria lista (e, por ter uma opção, **não mostra controle**); `ABAS.estudos` fica com Estudos, Trilhas e Meu progresso (3); `ABAS.escalas` (3) e `ABAS.ministerios` (2) não mudam de conteúdo. `Aba` ganha `rotuloCurto?` ("Minhas", "Trocas", "Disponibilidade" e "Meus"/"Todos"). O link "Ver informativos arquivados" e "Ver estudos arquivados" fica **ao fim da lista**, para `/informativos/arquivados` e `/estudos/arquivados` (mesmos endereços). Em `ROTAS`, o `pai` das duas rotas de arquivados passa de `/inicio` para a lista (`/informativos`, `/estudos`): viram **telas internas**, com Voltar. O controle segmentado é renderizado pelo `AbasDeSecao` do casco (mantém `<nav aria-label="Abas de …">` e `aria-current="page"`), com `aria-label` completo em cada opção e o contador de pendência em selo.

**Motivo**: rolagem lateral esconde opções (queixa direta do usuário); ≤3 opções cabem sempre em 360 px. Manter o `<nav aria-label="Abas de Escalas">` preserva os testes de aba.

**Alternativas**: manter pílulas rolantes (queixa original); menu suspenso (mais um toque, esconde opções).

## D8. Botão de criar: flutuante no celular, comum no computador

**Decisão**: `AcaoDaArea` ganha `flutuante?: boolean` (verdadeiro em "Novo informativo" e "Novo estudo"). `AbasDeSecao` (ou o componente de título, D9) mostra, para quem `acoesDaArea` já devolve a ação (a regra de quem pode **não muda**): abaixo de 1024 px, `BotaoFlutuante` (pílula `fixed`, ícone "+" e texto, `bottom-[88px] right-4`, `lg:hidden`); a partir de 1024 px, botão primário na linha do título, à direita. As demais ações da área ("Gerenciar", "Gerenciar trilhas", "Novo ministério") ficam como botão secundário no computador e como link-ação na linha do título no celular. O botão flutuante **não cobre o fim da lista**: a tela tem folga embaixo (`pb-24` já existe; sobe para `pb-36` onde houver o botão).

**Motivo**: resolve a queixa do botão sem destaque e junto das iniciais da pessoa; o nome acessível não muda ("Novo informativo", "Novo estudo", "Gerenciar").

**Alternativas**: botão no cabeçalho (confunde com o menu da pessoa, a queixa original); botão só dentro do formulário de gestão (mais um toque).

## D9. Onde mora o título visual e as ações

**Decisão**: o **título visual** das telas de topo (as cinco áreas e suas abas) fica no cabeçalho do casco (celular) e na linha de título do casco (computador, ao lado das ações da área); o `<h1>` da página continua no DOM para leitor de tela e testes (`getByRole("heading", { level: 1 })`) e é ocultado **só visualmente** nessas telas por uma regra CSS no `globals.css` (`main[data-titulo-no-casco] > h1`). Telas internas e de leitura mostram o próprio título no corpo, como nas referências.

**Motivo**: hoje o nome da seção aparece duas vezes (cabeçalho e `<h1>`); as referências mostram **uma**. Assim as ~12 páginas de topo não precisam ser editadas uma a uma.

**Reserva** (R8): se a regra CSS atrapalhar (por exemplo, `<h1>` que não seja filho direto de `main`), criar `CabecalhoDePagina` em `padroes/` (título + ações) e usá-lo nessas páginas.

## D10. Início: cartão da próxima escala sem regra nova

**Decisão**: o Início chama **`minhasEscalas()`** (a mesma consulta de "Minhas escalas"), pega a primeira escala **não cancelada** por data e horário e renderiza `CartaoProximaEscala` (cartão de destaque): data, ministério, função(ões), horário e, **reutilizando `BotoesResposta`** com a variante "sobre-marca", "Confirmar presença" e a recusa (nome acessível "Recusar: {evento}", com o texto visível "Não posso"). **"Pedir troca"** é um **link** para `/ministerios/{id}/escalas/{escalaId}` (nome acessível "Pedir troca: {evento}"), onde hoje cada vaga da pessoa tem o botão do pedido (ele é **por vaga** e depende da lista de candidatos, que só essa tela consulta). Escala já confirmada: o cartão mostra "Confirmada" no lugar dos botões; recusada: "Mudar recusa" (como em Escalas). Sem escala futura e sem ministério: cartão de boas-vindas (link para Ministérios) e a trilha "Comece por aqui" continua nas condições de hoje (`lerComecePorAqui`).

A lista **"Precisa de você"** continua vindo de `linhasDoPainel` (fonte única) com o novo visual; no computador, cartão de destaque e lista ficam lado a lado e estudo/informativo em fileira abaixo (`grid` por CSS).

**Motivo**: zero consulta nova, zero regra nova; cumpre "confirmar a próxima escala em 1 toque" (CS-004). **Ajuste de entendimento**: a spec e o guia supunham o pedido de troca disponível no cartão; ele não existe fora da tela da escala. A decisão acima mantém a promessa ("abre o mesmo pedido de hoje, sem regra nova") com um toque a mais só para a troca.

**Alternativas**: abrir o formulário de troca no próprio cartão (exigiria consultar candidatos no Início e escolher a vaga: regra e custo novos); omitir "Pedir troca" (perde a ação que o usuário pediu).

## D11. Cadastro em dois passos: um `<form>`, nada fora dele

**Decisão**: `FormularioCadastro` continua um único `<form action={acao}>` (com `useActionState` e `cadastrar`). Os campos ficam em dois grupos: **passo 1** (Google, nome, email, senha) e **passo 2** ("Sobre você": sexo, telefone, ministérios, idade). O estado do passo (`1 | 2`) é só um `useState`; o grupo inativo recebe `hidden` e **continua no formulário**, então o envio leva tudo de uma vez, com as mesmas validações e os mesmos dados gravados. **"Continuar" não valida no servidor nem grava nada** (resolve o ponto 1 do checklist: valida **só no envio final**). Erros do envio: o passo inicial é **o do primeiro campo com erro** (`nome`, `email`, `senha` → 1; `sexo`, `telefone`, `telefone_pais`, `maioridade` → 2). Barra de progresso de 2 segmentos, "Passo 1 de 2" e botão Voltar. Recarregar ou perder a conexão recomeça do passo 1, sem nada guardado. Quem entra pelo Google continua pelo fluxo de completar cadastro, sem o passo 1.

**Motivo**: privacidade (princípio V) e simplicidade (II): sem `localStorage`, sem cookie, sem rascunho no servidor. A senha nunca sai do campo.

**Cuidados**: o `type="password"` continua `autoComplete="new-password"`; gerenciadores de senha e preenchimento automático funcionam com campos ocultos? Campos em `hidden` não são preenchidos pelo navegador, então o passo 2 é preenchido quando aparece (aceitável). Testes e2e de cadastro precisam clicar "Continuar" antes de preencher o passo 2 (lista em [contracts/testes-afetados.md](contracts/testes-afetados.md)).

**Alternativas**: dois formulários e rascunho em `sessionStorage` (guarda dado pessoal no aparelho: rejeitado); duas rotas (`/cadastrar` e `/cadastrar/2`) com o primeiro passo no servidor (grava ou exige estado: rejeitado).

## D12. "Mostrar" na senha: nome acessível que não quebra `getByLabel("Senha")`

**Decisão**: `CampoSenha` envolve o `Campo` de senha e acrescenta um `<button type="button" aria-controls="{id}" aria-pressed>` com **texto visível e nome "Mostrar"/"Ocultar"** (nada de "senha" no nome). Alterna `type` entre `password` e `text`. Usado em Entrar e Criar conta (e onde mais houver senha: redefinir).

**Motivo**: os testes de ponta a ponta usam `getByLabel("Senha")`, que no Playwright casa por **trecho, sem diferenciar maiúsculas**; um botão `aria-label="Mostrar senha"` seria um **segundo** elemento e quebraria o modo estrito. Com "Mostrar" o campo continua único.

**Alternativas**: `aria-label="Mostrar senha"` (quebra testes); ícone de olho sem nome (inacessível).

## D13. Identidade instalada: `theme_color`, ícones e logo

**Decisão**: `viewport.themeColor` e `manifest.theme_color` → `#2C5663`; `manifest.background_color` → `#F6F3EE`. Os ícones (`public/icons/icon-192.png`, `icon-512.png`, `apple-touch-icon.png` 180×180) são refeitos por `scripts/identidade/gerar-icones.mjs` a partir de `docs/design/logo/logo-verde-azulado.png`: logo centralizada sobre fundo branco **com margem de 20%** (zona segura do ícone `maskable`), sem transparência no `apple-touch-icon`. O mesmo script grava `public/logo/logo-verde-azulado.png` redimensionado (≈ 256 px) para o casco e a tela Entrar. O nome do app e `start_url` **não mudam**. O script usa o `sharp` que o Next já instala; não vai para o `package.json`.

**Motivo**: o guia (capítulo 9). Custo zero e sem dependência nova.

**Alternativas**: usar o PNG de 1063 px direto (pesado); gerar ícones por serviço online (dado externo, rejeitado).

## D14. Contraste verificado por teste, a partir dos tokens

**Decisão**: `tests/unit/tokens-contraste.test.ts` lê o `globals.css`, extrai os hexadecimais dos tokens e calcula a razão de contraste (fórmula WCAG 2.x) para a lista de pares de uso do guia (texto 4,5:1; texto grande e contornos de controle 3:1). Falha se uma cor mudar para pior. Resolve o ponto 3 do checklist (como medir o contraste): **automático para os tokens**, e o axe cobre o resto nas telas.

**Alternativas**: conferir só na mão (cor muda e ninguém percebe); depender só do axe (não vê pares que não aparecem na tela testada).

## D15. Conferência de 360 px e 1280 px: automática onde dá, manual descrita no PR

**Decisão**: `tests/e2e/identidade-visual.spec.ts` (celular 360 px) e `identidade-visual.computador.spec.ts` (1280 e 1920 px) visitam as telas principais com contas de teste, conferem **ausência de rolagem horizontal** (helper `semRolagemHorizontal` que já existe) e rodam o **axe**. O que o teste não vê (fidelidade à imagem de referência, zoom de 200%, leitor de tela, instalação do app) vai para a lista de conferência do PR e para o [quickstart.md](quickstart.md). Resolve o ponto 3 do checklist.

## D16. Impressão e áreas que não recebem o visual de tela

**Decisão**: `src/app/(impressao)/` e `ImpressaoRelatorio.tsx` **ficam como estão** (preto no branco, sem tokens); entram na lista de exceções do `sem-cores-antigas` (preferencialmente já usando só `black`/`white`, que são permitidos). A logo preta (`logo-preto.png`) fica reservada para essa impressão e **não entra** nesta funcionalidade (RF-032: a impressão continua sóbria).

## D17. CI e mapa de áreas

**Decisão**: os arquivos novos de base (`src/components/base/`, `src/components/CampoSenha.tsx`, `scripts/identidade/`, `public/logo/`) entram em `globais` no `.github/mapa-de-areas.json`; `node scripts/ci/verificar-mapa.mjs` e `tests/unit/ci/mapa.test.ts` devem passar. Como `globals.css`, `layout.tsx`, `casco/` e `padroes/` já são globais, o CI roda a **suíte completa**, o que é o desejado aqui. As duas especificações novas entram na área `transversais`.
