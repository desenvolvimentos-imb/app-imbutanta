# Plano de Implementação: Reorganizar a página do ministério (Escalas, Equipe e Ajustes)

**Branch**: `027-reorganizar-ministerio` | **Data**: 2026-12-12 | **Especificação**: [spec.md](spec.md)

## Resumo

Reorganização **só de telas**: o ministério passa a ter três abas (Escalas, Equipe, Ajustes) no controle segmentado que o app já usa. Não há migração, função de banco, permissão nem dado novo; toda leitura e gravação reaproveita as consultas e as ações atuais (o banco continua decidindo quem pode o quê). O trabalho é: (1) novo mapa de telas e abas do ministério; (2) a Equipe, que junta lista de pessoas, aptidões, papel, contato, pedidos e os cadastros do Louvor num painel por pessoa; (3) a aba Escalas com faixa de atenção, botão único "Nova escala" e "Resultado do mês"; (4) a aba Ajustes; (5) redirecionamento dos endereços que deixam de existir; (6) testes e documentação.

## Contexto Técnico

**Linguagem/Versão**: TypeScript, Next.js 16 (App Router; `params` e `searchParams` são Promises; ler `node_modules/next/dist/docs/` antes de usar `redirects`), React 19.
**Dependências principais**: as de sempre (Supabase, Tailwind); **nenhuma nova**.
**Armazenamento**: N/A (sem migração; sem tabela, coluna ou função nova).
**Testes**: Vitest (unitários), pgTAP e integração **sem alteração** (acesso no banco não muda; rodar inteiros), Playwright e2e no build de produção (`npm run test:e2e`).
**Plataforma**: PWA responsivo (celular primeiro; tablet e computador).
**Tipo de projeto**: aplicação web única (`src/app`, `src/components`, `src/lib`).
**Metas**: no máximo 3 toques até a tela de qualquer tarefa; 30 pessoas em menos de duas telas de celular; sem aumento do número de consultas ao banco por tela (as telas novas reaproveitam as leituras que hoje estão espalhadas em 4 telas).
**Restrições**: máximo de 3 abas por área; nenhuma largura de contêiner fora de `padroes/`/`casco/`; só tokens de cor; nunca criar `loading.tsx` (ADR 0032); botões que gravam usam `BotaoEnviar`/`BotaoDeAcao`; esconder não é segurança.
**Escala**: ministérios de dezenas de pessoas; ~8 telas removidas ou fundidas, 2 telas novas (Equipe, Ajustes), 1 nova (Resultado do mês).

## Verificação da Constituição

| Princípio | Resultado |
|---|---|
| I. Usabilidade, mobile-first e computador | Atende: menos toques, lista compacta (padrão 022) e em colunas no computador; teste e2e de celular e de computador |
| II. Simplicidade | Atende: reaproveita componentes, consultas e ações; sem biblioteca nem abstração nova além de um helper puro de organização |
| III. Robustez | Atende: nenhuma regra muda; mensagens de erro das ações atuais continuam |
| IV. Testes | Atende: testes unitários do helper e do mapa de rotas, e2e dos fluxos novos e dos redirecionamentos; os testes de acesso (banco, integração, e2e de visibilidade) rodam **inteiros e sem alteração de comportamento** |
| V. Privacidade | Atende: nenhum dado novo; o selo de sexo só mostra "informado ou não" (nunca o valor) a quem já via; telefone só a quem gere. Nada novo a registrar em `registro.ts` |
| VI. Custo zero | Atende: sem serviço novo |
| VII. Documentação | ADR 0037 (organização do ministério em abas); atualizar `docs/estrutura.md`, `docs/navegacao-e-padroes.md`; relatório final |

Reavaliada após o desenho: sem violações; **Complexidade a justificar: nenhuma**.

## Estrutura do Projeto

### Documentação

```text
specs/027-reorganizar-ministerio/
├── spec.md, plan.md, research.md, data-model.md, quickstart.md
├── contracts/rotas.md        # mapa de telas, abas e redirecionamentos
├── checklists/requirements.md
└── tasks.md                  # /speckit-tasks
```

### Código-fonte (o que muda)

```text
src/lib/navegacao/definicao.ts            # ROTAS: nova árvore do ministério; ABAS do ministério (só aqui)
src/lib/ministerios/organizacao.ts        # NOVO, puro: abas visíveis, faixa de atenção, etiquetas, consulta pré-escolhida
next.config.ts                            # redirects() dos endereços que deixam de existir
src/app/(app)/ministerios/[id]/
├── page.tsx                              # vira a aba Escalas (e a tela de quem ainda não participa)
├── equipe/page.tsx                       # NOVO: aba Equipe
├── ajustes/page.tsx                      # NOVO: aba Ajustes
├── resultado/page.tsx                    # NOVO: Resultado do mês (visões por ?visao=)
├── escalas/page.tsx                      # REMOVIDA (redirect para a raiz)
├── funcoes/                              # page.tsx REMOVIDA; acoes.ts passa a ser usada pela Equipe
├── louvor/page.tsx, cadastros/, conferencia/, relatorio/, limitacoes/   # REMOVIDAS (redirects); acoes.ts permanece
├── louvor/gerar/page.tsx                 # permanece no endereço; texto e pré-seleção da consulta mudam
└── louvor/regras/**                      # permanecem no endereço; tela-pai passa a ser Ajustes; "Mais" agrupa histórico/importar/exportar
src/components/
├── casco ou ministerio: AbasDoMinisterio.tsx (Segmentado com as 3 abas), FaixaDeAtencao.tsx, BotaoNovaEscala.tsx
├── ListaDaEquipe.tsx + PainelDaPessoa.tsx (sobre ListaDePessoas/FolhaDeAcoes)
├── EditorAptidoes.tsx → extrai o formulário de uma pessoa (reaproveitado pelo painel); EditorGruposFamiliares/Dependencias/ExcecoesAcumulo exportam os formulários que o painel reaproveita
├── ListaPedidosDoMinisterio (usa PedidosDeEntrada existente), SeloSexoInformado.tsx, MaisDasRegras.tsx
tests/unit/ministerio-organizacao.test.ts, navegacao-rotas.test.ts (atualizado)
tests/e2e/ministerio-abas.spec.ts, equipe-painel.spec.ts, ministerio-redirecionamentos.spec.ts (novos) + os que citam as telas antigas
docs/decisions/0037-ministerio-em-abas.md, docs/estrutura.md, docs/navegacao-e-padroes.md, .github/mapa-de-areas.json
```

**Decisão de estrutura**: as telas de **regras** (11) e a de **gerar** ficam nos endereços atuais (`/louvor/regras/**`, `/louvor/gerar`), só mudando rótulo e tela-pai; isso evita mover 12 páginas e 6 testes e2e sem ganho para a pessoa (o endereço não é lido). As telas que **deixam de existir** como destino (painel do Louvor, cadastros, conferência, relatório, limitações, funções, lista de escalas) viram redirecionamento. O motivo e a exceção à regra "mesmo nome na tela e por baixo" ficam no ADR 0037.
