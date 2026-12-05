# Pesquisa e Decisões: Navegação e Layout para Computador

Cada item: **Decisão**, **Motivo**, **Alternativas descartadas**. Não restou nenhum ponto em aberto.

## R-01 — Pontos de quebra e forma da navegação em tela média
**Decisão**: usar os pontos padrão do Tailwind (`sm` = 640 px, `lg` = 1024 px). Abaixo de 1024 px (pequena **e** média) a
navegação principal é a barra inferior; a partir de 1024 px, a coluna lateral. A tela média muda só a quantidade de colunas das
grades e dos formulários.
**Motivo**: a spec aceita qualquer uma das duas formas em tela média (RF-020); uma regra única de corte em 1024 px evita
um terceiro estado (ícones sem rótulo, coluna recolhida) e mantém os rótulos inteiros. Tablet em pé (768 px) com barra
inferior continua ao alcance do polegar.
**Descartadas**: coluna recolhida só com ícones na tela média (rótulos sumiriam, contra RF-002); coluna lateral a partir de
768 px (deixaria ~540 px de conteúdo, pior que a barra inferior).

## R-02 — Uma só `<nav>` reposicionada por CSS
**Decisão**: um único elemento `<nav aria-label="Principal">` com Tailwind (`fixed inset-x-0 bottom-0 flex-row` em telas
menores; `lg:sticky lg:top-0 lg:h-dvh lg:flex-col` na coluna). Nada de duas navegações no DOM.
**Motivo**: um só conjunto de links para leitor de tela e testes; nenhuma troca de árvore por JavaScript, então redimensionar
não remonta nada (preserva formulários, RF-022). Sem "flash" de layout, pois o CSS decide.
**Descartadas**: duas `<nav>` com `hidden`/`lg:hidden` (links duplicados, rótulos acessíveis duplicados, mais teste);
`matchMedia` em JavaScript (remonta o conteúdo e perde o estado do formulário).

## R-03 — Marcação do destino atual
**Decisão**: componente cliente com `usePathname()`; o link atual recebe `aria-current="page"`, fundo cheio, rótulo em
negrito e uma barra marcadora (forma além da cor). O destino de uma área fica ativo para todo o prefixo dela, via o mapa de
rotas (ex.: `/ministerios/abc/louvor/regras` ativa Ministérios).
**Motivo**: RF-003 e o caso de endereço antigo (RF-009). O mapa também alimenta voltar e trilha, então um só dado serve três usos.
**Descartadas**: calcular o ativo em cada página (repetição, o que a spec quer eliminar).

## R-04 — Menu da pessoa como "disclosure", não `role="menu"`
**Decisão**: botão com `aria-expanded` e `aria-controls` que abre uma lista de links. Fecha por Esc, clique fora, escolha de
item e Tab que sai do menu; ao fechar sem navegar, devolve o foco ao botão. Sem setas obrigatórias.
**Motivo**: o padrão de menu ARIA completo (`role="menu"`, setas, tipagem por letra) exige JavaScript bem maior e é para
menus de aplicativo, não de navegação; a prática recomendada para menus de navegação é o padrão de "botão que revela
links", mais simples e robusto (YAGNI). Sair é um botão (formulário da ação existente), os demais são links.
**Descartadas**: API `popover` nativa (posicionamento junto ao botão depende de *anchor positioning*, ainda irregular entre
navegadores); `<details>` (não fecha com Esc nem devolve o foco).

## R-05 — Pendências: uma consulta por requisição, sem bloquear a página
**Decisão**: `obterPendencias()` (servidor, envolvida em `cache` do React) chama em paralelo as consultas que a tela inicial
já fazia e devolve contagens; o casco entrega a **promessa** ao componente da navegação, que a lê com `use()` dentro de
`<Suspense>` (fallback: navegação sem indicadores). Falha vira `null` (sem indicadores, sem erro técnico; o painel mostra
que não conseguiu verificar). A tela inicial chama a mesma função e reaproveita o resultado da requisição.
**Motivo**: RF-038 e CS-010. Sem Suspense o `layout` esperaria 3 a 4 consultas antes de mostrar qualquer tela; com ele, o
conteúdo e a navegação aparecem e os indicadores chegam em seguida.
**Descartadas**: buscar no cliente depois de montar (flash, requisição extra, sem renderização no servidor); armazenar
contagens no banco (dado novo, risco de ficar desatualizado).

## R-06 — Indicadores atualizados depois de uma ação
**Decisão**: o layout é reaproveitado entre páginas, então as contagens podem ficar velhas depois de responder a uma escala
ou decidir um pedido. As ações que mudam pendências (responder escala, trocas, disponibilidade, decidir pedidos e contas)
chamam um auxiliar `atualizarPendencias()` que faz `revalidatePath("/", "layout")`; um teste e2e confere que o indicador
diminui sem recarregar. **A tarefa de implementação começa verificando** se o `revalidatePath` já usado nessas ações
atualiza o casco; só se não atualizar, o auxiliar é aplicado.
**Motivo**: indicador errado é pior que nenhum (RF-004, CS-006).
**Descartadas**: `router.refresh()` espalhado pelos componentes; atualização periódica (fora do escopo: sem tempo real).

## R-07 — Função SQL agregadora de pendências: adiar
**Decisão**: **não criar** agora. Medir antes (o script de auditoria já mede chamadas e tempo): se o casco acrescentar mais
que o orçamento (nenhum aumento perceptível no tempo até o conteúdo útil, e no máximo +1 chamada em paralelo por tela),
abrir tarefa de uma função `resumo_pendencias()` com pgTAP, numa migração nova.
**Motivo**: YAGNI e menor risco; as consultas já existem, já têm testes e respeitam RLS.

## R-08 — Onde ficam as abas e a "trilha"
**Decisão**: tudo derivado do **mapa de rotas** em `definicao.ts` (padrão de rota, rótulo, área, tela-pai). As abas aparecem
só nas telas que são elas mesmas uma aba (`/minhas-escalas`, `/pedidos-de-troca`, `/disponibilidade`, `/meus-ministerios`,
`/ministerios`, `/informativos`, `/informativos/arquivados`, `/estudos`, `/estudos/arquivados`). Em telas internas aparecem
voltar (para a tela-pai) e, em tela larga, a trilha. Segmentos dinâmicos usam rótulo genérico ("Ministério", "Escala",
"Estudo"), pois o nome só existe dentro da página.
**Motivo**: não mover nenhum arquivo de `src/app/` (mover seria risco para endereços e testes sem ganho); uma tabela em vez
de layouts de grupo. Rótulos genéricos evitam uma consulta a mais por tela.
**Descartadas**: grupos de rotas `(escalas)` com layout próprio (move arquivos; abas ficariam em vários layouts, repetindo o
que a spec quer unificar); nome real do ministério na trilha (consulta extra em toda tela; pode virar melhoria depois).

## R-09 — "Gerenciar dentro da área" sem mudar endereços
**Decisão**: nas telas Informativos e Estudos, quem gerencia vê, ao lado das abas, as ações "Novo informativo/estudo" e
"Gerenciar"; as telas de gestão continuam nos mesmos endereços (`/informativos/gerenciar`, `/estudos/gerenciar`), sem
atalho na tela inicial nem no menu da pessoa. Quem não gerencia não vê as ações (regra `ADMINISTRADOR_OU_LIDER`, que já existe
em `permissoes.ts`, usada só para mostrar; o banco continua decidindo).
**Motivo**: o pedido é encontrar a ação **dentro da área**; manter os endereços cumpre "nenhum endereço deixa de funcionar".
**Descartadas**: editar item por item direto nos cartões da lista (exigiria permissão por item na lista de leitura; fica como
possível melhoria).

## R-10 — Padrões de tela só com CSS e sem JavaScript de layout
**Decisão**: componentes de servidor pequenos que só aplicam classes. Grade: `grid gap-4 sm:grid-cols-2 xl:grid-cols-3`.
Formulário: seções em `lg:grid-cols-2`. Leitura: `lg:grid-cols-[minmax(0,44rem)_minmax(16rem,1fr)]` com texto limitado a
`max-w-[44rem]` (~70 caracteres) e lateral para metadados e ações; mídia (vídeo, fotos) pode ocupar as duas colunas.
Conteúdo da área: `max-w-[90rem]` centralizado (limite para monitor muito grande).
**Motivo**: preserva estado ao redimensionar (RF-022); zero custo de execução; fácil de ensinar no guia.

## R-11 — Tabelas de trabalho
**Decisão**: `TabelaDeTrabalho` envolve a tabela existente num contêiner com rolagem própria e altura máxima
(`lg:max-h-[calc(100dvh-14rem)] overflow-auto`), com `thead` fixo (`sticky top-0`) e `scope="col"`/`scope="row"`. Em tela pequena,
apresentação atual (sem altura máxima). Para as grades largas (Louvor, disponibilidade), a primeira coluna também fixa em tela larga.
**Motivo**: cabeçalho à vista sem depender da rolagem da página nem de deslocamentos calculados contra um cabeçalho fixo.
**Descartadas**: `sticky` relativo à página (quebra com ancestrais `overflow`); biblioteca de tabela (dependência nova).

## R-12 — Verificação automática de computador sem alongar a CI
**Decisão**: segundo projeto Playwright `computador` (Desktop Chrome, 1280×800) com `testMatch: /\.computador\.spec\.ts$/`; o
projeto `celular` ignora esses arquivos. Poucos arquivos `*.computador.spec.ts`, um por área, cobrindo: casca e menu, tarefas de
referência (contagem de cliques a partir de `/inicio`), um fluxo principal de cada área, e axe nas telas-chave. Os testes
existentes seguem só em celular. Medir o tempo da CI antes e depois: teto de +25% (CS-011); se passar, reduzir cenários
duplicados entre os dois projetos.
**Motivo**: constituição (celular **e** computador) sem dobrar a suíte.

## R-13 — Largura e zoom 200%
**Decisão**: nenhum rótulo da navegação com largura fixa em `px`; em 360 px os cinco itens cabem em `grid-cols-5` com
texto de `0.75rem` (rótulo mais longo: "Informativos", 12 letras). Se a fonte do aparelho crescer, o item cresce em altura, não em
largura, e o texto **não quebra no meio da palavra** (`overflow-wrap: normal`; o tamanho do texto usa `clamp`). Zoom 200% a 1280 px
equivale a 640 px de viewport: barra inferior, 5 itens; verificado por teste.
**Observação para a implementação**: a barra atual usa `[overflow-wrap:anywhere]` justamente por causa do CI; os rótulos novos são
mais curtos que os atuais ("Trocas" e "Aprovações" saíram), então a regra pode ser removida; confirmar na CI.

## R-14 — Janelas de confirmação
**Decisão**: o app hoje confirma por botão de duas etapas no próprio lugar (`AcaoComConfirmacao`), não por janela modal. Mantém-se
o mecanismo e aplica-se largura adequada à mensagem (`max-w-prose`, botões lado a lado em `sm` e acima). Nenhuma janela modal nova.
**Motivo**: a spec fala em largura adequada, não em trocar o mecanismo.

## R-15 — Telas de entrada em computador
**Decisão**: a partir de `lg`, o grupo `(publico)` mostra duas áreas: à esquerda, o nome da igreja e uma frase de apoio
(já existentes no app; nenhum texto de conteúdo novo além de rótulos de estrutura); à direita, o formulário com `max-w-md`.
Cadastro, por ser longo, usa `FormularioEmSecoes` na coluna direita em `xl`. Telas de situação e termos e privacidade usam
`LeituraComLateral`.
**Motivo**: cumpre "sem faixas vazias sem função" sem inventar conteúdo.

## R-16 — Guia e fonte única documentados
**Decisão**: `docs/navegacao-e-padroes.md` (curto: destinos, regras de agrupamento, tabela padrão × tamanho de tela, como acrescentar
uma tela nova) e `docs/estrutura.md` ganha a linha da área "Navegação e casca" com o que ler. ADR 0020 registra as decisões R-01 a R-04 e R-10.

## Verificações de base antes de codar (viram tarefas)
- Ler os guias do Next 16 sobre layouts e navegação (`node_modules/next/dist/docs/01-app/`), `use()` com promessas e Suspense em
  componente cliente, e o efeito de `revalidatePath` sobre layouts (R-06).
- Medir a base: `scripts/auditoria/medir-telas.ts` (com dados fictícios) e o tempo da última CI verde.
