# Navegação e padrões de tela

Guia curto para quem vai criar ou mudar uma tela. Detalhes e decisões: [ADR 0020](decisions/0020-navegacao-e-padroes-de-tela.md) e
[specs/012-navegacao-layout-computador](../specs/012-navegacao-layout-computador/spec.md).

## 1. Os destinos da navegação principal

São **cinco**, iguais para qualquer papel, sempre nesta ordem. Ferramentas de administração **não** ficam aqui.

| Destino | Leva a | Pertencem a ele |
|---|---|---|
| Início | `/inicio` | saudação, painel de atenção, avisos recentes |
| Escalas | `/minhas-escalas` | Minhas escalas, Pedidos de troca, Disponibilidade (abas) e as telas de escalas e consultas de um ministério |
| Igreja | `/agenda` | duas abas: Agenda (lista, mês, detalhe, "Novo evento" e "Gerenciar agenda") e Avisos (`/avisos`: lista, leitura e a gestão; os arquivados abrem pelo link "Ver avisos arquivados" no fim da lista). As ações de cada aba aparecem só nela (`AcaoDaArea.abas`) |
| Estudos | `/estudos` | Estudos, Trilhas e Meu progresso (abas), leitura, quiz e a gestão; os arquivados abrem pelo link "Ver estudos arquivados" |
| Ministérios | `/meus-ministerios` | Meus ministérios, Todos os ministérios (abas), cada ministério em 3 abas (Escalas, Equipe, Ajustes; ADR 0037). Nos ministérios com função no culto, a primeira aba é Cultos (ADR 0047), e as telas abertas dali levam `?de=<id>` para o Voltar trazer de volta |

Conta, Pedidos e aprovações, Relatórios e Histórico de atividades (029, só quem decide), Usuários, Instalar o app (025), Termos e privacidade e Sair ficam no **menu da pessoa** (botão com as iniciais, no cabeçalho).

**Bíblia (030, em implementação)** não é um sexto destino nem item do menu da pessoa: está em `ROTAS` (`/biblia`, `pai: "/inicio"`, grupo `(titular)`, qualquer situação de conta), é alcançada pelo `AtalhoBiblia` nos cascos (aprovado, simples e situação) e pelos links de referência de `TextoComReferencias.tsx`.

**Sino de notificações**: fica no cabeçalho (celular e computador), é um link para `/notificacoes` e mostra a contagem de notificações não lidos (`notificacoesNaoLidos` em `Pendencias`); `/notificacoes`, `/notificacoes/[id]` e `/conta/notificacoes` estão em `ROTAS` (a última é filha de `/conta`).

**Fora do casco**: `/cadastrar` (público) e `/completar-cadastro` (grupo `(situacao)`, sem menu nem abas) não entram em `ROTAS`; `/completar-cadastro` é uma página só com dois modos pela situação da conta (pendente: bloqueante; aprovada: adiável com "Agora não"). O destino de cada conta vem de `destinoPara` em `src/lib/auth/` (feature 013).

## 2. Onde mexer (fonte única)

Tudo que lista destinos, abas, itens do menu, linhas do painel de atenção e a tela-pai de cada rota está em
[`src/lib/navegacao/definicao.ts`](../src/lib/navegacao/definicao.ts). **Nenhuma tela guarda lista própria.**

| Quero… | Faço… |
|---|---|
| Criar uma tela nova na área logada | Acrescento a linha em `ROTAS` (padrão, rótulo, área, tela-pai). O teste `navegacao-rotas` falha se faltar |
| Criar uma aba | Acrescento em `ABAS` e a linha em `ROTAS` (com `pai: "/inicio"`). **No máximo 3 abas por área** (o controle segmentado divide a linha em partes iguais, sem rolar); cada aba precisa de `rotuloCurto` se o nome inteiro não couber, e o nome completo continua sendo o nome acessível. Uma quarta tela irmã vira **link no fim da lista** (como "Ver avisos arquivados", `LinkArquivados`), com `pai` apontando para a lista |
| Criar uma ação de criar/gerenciar na área | `ACOES_DA_AREA`. A partir de 1024 px todas ficam na linha do título (`AbasDeSecao`). Abaixo disso, o campo `celular` diz onde: `"fim"` é um link no fim da lista (`RodapeDaArea`, que a tela inclui), `"nao"` não aparece (criar fica dentro de "Gerenciar") e, sem o campo, fica abaixo das abas. Não há botão flutuante (ADR 0045). Só aparecem a quem já podia usá-las |
| Mudar o menu da pessoa | `ITENS_DO_MENU` |
| Acrescentar algo ao painel de atenção | `Pendencias` (`definicao.ts`), `obterPendencias` (`pendencias.ts`) e `linhasDoPainel` (`painel.ts`) |

**Esconder uma opção não é segurança.** Quem pode ver ou alterar cada coisa é decidido pelo banco; a definição só escolhe o que mostrar.

### Regra de agrupamento (cabe onde?)

1. É de uso diário e de toda a igreja? → um dos cinco **destinos** (só se for realmente um sexto destino: antes, discuta).
2. É uma tela irmã de uma área (a lista e os arquivados)? → **aba** da área.
3. É uma opção de uma área que só alguns usam (ex.: do ministério)? → **central** da área, num grupo por finalidade.
4. É sobre a conta ou a administração geral? → **menu da pessoa**.
5. É criar ou gerenciar o que a própria área mostra? → **ação da área**.

Limites: no máximo **7 opções** no mesmo nível, e nenhuma tela a mais de **2 níveis** abaixo de uma central sem trilha de volta
(o botão Voltar e a trilha vêm do mapa de rotas, então basta a linha em `ROTAS`).

## 3. Tamanhos de tela

| Nome | Largura | Navegação | Conteúdo |
|---|---|---|---|
| Pequena (celular) | < 640 px | barra inferior | uma coluna |
| Média | 640 a 1023 px | barra inferior | grades de 2 colunas |
| Larga (tablet na horizontal, computador) | ≥ 1024 px | coluna lateral fixa, sem barra inferior | colunas, tabelas largas; limite de 90 rem |

**Barra de ação fixa (`BarraDeAcao`)**: formulários longos, leituras e o quiz põem o botão principal numa barra fixa no pé da tela (celular e tablet). Enquanto ela existe, a barra inferior de navegação **some por CSS** (`group-has-[[data-barra-de-acao]]/casco:max-lg:hidden` no casco, sem JavaScript) e o conteúdo ganha `pb-28`. A partir de 1024 px a barra vira a fileira de botões no fim do formulário. Quem usa `AcoesDoFormulario` já ganha isso; o botão principal é o **primeiro** filho.

O comportamento é **só CSS** (`sm:`, `lg:`, `xl:` do Tailwind). **Nunca** troque componentes por JavaScript conforme a largura
(`matchMedia`): isso remonta a tela e apaga o que a pessoa digitou ao girar o tablet ou redimensionar a janela.

## 4. Padrões de tela (`src/components/padroes/`)

| Padrão | Para quê | Pequena | Média | Larga |
|---|---|---|---|---|
| `Pagina` | contêiner (variantes padrão, estreita, leitura) | largura toda | largura toda | centrado, até 90 rem |
| `GradeDeCartoes` | listas de cartões (avisos, estudos, ministérios, participantes) | 1 coluna | 2 colunas | 3 colunas |
| `TabelaDeTrabalho` | tabelas e grades de trabalho (disponibilidade, Louvor, relatórios, usuários) | como era | como era | rolagem própria e cabeçalho fixo; `scope` e `caption` |
| `FormularioEmSecoes` | formulários longos | 1 coluna | 1 coluna | seções lado a lado |
| `LeituraComLateral` | leitura (aviso, estudo, quiz, termos) | texto, mídia, lateral | idem | texto até 44 rem e coluna ao lado; mídia pode passar do texto |
| `CentralDeArea` | tela de uma área com opções agrupadas | grupos em coluna | grupos em grade | idem |

Regras: **nenhuma largura de contêiner** (`max-w-sm`…`max-w-7xl`, `max-w-[…]`) fora de `padroes/` e `casco/` (um teste confere);
`max-w-none`, `max-w-full` e `max-w-prose` são permitidos.

### Listas de pessoas (022)

Tela que mostra **várias pessoas** usa uma destas peças, nunca uma pilha de cartões com botões:

| Peça | Quando usar | Onde |
|---|---|---|
| `ListaDePessoas` | várias ações por pessoa, ou só leitura de muitas pessoas: tabela em tela larga (≥ 1024 px), linha compacta com "Ações" nas demais; busca, filtro, "Mostrar mais" | `src/components/padroes/ListaDePessoas.tsx` |
| `FilaDeCartoes` | a decisão é o centro da tela e a fila é curta (aprovar, aceitar), ou há um formulário por pessoa; busca e "Mostrar mais" | `src/components/padroes/FilaDeCartoes.tsx` |
| `FolhaDeAcoes` | painel de baixo (`<dialog>`) com as ações de uma pessoa; já vem dentro de `ListaDePessoas` | `src/components/base/FolhaDeAcoes.tsx` |
| Cartão-resumo | só resumir quem faz parte (quantidade e líderes) | `src/components/CartaoResumoMinisterio.tsx` |

Regras: os botões de ação continuam os mesmos componentes de antes (mesmos nomes acessíveis); `acoes(p, { emFolha, prefixo })` recebe um prefixo para os ids de campos; mantenha a lista que passa à peça **estável** entre renderizações (`useMemo`), pois a folha fecha quando a lista muda. Busca, filtro e "Mostrar mais" vivem só na tela (`src/lib/pessoas/lista.ts`). Em teste, use `tests/e2e/ajuda/listas.ts` (`acoesDe`, `linhaDe`, `visivel`). Decisão: [ADR 0031](decisions/0031-listas-de-pessoas-compactas.md).

### Padrões do acabamento (028)

Detalhes e motivos no [guia visual](design/guia-visual.md) §3.16 e §3.17 e no ADR 0038. Em resumo, ao criar ou mexer em tela: filtro de dados é `SeletorDeFiltro` (lista de seleção); a faixa de controles ocupa a largura da área; mês navega com `NavegacaoDeMes`; a gestão de estudos tem um só "Gerenciar" com o seletor Estudos | Trilhas (`SeletorDeGestao`); cores só por token (o tema escuro depende disso).

### Resposta ao toque e carregamento (023)

Toda navegação e toda gravação respondem em até 100 ms. **Uma tela nova herda isto de graça**; o que se faz à mão:

| Sinal | Como funciona | Onde |
|---|---|---|
| Marca no item tocado | ouvinte único liga `data-carregando` no link tocado; CSS faz o pressionado e o indicador. `data-sem-marca` exclui um link | `casco/SinalDeNavegacao.tsx`, `globals.css` |
| Barra de progresso | 3 px no topo, só depois de 150 ms; faixa fixa com "reduzir movimento" | `SinalDeNavegacao.tsx` |
| Esqueleto | desenhado no navegador na área de conteúdo, com a forma do **destino**; **não crie `loading.tsx`** (o Next passaria a responder 200 onde a tela responde 404; um teste barra) | `padroes/Esqueleto.tsx`, `lib/navegacao/forma-esqueleto.ts` |
| Botão que grava | `BotaoEnviar` (formulário) ou `BotaoDeAcao` (`useTransition`/estado): indicador, verbo ("Salvando..."), largura estável, segundo toque ignorado | `components/Botao.tsx`, `BotaoDeAcao.tsx` |

Tela de **leitura**, **formulário**, **tabela** ou **números**? Acrescente uma linha em `forma-esqueleto.ts` (o padrão é lista de cartões). Botão que grava nunca usa `<button>` solto com `disabled`: use um dos dois acima. Decisão: [ADR 0032](decisions/0032-resposta-visual-imediata.md).

## 5. Identidade visual

Cores, fontes, formas e peças de base (`src/components/base/`) seguem o [guia visual](design/guia-visual.md) e o [ADR 0030](decisions/0030-nova-identidade-visual.md). Em resumo: **só tokens** (`bg-superficie`, `text-tinta`, `border-borda`, `bg-marca`…, nunca a paleta padrão do Tailwind), ícones pelo componente `Icone` (nunca emoji), botões por `classesBotao`/`BotaoEnviar`, campos por `Campo`/`CampoSenha`, etiquetas por `Etiqueta`. Telas de topo têm o título desenhado pelo casco (o `<h1>` da página continua no HTML, só oculto à vista).

## 6. Checklist de PR para tela nova ou alterada

- [ ] Linha em `ROTAS` (e aba/ação, se for o caso); nada de lista de links escrita à mão.
- [ ] Usa um padrão de tela, sem largura de contêiner própria, e só tokens de cor (sem classes da paleta padrão do Tailwind).
- [ ] Formulário longo ou leitura: o botão principal fica na `BarraDeAcao` e nenhum campo fica atrás dela (teste com o teclado do aparelho aberto).
- [ ] Conferida em **360 px** e **1280 px** (e 1920 px se for leitura ou tabela), sem rolagem horizontal da página.
- [ ] Zoom de 200% sem corte; rótulos da navegação inteiros.
- [ ] Forma do esqueleto da tela conferida em `src/lib/navegacao/forma-esqueleto.ts`; botões que gravam usam `BotaoEnviar` ou `BotaoDeAcao`.
- [ ] Só pelo teclado: ordem lógica, foco visível, sem armadilha.
- [ ] Teste e2e de celular; se for um fluxo principal da área, também um `*.computador.spec.ts`.
