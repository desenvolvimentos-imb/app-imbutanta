# Plano de Implementação: Resposta Visual Imediata ao Toque

**Branch**: `023-resposta-visual-imediata` | **Data**: 2026-12-10 | **Especificação**: [spec.md](spec.md)

**Entrada**: Especificação em `specs/023-resposta-visual-imediata/spec.md`

## Resumo

O app mostra, na hora, que o toque foi recebido: (1) **marca de carregando** no item tocado, feita por um único ouvinte de cliques no documento que liga o atributo `data-carregando` ao link tocado (o visual é só CSS); (2) **esqueleto** da forma do destino, desenhado no navegador na área de conteúdo quando a navegação passa de 150 ms (não por `loading.tsx`, que quebraria o 404 das telas sem acesso; ver research R-03); (3) **barra de progresso** fina, só CSS, que aparece depois de 150 ms; (4) **botões de gravação** com indicador, texto do que acontece, largura estável e bloqueio de segundo toque; (5) avisos a leitores de tela por **uma** região de status. Nenhum banco, rota, permissão ou dado muda. A espera real das telas é medida antes e depois com um script novo em `scripts/auditoria/`.

## Contexto Técnico

**Linguagem/Versão**: TypeScript 5, React 19, Next.js 16.4 (App Router; leitura obrigatória do `node_modules/next/dist/docs` feita: `loading.js`, `useLinkStatus`, `error.js` com `retry`)

**Dependências principais**: nenhuma nova (sem biblioteca de animação; só Tailwind v4 e CSS próprio)

**Armazenamento**: N/A (estado só na tela)

**Testes**: Vitest (lógica pura e varredura de arquivos), Playwright (celular e computador), pgTAP/integração inalterados

**Plataforma**: PWA em celular, tablet e computador

**Tipo de projeto**: aplicação web (Next.js) em um único pacote

**Metas de desempenho**: primeiro sinal visível em ≤ 100 ms após o toque; barra após ~150 ms; 0 consultas novas ao banco; sem aumento perceptível do JavaScript do cliente

**Restrições**: custo zero; WCAG AA; "reduzir movimento"; só tokens do guia visual; nada de `tailwind.config` novo

**Escala/Escopo**: ~60 telas de `(app)`; ~50 usos de `BotaoEnviar` e ~15 botões com `useTransition`

## Verificação da Constituição

| Princípio | Resultado |
|---|---|
| I. Usabilidade, celular e computador, WCAG AA | Atende: esqueleto na largura do conteúdo real, alvos de 44 px inalterados, foco visível, movimento reduzido respeitado |
| II. Simplicidade e YAGNI | Atende: um ouvinte de cliques e CSS no lugar de um provedor de contexto com estado em cada link; sem biblioteca |
| III. Robustez onde importa | Atende: falha de carregamento cai na tela de erro com "Tentar de novo"; gravação com falha mantém o que foi escrito |
| IV. Testes | Atende: o que é lógica (filtro de cliques, estados da barra) tem teste unitário; varredura garante que toda rota tem esqueleto; e2e mede ≤ 100 ms. Escalas, acesso e quiz não mudam, e a suíte inteira roda porque o casco é global |
| V. Privacidade | Atende: nenhum dado novo, nenhuma mudança de acesso |
| VI. Custo zero | Atende: nada novo contratado |
| VII. Documentação pt-BR | Atende: ADR 0032, guia de padrões e `docs/estrutura.md` atualizados, relatório de medição |

Reavaliação após o desenho (Fase 1): sem violações; nenhuma exceção a registrar.

## Estrutura do Projeto

### Documentação (esta funcionalidade)

```text
specs/023-resposta-visual-imediata/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/ui-carregamento.md
├── checklists/requirements.md
└── tasks.md            # criado por /speckit-tasks
```

### Código-fonte (raiz do repositório)

```text
src/
├── app/
│   ├── layout.tsx                         # monta <SinalDeNavegacao /> uma vez (cobre área logada e páginas públicas)
│   ├── globals.css                        # tokens do esqueleto, `[data-carregando]`, barra, `@keyframes`, regras de movimento reduzido
│   └── (app)/error.tsx                    # NOVO: erro DENTRO do casco (a navegação continua)
├── components/
│   ├── base/Girando.tsx                   # NOVO: indicador giratório pequeno (CSS), aria-hidden
│   ├── padroes/Esqueleto.tsx              # NOVO: peças neutras (bloco, linha, cartão) + formas por tipo de tela
│   ├── casco/SinalDeNavegacao.tsx         # NOVO: ouvinte de cliques, barra, região de status
│   ├── casco/destino-lento.ts             # NOVO: ponte para o esqueleto (endereço de destino de navegação lenta)
│   ├── casco/ConteudoDoCasco.tsx          # desenha o esqueleto no lugar do conteúdo
│   ├── BotaoDeAcao.tsx · useLarguraEstavel.ts  # NOVOS: botão de ação com estado e largura estável
│   ├── Botao.tsx                          # BotaoEnviar: indicador, texto do que acontece, largura estável
│   └── (botões com useTransition)         # BotaoConclusao, ListaDeAvisos, AtivarAvisosNoAparelho, … usam o mesmo padrão
├── lib/navegacao/carregamento.ts          # NOVO: lógica pura (que clique conta, fases da barra, textos); sem React
├── lib/navegacao/forma-esqueleto.ts       # NOVO: forma do esqueleto por endereço de destino
├── lib/navegacao/texto-enviando.ts        # NOVO: verbo do botão enquanto envia
└── (ver tasks.md para a lista exata de botões)
scripts/auditoria/medir-resposta.ts        # NOVO: mede toque → primeiro sinal e toque → conteúdo, antes e depois
docs/auditoria/resposta-visual.md          # NOVO: resultado "antes e depois" e conclusão
docs/decisions/0032-resposta-visual-imediata.md
tests/unit/carregamento.test.ts · esqueletos.test.ts · esqueletos-cobertura.test.ts · texto-enviando.test.ts
tests/e2e/resposta-visual.spec.ts (+ .computador.spec.ts)
```

**Decisão de estrutura**: sem pasta nova de componentes; as peças vão para `base/` (indicador), `padroes/` (esqueleto) e `casco/` (sinal global), como manda `docs/estrutura.md`. Os e2e novos entram na área `transversais` do mapa; `src/components/casco/`, `padroes/`, `src/lib/navegacao/` e `globals.css` já são globais e rodam a suíte completa.

## Acompanhamento de Complexidade

Sem violações a justificar.
