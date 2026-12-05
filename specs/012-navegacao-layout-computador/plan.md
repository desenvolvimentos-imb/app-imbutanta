# Plano de Implementação: Navegação e Layout para Computador

**Branch**: `012-navegacao-layout-computador` | **Data**: 2026-12-04 | **Spec**: [spec.md](spec.md)

**Entrada**: Especificação em `specs/012-navegacao-layout-computador/spec.md`

## Resumo

Reorganizar **onde** cada coisa fica e **como** as telas se apresentam, sem mudar regras, permissões, textos de conteúdo,
endereços nem o banco. A abordagem, sem nenhuma dependência nova:

1. **Uma definição única da navegação** (`src/lib/navegacao/`): destinos, abas por área, itens do menu da pessoa, linhas do
   painel de atenção, mapa de rotas (área, rótulo, tela-pai) e quem vê o quê. Funções puras, testadas por unidade. Todas as
   telas e componentes leem dela; `atalhosPorPapel` e `ATALHOS_MINISTERIOS` deixam de existir.
2. **Um casco único** para a área logada (`src/components/casco/`): uma só `<nav aria-label="Principal">` que o CSS
   reposiciona (barra inferior abaixo de 1024 px, coluna lateral fixa a partir de 1024 px), cabeçalho com nome da seção,
   botão de voltar, trilha (tela larga) e menu da pessoa, e as abas da seção. As pendências chegam ao casco por uma
   consulta única por requisição, **sem bloquear** a renderização da página (Suspense).
3. **Padrões de tela** (`src/components/padroes/`): `Pagina`, `GradeDeCartoes`, `TabelaDeTrabalho`, `FormularioEmSecoes`,
   `LeituraComLateral` e janelas de confirmação com largura adequada. As telas existentes trocam seus `max-w-*` próprios
   por eles. O comportamento responsivo é **só CSS** (nunca duas árvores de componentes trocadas por JavaScript), o que
   garante que girar o tablet ou redimensionar a janela não apaga o que foi digitado.
4. **Centrais** (ministério e Louvor) com grupos nomeados, e **tela inicial** reduzida a saudação, painel de atenção e
   informativos recentes.
5. **Guia no repositório** (`docs/navegacao-e-padroes.md`), ADR 0020 e verificação automática ampliada com um projeto
   Playwright de computador, restrito aos fluxos principais para não alongar a CI.

## Contexto Técnico

**Linguagem/Versão**: TypeScript 5, Node 22 (já em uso)

**Dependências principais**: Next.js 16.4.6 (App Router; *ler `node_modules/next/dist/docs/` antes de codar*, conforme
AGENTS.md), React 19.3, Tailwind CSS 4.3. **Nenhuma dependência nova** (princípios II e VI).

**Armazenamento**: N/A. Nenhuma tabela, função ou política nova no banco. As pendências reaproveitam as consultas que a tela
inicial já faz (`contarPendencias`, `contarConsultasPendentes`, `contarPedidosPendentes`, contagem de contas novas). Uma
função SQL agregadora só entra se a medição mostrar necessidade (ver research R-07).

**Testes**: Vitest (unitários da definição da navegação e das regras de visibilidade); Playwright (e2e), agora com um segundo
projeto de computador; `@axe-core/playwright` já existente para acessibilidade; pgTAP e integração **não mudam**, mas são
rodados inteiros como regressão de acesso (o banco continua decidindo quem vê o quê).

**Plataforma alvo**: PWA responsivo; celular (uso principal), tablet e computador.

**Tipo de projeto**: aplicação web única (Next.js), sem back-end separado.

**Metas de desempenho**: a casca não pode bloquear o conteúdo (indicadores em Suspense); o carregamento das telas logadas não
piora de forma perceptível (medido com `scripts/auditoria/medir-telas.ts` antes e depois, dados fictícios); tempo total da
CI no máximo 25% acima do atual (CS-011).

**Restrições**: nenhum endereço muda; nenhuma permissão muda (a regra vive no banco); rótulos da navegação inteiros em
360 px, zoom 200% e fonte maior; sem rolagem horizontal da página em nenhuma largura; custo zero.

**Escala/Escopo**: ~90 telas de `src/app/`, ~150 componentes. As trocas de largura são mecânicas (11 arquivos com `max-w-`);
as reorganizações reais são a casca, a tela inicial, as centrais, as abas e as telas de tabela e leitura.

## Verificação da Constituição

*Portão: passa antes da Fase 0; reavaliado depois da Fase 1.*

| Princípio | Situação | Como é atendido |
|---|---|---|
| I. Mobile-first e bom no computador | **Atende (é o objetivo)** | Casca única que vira coluna lateral em 1024 px; padrões de tela com grade, colunas e tabelas largas; leitura com lateral e largura de linha confortável; tarefas de referência em ≤ 3 e ≤ 4 toques |
| II. Simplicidade e YAGNI | Atende | Sem biblioteca nova; só CSS responsivo; uma definição em vez de listas repetidas; sem função SQL nova a menos que a medição exija |
| III. Robustez onde importa | Atende | Falha ao ler pendências não derruba a casca (indicadores somem, painel avisa); rota desconhecida cai numa trilha genérica sem erro |
| IV. Testes para regras críticas | Atende | Visibilidade por papel (menu, abas, ações de gerenciar, painel) é regra de acesso **de interface**: testes unitários da definição por papel + e2e por papel; os testes de acesso do banco continuam como estão e rodam inteiros. Conceito didático a explicar no PR: *teste de contrato da definição* (a lista de destinos e o menu por papel são verificados contra uma tabela fixa) |
| V. Privacidade e dados necessários | Atende | Nenhum dado novo; a página de privacidade não muda; telas de entrada e cadastro só mudam de apresentação |
| VI. Custo zero | Atende | Nenhum serviço novo; segundo projeto Playwright usa o Chromium já instalado |
| VII. Documentação em pt-BR | Atende | Guia `docs/navegacao-e-padroes.md`, ADR 0020, atualização de `docs/estrutura.md` e comentários de intenção no código |
| Quality gates | Atende | Telas alteradas verificadas em celular **e** computador (o novo projeto Playwright faz isso nos fluxos principais) |

Sem violações; **Complexidade a justificar: nenhuma**.

*Reavaliação após a Fase 1:* o desenho (casca única, definição pura, padrões só em CSS, sem banco) mantém todos os itens
acima; nenhum precisou de exceção.

## Estrutura do Projeto

### Documentação (esta funcionalidade)

```text
specs/012-navegacao-layout-computador/
├── plan.md              # Este arquivo
├── research.md          # Fase 0: decisões e alternativas
├── data-model.md        # Fase 1: tipos da definição da navegação e das pendências (sem tabelas)
├── quickstart.md        # Fase 1: como validar de ponta a ponta
├── contracts/
│   ├── navegacao.md         # destinos, abas, menu, painel, mapa de rotas e quem vê o quê
│   └── padroes-de-tela.md   # API dos padrões, pontos de quebra e regras por tamanho de tela
└── tasks.md             # Fase 2 (/speckit-tasks)
```

### Código-fonte (raiz do repositório)

```text
src/
├── lib/
│   ├── navegacao/                  # NOVO — a fonte única
│   │   ├── definicao.ts            # destinos, abas, itens do menu, mapa de rotas (dados)
│   │   ├── rotas.ts                # areaDe, abasDe, paiDe, trilhaDe (funções puras sobre o mapa)
│   │   ├── menu.ts                 # itensDoMenu(papel, lidera, pendencias)
│   │   ├── painel.ts               # linhasDoPainel(pendencias, papel, lidera)
│   │   └── pendencias.ts           # obterPendencias() (servidor, `cache` por requisição, tolera falha)
│   └── auth/permissoes.ts          # perde atalhosPorPapel/ATALHOS_MINISTERIOS; regras de rota ficam
├── components/
│   ├── casco/                      # NOVO — a estrutura da área logada
│   │   ├── CascoApp.tsx            # monta nav + cabeçalho + conteúdo (servidor)
│   │   ├── NavegacaoPrincipal.tsx  # cliente: usePathname, aria-current, indicadores via Suspense
│   │   ├── CabecalhoApp.tsx        # nome da seção, voltar, trilha (lg+), menu da pessoa
│   │   ├── MenuDaPessoa.tsx        # cliente: abrir/fechar, Esc, foco, clique fora
│   │   ├── AbasDeSecao.tsx         # cliente: abas + aria-current + ações da área
│   │   └── Indicador.tsx           # bolinha/contagem com texto para leitor de tela
│   ├── padroes/                    # NOVO — modelos de tela
│   │   ├── Pagina.tsx              # contêiner por variante e limite de largura
│   │   ├── GradeDeCartoes.tsx
│   │   ├── TabelaDeTrabalho.tsx    # rolagem própria, cabeçalho fixo, scope="col"
│   │   ├── FormularioEmSecoes.tsx
│   │   ├── LeituraComLateral.tsx
│   │   └── CentralDeArea.tsx       # grupos nomeados de opções
│   ├── Cabecalho.tsx               # REMOVIDO (substituído por casco/)
│   └── …                           # telas existentes passam a usar os padrões
├── app/
│   ├── (app)/layout.tsx            # passa a montar o CascoApp
│   ├── (app)/inicio/page.tsx       # saudação + painel de atenção + informativos recentes
│   ├── (publico)/layout.tsx        # a partir de lg: painel de marca + formulário
│   ├── (legal)/layout.tsx          # leitura com lateral
│   └── informativos-publicos/…     # grade e leitura com lateral
├── globals.css                     # variáveis de largura/medidas do casco (poucas linhas)
tests/
├── unit/navegacao-*.test.ts        # NOVO — definição, rotas, menu, painel
└── e2e/
    ├── navegacao-*.spec.ts         # NOVO — casca, menu, abas, painel, endereços antigos (celular)
    ├── *.computador.spec.ts        # NOVO — fluxos principais em 1280 px + tarefas de referência
    └── …                           # existentes atualizados para os novos caminhos
docs/
├── navegacao-e-padroes.md          # NOVO — guia curto
└── decisions/0020-navegacao-e-padroes-de-tela.md   # NOVO
playwright.config.ts                # segundo projeto "computador" (testMatch só *.computador.spec.ts)
```

**Decisão de estrutura**: aplicação única já existente. A casca e os padrões ficam em pastas novas de `src/components/`
(o guia de estrutura dizia "sem pasta por área"; estas duas são **transversais**, não por área, e o guia é atualizado). A
definição vive em `src/lib/navegacao/` porque é regra de interface compartilhada, como `src/lib/auth/permissoes.ts`.

## Fases de entrega (para o `/speckit-tasks`)

Cada fase deixa o app utilizável e passa na CI sozinha.

1. **Fundação**: definição da navegação + testes unitários; `obterPendencias`; projeto Playwright de computador; medição de
   base (tempo de telas e da CI) com dados fictícios.
2. **Casca**: navegação principal única, cabeçalho, menu da pessoa, abas; troca do `(app)/layout.tsx`; remoção de
   `Cabecalho.tsx`; atualização dos testes e2e que dependem dos rótulos antigos ("Trocas", "Aprovações", "Conta" na barra).
3. **Tela inicial e painel de atenção**; gerenciar dentro de Informativos e Estudos; centrais do ministério e do Louvor.
4. **Padrões de tela**: criar os componentes e migrar as telas (cartões, tabelas, formulários, leitura, janelas).
5. **Telas de entrada e públicas** (entrar, cadastro, recuperação, situação, termos, privacidade, informativos públicos).
6. **Fechamento**: guia, ADR 0020, `docs/estrutura.md`, medição final, acessibilidade (axe) em celular e computador,
   zoom 200% e 360 px, verificação das tarefas de referência.

## Acompanhamento de Complexidade

Nenhuma violação a justificar.
