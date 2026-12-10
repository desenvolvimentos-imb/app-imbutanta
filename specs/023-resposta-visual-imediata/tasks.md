# Tarefas: Resposta Visual Imediata ao Toque

**Entrada**: documentos de `specs/023-resposta-visual-imediata/` (plan, spec, research, data-model, contracts, quickstart)

**Formato**: `- [ ] T### [P?] [História?] Descrição com caminho`. `[P]` = pode rodar em paralelo (arquivos diferentes, sem dependência pendente).

**Testes**: incluídos (a constituição pede teste para lógica; a marca, a barra e o esqueleto têm lógica pura e e2e de tempo).

## Fase 1: Preparação

- [X] T001 Ler `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/loading.md` e `error.md` e confirmar `retry` e o comportamento de `loading.tsx` dentro de `(app)` (anotar divergências em `specs/023-resposta-visual-imediata/research.md`)
- [X] T002 Acrescentar ao `src/app/globals.css` os tokens e regras de base dos sinais: `@keyframes respirar`, `@keyframes girar`, `@keyframes avancar`, classes `.esqueleto-bloco`, `[data-carregando]`, `.barra-de-navegacao[data-fase]`, atraso/esmaecimento de entrada do esqueleto e o bloco único `@media (prefers-reduced-motion: reduce)` que zera todas (só tokens existentes, sem cor nova)

## Fase 2: Fundação (bloqueia as histórias)

- [X] T003 [P] Criar a lógica pura em `src/lib/navegacao/carregamento.ts`: `ehNavegacaoInterna`, `proximaFase`, constantes (`ATRASO_BARRA=150`, `TETO=60000`) e os textos "Carregando a próxima tela" / "Tela carregada"
- [X] T004 [P] Criar `src/components/base/Girando.tsx` (indicador giratório CSS, `aria-hidden`, arco fixo com movimento reduzido)
- [X] T005 [P] Criar `src/components/padroes/Esqueleto.tsx` com as peças sem texto (`EsqueletoBloco`, linha, cartão) e as formas `EsqueletoPadrao`, `EsqueletoListaDeCartoes`, `EsqueletoTabela`, `EsqueletoLeitura`, `EsqueletoFormulario`, `EsqueletoNumeros`, todas com `data-testid="esqueleto"`, `aria-hidden` e `inert`, usando as mesmas larguras, espaços e cartões de `Pagina` e `Cartao`
- [X] T006 [P] Teste unitário `tests/unit/carregamento.test.ts`: o que conta como navegação (modificadores, `target`, `download`, externo, âncora, mesma URL, `aria-current`) e as transições de fase, e o teto de 60 s que desliga os sinais (RF-038)
- [X] T007 [P] Teste unitário `tests/unit/esqueletos.test.ts`: renderização estática de cada forma não contém texto, tem `aria-hidden` e usa só classes de token

## Fase 3: História 1 – Marca de carregando no item tocado (P1)

**Meta**: todo link interno mostra pressionado + indicador em ≤ 100 ms. **Teste independente**: e2e com respostas atrasadas, celular e computador.

- [X] T008 [US1] Criar `src/components/casco/SinalDeNavegacao.tsx` (cliente): ouvinte de `click` em captura que liga/desliga `data-carregando`, desliga ao mudar `usePathname`/`useSearchParams` (em `Suspense`), em `pagehide` e no teto de 60 s
- [X] T009 [US1] Montar `<SinalDeNavegacao />` em `src/app/layout.tsx`
- [X] T010 [US1] Estilizar `[data-carregando]` em `src/app/globals.css`: fundo pressionado do token, indicador no canto (pseudo-elemento absoluto, sem mudar tamanho), variantes para barra inferior, menu lateral, abas e cartões; `:active` imediato em links e cartões
- [X] T011 [P] [US1] Conferir no código os links especiais e acrescentar `data-sem-marca` onde a marca não cabe (links dentro de texto corrido) em `src/components/casco/*.tsx`, `src/components/base/Cartao.tsx` e `src/components/base/Segmentado.tsx`
- [X] T012 [US1] e2e `tests/e2e/resposta-visual.spec.ts` (celular) e `tests/e2e/resposta-visual.computador.spec.ts`: marca em ≤ 100 ms na barra inferior/menu lateral, aba, menu da pessoa, sino e cartão; passa ao novo item; some ao chegar; item ativo não ganha marca

## Fase 4: História 2 – Esqueleto da tela de destino (P1)

**Meta**: cada área abre com esqueleto próprio e sem pulo. **Teste independente**: rede lenta e varredura de arquivos. **Revisão de desenho** (ver research R-03): o esqueleto é desenhado no navegador, não por `loading.tsx`, porque `loading.tsx` troca o 404 por 200 nas telas sem acesso.

- [X] T013 [US2] Criar `src/app/(app)/error.tsx` (mensagem e "Tentar de novo" dentro do casco) e `src/components/casco/destino-lento.ts` (ponte do destino de uma navegação lenta)
- [X] T014 [US2] Criar `src/lib/navegacao/forma-esqueleto.ts` (`formaDoEsqueleto`: cartões, tabela, leitura, formulário, números, por endereço de destino) cobrindo todas as áreas: início, escalas, pedidos de troca, disponibilidade, ministérios e detalhes, estudos (lista, estudo, trilhas, quiz), informativos, avisos, aprovações, usuários, relatórios, conta e perfil
- [X] T015 [US2] `ConteudoDoCasco` desenha `EsqueletoDaForma` no lugar do conteúdo da partida quando há destino lento; `SinalDeNavegacao` informa o destino aos 150 ms; CSS esconde o conteúdo da partida (`main[data-esqueleto]`)
- [X] T016 [US2] Teste `tests/unit/esqueletos-cobertura.test.ts`: toda tela de `(app)` tem forma válida, a tabela de formas esperadas por área, e nenhum `loading.tsx` em `src/app` (RF-033: nenhuma consulta nova; 404 preservado)
- [X] T017 [US2] e2e (em `tests/e2e/ajuda/resposta-visual.ts`): rede lenta mostra esqueleto sem texto, `aria-hidden` e `inert`, com cabeçalho e navegação fixos; navegação rápida não mostra esqueleto (RF-013)
- [ ] T018 [US2] e2e: falha de carregamento mostra a tela de erro com "Tentar de novo" dentro do casco e a navegação funcionando; variação de altura na troca do esqueleto pelo conteúdo ≤ 24 px

## Fase 5: História 4 – Botões de gravação (P1)

**Meta**: indicador, texto e largura estáveis, sem segundo toque. **Teste independente**: rede lenta, toque duplo e falha provocada.

- [X] T021 [US4] Criar o gancho `useLarguraEstavel` em `src/components/useLarguraEstavel.ts` e atualizar `BotaoEnviar` em `src/components/Botao.tsx` (indicador `Girando`, `textoEnviando` padrão "Enviando...", largura estável, `disabled` durante o envio)
- [X] T022 [P] [US4] Dar o verbo certo (`textoEnviando`) aos usos de `BotaoEnviar` em `src/app/(publico)/*/formulario.tsx`, `src/app/(situacao)/aguardando-aprovacao/formulario.tsx`, `src/app/(app)/ministerios/novo/formulario.tsx`, `src/app/(app)/ministerios/[id]/formularios.tsx`, `src/components/Formulario*.tsx`, `AcoesInformativo.tsx`, `AcoesDaEdicao.tsx`, `PublicarEscala.tsx`, `RestaurarVersao.tsx`, `ExcluirConta.tsx`: "Salvando...", "Publicando...", "Arquivando...", "Removendo..." etc., mantendo o texto de confirmação existente
- [X] T023 [P] [US4] Botões com `useTransition`: aplicar indicador, verbo e largura estável, e `if (pendente) return`, em `BotaoConclusao.tsx`, `BotoesResposta.tsx`, `ListaDeAvisos.tsx` ("Aguarde..." → "Carregando..."), `AtivarAvisosNoAparelho.tsx`, `PreferenciasDeAvisos.tsx`, `ConviteAvisos.tsx`, `EditorQuiz.tsx` ("Aguarde…" → "Salvando…"), `FormularioGeracao.tsx` ("Aguarde..." → "Conferindo..."), `PublicarRegras.tsx`, `ImportarRegras.tsx`, `FormularioTesteRegras.tsx`
- [X] T024 [P] [US4] Botões de confirmação e destrutivos: `AcaoComConfirmacao.tsx`, `AcoesPedido.tsx`, `AcoesConsulta.tsx`, `CartaoPedidoTroca.tsx`, `ListaParticipantes.tsx`, `RemoverData.tsx`, `app/(app)/usuarios/lista.tsx`, `app/(app)/aprovacoes/fila.tsx` e `pedidos.tsx`: mesmo comportamento, texto de confirmação preservado
- [X] T025 [US4] Conferir que as ações sem troca de tela (concluir estudo, responder escala, marcar aviso lido, ativar avisos) mostram "enviando" → "Concluído"/"Confirmado" ou erro com tentar de novo, nunca o resultado antes de gravar, em `BotaoConclusao.tsx`, `BotoesResposta.tsx`, `src/app/(app)/avisos/[id]/page.tsx` e `AtivarAvisosNoAparelho.tsx`; mantém o que foi escrito em falha
- [X] T026 [P] [US4] Teste `tests/unit/botoes-gravacao.test.ts`: todo componente com `useTransition` ou `BotaoEnviar` que grava tem a proteção de segundo toque (`disabled`/`pendente`) e nenhum texto "Aguarde" resta nos botões
- [X] T027 [US4] e2e (em `resposta-visual.spec.ts`): toque duplo grava uma vez, indicador em ≤ 100 ms, largura do botão igual em repouso e enviando, falha mantém o texto escrito

## Fase 6: História 3 – Barra de progresso (P2)

**Meta**: faixa fina só acima de 150 ms. **Teste independente**: atrasos de 50 ms, 300 ms e 3 s.

- [X] T028 [US3] Acrescentar a barra (`data-testid="barra-de-navegacao"`, `aria-hidden`, `pointer-events:none`, 3 px, token `marca`) e as fases a `src/components/casco/SinalDeNavegacao.tsx`, com atraso de 150 ms, avanço, completar e sumir (abandono e falha incluídos)
- [X] T029 [US3] Estilos da barra e do movimento reduzido (faixa fixa) em `src/app/globals.css`
- [X] T030 [US3] e2e: 50 ms não mostra barra; 300 ms e 3 s mostram, completam e somem; movimento reduzido sem animação; barra não cobre cabeçalho nem navegação

## Fase 7: História 5 – Acessibilidade (P2)

- [X] T031 [US5] Acrescentar a região `role="status"` com os dois avisos, uma vez por navegação e só quando a barra aparece, em `SinalDeNavegacao.tsx`
- [X] T032 [P] [US5] Estender `tests/unit/tokens-contraste.test.ts` (ou o teste equivalente em `tests/unit/`) com os pares do esqueleto e do indicador e conferir que `sem-cores-antigas` continua passando
- [X] T033 [US5] e2e: um aviso de carregando e um de carregou por navegação, esqueleto e barra sem foco e fora da árvore de acessibilidade, foco vai ao título da nova tela, `prefers-reduced-motion` sem animação calculada (`getAnimations()`), Tab com foco visível
- [X] T034 [P] [US5] Rodar os testes de acessibilidade existentes (`acessibilidade*.spec.ts`, `identidade-visual*.spec.ts`) e corrigir qualquer regressão

## Fase 8: História 6 – Medição antes e depois (P3)

- [X] T035 [US6] Criar `scripts/auditoria/medir-resposta.ts` (Playwright, perfil de celular, rede e CPU limitadas, conta de teste do `seed.sql`): toque → primeiro sinal e toque → conteúdo nas telas principais; saída JSON
- [X] T036 [US6] Medir "antes" (build do `develop` em um worktree temporário) e "depois" (esta branch) e escrever `docs/auditoria/resposta-visual.md` com a conclusão (servidor ou falta de resposta visual); sem dados reais

## Fase 9: Acabamento e documentação

- [X] T037 [P] Registrar a área `resposta-visual` em `.github/mapa-de-areas.json` (código dos `loading.tsx`, `Esqueleto`, `Girando`, `SinalDeNavegacao`, `useLarguraEstavel`; e2e novos) e rodar `node scripts/ci/verificar-mapa.mjs`
- [X] T038 [P] Escrever `docs/decisions/0032-resposta-visual-imediata.md` e atualizar `docs/navegacao-e-padroes.md` (seção "Resposta ao toque e carregamento") e `docs/estrutura.md` (linha da área e tarefa "Criar tela nova: acrescente o `loading.tsx`")
- [X] T039 Rodar `npm run lint`, `npm run typecheck`, `npm test`, `npm run build` e a suíte e2e das áreas afetadas; executar `quickstart.md`; anotar o resultado em `specs/023-resposta-visual-imediata/relatorio-final.md`

- [X] T040 Medir o peso antes e depois (tamanho do JavaScript inicial das telas principais a partir do `.next` do `develop` e desta branch, com o instrumento de tamanho de `scripts/auditoria/`) e registrar em `docs/auditoria/resposta-visual.md` (RF-030, SC-008)
- [X] T041 Conferir, ao fim, que `git diff develop -- supabase/` está vazio e que nenhum arquivo de `src/lib/` fora de `navegacao/carregamento.ts` ganhou consulta (RF-033, RF-034)

## Dependências e ordem

- Fase 1 → Fase 2 → histórias. T008–T010 (US1) e T013 (US2) dependem de T002–T005; T028 (US3) e T031 (US5) estendem `SinalDeNavegacao.tsx` criado em T008 (mesmo arquivo, nunca em paralelo).
- US4 só depende da Fase 2 (T004) e pode andar em paralelo com US1/US2 (arquivos diferentes).
- T036 e T040 dependem de US1 a US4 prontas. Fase 9 por último.

## Paralelismo

- Fase 2: T003 a T007 juntos. US2: T014 a T018 juntos. US4: T022 a T024 e T026 juntos.

## Estratégia

MVP = US1 + US2 + US4 (as três de prioridade P1): marca, esqueleto e botões já resolvem a impressão de "toque não computado". Depois barra e acessibilidade (P2) e, por fim, a medição (P3).

## Fase 10: Convergência

- [X] T042 Cobrir a tela de erro do casco com teste unitário (texto, botão "Tentar de novo" que chama `retry`, sem detalhe técnico na tela), já que o e2e de falha real (T018) não é viável sem alterar as telas, conforme RF-012 (partial)
