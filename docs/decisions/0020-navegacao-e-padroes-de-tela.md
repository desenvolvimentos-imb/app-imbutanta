# 0020 — Navegação única, casca responsiva por CSS e padrões de tela

- **Data**: 2026-12-04
- **Situação**: Aceita
- **Origem**: plano de `012-navegacao-layout-computador` ([research](../../specs/012-navegacao-layout-computador/research.md), decisões R-01 a R-05 e R-10)

## Contexto

A tela inicial tinha cerca de uma dúzia de botões do mesmo peso para o administrador; a barra de navegação misturava uso diário com
administração; informativos e estudos não estavam na navegação; quem gerencia procurava o caminho em outra lista; e, no computador, o
conteúdo ficava espremido numa coluna de celular. A constituição 1.4.0 passou a exigir que toda tela funcione bem em tablet e computador.

## Decisão

1. **Cinco destinos fixos** (Início, Escalas, Informativos, Estudos, Ministérios), iguais para todo papel; administração no **menu da pessoa**
   (botão com as iniciais, no cabeçalho). Abas ligam telas irmãs; "Novo" e "Gerenciar" ficam dentro da própria área.
2. **Uma só definição** (`src/lib/navegacao/definicao.ts`): destinos, abas, ações, itens do menu, mapa de rotas (área, rótulo, tela-pai). Barra,
   coluna, cabeçalho, trilha, abas, menu e painel leem dela. Funções puras, testadas por unidade; um teste compara o mapa com as pastas de `src/app`.
3. **Uma só `<nav>` reposicionada por CSS** (barra inferior abaixo de 1024 px, coluna lateral a partir daí). Nada de duas navegações no DOM nem de
   `matchMedia`: redimensionar ou girar o tablet não remonta a tela e não apaga o que foi digitado.
4. **Menu da pessoa como "botão que revela links"** (disclosure), não `role="menu"`: é o padrão indicado para navegação e exige bem menos código. Fecha por
   Esc (devolvendo o foco ao botão), clique fora, escolha de item e Tab que sai. As contagens entram por filhos com `<Suspense>`, para o menu nunca ser
   remontado (se fosse, fecharia sozinho quando as contagens chegassem).
5. **Pendências por uma consulta por requisição, sem bloquear a tela**: `obterPendencias` usa `cache` do React; o casco entrega a promessa e os componentes de
   cliente a leem com `use()` dentro de `<Suspense>`. Falha vira ausência de indicador, não erro. Nenhuma tabela nem função nova no banco.
6. **Padrões de tela** (`src/components/padroes/`) só com classes responsivas; nenhuma largura de contêiner fora deles e do casco (teste de texto confere).
7. **Mapa de rotas em vez de layouts de grupo**: abas, voltar e trilha vêm de uma tabela; nenhum arquivo de `src/app` foi movido, então nenhum endereço mudou.

## Consequências

- Acrescentar uma tela é acrescentar uma linha na definição; o teste avisa se esquecerem.
- Trilha e voltar usam rótulos genéricos nos trechos que variam ("Ministério", "Escala"): o nome real só existe dentro da página. Pode virar melhoria futura.
- O casco busca contagens em toda tela logada (em paralelo e sem bloquear). Se a medição mostrar custo perceptível, a alternativa registrada é uma função SQL
  agregadora (`resumo_pendencias`), em migração nova.
- A verificação automática ganhou um projeto de computador (1280 px), restrito a `*.computador.spec.ts`, para não alongar a CI.

## Alternativas descartadas

- Coluna lateral recolhida só com ícones em tela média: rótulos sumiriam.
- Duas `<nav>` (`hidden`/`lg:hidden`): links e nomes acessíveis duplicados.
- API `popover` e `<details>` para o menu: posicionamento irregular entre navegadores / não fecha com Esc nem devolve o foco.
- Grupos de rotas `(escalas)` com layout próprio: move arquivos e espalha as abas em vários layouts.
- Buscar as contagens no cliente depois de montar: flash, requisição extra, sem renderização no servidor.
