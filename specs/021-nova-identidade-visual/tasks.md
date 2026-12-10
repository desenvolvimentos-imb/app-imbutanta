---

description: "Lista de tarefas da funcionalidade Nova Identidade Visual e Usabilidade das Telas"
---

# Tarefas: Nova Identidade Visual e Usabilidade das Telas

**Entrada**: documentos de design em `specs/021-nova-identidade-visual/`

**Pré-requisitos**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/](contracts/), [quickstart.md](quickstart.md) e o [guia visual](../../docs/design/guia-visual.md) (fonte de verdade da aparência), com as telas de referência em `docs/design/telas/` (valores exatos) e `docs/design/previas/` (imagens).

**Testes**: INCLUÍDOS onde há comportamento ou regra mensurável (contraste dos tokens, "sem cores antigas", navegação, cadastro em dois passos, funções puras) e **atualização** dos testes existentes listados em [contracts/testes-afetados.md](contracts/testes-afetados.md). Telas só visuais ficam com conferência manual descrita no PR (constituição IV). Teste novo é escrito **antes** (vermelho) e depois fica verde.

**Organização**: **uma fase por camada do plano** (capítulo 10 do guia), na ordem em que uma herda da anterior. Cada tarefa leva o rótulo da história da spec que ela serve, para rastrear: **US1** base visual e identidade · **US2** navegação, cabeçalho e menu · **US3** seções sem rolagem lateral e botão de criar · **US4** Início · **US5** entrar e criar conta · **US6** formulários e respostas · **US7** leitura e quiz · **US8** gestão, relatórios e tabelas · **US9** estados vazios, erros e avisos · **US10** telas sem desenho · **US11** identidade instalada · **US12** verificação e registro.

## Formato: `[ID] [P?] [História] Descrição`

- **[P]**: pode rodar em paralelo (arquivos diferentes, sem dependência de tarefa incompleta)
- **[USn]**: história da spec que a tarefa serve
- Texto de código, comentários e commits em pt-BR; comentários explicam o porquê
- **Antes de escrever página, rota ou componente de Next**, consultar `node_modules/next/dist/docs/` (regra do `AGENTS.md`): `params` e `searchParams` são `Promise`
- **Dados fictícios apenas** (o repositório é público)
- **Só tokens** do [contrato](contracts/tokens-e-estilos.md): nada de hexadecimal nem de cor da paleta antiga em tela; **nenhuma largura de contêiner** fora de `padroes/` e `casco/`; responsivo **só por CSS** (nunca `matchMedia`); **não mudar nomes acessíveis** ([contracts/testes-afetados.md](contracts/testes-afetados.md) §1)
- Comandos: `npm run lint`, `npm run typecheck`, `npm test`, `npm run test:e2e`, `node scripts/ci/verificar-mapa.mjs`
- **Portão de cada camada** (última tarefa de cada fase): `lint`, `typecheck` e `npm test` verdes; e2e completo ao fim das camadas 1, 3, 5 e 7 (nas demais, os e2e da área tocada); conferência das telas da camada contra `docs/design/previas/`

## Fase 1: Preparação

- [X] T001 Ler `docs/design/guia-visual.md` inteiro, `node_modules/next/dist/docs/01-app/03-api-reference/02-components/font.md`, `src/app/layout.tsx`, `src/app/globals.css`, `src/app/manifest.ts`, `src/components/{Botao,Campo,MensagemErro}.tsx`, `src/components/estilos-botao.ts`, `src/components/casco/*.tsx`, `src/components/padroes/*.tsx`, `src/lib/navegacao/{definicao,rotas,menu,painel}.ts`, `docs/navegacao-e-padroes.md` e `.github/mapa-de-areas.json` (só leitura; nada a editar)
- [X] T002 Registrar a **linha de base** antes de mexer: rodar `npm run lint`, `npm run typecheck`, `npm test` e, se o Supabase local estiver de pé, `npm run test:e2e`; anotar no fim de `specs/021-nova-identidade-visual/relatorio-final.md` (criar) o resultado e quais testes já falhavam (para não culpar a repaginação). **Se o e2e não puder rodar neste ambiente, parar e avisar o mantenedor** (é decisão dele como seguir)

---

## Fase 2: Camada 1 — Fundação (bloqueia todas as camadas)

**Meta**: o app inteiro já na paleta, nas fontes e na identidade novas, ainda com a estrutura antiga. **Teste independente**: suíte completa verde e as telas Entrar e Início com as cores da identidade.

- [X] T003 [P] [US1] Escrever **antes** `tests/unit/tokens-contraste.test.ts` (vermelho): lê `src/app/globals.css`, extrai os hexadecimais de `@theme`, calcula a razão de contraste (WCAG 2.x) e confere os pares da tabela de [contracts/tokens-e-estilos.md](contracts/tokens-e-estilos.md) §4 (≥ 4,5 texto; ≥ 3 contorno de controle `borda-controle` sobre `superficie` e `fundo`, e `contorno-sobre-marca` sobre `marca`), mais "`marca-logo` não aparece em par de texto" (RF-002, D14)
- [X] T004 [P] [US1] Escrever **antes** `tests/unit/sem-cores-antigas.test.ts` (vermelho): varre `src/` e falha se achar classe `(bg|text|border|ring|outline|fill|stroke|divide|accent|placeholder|from|to|via)-(slate|gray|zinc|neutral|stone|blue|sky|indigo|red|rose|amber|orange|yellow|green|emerald|teal|cyan)-\d+` (com prefixos de variante), **exceto** `src/app/(impressao)/` e `src/components/ImpressaoRelatorio.tsx`; mesmo formato do `tests/unit/sem-larguras-proprias.test.ts` (RF-001, D2, D16)
- [X] T005 [US1] Definir os tokens em `src/app/globals.css`: `@theme` com todas as cores, raios e sombra de [contracts/tokens-e-estilos.md](contracts/tokens-e-estilos.md) §1–2 (com `borda-controle` `#918979`), fontes `--font-titulo` e `--font-corpo` a partir de `--fonte-titulo` e `--fonte-corpo`; regra base: `body` com `bg-fundo text-tinta` e a fonte de corpo; `h1`/`h2` na fonte de título, peso 800; foco visível de 3 px em `marca`; remover `--background`/`--foreground` antigos; declarar `color-scheme: light` (o modo escuro do aparelho não altera as telas); deixar T003 **verde** (RF-001, RF-002, D1, D3)
- [X] T006 [US1] Em `src/app/layout.tsx`: carregar `Montserrat({ weight: ["700","800"], subsets: ["latin"], display: "swap", variable: "--fonte-titulo" })` e `Figtree({ subsets: ["latin"], display: "swap", variable: "--fonte-corpo" })` de `next/font/google`, pôr as classes das variáveis no `<html>`, `viewport.themeColor` `#2C5663`; comentar no código o porquê (fontes baixadas no build, nada pedido ao Google em uso) (RF-040, D4)
- [X] T007 [P] [US11] Em `src/app/manifest.ts`: `theme_color` `#2C5663` e `background_color` `#F6F3EE`; nome, `short_name`, `start_url` e `scope` **iguais** (RF-040, D13)
- [X] T008 [P] [US11] Criar `scripts/identidade/gerar-icones.mjs` (usa o `sharp` que o Next instala; lê `docs/design/logo/logo-verde-azulado.png`; grava `public/icons/icon-512.png`, `icon-192.png`, `apple-touch-icon.png` (180, sem transparência) com a logo centralizada em fundo branco e **20% de margem**, e `public/logo/logo-verde-azulado.png` com ~256 px); rodar o script e conferir as imagens; documentar o uso no topo do arquivo (D13)
- [X] T009 [US1] Criar `scripts/identidade/trocar-cores.mjs` com a tabela de troca de [contracts/tokens-e-estilos.md](contracts/tokens-e-estilos.md) §3 (preserva prefixos `hover:`, `focus:`, `aria-*:`, `disabled:`, `lg:`…; ignora `(impressao)` e `ImpressaoRelatorio.tsx`; imprime o resumo por classe), rodar em `src/`, **fazer `src/app/(impressao)/layout.tsx` forçar `bg-white text-black` e a fonte do sistema** (a impressão não herda o fundo creme nem as fontes do app: RF-032), **ler o diff** por amostragem em cada área e corrigir à mão o que a heurística errou (ex.: borda de controle × borda decorativa); deixar T004 **verde** (RF-001, D2)
- [X] T010 [P] [US12] Acrescentar ao `globais` de `.github/mapa-de-areas.json`: `src/components/base/`, `src/components/CampoSenha.tsx`, `scripts/identidade/`, `public/logo/` (só padrões que casam arquivo existente; as especificações novas entram no mapa **na tarefa que as cria**: T042 e T073); rodar `node scripts/ci/verificar-mapa.mjs` (D17)
- [X] T011 [US1] **Portão da camada 1**: `npm run lint`, `npm run typecheck`, `npm test`, `npm run test:e2e` (suíte completa, comparar com a linha de base de T002); subir o app e conferir Entrar e Início contra `docs/design/previas/entrar.png` e `inicio-celular.png` (cores, fonte, ícone instalado)

---

## Fase 3: Camada 2 — Componentes básicos

**Meta**: as peças que todas as telas usam (botão, campo, opção, etiqueta, mensagem, estado vazio…) no visual novo. **Teste independente**: `axe` limpo nas telas Entrar e Minhas escalas; botões e campos conferidos contra as referências.

- [X] T012 [P] [US1] Criar `src/components/base/Icone.tsx` (mapa de SVGs 24×24, traço 1,75–2, `currentColor`, `aria-hidden="true"`; casa, calendário, informativos, livro, pessoas, sino, mais, seta (›), voltar (←), ✓, ✕, ?, relógio, alerta, informação, olho, olho cortado) conforme [contracts/componentes.md](contracts/componentes.md) §1 (RF-004, D5)
- [X] T013 [P] [US1] Criar `src/components/base/Cartao.tsx` (variantes `padrao`, `destaque`, `acao`; `como` div ou link), `Etiqueta.tsx` (tons `neutra`, `atencao`, `sucesso`, `erro`; sempre com texto) e `Contador.tsx` (com a função pura `textoDoContador(quantidade)` → "99+" acima de 99 e o texto para leitor de tela) e `tests/unit/contador.test.ts` escrito antes (RF-003, borda "99+" da spec)
- [X] T014 [P] [US6] Criar `src/components/base/Opcao.tsx` (radio e caixa; cartão inteiro clicável ≥ 52 px; `<input>` nativo por baixo; marcada por cor, forma e texto em negrito) (RF-025)
- [X] T015 [P] [US9] Criar `src/components/base/EstadoVazio.tsx` (tons `vazio` e `atencao`, ícone, título, frase ≤ 300 px, ação opcional, `role="status"`), `BarraDeProgresso.tsx` (`role="progressbar"`, texto ao lado) e `LogoIgreja.tsx` (`next/image` de `public/logo/` no quadrado branco de raio 10; `alt` conforme o contexto) (RF-005, RF-035)
- [X] T016 [US6] Refazer `src/components/estilos-botao.ts` e `src/components/Botao.tsx`: variantes `primario`, `secundario` (borda 2 px `borda-controle`), `perigo`, novas `sobreMarca`, `contornoSobreMarca` e `link`; 48 px (52 em formulário); raio 14; **manter** a assinatura `classesBotao(variante)` e o "Aguarde..." do `BotaoEnviar` (RF-028)
- [X] T017 [US6] Refazer `src/components/Campo.tsx` (rótulo 15 px/700 sempre visível, campo 52 px, borda 2 px `borda-controle`, raio 14, erro com ícone + texto + borda `erro`, `aria-invalid`/`aria-describedby` como hoje) e criar `src/components/CampoSenha.tsx` (botão **"Mostrar"/"Ocultar"**, `type="button"`, `aria-controls`, `aria-pressed`, nome **sem** a palavra "senha"; alterna `password`/`text`) (RF-020, RF-024, D12)
- [X] T018 [P] [US9] Refazer `src/components/MensagemErro.tsx` (`MensagemErro`/`MensagemInfo`: ícone + texto + cor da situação; `role="alert"` no erro e `role="status"` nos demais) e acrescentar `MensagemAtencao` no mesmo arquivo (RF-038)
- [X] T019 [P] [US1] Refazer `SeloResposta.tsx`, `SeloDisponibilidade.tsx`, `SeloSituacaoMes.tsx`, `SeloTroca.tsx`, `SeloVersaoRegras.tsx`, `SelosEstudo.tsx`, `SelosInformativo.tsx`, `SeloExcecaoDoLider.tsx` em cima de `Etiqueta` (mesmos textos e papéis; trocar símbolos-emoji por `Icone` onde for decoração) (RF-003, RF-004)
- [X] T020 [P] [US8] Refazer `src/components/BarraPercentual.tsx` e `src/components/CartaoNumero.tsx` com `BarraDeProgresso`/`Cartao` (número em Montserrat; barra sempre com o texto do percentual) (RF-032)
- [X] T021 [P] [US6] Refazer `CampoSexo.tsx`, `SeletorMinisterios.tsx`, `CaixaIdade.tsx`, `CampoTelefone.tsx` e `SeletorDatas.tsx` com `Opcao` e `Campo` novos (mesmos `name`, rótulos e dicas) (RF-025)
- [X] T022 [US12] **Portão da camada 2**: `lint`, `typecheck`, `npm test`; e2e de `entrar*`, `cadastro*`, `minhas-escalas`, `disponibilidade-*`, `acessibilidade*.spec.ts`; conferir botão, campo, opção, mensagem e estado vazio contra `entrar`, `entrar-com-erro`, `cadastro-passo-2` e `escalas-vazio`

---

## Fase 4: Camada 3 — Casco e navegação

**Meta**: barra inferior, coluna lateral, cabeçalho, menu da pessoa, sino, controle segmentado e botão de criar no novo visual, com as abas sem rolagem lateral. **Teste independente**: e2e de navegação (celular e computador) verdes; em 360 px os cinco rótulos cabem.

- [X] T023 [US3] Atualizar **antes** os testes de navegação (vermelhos): `tests/unit/navegacao-destinos.test.ts` (informativos = 1 aba, estudos = 3, **nenhuma área com mais de 3 abas**), `tests/unit/navegacao-rotas.test.ts` (`abasDe("/informativos/arquivados")` e `/estudos/arquivados` = `null`; `paiDe` = a lista; os dois endereços continuam em `ROTAS`), `tests/unit/navegacao-painel.test.ts` (`[0]`) e criar `tests/unit/rotulos-curtos.test.ts` (função `nomeAcessivelDaAba(aba)` devolve sempre o `rotulo` completo, mesmo com `rotuloCurto`) (RF-010..012, RF-042)
- [X] T024 [US3] Em `src/lib/navegacao/definicao.ts`: `Aba.rotuloCurto?`, `ABAS` conforme [contracts/navegacao.md](contracts/navegacao.md) §1 (sem "Arquivados"; `rotuloCurto` "Minhas", "Trocas", "Disponibilidade", "Meus", "Todos"), `AcaoDaArea.flutuante?` (verdadeiro em "Novo informativo" e "Novo estudo"); em `ROTAS`, `pai` de `/informativos/arquivados` e `/estudos/arquivados` passa a ser a lista; exportar `nomeAcessivelDaAba` em `rotas.ts`; deixar T023 **verde** (RF-010..013)
- [X] T025 [P] [US3] Criar `src/components/base/Segmentado.tsx` (`<nav aria-label>` de largura igual, máx. 3 opções, sem rolagem lateral, atual com `aria-current="page"`, texto curto visível + `aria-label` completo, contador em selo no canto) e `src/components/base/BotaoFlutuante.tsx` (`fixed bottom-[88px] right-4 lg:hidden`, ícone "+" e texto) (RF-010, RF-011, RF-013)
- [X] T026 [US2] Refazer `src/components/casco/NavegacaoPrincipal.tsx`: uma só `<nav aria-label="Principal">`; barra inferior (72 px, ícone 22 px + rótulo 11 px, atual em pílula `marca-clara` com `aria-current`), coluna lateral de 248 px com `LogoIgreja` e o nome da igreja; `group-has-[[data-barra-de-acao]]/casco:max-lg:hidden`; rótulos inteiros em 360 px; usar `Icone` e `Indicador`/`Contador` (RF-005, RF-006, RF-009, D6)
- [X] T027 [US2] Refazer `src/components/casco/CabecalhoApp.tsx` (título da seção à esquerda no celular (**em `/inicio`, `LogoIgreja` de 36 px e o nome "IM Butantã" no lugar do título**, como em `inicio-celular`), sino e iniciais à direita, botão Voltar ≥ 44 px com o nome da tela-pai, trilha só ≥ 1024 px), `SinoDeAvisos.tsx` (contador `erro` com texto para leitor de tela), `Indicador.tsx` (usa `Contador`) e `CascoApp.tsx` (`group/casco`, link "Pular para o conteúdo" mantido, folgas `pb-24`/`pb-36`) (RF-006, RF-007)
- [X] T028 [US2] Refazer `src/components/casco/MenuDaPessoa.tsx` como **folha de baixo** (cortina `tinta/50`, alça, cabeçalho com iniciais, nome e função, fechar 44 px, itens de 56 px com contador e seta, "Sair" separado em botão secundário com texto `erro`); **manter** `aria-expanded`, fechar por toque fora, `Esc` e escolha de item, e o foco de volta ao botão (RF-008)
- [X] T029 [US3] Refazer `src/components/casco/AbasDeSecao.tsx`: `Segmentado` para áreas com 2–3 abas e **nenhum controle** para Informativos; ações da área (`acoesDaArea`, mesma regra de quem vê): `BotaoFlutuante` abaixo de 1024 px e botão na linha do título a partir de 1024 px; "Gerenciar" e "Gerenciar trilhas" como link-ação (celular) ou botão secundário (computador); título visual no casco nas telas de topo e regra CSS em `globals.css` que oculta só **visualmente** o `<h1>` do corpo nessas telas (D9); se a regra CSS não servir, usar a reserva `CabecalhoDePagina` e **registrar a escolha em `research.md` (D9)** (RF-013, D8, D9)
- [X] T030 [P] [US3] Criar `src/components/LinkArquivados.tsx` (link-ação "Ver {informativos|estudos} arquivados" ao fim da lista) e usá-lo em `src/app/(app)/informativos/page.tsx` e `src/app/(app)/estudos/page.tsx`, para `/informativos/arquivados` e `/estudos/arquivados` (RF-012)
- [X] T031 [US2] Usar `Segmentado` de 2 opções no seletor "Próximas/Passadas" de `src/app/(app)/minhas-escalas/page.tsx` e em "Todos/Não lidos" de `src/app/(app)/avisos/page.tsx`/`ListaDeAvisos.tsx` (se hoje não forem links, usar o `Segmentado` só na aparência, sem mudar o comportamento), **mantendo** `<nav aria-label="Período">`, os textos e o `aria-current` ([contracts/navegacao.md](contracts/navegacao.md) §5)
- [X] T032 [US3] Atualizar os e2e conforme [contracts/testes-afetados.md](contracts/testes-afetados.md) §2: `tests/e2e/navegacao-abas.spec.ts`, `navegacao-abas.computador.spec.ts`, `informativos-arquivados.spec.ts`, `estudos-arquivados.spec.ts`, `tarefas-de-referencia.computador.spec.ts` (filtro `/arquivados/i`), `navegacao-menu*.spec.ts` e `tests/e2e/ajuda/navegacao.ts`; acrescentar: nenhuma rolagem lateral nas abas, botão de criar flutuante abaixo de 1024 px / na linha do título a partir de 1024 px / ausente para quem não pode criar, rótulo curto com nome completo
- [X] T033 [US12] **Portão da camada 3**: `lint`, `typecheck`, `npm test`, `npm run test:e2e` (suíte completa); conferir contra `escalas`, `estudos`, `informativos`, `informativos-computador`, `ministerios` e `menu-da-pessoa`; 360 px e 1280 px sem rolagem horizontal

---

## Fase 5: Camada 4 — Padrões de tela

**Meta**: `Pagina`, `GradeDeCartoes`, `FormularioEmSecoes`, `LeituraComLateral`, `CentralDeArea`, `TabelaDeTrabalho` e as páginas de entrada/públicas com o visual novo, mais a barra fixa de ação. **Teste independente**: `padroes-de-tela.computador.spec.ts` e `sem-larguras-proprias` verdes.

- [X] T034 [P] [US6] Criar `src/components/padroes/BarraDeAcao.tsx` (`data-barra-de-acao`; `fixed inset-x-0 bottom-0 z-30`, fundo `superficie`, borda superior `borda`, botão principal 52 px e secundário opcional; `lg:static` sem fundo/borda; `scroll-padding-bottom`) e `PassosDoFormulario.tsx` (barra de 2 segmentos + "Passo X de Y", `role="progressbar"`) (RF-009, RF-021, D6)
- [X] T035 [US1] Refazer o visual de `Pagina.tsx`, `GradeDeCartoes.tsx` (filhos com `Cartao`), `FormularioEmSecoes.tsx` (`AcoesDoFormulario` usa `BarraDeAcao`), `LeituraComLateral.tsx` (corpo 17 px/27 px, destaque "Para pensar" em `marca-clara`), `CentralDeArea.tsx` (cartões de lista com contador e seta, máx. 7 opções) e `PaginaDeEntrada.tsx`/`PaginaPublica.tsx`; **larguras e variantes iguais às de hoje** (RF-029, RF-034, RF-043)
- [X] T036 [P] [US8] Refazer `src/components/padroes/TabelaDeTrabalho.tsx` (cartão de raio 24, `<caption>`, cabeçalho `scope="col"` 13 px/700, linhas separadas por `linha-suave`, rolagem própria e cabeçalho fixo como hoje) e `src/components/TabelaEmpilhavel.tsx` (RF-032, RF-033)
- [X] T037 [US12] **Portão da camada 4**: `lint`, `typecheck`, `npm test` (inclui `sem-larguras-proprias`), e2e `padroes-de-tela.computador`, `centrais*`, `acessibilidade*`, `navegacao-*`; conferir contra `leitura-estudo`, `nova-escala`, `central-do-ministerio` e `relatorios-computador`

---

## Fase 6: Camada 5 — Telas desenhadas, por área (nesta ordem)

### 6a. Entrar e criar conta (US5)

- [X] T038 [P] [US5] Escrever **antes** `tests/unit/passo-do-cadastro.test.ts` (vermelho) para `src/lib/auth/passo-do-cadastro.ts`: `passoDoCampo(campo)` (`nome`, `email`, `senha` → 1; `sexo`, `telefone`, `telefone_pais`, `maioridade` → 2) e `passoInicial(erros)` (o do primeiro campo com erro; sem erros → 1) (RF-023, D11)
- [X] T039 [US5] Refazer `src/app/(publico)/entrar/{page,formulario}.tsx` e `src/components/BotaoGoogle.tsx` conforme `entrar` e `entrar-com-erro`: faixa `marca-logo` com `LogoIgreja` e o horário do culto, "Continuar com Google" primeiro, separador "ou use o seu email", `Campo` de email e `CampoSenha`, "Esqueci a minha senha", "Criar conta", "Ver informativos públicos"; erros com ícone, texto e borda, ligados ao campo, e **email mantido** (RF-019, RF-020)
- [X] T040 [US5] Refazer `src/app/(publico)/cadastrar/{page,formulario}.tsx` em **dois passos num único `<form>`**: passo 1 (Google, nome, email, `CampoSenha` com a dica), passo 2 "Sobre você" (sexo, telefone, ministérios, idade) com `hidden` no passo inativo (os campos continuam no formulário), `PassosDoFormulario`, "Continuar" **sem** validação, rede, `localStorage`, `sessionStorage` nem cookie, "Voltar" sem perder o digitado, `passoInicial` a partir dos erros do envio, `BarraDeAcao`; o `cadastrar` (`actions.ts`) **não muda** (RF-021..023, D11)
- [X] T041 [P] [US5] Aplicar o mesmo visual em `src/app/(publico)/{recuperar-senha,redefinir-senha}/` e `src/app/(situacao)/completar-cadastro/` (formulário curto com a faixa e os campos de `entrar`; "Agora não" como link-ação) (RF-039)
- [X] T042 [US5] Atualizar os e2e que usam `/cadastrar` ([contracts/testes-afetados.md](contracts/testes-afetados.md) §2: `cadastro*.spec.ts`, `acessibilidade*.spec.ts`, `publicas.computador.spec.ts`, `telefone-*.spec.ts`, `vinculacao-email.spec.ts`, `paginas-legais.spec.ts`: clicar **"Continuar"** entre os passos) e criar `tests/e2e/cadastro-dois-passos.spec.ts` **e acrescentá-lo à área `login-papeis` em `.github/mapa-de-areas.json`** (voltar não perde o digitado; recarregar recomeça do passo 1; erro de validação leva ao passo do campo; nada em `localStorage`/`sessionStorage`/cookies depois de "Continuar" e **nenhuma requisição** nesse clique) e o caso "Mostrar/Ocultar" + `getByLabel("Senha")` único em `tests/e2e/entrar.spec.ts` (RF-020..023)

### 6b. Início (US4)

- [X] T043 [US4] Criar `src/app/(app)/inicio/CartaoProximaEscala.tsx` (cartão de destaque "SUA PRÓXIMA ESCALA": data, ministério, função(ões), horário; reutiliza `BotoesResposta` com variante `sobreMarca` — nome acessível `Confirmar presença: {evento}`, recusa com texto "Não posso" e nome `Recusar: {evento}`; **link** "Pedir troca" com nome `Pedir troca: {evento}` para `/ministerios/{id}/escalas/{escalaId}`; confirmada → "Confirmada"; recusada → "Mudar recusa"; **sem ministério** → boas-vindas com link para Ministérios; **com ministério e sem escala próxima** → "Você não tem escala próxima" com link para Escalas; saber se há ministério pela consulta de "Meus ministérios" que já existe) e ajustar `src/components/BotoesResposta.tsx` para aceitar a variante sem mudar nomes nem ações (RF-014, RF-015, RF-017, D10)
- [X] T044 [US4] Refazer `src/app/(app)/inicio/page.tsx` (chamar `minhasEscalas()` e pegar a primeira **não cancelada, ordenando por data e depois por horário**; saudação; cartão; lista "Precisa de você" via `linhasDoPainel`; estudo em andamento; informativo recente; "Comece por aqui" nas condições de hoje; **no computador**, destaque e lista lado a lado e estudo/informativo em fileira abaixo, por CSS) e `src/components/PainelDeAtencao.tsx` (linhas com contador e seta; "Tudo em dia" com `role="status"`); cuidar de `ResumoProgresso.tsx`, `SecaoInformativosInicio.tsx`, `CartaoComecePorAqui.tsx`, `ConviteAvisos.tsx` (RF-014..018)
- [X] T045 [US4] Atualizar `tests/e2e/inicio-painel.spec.ts` e `tests/e2e/tarefas-de-referencia.computador.spec.ts` (painel renomeado, mesmas linhas e links; **confirmar a próxima escala em 1 toque**, **criar um informativo e responder uma consulta de disponibilidade em até 3 toques a partir do Início**; "Pedir troca" leva à tela da escala; "Tudo em dia"; boas-vindas sem ministério; destaque e lista lado a lado em 1280 px) (CS-004)

### 6c. Escalas, disponibilidade e formulários (US3, US6)

- [X] T046 [US6] Refazer `src/app/(app)/minhas-escalas/page.tsx`, `CartaoEscala.tsx`, `BotoesResposta.tsx`, `FormularioPedidoTroca.tsx`, `pedidos-de-troca/page.tsx` e `CartaoPedidoTroca.tsx` conforme `escalas` e `escalas-vazio`: seções "Precisam da sua resposta" e "Próximas confirmadas", data em quadrado, etiqueta de situação, botões lado a lado (`Confirmar presença` e `Não posso` mantendo os nomes acessíveis), estado vazio com próximo passo (RF-035, RF-042)
- [X] T047 [US6] Refazer a resposta de disponibilidade (`src/app/(app)/disponibilidade/[consultaId]/page.tsx`, `FormularioResposta.tsx`, `PreencherResposta.tsx`) conforme `responder-disponibilidade`: por data, três botões grandes (Disponível, Indisponível, Sem resposta) com ícone e texto, e `BarraDeAcao` com "Salvar minhas respostas" na largura toda; `disponibilidade/page.tsx` com cartões; **nenhuma regra de resposta muda** (RF-026)
- [X] T048 [US6] Refazer os formulários de gestão de escalas e consultas conforme `nova-escala`: `FormularioEscala.tsx`, `FormularioConsulta.tsx`, `FormularioAdicionarDatas.tsx`, `ministerios/[id]/escalas/{nova,[escalaId]}/page.tsx`, `ministerios/[id]/disponibilidade/{nova,page}.tsx`, `AcoesConsulta.tsx`, `ListaVagas.tsx`, `EditorVagas.tsx`: campos novos, `BarraDeAcao` com "Cancelar" e a ação principal, envio com "Aguarde..." (RF-027, RF-028)
- [X] T049 [US6] Rodar e ajustar `tests/e2e/{minhas-escalas,pedido-de-troca,disponibilidade-*,escala-montar-publicar,consulta-criar-gerenciar,visibilidade-escalas}.spec.ts` e conferir os formulários com o **teclado do aparelho aberto** (campo focado não fica atrás da barra) (R6)

### 6d. Informativos (US3)

- [X] T050 [US3] Refazer a lista `src/app/(app)/informativos/page.tsx`, `ItemInformativo.tsx`, `MiniaturaInformativo.tsx`, `FiltroInformativos.tsx` e `arquivados/page.tsx` conforme `informativos` e `informativos-computador`: cartão com etiqueta do ministério, "há N dias", título e prévia; `GradeDeCartoes` 1/2/3 colunas; `LinkArquivados` ao fim; botão de criar só para quem já cria (T029); estado vazio (RF-012, RF-013, RF-035)
- [X] T051 [US7] Refazer a leitura `src/app/(app)/informativos/[id]/page.tsx`, `LeituraInformativo.tsx`, `TextoInformativo.tsx`, `SelosInformativo.tsx`, `GaleriaFotos.tsx` conforme `leitura-estudo`: Voltar, rótulo, título, meta, corpo 17 px, `LeituraComLateral`; a página pública `informativos-publicos/*` e `ItemInformativoPublico.tsx`/`LeituraInformativoPublico.tsx`/`CabecalhoPublico.tsx` com a identidade da igreja (US10 RF-039)
- [X] T052 [US3] Rodar e ajustar `tests/e2e/informativos-*.spec.ts` (incluindo `informativos-publicos-*`) e `tests/e2e/informativos-inicio.spec.ts`

### 6e. Estudos, leitura e quiz (US3, US7)

- [X] T053 [US3] Refazer `src/app/(app)/estudos/{page,arquivados/page}.tsx`, `estudos/trilhas/page.tsx`, `estudos/meu-progresso/page.tsx`, `ItemEstudo.tsx`, `ItemTrilha.tsx`, `MiniaturaEstudo.tsx`, `FiltroEstudos.tsx`, `BuscaEstudos.tsx`, `ResumoProgresso.tsx`, `ProgressoTrilha.tsx` conforme `estudos` (segmentado de 3 + `LinkArquivados`; cartão de destaque "continue de onde parou")
- [X] T054 [US7] Refazer a leitura `estudos/[id]/page.tsx`, `trilhas/[id]/page.tsx`, `LeituraEstudo.tsx`, `LeituraTrilha.tsx`, `TextoEstudo.tsx`, `ListaPassosTrilha.tsx`, `BotaoConclusao.tsx`, `MarcaConcluido.tsx`, `BlocoVideo.tsx` com `LeituraComLateral` e `BarraDeAcao` ("Marcar como concluído", "Fazer o quiz") (RF-009, RF-029)
- [X] T055 [US7] Refazer o quiz `estudos/[id]/quiz/page.tsx`, `QuizResponder.tsx`, `ResultadoQuiz.tsx`, `ContinuarQuiz.tsx`, `ImagemQuiz.tsx`, `ResumoQuiz.tsx` conforme `quiz-pergunta` e `quiz-resultado`: "Pergunta X de Y" com `BarraDeProgresso`, alternativas com `Opcao`, "Anterior/Próxima" na `BarraDeAcao`; resultado com cartão de destaque, "Acertou"/"Errou" com ícone e texto, resposta correta e explicação; **rascunho local e regra de privacidade (≥ 3 respostas) intocados** (RF-030)
- [X] T056 [US7] Rodar e ajustar `tests/e2e/{estudos-*,quiz-*,progresso-*,trilhas-*}.spec.ts`

### 6f. Ministérios e central (US8)

- [X] T057 [US8] Refazer `src/app/(app)/meus-ministerios/page.tsx`, `ministerios/page.tsx`, `CartaoMinisterio.tsx` e a central `ministerios/[id]/page.tsx` conforme `ministerios` e `central-do-ministerio` (círculo de ministério em `marca-logo`/`texto-sobre-logo`, etiqueta do papel, grupos nomeados com contador); só mostrar cada opção a quem hoje a vê (RF-034)
- [X] T058 [US8] Rodar e ajustar `tests/e2e/{centrais*,ministerios-admin,meus-ministerios,participantes,papeis,visibilidade-ministerios}.spec.ts`

### 6g. Avisos e conta (US9)

- [X] T059 [US9] Refazer `avisos/page.tsx`, `avisos/[id]/page.tsx`, `ListaDeAvisos.tsx` (ícone **desenhado** por área no lugar do emoji; não lido = ponto **e** negrito; "Todos/Não lidos", "Marcar todos como lidos", "Carregar mais"), `conta/page.tsx`, `conta/avisos/page.tsx`, `PreferenciasDeAvisos.tsx`, `AtivarAvisosNoAparelho.tsx`, `ConviteAvisos.tsx` conforme `avisos` e `conta` (RF-037, RF-004)
- [X] T060 [US9] Refazer `src/components/TelaSituacao.tsx` e as três telas `(situacao)/{aguardando-aprovacao,cadastro-recusado,acesso-removido}` com o **mesmo bloco centralizado** (`EstadoVazio`), textos de hoje e só "Sair" como ação; `src/app/error.tsx` e o estado "sem conexão" em tom de atenção (nunca vermelho) com "Tentar de novo" (RF-035, RF-036)
- [X] T061 [US9] Rodar e ajustar `tests/e2e/{avisos*,minha-conta-dados,erro-claro,aprovacao*}.spec.ts`

### 6h. Pedidos e aprovações, relatórios (US8)

- [X] T062 [US8] Refazer `aprovacoes/page.tsx` e os cartões de decisão conforme `pedidos-e-aprovacoes` (um cartão por pessoa com nome, contexto e "Aceitar/Aprovar" e "Recusar" no próprio cartão; quantidade pendente em cada seção) (RF-031)
- [X] T063 [US8] Refazer `relatorios/page.tsx`, `PainelRelatorios.tsx`, `FiltrosRelatorio.tsx`, `SecoesRelatorio.tsx`, `VisaoGeralMinisterios.tsx`, `EquilibrioEscalas.tsx`, `TabelaRelatorio.tsx`, `BotoesSaidaRelatorio.tsx` conforme `relatorios-computador` (filtros e ações no alto, cartões com `BarraDeProgresso`, tabela com legenda e situação em etiqueta); **a impressão (`(impressao)`, `ImpressaoRelatorio.tsx`) não muda** (RF-032, D16)
- [X] T064 [US8] Rodar e ajustar `tests/e2e/{aprovacao*,lider-acompanha,relatorios-*}.spec.ts` e `tests/unit/relatorios-*.test.ts` (devem passar **sem mudar regra**)
- [ ] T065 [US12] **Portão da camada 5**: `lint`, `typecheck`, `npm test`, `npm run test:e2e` (suíte completa); conferir **cada tela desenhada** contra a imagem em `docs/design/previas/` em 360 px (e 1280 px nas quatro com versão de computador); anotar diferenças aceitas em `relatorio-final.md` **Nota (a comparação visual com as prévias ficou para o mantenedor (ver relatorio-final.md); os testes do portão passaram).**

---

## Fase 7: Camada 6 — Telas sem desenho

**Meta**: toda tela do mapa do capítulo 5 do guia que não tem desenho herdou o visual dos padrões. **Teste independente**: percorrer a lista abaixo em 360 px e 1280 px sem componente do visual antigo e sem largura própria.

- [X] T066 [P] [US10] Gestão de informativos: `informativos/gerenciar/{page,novo,[id],[id]/visualizar}`, `FormularioInformativo.tsx`, `AcoesInformativo.tsx`, `FiltroGestao.tsx`, `CampoCapa.tsx`, `CampoImagem.tsx`, `EditorBlocos.tsx`, `BlocoTextoEditor.tsx`, `BlocoFotosEditor.tsx`, `BlocoVideoEditor.tsx`, `EditorTexto.tsx` (trocar emoji por `Icone` só se for decoração; **texto de conteúdo não muda**) (RF-039)
- [X] T067 [P] [US10] Gestão de estudos, trilhas e quiz: `estudos/gerenciar/**`, `estudos/trilhas/gerenciar/**`, `FormularioEstudo.tsx`, `FormularioTrilha.tsx`, `EditorQuiz.tsx`, `PerguntaEditor.tsx`, `BlocoQuiz.tsx`, `CartaoQuizGestao.tsx`, `AcoesEstudo.tsx`, `AcoesQuiz.tsx`, `AcoesTrilha.tsx`, `SeletorEstudosTrilha.tsx`, `CampoImagemQuiz.tsx`, `estudos/meu-progresso/limpar/page.tsx`
- [X] T068 [P] [US10] Ministérios (novo, funções e aptidões, participantes, pedidos de entrada): `ministerios/novo/page.tsx`, `ministerios/[id]/funcoes/page.tsx`, `EditorFuncoes.tsx`, `EditorAptidoes.tsx`, `ListaParticipantes.tsx`, `ListaMinistrosMes.tsx`, `ministerios/[id]/escalas/page.tsx`, `ministerios/[id]/disponibilidade/[consultaId]/page.tsx`, `GradeDisponibilidade.tsx`, `TabelaDisponibilidade.tsx`, `VisaoPorData.tsx`, `ListaConferencia.tsx`
- [X] T069 [P] [US10] Louvor: `ministerios/[id]/louvor/**` (central, gerar, conferência, relatório, limitações, cadastros, regras e subpáginas), `PainelLouvor.tsx`, `FormularioGeracao.tsx`, `ResultadoGeracao.tsx`, `TabelaLimitacoes.tsx`, `ListaDiferencas.tsx`, `FormularioRegra*.tsx`, `ConjuntoDeRegras.tsx`, `CampoRegra.tsx`, `TextoRegra.tsx`, `ListaErrosRegras.tsx`, `ListaVersoes.tsx`, `ImportarRegras.tsx`, `ExportarRegras.tsx`, `PublicarRegras.tsx`, `RestaurarVersao.tsx`, `FormularioTesteRegras.tsx`, `ResultadoTesteRegras.tsx` (tabela de trabalho + formulário em seções; **textos de regra e símbolos de conteúdo não mudam**)
- [X] T070 [P] [US10] Usuários, Meus dados e legais: `usuarios/page.tsx`, `(titular)/meus-dados/**`, `FormularioDadosPessoais.tsx`, `SecaoMeusDados.tsx`, `BaixarCopia.tsx`, `ExplicacaoDado.tsx`, `ConfirmarIdentidade.tsx`, `ExcluirConta.tsx`, `AvisoMeusDados.tsx`, `(legal)/{termos,privacidade}/page.tsx` (leitura com `LeituraComLateral`), `RodapeLegal.tsx`
- [X] T071 [US10] Varredura: buscar restos do visual antigo (`border-2` solto, `rounded-lg` em cartão, `bg-fundo` onde deveria ser `superficie`, botões feitos à mão em vez de `classesBotao`, `<button>` sem alvo de 44 px, e **`matchMedia`** — proibido) com `grep` em `src/`, corrigir e listar no `relatorio-final.md` o que foi ajustado
- [ ] T072 [US12] **Portão da camada 6**: `lint`, `typecheck`, `npm test`; e2e das áreas tocadas (`louvor-*`, `regras-*`, `estudos-gestao`, `informativos-gestao`, `meus-dados*`, `paginas-legais`, `papeis`); percorrer a lista do capítulo 5 do guia (uma linha por tela) e marcar no `relatorio-final.md` **Nota (idem T065).**

---

## Fase 8: Camada 7 — Conferência final e registro

**Meta**: provar tudo ([quickstart.md](quickstart.md)) e fechar a documentação. **Teste independente**: suíte inteira verde e o quickstart cumprido.

- [X] T073 [P] [US12] Criar `tests/e2e/identidade-visual.spec.ts` (celular 360 px) e `tests/e2e/identidade-visual.computador.spec.ts` (1280 e 1920 px), **acrescentando `tests/e2e/identidade-visual*.spec.ts` à área `transversais` em `.github/mapa-de-areas.json`**: visitam as telas principais com contas de teste de membro, líder e administrador, conferem **ausência de rolagem horizontal** (`semRolagemHorizontal` de `tests/e2e/ajuda/navegacao.ts`) e **axe sem violações** (`@axe-core/playwright`) (CS-001, CS-002, CS-003, D15)
- [X] T074 [P] [US12] Conferir que **nenhum nome acessível mudou**: rodar `npm run test:e2e` e verificar que nenhum seletor por nome/papel precisou ser trocado além dos listados em [contracts/testes-afetados.md](contracts/testes-afetados.md) §2 (RF-042, CS-008)
- [X] T075 [P] [US11] Conferir a identidade instalada: `npm run build && npm run start`, instalar o app (ou inspecionar o manifesto), ver ícones, `theme_color` e **nenhuma fonte pedida a serviço externo** na rede; anotar no `relatorio-final.md` (CS-009, quickstart §5)
- [X] T076 [P] [US5] Conferir a privacidade do cadastro em dois passos (quickstart §6) e anotar no `relatorio-final.md`
- [ ] T077 [US12] Teclado, zoom de 200% e leitor de tela nas telas principais (quickstart §4), e **teclado do aparelho aberto** no cadastro, numa leitura e no quiz (a barra fixa não esconde o campo); onde não for possível verificar neste ambiente, **listar no PR o que ficou para o mantenedor conferir** (constituição IV) — não declarar como verificado **Nota (pendência do mantenedor: teclado do aparelho, zoom e leitor de tela reais (ver relatorio-final.md)).**
- [X] T078 [P] [US12] Atualizar `docs/estrutura.md` (nova pasta `src/components/base/`, linha "Identidade visual" com `docs/design/`, ADR 0030 e specs/021; "onde mexer" para mudar cor, fonte, ícone ou componente de base) e `docs/navegacao-e-padroes.md` (limite de 3 abas, "Ver … arquivados", botão de criar, `BarraDeAcao`, aponta para o guia visual) (RF-044)
- [X] T079 [P] [US12] Passar o ADR `docs/decisions/0030-nova-identidade-visual.md` para **Aceita** e conferir que reflete o que foi feito (inclusive a decisão de D9, se houve reserva); atualizar `README.md` só se a forma de rodar mudou (build com internet para as fontes) (RF-044)
- [X] T080 [US12] Remover os scripts de uso único que não precisam ficar (`scripts/identidade/trocar-cores.mjs`; **manter** `gerar-icones.mjs` por documentar como os ícones nascem), rodar `node scripts/ci/verificar-mapa.mjs`, e conferir que `AGENTS.md` não foi alterado sem querer
- [X] T081 [US12] **Portão final**: `npm run lint`, `npm run typecheck`, `npm test`, `npm run test:e2e` (suíte completa) verdes; **conferir que `git diff origin/develop --stat -- supabase/` está vazio** (RF-041: nenhuma migração, tabela ou função de banco); preencher `specs/021-nova-identidade-visual/relatorio-final.md` (o que foi feito por camada, diferenças aceitas contra as referências, linha de base × resultado final, o que **não** pôde ser verificado e por quê, medidas CS-001 a CS-009; **CS-007 (teste com 5 pessoas, 2 com mais de 60 anos) fica como pendência do mantenedor**, descrita com o roteiro)

---

## Dependências e ordem de execução

- **Fase 1** → **Fase 2 (camada 1)** → **Fase 3 (camada 2)** → **Fase 4 (camada 3)** → **Fase 5 (camada 4)** → **Fase 6 (camada 5)** → **Fase 7 (camada 6)** → **Fase 8 (camada 7)**. Cada camada herda da anterior: não pular.
- Dentro da Fase 2: T003 e T004 (testes, vermelhos) antes de T005 e T009; T005 antes de T006; T009 depende de T005 (tokens existem); T010 pode ser em paralelo.
- Dentro da Fase 3: T012–T015 em paralelo; T016–T017 antes das telas; T019–T021 em paralelo depois de T012–T015.
- Dentro da Fase 4: T023 (testes vermelhos) → T024 → T025–T031 → T032; T026–T029 compartilham `casco/` (um de cada vez na revisão).
- Dentro da Fase 6: as áreas 6a–6h podem ser feitas em qualquer ordem **desde que** T034–T036 (camada 4) estejam prontos; a ordem sugerida é a do guia (Entrar e cadastro → Início → Escalas → Informativos → Estudos → Ministérios → Avisos e conta → Pedidos e relatórios).
- Fase 7: T066–T070 são independentes entre si.
- Fase 8: T073–T080 em paralelo (arquivos diferentes), T081 por último.

## Oportunidades de paralelismo

- Camada 1: T003, T004, T007, T008, T010.
- Camada 2: T012, T013, T014, T015, T018, T019, T020, T021.
- Camada 5: 6a a 6h por área (cada uma toca arquivos diferentes), após o portão da camada 4.
- Camada 6: T066 a T070.

## Estratégia de implementação

- **Entrega incremental**: a camada 1 já deixa o **app inteiro** na paleta, nas fontes e na identidade novas, e é o menor pedaço que já tem valor visível; as camadas 2 a 4 refazem as peças compartilhadas; a 5 e a 6 refazem as telas.
- **Marcos para pausar ou dividir o PR**: fim da camada 1, fim da camada 3 e fim da camada 5 (cada um fecha com a suíte completa verde). Se o PR ficar grande, a camada 6 pode virar PR seguinte (R9 do plano).
- **Commits**: um por camada (e por área na camada 5), com mensagem em pt-BR no padrão `feat:`/`test:`/`docs:`; nada vai direto para `develop` nem para `main`.
- **Decisões abertas durante a execução** (marcar no `relatorio-final.md` e perguntar ao mantenedor quando não houver resposta no guia): onde ficam "Gerenciar" e "Gerenciar trilhas" no celular (D8), reserva do título visual (D9) e qualquer tela cuja referência não cubra o caso.

## Fase 9: Convergência

- [ ] T082 Trocar o caractere "★" (texto) por `Icone` desenhado nos dois lugares onde "Comece por aqui" aparece como glifo (`src/app/(app)/estudos/trilhas/gerenciar/page.tsx` e `src/app/(app)/estudos/trilhas/gerenciar/[id]/page.tsx`), mantendo o texto "Comece por aqui" e os testes de trilhas verdes, per RF-004 (partial)
- [ ] T083 Rever os restos de `rounded-lg` (cerca de 12 arquivos, entre eles `CopiarLinkPublico`, `BotaoImprimir`, `AvisoSair`, `ConfirmarPublico`, `AvisoLimiteFixados`, `BuscaPessoa`, `TotaisTrilha`, `TotaisConclusao`, `CampoSenha`, `ministerios/[id]/formularios.tsx`): trocar pelo raio semântico (`rounded-controle`/`rounded-cartao`) ou registrar no `relatorio-final.md` por que ficam, per RF-001 (partial)
- [ ] T084 Remover o campo `simbolo` ("✓"/"✗") de `rotuloItem` em `src/lib/quiz/pontuacao.ts` e do teste `tests/unit/pontuacao-quiz.test.ts`, já que nenhuma tela o usa mais (o resultado do quiz mostra ícone desenhado), per RF-004 (unrequested)
- [ ] T085 Fazer a revisão humana do código escrito pelos quatro subagentes das camadas 5 e 6 (Início, informativos/estudos/quiz, ministérios/avisos/conta/relatórios, Louvor) e a comparação visual com `docs/design/previas/` em 360 e 1280 px, fechando T065, T072 e T077 per plan: portões das camadas 5 e 6 (partial)
- [X] T086 Filtros de escopo que não crescem com o número de ministérios: `src/components/FiltroEmFolha.tsx` (pílulas até 5 opções; a partir de 6, botão "Ministério: …" com folha de baixo no celular, painel no computador e busca a partir de 8 opções) usado por `FiltroEstudos`, `FiltroInformativos` e `FiltroGestao`; teste `tests/e2e/filtro-em-folha.spec.ts` e ajudante `tests/e2e/ajuda/filtro.ts` (pedido do mantenedor ao testar o app local, RF-043 sem opções escondidas para o lado)
