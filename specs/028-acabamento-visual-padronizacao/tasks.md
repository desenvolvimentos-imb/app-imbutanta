# Tarefas: Acabamento visual e padronização das telas

**Entrada**: [spec.md](spec.md), [plan.md](plan.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/componentes.md](contracts/componentes.md), [contracts/tema.md](contracts/tema.md), [contracts/textos-e-simbolos.md](contracts/textos-e-simbolos.md), [quickstart.md](quickstart.md)

**Formato**: `- [ ] T### [P?] [História?] Descrição com caminho`. `[P]` = pode andar em paralelo (arquivos diferentes, sem depender de tarefa aberta). `[USn]` = história da spec (US1 filtros … US12 modo escuro).

**Ordem das fases**: peças comuns primeiro (Fundação); depois as histórias de padronização na ordem US1 → US11, que mexem em telas diferentes; o **modo escuro (US12) vem por último** porque a troca mecânica de cores (`text-white`, `bg-white`, véu) atravessa dezenas de arquivos que as outras histórias também editam. Não há mudança de banco: **nenhuma tarefa mexe em `supabase/`**. Cores só por tokens; nunca criar `loading.tsx`; botões que gravam usam `BotaoEnviar`/`BotaoDeAcao`.

## Fase 1: Preparação

- [x] T001 Reler `docs/navegacao-e-padroes.md`, `docs/design/guia-visual.md` (cap. 2 e 3), `src/components/FiltroEmFolha.tsx`, `src/components/base/FolhaDeAcoes.tsx` e `src/components/padroes/ListaDePessoas.tsx`; confirmar em `node_modules/next/dist/docs/01-app/02-guides/preventing-flash-before-hydration.md` (seção Themes) o padrão do script do tema e anotar o achado em `specs/028-acabamento-visual-padronizacao/research.md` (D12)
- [x] T002 Rodar a linha de base (`npm run typecheck`, `npm run lint`, `npm test`) e registrar em `specs/028-acabamento-visual-padronizacao/relatorio-final.md` (seção "Antes"), junto com o resultado atual de `node scripts/ci/verificar-mapa.mjs`
- [x] T003 Guardar capturas "antes" do celular (390 px) e da impressão dos relatórios (mídia `print`) e do Resultado do mês, com um script pontual `scripts/auditoria/capturar-relatorios.ts` (fora da CI), para a comparação do RF-029 / SC-012; salvar as imagens em `/private/tmp` (não versionar) e anotar o procedimento no relatório final

## Fase 2: Fundação (bloqueia as histórias)

- [x] T004 [P] Em `src/components/base/Icone.tsx`, acrescentar os ícones `cruz`, `estrela` e `whatsapp` (24×24, traço 1,75, `currentColor`, sem emoji; o `whatsapp` é um balão com fone, glifo próprio)
- [x] T005 [P] Criar `src/components/base/SeletorDeFiltro.tsx` (cliente) conforme `contracts/componentes.md`: `<label>` + `<select>` com `CLASSES_CAMPO`, opções `{ rotulo, href, atual }` que navegam com `router.push|replace`, e a variante local (`valor` + `aoMudar`) para `ListaDePessoas`
- [x] T006 [P] Criar `src/components/base/NavegacaoDeMes.tsx` conforme o contrato (celular: nome numa linha e botões abaixo; computador: anterior, nome e próximo na mesma linha, "Hoje" junto; `atalho` opcional; só CSS, sem `matchMedia`)
- [x] T007 [P] Criar `tests/unit/seletor-de-filtro.test.ts` (opção atual vira `value`; a variante local não aceita `href` e `aoMudar` juntos) e `tests/unit/navegacao-de-mes.test.ts` (renderização estática: nomes acessíveis "Mês anterior", "Próximo mês", "Hoje" só quando há `hojeHref`)
- [x] T008 [P] Criar helpers e2e em `tests/e2e/ajuda/filtro.ts`: `escolherFiltro(page, nome, opcao)` com `getByRole("combobox", { name })` + `selectOption` e espera da URL; manter `abrirFiltro` apenas até as histórias que o usam migrarem (remover em T080)
- [x] T009 [P] Criar helper e2e `abrirFolhaDe(page, nome)` e `medirMargens(page)` em `tests/e2e/ajuda/listas.ts` (abre o `dialog` da pessoa; devolve as margens do diálogo em relação à janela)

**Ponto de controle**: `npm run typecheck && npm test` passam; nenhuma tela mudou ainda.

## Fase 3: História 1 — Todo filtro de dados é lista de seleção (RF-001 a RF-003)

**Meta**: Agenda, Avisos, Estudos, gestão (escopo e situação), conclusão, Equipe, Usuários e Notificações com lista de seleção; abas, alternadores e formulários intactos.
**Teste independente**: em cada tela, escolher uma opção, recarregar e abrir o link filtrado; conferir que Lista/Mês, Próximas/Passadas e abas não mudaram.

- [x] T010 [US1] Reescrever `src/components/FiltroEmFolha.tsx` para usar `SeletorDeFiltro` (mesma interface para quem chama; sai a folha de busca e as pílulas) e atualizar `FiltroDaAgenda.tsx`, `FiltroAvisos.tsx` e `FiltroEstudos.tsx` (rótulo "Ministério"; preservando `q`, `c`, `f`, `mes`, `dias`, `anteriores` nos `href`)
- [x] T011 [US1] Converter em `src/components/FiltroGestao.tsx` o escopo **e** a situação (hoje pílulas) para `SeletorDeFiltro`, mantendo `endereco()` (um filtro preserva o outro), "Gerais" só para administrador e o rótulo `rotuloGeral` ("Da igreja" em estudos)
- [x] T012 [US1] Converter `src/components/FiltroConclusao.tsx` (`FiltroConclusaoEstudos`) para `SeletorDeFiltro` (Todos, Não concluídos, Concluídos; preserva `f` e `q`)
- [x] T013 [US1] Em `src/components/padroes/ListaDePessoas.tsx` (`:125-148`), trocar os botões `aria-pressed` pela variante local de `SeletorDeFiltro` ("Todos" mais os filtros recebidos); manter `filtroInicial` e o `key` de remontagem; valer para Equipe (`ListaDaEquipe.tsx`) e Usuários (`usuarios/lista.tsx`)
- [x] T014 [US1] Em `src/components/ListaDeNotificacoes.tsx` (`:83-102`), trocar os dois botões por `SeletorDeFiltro` ("Todas", "Não lidas") com `trocar="replace"`, mantendo `?filtro=nao_lidos` e o `key={filtro}`
- [x] T015 [US1] Remover `src/components/LinkDeFiltro.tsx` e as constantes de pílulas/folha se ficarem sem uso (`grep` antes); atualizar comentários que citam "pílulas"
- [x] T016 [P] [US1] Criar `tests/e2e/filtros-lista-de-selecao.spec.ts`: em cada tela da história, `combobox` com a opção atual; escolher outra muda a lista e a URL; recarregar mantém; abas e alternadores continuam como estavam; valor de `?f=`/`?filtro=` inválido cai no padrão sem erro
- [x] T017 [US1] Remover `tests/e2e/filtro-em-folha.spec.ts` e ajustar para `escolherFiltro`/`combobox` (contando `option` em vez de `link`, inclusive "Gerais" só para administrador e ministério desativado só em arquivados): `tests/e2e/avisos-leitura.spec.ts`, `estudos-leitura.spec.ts`, `avisos-arquivados.spec.ts`, `estudos-arquivados.spec.ts`, `avisos-gestao.spec.ts`, `estudos-gestao.spec.ts`, `progresso-ver.spec.ts`
- [x] T018 [US1] Ajustar `tests/e2e/notificacoes.spec.ts`, `notificacoes-acessibilidade.spec.ts`, `notificacoes-acessibilidade.computador.spec.ts`, `listas-de-pessoas.spec.ts`, `listas-de-pessoas.computador.spec.ts` e `equipe-painel.spec.ts` para o filtro em `combobox` (teclado: foco no `select` e setas, não Enter)

**Ponto de controle**: nenhuma tela de filtro tem pílula ou botão `aria-pressed` de filtro; `node scripts/ci/verificar-mapa.mjs` passa.

## Fase 4: História 2 — Agenda e largura das telas no computador (RF-004 a RF-006)

**Meta**: abas de área, faixa da Agenda e demais faixas de controles na largura da área.
**Teste independente**: no computador, a largura de cada faixa de controles é a do conteúdo (±1 px); no celular, sem rolagem horizontal.

- [x] T019 [US2] Em `src/components/casco/AbasDeSecao.tsx:65`, remover `lg:max-w-xl` das abas de área (não trocar por outro `max-w`: `sem-larguras-proprias`); conferir Escalas, Ministérios, Igreja e Estudos
- [x] T020 [US2] Em `src/components/AlternadorDeVisao.tsx`, tornar o alternador `w-full` com botões `flex-1` (sai `sm:self-start`/`sm:flex-none`), preservando `data-visao`, `data-testid="visao-lista|visao-mes"` e `localStorage`
- [x] T021 [US2] Em `src/app/(app)/agenda/page.tsx` (`:92-98`), agrupar filtro e alternador numa faixa `grid gap-3 lg:grid-cols-2` na largura da área, com o calendário abaixo na largura inteira
- [x] T022 [US2] Varredura das demais faixas estreitas à esquerda: `BuscaEstudos.tsx`, `FilaDeCartoes.tsx:73` (`lg:max-w-md`), `ListaDePessoas.tsx:105-146` (busca e filtro), `agenda/gerenciar/page.tsx:40`, `FiltroGestao.tsx`; ajustar para a largura da área usando só utilitários permitidos (`w-full`, `grid`, `flex-1`); os botões "Novo …" com `sm:self-start` são ações e ficam
- [x] T023 [P] [US2] Criar `tests/e2e/larguras-das-faixas.computador.spec.ts`: em Agenda, Avisos, Estudos, gestões, Equipe, Usuários, Notificações, Relatórios e Resultado do mês, `boundingBox` da faixa de controles = largura do conteúdo (±1 px) e as abas das quatro áreas iguais às do ministério; o calendário abaixo na largura inteira
- [x] T024 [US2] Ajustar `tests/e2e/navegacao-abas.computador.spec.ts`, `agenda-mes.computador.spec.ts` e `centrais.computador.spec.ts` se dependerem da largura antiga das abas

## Fase 5: História 3 — Navegação de mês igual em todo lugar (RF-007, RF-008)

**Meta**: Agenda e Resultado do mês com a mesma navegação (computador: uma linha; celular: nome e botões abaixo).
**Teste independente**: navegar pelos meses nas duas telas, nos meses atual e não atual, em 390 e 1280 px.

- [x] T025 [US3] Em `src/app/(app)/agenda/page.tsx` (`navegacaoDoMes`, `:66-83`), trocar o `<nav>` manual por `NavegacaoDeMes` (`hojeHref` só quando `mes !== mesDe(hoje)`; filtro preservado nos três `href` via `enderecoDaAgenda`)
- [x] T026 [US3] Em `src/components/resultado/VisoesDoResultado.tsx`, trocar o cabeçalho por `NavegacaoDeMes` com anterior, próximo e "Hoje" (`?visao=&mes=`, `mesAnterior`/`mesSeguinte` de `src/lib/agenda/grade.ts`) e passar o `SeletorDeMes` atual (formulário GET com `<input type="month">`) como `atalho`; aplicar nas três visões e manter o `<h2>` do mês dentro da navegação; conferir a isenção de `tests/unit/botoes-gravacao.test.ts:14` (o arquivo não muda de caminho)
- [x] T027 [P] [US3] Criar `tests/e2e/navegacao-de-mes.spec.ts` (celular) e `tests/e2e/navegacao-de-mes.computador.spec.ts`: no mês atual não há "Hoje"; fora dele há; no computador anterior, nome e próximo na mesma linha (mesmo `y`), no celular o nome acima dos botões; o campo de mês do Resultado salta para um mês distante; filtro da Agenda preservado
- [x] T028 [US3] Ajustar `tests/e2e/agenda-mes.spec.ts` e `agenda-acessibilidade*.spec.ts` se os seletores dos botões mudarem (nomes acessíveis "Mês anterior", "Próximo mês", "Hoje" permanecem)

## Fase 6: História 4 — Contato por WhatsApp discreto (RF-009, RF-010)

**Meta**: ícone ao lado do telefone nas tabelas do computador; botão com texto no celular e nos painéis.
**Teste independente**: Equipe e Usuários com pessoa com e sem telefone, no computador e no celular.

- [x] T029 [US4] Em `src/components/AcaoWhatsApp.tsx`, trocar `apenasLink` por `variante: "botao" | "icone"` (e `mostrarTelefone`); `icone` = link `size-11` com `Icone "whatsapp"`, `aria-label` "Abrir conversa no WhatsApp com {nome}", nada sem número
- [x] T030 [US4] Usar a variante `icone` na tabela da Equipe (`src/components/ListaDaEquipe.tsx:63-66`) e na coluna Telefone da tabela de Usuários (`src/app/(app)/usuarios/lista.tsx`, `colunasAprovados`), mantendo `botao` em `PainelDaPessoa.tsx:69` e na folha de Usuários
- [x] T031 [P] [US4] Criar `tests/e2e/whatsapp-icone.computador.spec.ts`: pessoa com telefone tem o ícone (sem texto "Abrir conversa" visível) e alvo ≥ 44 px; sem telefone não há ícone; nome acessível com o nome da pessoa; no celular e no painel o botão com texto continua; ajustar `tests/e2e/whatsapp.computador.spec.ts` e `whatsapp-lider.spec.ts` se preciso

## Fase 7: História 5 — Gerenciar funções com título e lápis (RF-011, RF-012)

**Meta**: nome uma só vez, lápis abre a edição com foco; sucesso fecha; erro mantém aberta.
**Teste independente**: renomear com sucesso, tentar nome repetido, desativar e reativar, no celular e no computador.

- [x] T032 [US5] Em `src/components/EditorFuncoes.tsx` (`LinhaFuncao`, `:31-73`), mostrar o nome só como título, com botão-ícone lápis (`aria-label="Renomear a função {nome}"`) ao lado; ao tocar, abrir campo "Novo nome" com `autoFocus`, "Salvar nome" (`BotaoEnviar`) e "Cancelar"; fechar ao sucesso da ação, manter aberto com a mensagem no erro; "Desativar"/"Reativar" inalterados
- [x] T033 [P] [US5] Acrescentar em `tests/e2e/funcoes-aptidoes.spec.ts` os cenários: nome único (um só texto com o nome da função), lápis → foco no campo → salvar fecha e mostra o novo título; nome repetido mantém a edição e mostra a mensagem; Cancelar fecha sem salvar; Desativar/Reativar seguem; repetir em `tests/e2e/funcoes-aptidoes.computador.spec.ts` (criar se não existir)

## Fase 8: História 6 — Folha de ações centralizada e em sanfona (RF-013, RF-014)

**Meta**: folha centralizada com margens iguais em qualquer largura, recuo único, sanfona.
**Teste independente**: abrir a folha a 360, 768 e 1280 px; abrir submenus em sequência.

- [x] T034 [US6] Em `src/components/base/FolhaDeAcoes.tsx`, deixar o `<dialog>` sempre centralizado (`inset-0 m-auto h-fit max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-lg rounded-cartao border`), remover a alça `lg:hidden` e o formato de folha de baixo; manter Esc, clique no fundo e devolução do foco
- [x] T035 [US6] Em `src/components/PainelDaPessoa.tsx` (`Secao`, `:34-44`), usar `<details name="painel-da-pessoa">` (sanfona nativa), manter "Aptidões" com `open` inicial e tirar o `pl-7` do conteúdo para seguir o recuo (`px-4`) do título e do botão de fechar
- [x] T036 [P] [US6] Criar `tests/e2e/folha-de-acoes.spec.ts`: margens iguais (±1 px) nos quatro lados a 360, 768 e 1280 px (`medirMargens`); conteúdo alinhado à esquerda do título; abrir uma seção fecha a anterior; "Aptidões" aberta ao entrar
- [x] T037 [US6] Atualizar `tests/e2e/listas-de-pessoas.spec.ts:68-69` (abria "Papel e contato" e "Remover do ministério" juntas: passar a abrir uma por vez) e conferir `equipe.computador.spec.ts`, `equipe-painel.spec.ts`, `louvor-cadastros.spec.ts`, `participantes.spec.ts`, `lider-acompanha.spec.ts`, `tests/e2e/ajuda/listas.ts` (`abrirSecao`)

## Fase 9: História 7 — Usuários com linha enxuta e painel limpo (RF-015, RF-016)

**Meta**: linha com nome, e-mail, papel, telefone (+ícone) e "Ações"; papel e acesso só no painel; sem nome repetido nem frase cortada.
**Teste independente**: como administrador, alterar papel, remover e restaurar acesso pelo painel no computador e no celular.

- [x] T038 [US7] Em `src/app/(app)/usuarios/lista.tsx`, passar `acoesSempreEmFolha` a `ListaDePessoas` (como a Equipe), de modo que a linha mostre só nome, e-mail, papel, telefone com `AcaoWhatsApp variante="icone"` e "Ações" nos dois tamanhos
- [x] T039 [US7] Em `src/app/(app)/usuarios/lista.tsx` (`botaoSituacao`, `:39-48`, e o formulário de papel, `:98-118`), deixar o nome só no título da folha: rótulo visível "Papel", botões "Alterar papel", "Remover acesso", "Restaurar acesso", "Reaprovar" (texto inteiro, sem terminar em "de"); **manter os `aria-label` com o nome completo** ("Alterar papel de {nome}", "Remover acesso de {nome}") e o campo localizável por `getByLabel("Papel de {nome}")`
- [x] T040 [P] [US7] Criar `tests/e2e/usuarios-painel.spec.ts` (celular e computador): linha sem controles de papel/acesso; "Ações" abre a folha; o nome aparece só no título (contar ocorrências visíveis); botões "Remover acesso" e "Restaurar acesso" com a frase inteira a 320 px (sem `text-overflow`); nome acessível completo
- [x] T041 [US7] Ajustar `tests/e2e/papeis.spec.ts`, `listas-de-pessoas.computador.spec.ts:96-103` (ações deixam de ficar inline: abrir a folha), `listas-de-pessoas.spec.ts:131-140` e `whatsapp-lider.spec.ts:51-57`

## Fase 10: História 8 — Um só "Gerenciar" em Estudos (RF-017, RF-018)

**Meta**: um botão "Gerenciar" e seletor Estudos | Trilhas nas duas gestões.
**Teste independente**: como administrador, abrir Estudos → Gerenciar → alternar para Trilhas e voltar.

- [x] T042 [US8] Em `src/lib/navegacao/definicao.ts` (`ACOES_DA_AREA.estudos`), remover "Gerenciar trilhas" (ficam "Novo estudo" e "Gerenciar"); atualizar `tests/unit/navegacao-menu.test.ts:38-52` e `tests/unit/navegacao-destinos.test.ts:40-43` (ordem e quantidade das ações)
- [x] T043 [US8] Criar `src/components/SeletorDeGestao.tsx` (`Segmentado` "Gerenciar" com Estudos → `/estudos/gerenciar` e Trilhas → `/estudos/trilhas/gerenciar`, `aria-current`) e usá-lo no topo de `src/app/(app)/estudos/gerenciar/page.tsx` e `src/app/(app)/estudos/trilhas/gerenciar/page.tsx`, abaixo do `h1`; endereços e títulos não mudam
- [x] T044 [P] [US8] Criar `tests/e2e/estudos-gerenciar-seletor.spec.ts`: um só link "Gerenciar" em `/estudos`; seletor nas duas gestões com a opção atual marcada; trocar leva à outra tela; o quiz continua dentro de cada estudo; membro comum não vê "Gerenciar"
- [x] T045 [US8] Ajustar `tests/e2e/navegacao-abas.spec.ts:65-96`, `navegacao-abas.computador.spec.ts:16-26`, `tarefas-de-referencia.computador.spec.ts:98-110`, `trilhas-gerenciar.spec.ts`, `trilhas-manter.spec.ts` (se chegavam pelo botão "Gerenciar trilhas") e a linha de `/estudos/trilhas/gerenciar` em `src/lib/navegacao/definicao.ts` (`ROTAS`: tela-pai) conferindo `tests/unit/navegacao-rotas.test.ts`

## Fase 11: História 9 — Textos mais diretos (RF-019, RF-020)

**Meta**: frases removidas e texto novo das notificações.
**Teste independente**: abrir instalar, convite no Início, tela do computador e a ativação de notificações.

- [x] T046 [US9] Em `src/app/(app)/instalar/page.tsx:15`, tirar "É opcional: o app continua funcionando por inteiro no navegador."; em `src/lib/instalacao/mensagens.ts`, tirar a frase de `conviteCorpo` (`:4`) e de `computadorCorpo` (`:22-24`, "No computador você já usa o app pelo navegador, sem instalar nada."), mantendo só o que se ganha ao instalar e como fazer
- [x] T047 [US9] Em `src/components/AtivarNotificacoesNoAparelho.tsx` (`Explicacao`, `:18-25`), trocar o texto pelo de `contracts/textos-e-simbolos.md`, literal
- [x] T048 [P] [US9] Criar `tests/unit/textos-removidos.test.ts`: varre `src/` e falha se existir "continua funcionando por inteiro", "continua funcionando pelo navegador" ou "você já usa o app pelo navegador"; confere o texto novo das notificações literal e que contém "só o assunto" e nenhum marcador de nome ou título
- [x] T049 [US9] Ajustar `tests/e2e/notificacoes-aparelho.spec.ts:62` (`/Você pode desligar quando quiser/` → trecho do texto novo) e conferir `instalacao-computador.computador.spec.ts:13`, `instalacao-guia.spec.ts`, `instalacao-confirmacao.spec.ts`

## Fase 12: História 10 — Ícones dos tipos de evento e símbolos (RF-021 a RF-023)

**Meta**: ícones no lugar dos símbolos de texto; `simbolo` do quiz removido.
**Teste independente**: um evento de cada tipo em lista, mês, detalhe e gestão; procurar símbolos nas telas citadas.

- [x] T050 [US10] Em `src/lib/agenda/tipos.ts`, trocar `simbolo` por `icone: NomeDoIcone` (culto→`cruz`, reunião→`pessoas`, estudo→`livro`, especial→`estrela`, outro→`calendario`; `import type`) e atualizar `tests/unit/agenda-tipos.test.ts` (ícone válido e distinto por tipo)
- [x] T051 [US10] Usar `<Icone nome={…} />` (decorativo, nome do tipo em texto ou `sr-only`) em `src/components/CartaoEvento.tsx:21`, `GradeDoMes.tsx:80,86`, `DetalheDoEvento.tsx:20` e `src/app/(app)/agenda/gerenciar/page.tsx:96`; manter `FormularioEvento.tsx:174` só com o nome; atualizar `tests/e2e/agenda-mes.spec.ts:20` (conferir o ícone do tipo, não `◆`)
- [x] T052 [P] [US10] Trocar `★` por `Icone estrela` em `src/app/(app)/estudos/trilhas/gerenciar/page.tsx:69` e `.../gerenciar/[id]/page.tsx:50`; `✓` por `Icone confirmar` em `src/components/BarraDeReacoes.tsx:66` e `PresencaDoEvento.tsx:64`; `ⓘ` por `Icone informacao` em `VisaoGeralMinisterios.tsx:19`; `■`/`◇` por dois ícones distintos com o texto "Obrigatória"/"Preferência" em `TextoRegra.tsx:25` (conferir o nome acessível de cada controle)
- [x] T053 [P] [US10] Remover a propriedade `simbolo` de `rotuloItem` em `src/lib/quiz/pontuacao.ts:16-17`, o uso em `src/components/ResultadoQuiz.tsx` (se houver) e a expectativa em `tests/unit/pontuacao-quiz.test.ts:29-32`; marcar fechada a T084 de `specs/021-nova-identidade-visual/tasks.md`
- [x] T054 [P] [US10] Criar `tests/unit/sem-simbolos-de-texto.test.ts`: varre `src/**/*.{ts,tsx}` (ignorando comentários e `lib/meus-dados/arquivo-leitura.ts`) e falha com `◆ ● ■ ▲ ★ ✓ ✗ ⓘ ◇`

## Fase 13: História 11 — Relatórios no computador (RF-024 a RF-029)

**Meta**: faixa única de cartões, envelope único de tabelas, seções lado a lado, filtros e botões na mesma linha, instalação por último; Resultado do mês no mesmo padrão; celular e impressão iguais.
**Teste independente**: abrir relatórios e Resultado do mês a 1024, 1280, 1440 e 1920 px; comparar celular e impressão com as capturas da T003.

- [x] T055 [P] [US11] Criar `src/lib/relatorios/faixa.ts` (`colunasDaFaixa(total)` pura, tabela de classes literais por largura, sem órfão quando há divisão exata e, senão, última linha esticada) e `tests/unit/relatorios-faixa.test.ts` (18 → 2/3/6 colunas; 7, 5, 1, 0 sem exceção e sem cartão sozinho quando existir divisão exata)
- [x] T056 [P] [US11] Criar `src/components/padroes/FaixaDeCartoes.tsx` (usa `colunasDaFaixa`) e `src/components/padroes/EnvelopeDeTabela.tsx` (título dentro, `TabelaDeTrabalho`, cabeçalho único, primeira coluna `th scope="row"`, `numerica` à direita com `tabular-nums`, `<colgroup>`; celular `md:hidden` em `<dl>`, impressão como hoje)
- [x] T057 [US11] Em `src/components/CartaoNumero.tsx`, pôr "Como foi calculado" num `<details>` recolhido no computador, mantendo o parágrafo visível no celular (`md:hidden`) e na impressão (`hidden print:block`, `<details>` com `print:hidden`); em `src/components/PainelRelatorios.tsx`, `SecoesRelatorio.tsx` e `src/lib/relatorios/texto.ts`, reunir **todos** os cartões numa única `FaixaDeCartoes` no topo (as seções ficam só com as tabelas)
- [x] T058 [US11] Migrar para `EnvelopeDeTabela`: `TabelaEmpilhavel.tsx` (Pendências, Disponibilidade, Estudos, Visão geral), `EquilibrioEscalas.tsx` (a lista vira tabela no envelope; continua fora de planilha e impressão), a tabela de `CartaoInstalacaoApp.tsx`; `SecoesRelatorio.tsx` deixa de pôr o `<h2>` fora
- [x] T059 [US11] Em `src/components/PainelRelatorios.tsx` (`:123-168`): Pendências e Disponibilidade em `grid gap-6 xl:grid-cols-2`; `FiltrosRelatorio` e `BotoesSaidaRelatorio` na mesma linha (`lg:flex-row lg:items-end lg:justify-between`); em `src/app/(app)/relatorios/page.tsx`, mover `CartaoInstalacaoApp` para depois do painel
- [x] T060 [US11] Resultado do mês: `src/components/TabelaRelatorio.tsx` e `TabelaLimitacoes.tsx` passam a `EnvelopeDeTabela` (limitações em tabela no computador, cartões no celular), a conferência (`ListaConferencia`) entra num envelope igual, e a coluna "Observações" some (cabeçalho e células) quando todas as observações estão vazias; `src/app/(app)/ministerios/[id]/resultado/page.tsx` confirma o `Segmentado` na largura da área
- [x] T061 [P] [US11] Criar `tests/e2e/relatorios-padrao.computador.spec.ts`: a 1024, 1280, 1440 e 1920 px, uma só faixa de cartões sem cartão sozinho nem buraco; "Como foi calculado" recolhido e abrindo; todos os `th` do envelope alinhados e números à direita; Pendências e Disponibilidade lado a lado em tela larga; filtros e botões na mesma linha (mesmo `y`); cartão de instalação por último (administrador); Resultado do mês sem "Observações" quando vazio
- [x] T062 [US11] Ajustar `tests/e2e/relatorios-uso.spec.ts:27-48` (abrir o `<details>` antes de procurar a fórmula) e `relatorios-uso.computador.spec.ts:19-26,55`, `louvor-limitacoes-relatorio.spec.ts`, `ministerio-abas.spec.ts`, `centrais.spec.ts`
- [x] T063 [US11] Comparar com as capturas da T003: celular (390 px) e impressão dos relatórios e do Resultado do mês idênticos; anotar o resultado em `specs/028-acabamento-visual-padronizacao/relatorio-final.md`

## Fase 14: História 12 — Modo escuro (RF-030 a RF-034)

**Meta**: Claro/Escuro/Automático em Conta, guardado no aparelho, sem piscar, com o mesmo contraste mínimo.
**Teste independente**: trocar a opção, recarregar, percorrer as telas, imprimir e baixar a cópia dos dados.

- [x] T064 [P] [US12] Criar `src/lib/tema/escolha.ts` (`Escolha`, `lerEscolha(valor: unknown)`, `resolver(escolha, aparelhoEscuro)`; inválido → `claro`) e `src/lib/tema/script.ts` (texto do script em linha, único), com `tests/unit/tema.test.ts` (resolver, valor inválido, e o script executado em `node:vm` com `localStorage` e `matchMedia` simulados, incluindo `localStorage` que lança erro)
- [x] T065 [US12] Em `src/app/globals.css`, acrescentar os tokens novos nos dois temas (`na-marca`, `veu`, `superficie-foto`) e o bloco `/* tema-escuro:inicio */ @media screen { html[data-tema="escuro"] { color-scheme: dark; … } } /* tema-escuro:fim */` com a paleta de `research.md` D12; trocar o comentário "Apenas tema claro" pela nova regra; a impressão continua clara (`@media screen`)
- [x] T066 [US12] Em `tests/unit/tokens-contraste.test.ts`, extrair o bloco escuro pelo marcador e validar a **mesma** tabela de pares para os dois conjuntos (incluindo `na-marca` sobre `marca` e `tinta` sobre `marca-clara`), mais a checagem de que todo token do claro tem o par no escuro; ajustar os valores do escuro até passar
- [x] T067 [US12] Em `src/app/layout.tsx`, `<html data-tema="claro" suppressHydrationWarning>` e o `<script dangerouslySetInnerHTML>` de `src/lib/tema/script.ts` no `<head>`; criar `src/components/AplicarTema.tsx` (cliente: ouvinte de `matchMedia` só enquanto a escolha é Automático) e montá-lo no layout
- [x] T068 [US12] Criar `src/components/conta/SeletorDeTema.tsx` (cliente; radio com `Opcao`: "Claro", "Escuro", "Automático (segue o aparelho)"; grava `im-butanta:tema`, aplica na hora) e a seção "Aparência" em `src/app/(app)/conta/page.tsx` (padrão de seção da tela, com o texto de que a escolha vale neste aparelho); linha sobre a preferência no aparelho em `src/app/(legal)/privacidade/page.tsx`
- [x] T069 [US12] Trocar `text-white` sobre fundo de marca por `text-na-marca` em `Cartao.tsx`, `LinkDeFiltro`/seletores que ainda o usem, `ListaDePessoas.tsx`, `BotaoFlutuante.tsx`, `MenuDaPessoa.tsx`, `CirculoDeIniciais.tsx`, `GradeDoMes.tsx`, `PassoDeInstalacao.tsx`, `Contador.tsx`, `SinoDeNotificacoes.tsx`, `PaginaDeEntrada.tsx`, `CartaoProximaEscala.tsx`, `BlocoVideo.tsx`, `BotaoImprimir.tsx`, `estilos-botao.ts` (botão primário) — todos em `src/components/` (e `src/app/**` quando houver); conferir com `grep -rn "text-white" src/`
- [x] T070 [US12] Trocar `bg-white`/`bg-white/25` por `bg-superficie` (e tokens equivalentes) em `AlertaSair.tsx`, `ConfirmarPublico.tsx`, `CopiarLinkPublico.tsx`, `BuscaPessoa.tsx`, `base/Opcao.tsx`, `ResumoProgresso.tsx`, `OpcoesDeDisponibilidade.tsx`, `ImagemQuiz.tsx`, `GaleriaFotos.tsx`, `src/app/(app)/ministerios/[id]/formularios.tsx`; trocar `backdrop:bg-tinta/*` e véus por `bg-veu`; `BotaoGoogle.tsx` e `LogoIgreja.tsx` mantêm fundo branco fixo e texto escuro fixo (exceções)
- [x] T071 [US12] Criar `src/components/base/MolduraDeFoto.tsx` (+ classe `.moldura-de-foto` em `globals.css`, com `brightness(.9)` no escuro) e usá-la em `MiniaturaAviso.tsx`, `MiniaturaEstudo.tsx`, `GaleriaFotos.tsx`, `CampoImagem.tsx`, `CampoCapa.tsx`, `ImagemQuiz.tsx` e nas imagens de leitura de estudos e avisos
- [x] T072 [US12] Estender `tests/unit/sem-cores-antigas.test.ts` para barrar `text-white`, `bg-white`, `text-black`, `bg-black` e hexadecimais soltos em `src/`, com a lista fixa de exceções de `contracts/tema.md`; acrescentar a checagem de que `src/lib/meus-dados/arquivo-leitura.ts` não referencia `data-tema` nem variáveis de tema e de que `supabase/templates/*.html` não mudaram (RF-033 / SC-016)
- [x] T073 [P] [US12] Criar `tests/e2e/tema-escuro.spec.ts`: sem escolha é Claro mesmo com o aparelho escuro (`colorScheme: "dark"`); escolher Escuro e recarregar mantém; **primeiro quadro**: com `addInitScript` gravando `escuro`, `data-tema` já vale `escuro` em `domcontentloaded`, antes da hidratação; Automático segue `colorScheme` emulado e reage à troca; valor inválido guardado volta a Claro; `emulateMedia({ media: "print" })` mostra as cores claras; controle de data e `select` com `color-scheme: dark`
- [x] T074 [P] [US12] Criar `tests/e2e/tema-escuro-contraste.spec.ts` (celular e computador): com `escuro` guardado, rodar axe com a regra `color-contrast` em Início, Agenda, Avisos, Estudos (com foto), quiz com imagem, Equipe, Usuários, Relatórios, Conta, Entrar e cadastro; fotos dentro de `.moldura-de-foto`; sem rolagem horizontal
- [x] T075 [US12] Rodar o `tema-escuro-contraste` e corrigir **no token** (não na tela) o que falhar; conferir visualmente no navegador do app (preview) Entrar, Início, Agenda, um estudo com foto, o quiz e os relatórios nos dois temas e registrar no relatório final

## Fase 15: Acabamento e fechamento

- [x] T076 [P] Atualizar `docs/design/guia-visual.md` (seção "Modo escuro" com a paleta e as regras; padrões de lista de seleção, faixa na largura, navegação de mês, envelope de tabela, folha de ações), `docs/navegacao-e-padroes.md` (filtro = lista de seleção; "Gerenciar" único) e `docs/estrutura.md` (peças novas e `src/lib/tema/`); nota em `specs/021-nova-identidade-visual/spec.md:266` apontando para o ADR 0038
- [x] T077 [P] Atualizar `.github/mapa-de-areas.json` com as pastas e os e2e novos e rodar `node scripts/ci/verificar-mapa.mjs` e `node scripts/ci/decidir-escopo.mjs --simular --base origin/develop --head HEAD`
- [x] T078 Rodar `npm run typecheck`, `npm run lint`, `npm test`; depois `npx supabase db reset`, `npm run test:db` e `npm run test:integracao` **inteiros** (nada deve mudar) e registrar no relatório final
- [x] T079 Rodar `npm run test:e2e:completo` (build de produção, `CI=1`) e corrigir o que quebrar; nenhum teste de acesso pode ser alterado em comportamento
- [x] T080 Remover o helper antigo `abrirFiltro` de `tests/e2e/ajuda/filtro.ts` e qualquer código sem uso deixado pelas histórias (`grep` por `FiltroEmFolha`, `LinkDeFiltro`, `apenasLink`, `simbolo`)
- [x] T081 Passar o quickstart (`specs/028-acabamento-visual-padronizacao/quickstart.md`) como verificação manual guiada pelo navegador do app: celular 390 px e computador 1280 px, claro e escuro; teclado na lista de seleção, na folha e no seletor de tema
- [x] T082 Preencher `specs/028-acabamento-visual-padronizacao/relatorio-final.md` (antes × depois, capturas comparadas, resultado de cada suíte, o que ficou como limite: `themeColor` fixo, sanfona em navegador antigo, filtros dependem de JavaScript) e marcar o ADR 0038 como Aceita

## Dependências e ordem

- Fase 1 → Fase 2 → histórias. **US1 antes de US2** (a faixa da Agenda usa o novo filtro); **US4 antes de US7** (ícone do WhatsApp na tabela de Usuários); **US6 antes de US7** (folha centralizada e sanfona); **US3 antes de US11** (a navegação de mês do Resultado do mês); **US12 por último** entre as histórias (troca de cores atravessa os mesmos arquivos). US5, US8, US9 e US10 são independentes entre si e das demais.
- T017/T018, T037, T041, T045, T049, T062 ajustam testes que as tarefas de código da mesma história quebram: rodar `npm run test:e2e` no escopo da área tocada ao fim de cada história.

## Paralelismo

- Fundação: T004, T005, T006, T007, T008, T009 em paralelo.
- Depois da Fundação, US5, US8, US9, US10 e US11 (parte de peças T055/T056) podem andar juntas por tocarem arquivos diferentes; US1 → US2 → US3 e US4 → US6 → US7 são sequências.
- Dentro da US12: T064 em paralelo com T065; T073 e T074 em paralelo depois de T068.

## Estratégia

- **MVP**: Fundação + US1 (filtros) + US2 (larguras) + US3 (mês) entregam a maior parte da coerência visível; as demais histórias são incrementos independentes. Como o pedido é entregar tudo num PR, a ordem acima é a ordem de commit (um commit por história, com os testes ajustados dela), e o modo escuro entra por último.

## Fase 16: Convergência

- [x] T083 Trocar o véu `bg-tinta/50` do menu da pessoa no celular por `bg-veu` em `src/components/casco/MenuDaPessoa.tsx` per contracts/tema.md (contradicts)
- [x] T084 Dar ao quadro do vídeo tokens próprios (`quadro-video`, `texto-sobre-video`), escuros nos dois temas, em `BlocoVideo.tsx` e `globals.css`, com par de contraste em `tokens-contraste.test.ts`, per RF-031/SC-015 (partial)
- [x] T085 Tirar o nome da pessoa do alerta de "Remover do ministério" em `PainelDaPessoa.tsx` per SC-007 (partial)
- [x] T086 Fazer filtros e botões dos Relatórios dividirem a linha a partir de `xl` e documentar que abaixo disso empilham, per RF-027 (partial)
- [x] T087 Registrar no contrato `componentes.md`, no ADR 0038 e no relatório final que a moldura de foto é a classe `moldura-de-foto` e que o botão do Google segue o fundo do tema; tirar a classe do `<div>` de erro de `ImagemQuiz.tsx` per contracts/componentes.md e contracts/tema.md (contradicts)
- [x] T088 Acrescentar `EnvelopeDeTabela`, `FaixaDeCartoes`, `faixa.ts` e a moldura de foto a `docs/estrutura.md` e limpar o comentário de "Gerenciar trilhas" em `AbasDeSecao.tsx` per RF-035 (partial)
