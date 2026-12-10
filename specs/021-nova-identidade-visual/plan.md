# Plano de Implementação: Nova Identidade Visual e Usabilidade das Telas

**Branch**: `021-nova-identidade-visual` | **Data**: 2026-12-09 | **Status**: Planejada | **Spec**: [spec.md](spec.md)

**Entrada**: Especificação em `specs/021-nova-identidade-visual/spec.md`; fonte de verdade do visual em [docs/design/guia-visual.md](../../docs/design/guia-visual.md), com as telas de referência em `docs/design/telas/` e `docs/design/previas/`.

## Resumo

Vigésima primeira funcionalidade do app IM Butantã: **repaginar o app inteiro** (visual e usabilidade) sem mudar nenhuma regra de negócio, permissão, endereço, texto de conteúdo nem o banco de dados. É uma funcionalidade **só de interface**: nenhuma migração, nenhuma dependência nova, nenhum serviço novo.

> **O centro do desenho é: (1) uma base visual definida UMA vez (tokens em `globals.css`) e herdada por todas as telas, de modo que as ~170 telas e componentes que já usam `Botao`, `Campo` e os padrões de `casco/` e `padroes/` mudem sem ser reescritos; (2) as sete mudanças de comportamento do guia (abas viram controle segmentado, botão de criar, cartão da próxima escala, cadastro em dois passos, "Mostrar" na senha, barra fixa de ação, estados vazios) feitas como código pequeno e testado; (3) nenhum nome acessível muda, para os testes e os leitores de tela continuarem achando tudo.** O plano trata a **regressão em massa** (R1) e o **contraste** (R2) como riscos principais.

Pontos centrais (detalhes em [research.md](research.md)):

- **Tokens semânticos em pt-BR no `@theme`** (D1): `bg-fundo`, `text-tinta`, `border-borda-controle`, `bg-marca`… definidos uma vez; nada de hexadecimal solto nas telas.
- **Migração das cores por um comando único e conferido** (D2): as 1.765 ocorrências de cores antigas (`slate`, `blue`, `red`…) em 235 arquivos são trocadas mecanicamente na camada 1, e um teste novo (`sem-cores-antigas`) impede que voltem, no mesmo espírito do `sem-larguras-proprias`.
- **Correção de contraste** (D3): `borda-controle` do guia (`#9A9284`) dá **2,78:1 sobre o fundo creme** (o mínimo é 3:1). Passa a ser `#918979` (3,47:1 sobre branco e 3,13:1 sobre o fundo). Um teste calcula os contrastes a partir do próprio `globals.css`.
- **Fontes pelo `next/font/google`** (D4): Montserrat 700/800 e Figtree, baixadas no build e servidas pelo app; **nenhum pedido ao Google quando a pessoa usa o app**. Alternativa de reserva: `next/font/local`.
- **Ícones em SVG próprio** (D5): um componente `Icone` com os desenhos que o app usa; **sem biblioteca de ícones** (YAGNI) e sem emoji.
- **Barra inferior some quando há barra fixa de ação, só por CSS** (D6): a página marca a barra com `data-barra-de-acao` e o casco usa `:has()`; sem `matchMedia` e sem lista de rotas.
- **Abas → controle segmentado** (D7): `ABAS` perde "Arquivados" (vira link no fim da lista, rota igual) e ganha `rotuloCurto`; Informativos fica com uma única opção e, por isso, **sem** controle segmentado.
- **Botão de criar** (D8): `ACOES_DA_AREA` ganha `flutuante`; flutuante no celular, botão comum na linha do título no computador.
- **Cartão da próxima escala no Início sem regra nova** (D10): usa `minhasEscalas()` e `BotoesResposta`; **"Pedir troca" é um link para a tela da escala**, onde hoje mora o pedido de troca (ele é por vaga e precisa da lista de candidatos).
- **Cadastro em dois passos só na tela** (D11): um único `<form>` com dois grupos de campos; o passo 2 fica oculto, **nada sai do formulário** antes do envio final.
- **"Mostrar" na senha com nome acessível próprio** (D12): o botão se chama "Mostrar"/"Ocultar" (e não "Mostrar senha") para `getByLabel("Senha")` dos testes continuar achando **um** campo.
- **Identidade instalada** (D13): `theme_color` `#2C5663`, ícones refeitos a partir da logo por um script que usa o `sharp` que o Next já traz (sem dependência nova).
- **Registro**: ADR [0030](../../docs/decisions/0030-nova-identidade-visual.md), e `docs/estrutura.md` e `docs/navegacao-e-padroes.md` apontando para o guia.

## Contexto Técnico

**Linguagem/Versão**: TypeScript 5.x em Node.js 22 LTS; **Next.js 16.4.6** (versão com mudanças: antes de escrever código de Next, ler `node_modules/next/dist/docs/`, como pede o `AGENTS.md`), React 19.3, **Tailwind 4.3.3** (configuração em CSS com `@theme`, sem `tailwind.config`)

**Dependências principais**: as da 001 a 020. **Nenhuma dependência nova.** O script de ícones usa o `sharp`, que já vem com o Next (não entra no `package.json`).

**Armazenamento**: **nenhum.** Sem migrações, sem tabelas, sem funções de banco, sem mudança em `meus_dados()` nem no registro de dados pessoais. O cadastro em dois passos **não guarda nada** antes do envio final.

**Testes**: Vitest (tokens e contraste, `sem-cores-antigas`, definição de navegação atualizada, lógica do passo do cadastro, rótulos curtos × nomes acessíveis), Playwright (testes existentes atualizados + 2 especificações novas transversais: `identidade-visual.spec.ts` e `identidade-visual.computador.spec.ts`, com axe e rolagem horizontal), conferência manual descrita no PR (constituição IV: telas visuais).

**Plataforma alvo**: navegadores móveis modernos e desktop; PWA instalável. `:has()` e `focus-visible` exigem navegadores de 2023 em diante (Chrome 105, Safari 15.4, Firefox 121); abaixo disso a tela continua usável (ver R3).

**Tipo de projeto**: aplicação web única (Next.js com o Supabase como backend); esta funcionalidade só toca o front.

**Metas de desempenho**: nenhuma regressão: as fontes são 2 famílias com `display: swap` e `adjustFontFallback` (sem salto de layout), subconjunto `latin`; o logo é um único PNG otimizado pelo `next/image`; nada de JavaScript novo além do cadastro em dois passos, do "Mostrar" na senha e do estado aberto/fechado que já existe no menu.

**Restrições**: custo zero; pt-BR; WCAG AA; mobile-first (360 px sem rolagem lateral, zoom de 200% sem corte); responsivo **só por CSS**; nenhuma largura de contêiner fora de `padroes/` e `casco/`; nenhum nome acessível muda; **nenhuma regra, permissão, endereço ou texto de conteúdo muda**; a página de impressão dos relatórios continua sóbria.

**Escala/Escopo**: ~170 componentes, 60+ rotas, 235 arquivos com cores antigas. Novos: ~12 componentes de base, 1 script de ícones, 2 especificações e ~4 testes unitários. A maior parte do trabalho é **trocar o visual** de componentes e padrões existentes.

### Limites gratuitos e o que acontece ao ultrapassar (constituição VI)

Nenhum serviço novo; os limites da 001 continuam valendo.

| Serviço | Limite relevante | Impacto desta funcionalidade |
|---------|------------------|------------------------------|
| Vercel Hobby | banda (100 GB/mês) | +~150 KB de fontes (subconjunto latin, em cache longo) e +1 PNG da logo; desprezível |
| `next/font/google` | nenhum (baixa **no build**) | o build precisa de internet na primeira vez; em uso não há pedido externo. Se isso virar problema, trocar para `next/font/local` com os arquivos no repositório (D4) |
| Supabase | — | nenhum impacto: o banco não é tocado |

## Verificação da Constituição

*Portão: deve passar antes da Fase 0. Reavaliado após o design da Fase 1.*

| Princípio | Avaliação | Como o plano atende |
|-----------|-----------|---------------------|
| I. Mobile-first, PWA, pt-BR, WCAG AA | ✅ | É o objetivo da funcionalidade: celular primeiro, computador reorganizado em colunas, texto de leitura com linha confortável, alvos de 44 a 52 px, foco visível, **teste automático de contraste** a partir dos tokens e axe nas telas principais; fluxos de até 3 toques (CS-004) |
| II. Simplicidade e YAGNI | ✅ | Sem biblioteca de componentes nem de ícones; tokens no próprio Tailwind; `:has()` em vez de JavaScript e de lista de rotas; cadastro em dois passos com **um** `<form>`; Início reaproveita consultas e componentes que já existem |
| III. Robustez onde importa | ✅ | Erro de validação do cadastro leva ao passo certo; estados vazios, de erro e sem conexão com o próximo passo; nenhuma ação parcial (o envio continua um só) |
| IV. Testes automatizados | ✅ | Escalas, permissões/login e quiz **não mudam de regra**; seus testes devem passar **sem alteração de lógica** (só seletores de abas/botões). As mudanças de comportamento (segmentado, botão de criar, cartão do Início, cadastro, "Mostrar", barra fixa) ganham teste. Telas só visuais: verificação manual descrita no PR |
| V. Privacidade/LGPD | ✅ | Nenhum dado novo; **cadastro em dois passos sem gravar nada** (nem `localStorage`, nem cookie, nem servidor) e senha só no formulário (R4); página de privacidade e registro de dados pessoais **não mudam** |
| VI. Custo zero | ✅ | Fontes no build, sem chamada externa em uso; nenhuma dependência paga ou nova |
| VII. Documentação pt-BR | ✅ | ADR 0030; `docs/estrutura.md` e `docs/navegacao-e-padroes.md` apontam para o guia; comentários dizem o porquê |
| Migrações automatizadas (1.3.0) | ✅ | Nenhuma migração |
| Fluxo de branches | ✅ | Branch `021-nova-identidade-visual` saiu de `develop` (já com a 020, PR #35) |
| Fluxo Spec Kit | ✅ | specify → **plan** (este) → tasks → analyze → implement → converge → PR |

**Resultado do portão**: aprovado, sem violações; nada em *Complexidade e riscos* precisa de exceção à constituição.

**Reavaliação pós-design (Fase 1)**: mantida a aprovação. O desenho achou três pontos que corrigem o guia ou a spec (**D3**, **D10**, **D7**); eles estão listados em *Ajustes encontrados no desenho* e já foram refletidos no guia e na spec.

## Ajustes encontrados no desenho

1. **Contorno de campo abaixo de 3:1 sobre o fundo creme** (D3): `#9A9284` dá 2,78:1 sobre `#F6F3EE`. Troca para `#918979`. Guia atualizado.
2. **"Pedir troca" não existe em "Minhas escalas"**: o pedido é **por vaga** e mora na tela da escala (`FormularioPedidoTroca`, que precisa dos candidatos). No cartão do Início, **"Pedir troca" vira um link** (nome acessível "Pedir troca: {evento}") para essa tela, sem consulta nem regra nova. Spec (premissas e história 4) e guia (capítulo 8) ajustados.
3. **Informativos fica com uma aba só** quando "Arquivados" sai de `ABAS`: não há controle segmentado nessa área, e `/informativos/arquivados` passa a ser **tela interna** (com Voltar para Informativos), como `/estudos/arquivados`.
4. **"Gerenciar" não aparece nas telas de referência**: continua existindo (`ACOES_DA_AREA`); no computador é botão secundário ao lado de "Novo …", no celular é link-ação na linha do título (D8). Decisão minha, a conferir na revisão visual da camada 5.

## Estratégia de testes

Conceitos (constituição IV), explicados para quem está aprendendo:

- **Teste de caracterização**: antes de mexer, rodar a suíte inteira e guardar o resultado; depois de cada camada, rodar de novo. Se algo que **não deveria** mudar de comportamento falhar, a repaginação quebrou uma regra, e o teste mostra onde. Os testes que falham **só porque o texto ou o lugar mudou** (por exemplo, a aba "Arquivados") são atualizados conscientemente, lista em [contracts/testes-afetados.md](contracts/testes-afetados.md).
- **Teste de contraste calculado**: o teste lê as cores do `globals.css` e calcula a razão de contraste pela fórmula do WCAG. Cor nova que não passa derruba o teste (D14).
- **Teste de "não voltou o velho"**: `sem-cores-antigas` varre `src/` e falha se uma cor da paleta antiga reaparecer (como o `sem-larguras-proprias` faz com larguras).
- **Axe + rolagem horizontal** em celular (360 px) e computador (1280 px) nas telas principais.
- **Verificação manual descrita no PR**: tela por tela contra as imagens de `docs/design/previas/`, zoom de 200%, teclado e leitor de tela nas telas principais.

Camadas de teste: unitários (`tests/unit/`), ponta a ponta (`tests/e2e/`). Não há pgTAP nem testes de integração novos (sem banco).

**CI** (ADR 0027): esta funcionalidade mexe em arquivos **globais** (`globals.css`, `layout.tsx`, `casco/`, `padroes/`, `manifest.ts`, `public/`), então o CI roda a **suíte completa**, como deve ser. Os arquivos novos de base entram no mapa (`globais`) e `node scripts/ci/verificar-mapa.mjs` deve passar.

## Fases de entrega (camadas do guia, capítulo 10)

Cada camada pode ser conferida sozinha, termina com `lint`, `typecheck` e testes unitários verdes, e é um commit (ou mais). Os e2e rodam completos ao fim das camadas 1, 3, 5 e 7.

| Camada | O que entrega | Principais arquivos | Como se confere |
|---|---|---|---|
| **1. Fundação** | tokens, fontes, raios, sombras no `globals.css`; `themeColor`, manifesto e ícones; logo em `public/`; **migração mecânica das cores**; ADR; testes de contraste e `sem-cores-antigas` | `src/app/globals.css`, `layout.tsx`, `manifest.ts`, `public/`, `scripts/identidade/`, `docs/decisions/0030-…` | app inteiro já na paleta nova (ainda com a estrutura antiga); suíte completa verde |
| **2. Componentes básicos** | `Botao`/`estilos-botao`, `Campo` (+ senha com "Mostrar"), opções, selos, contadores, mensagens, progresso, estados vazio/erro, `Icone`, `Cartao` | `src/components/base/*` (novos), `Botao.tsx`, `estilos-botao.ts`, `Campo.tsx`, `MensagemErro.tsx`, `BarraPercentual.tsx`, `SeloResposta.tsx`… | telas de referência de campo, opção, mensagem, estado vazio; axe |
| **3. Casco e navegação** | barra inferior com pílula, coluna lateral com logo, cabeçalho e Voltar, menu da pessoa em folha de baixo, sino, controle segmentado, botão de criar, `rotuloCurto`, `data-barra-de-acao` | `src/components/casco/*`, `src/lib/navegacao/definicao.ts` e `rotas.ts` | `navegacao-*.spec.ts` atualizados; 360 e 1280 px |
| **4. Padrões de tela** | visual de `Pagina`, `GradeDeCartoes`, `FormularioEmSecoes`, `LeituraComLateral`, `CentralDeArea`, `TabelaDeTrabalho`; `BarraDeAcao`; `Passos` | `src/components/padroes/*` | `padroes-de-tela.computador.spec.ts` |
| **5. Telas desenhadas, por área** | nesta ordem: Entrar e cadastro; Início; Escalas e disponibilidade; Informativos; Estudos, leitura e quiz; Ministérios e central; Avisos e conta; Pedidos e aprovações e Relatórios | páginas e componentes de cada área | cada tela contra a imagem de referência |
| **6. Telas sem desenho** | conferir uma a uma que herdaram o visual; ajustar o que sobrar (Louvor, editores, gestão, Usuários, Meus dados, termos, recuperar senha, públicas) | mapa do capítulo 5 do guia | lista de conferência no PR |
| **7. Conferência final** | 360/1280/1920 px, zoom 200%, contraste, teclado, leitor de tela, instalação do app, suíte inteira, `docs/` | `identidade-visual*.spec.ts`, `docs/estrutura.md`, `docs/navegacao-e-padroes.md` | quickstart completo |

## Estrutura do código

```text
specs/021-nova-identidade-visual/
├── plan.md · research.md · data-model.md · quickstart.md
└── contracts/{tokens-e-estilos.md, componentes.md, navegacao.md, testes-afetados.md}

docs/decisions/0030-nova-identidade-visual.md          # ADR (identidade, fontes, ícones do app instalado)
docs/design/                                           # guia e telas de referência (já commitados)

src/app/globals.css                                    # tokens @theme, fontes, base de h1/h2, foco
src/app/layout.tsx                                     # next/font (Montserrat 700/800, Figtree), themeColor
src/app/manifest.ts                                    # theme_color, background_color
public/logo/logo-verde-azulado.png · public/icons/*   # logo e ícones do app instalado
scripts/identidade/gerar-icones.mjs                    # refaz os ícones a partir da logo (uma vez; usa o sharp do Next)

src/components/base/                                   # NOVO: peças de base (transversais, em `globais` no mapa de áreas)
  Icone.tsx · Cartao.tsx · Etiqueta.tsx · Contador.tsx · Opcao.tsx · Segmentado.tsx
  EstadoVazio.tsx · BarraDeProgresso.tsx · LogoIgreja.tsx · BotaoFlutuante.tsx
src/components/Botao.tsx · estilos-botao.ts · Campo.tsx · CampoSenha.tsx (novo) · MensagemErro.tsx   # refeitos no lugar
src/components/casco/*                                 # barra, coluna, cabeçalho, menu, sino, abas (segmentado)
src/components/padroes/*  + BarraDeAcao.tsx · PassosDoFormulario.tsx (novos)
src/lib/navegacao/definicao.ts · rotas.ts              # ABAS (sem Arquivados, rotuloCurto), ACOES (flutuante), ROTAS (pai)

src/app/(publico)/entrar · cadastrar                   # tela Entrar e cadastro em dois passos
src/app/(app)/inicio/page.tsx · CartaoProximaEscala.tsx (novo) · PainelDeAtencao.tsx
… demais páginas e componentes por área (camadas 5 e 6)

tests/unit/{tokens-contraste, sem-cores-antigas, navegacao-*, passo-do-cadastro}.test.ts
tests/e2e/{identidade-visual, identidade-visual.computador}.spec.ts  # novos; os existentes são atualizados
.github/mapa-de-areas.json                             # novos arquivos de base em `globais`
```

## Complexidade e riscos

| Risco | Como é tratado |
|-------|----------------|
| **R1** Regressão em massa: a troca de cores toca 235 arquivos e os componentes de base mudam para ~170 telas | Troca **mecânica e única** na camada 1, com a suíte completa antes e depois; camadas pequenas e commits separados; teste `sem-cores-antigas`; a camada 6 confere tela por tela |
| **R2** Contraste ruim em alguma combinação | Tokens com razões calculadas por teste (D14); correção do `borda-controle` (D3); axe nas telas principais; nenhum texto na cor `marca-logo` |
| **R3** `:has()` ou `focus-visible` em navegador antigo | Sem `:has()`, as duas barras aparecem, mas a barra fixa fica por cima da inferior (z-index maior): usável, só menos limpa. Anotado no ADR |
| **R4** Cadastro em dois passos vazar ou perder dados | Um só `<form>`; o passo 2 só fica oculto (`hidden`); **nenhum** `localStorage`, cookie ou chamada ao servidor no "Continuar"; teste e2e confere que, ao recarregar no meio, tudo recomeça |
| **R5** Nomes acessíveis mudarem e quebrarem testes e leitores de tela | [contracts/testes-afetados.md](contracts/testes-afetados.md) lista o que **deve** ser preservado; rótulo curto sempre com `aria-label` completo; botão "Mostrar" sem a palavra "senha" |
| **R6** Barra fixa cobrir campo com o teclado aberto | `scroll-padding-bottom` na tela e `scroll-margin` nos campos; no computador a barra vira a fileira de botões no fim do formulário; conferir em celular real |
| **R7** Fonte demorar ou falhar | `display: swap` com `adjustFontFallback`; texto usa a fonte do aparelho enquanto carrega; reserva `next/font/local` (D4) |
| **R8** Título duplicado (cabeçalho do casco e `<h1>` da página) | O `<h1>` continua no DOM; nas telas de topo fica só **visualmente** oculto por CSS e o título visual mora no casco (D9). Se der problema, reserva: componente `CabecalhoDePagina` nas ~12 telas de topo |
| **R9** Escopo grande demais para um PR | Commits por camada; revisão por camada; o PR descreve cada uma. Se a revisão pedir, a camada 6 pode virar PR seguinte sem quebrar a consistência (a camada 1 já deixa o app todo na paleta nova) |
