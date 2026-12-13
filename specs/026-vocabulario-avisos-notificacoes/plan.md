# Plano de Implementação: Vocabulário único: Avisos e Notificações

**Branch**: `026-vocabulario-avisos-notificacoes` | **Data**: 2026-12-12 | **Status**: Planejada | **Spec**: [spec.md](spec.md)

## Resumo

Funcionalidade de **renomeação**, sem comportamento novo: o conteúdo da igreja (hoje "informativo") passa a **aviso** e o que chega à pessoa (hoje "aviso") passa a **notificação**, em telas, endereços, banco, código, testes e documentação. Stack e dependências não mudam.

> **O centro do desenho é: (1) um único mapa de nomes (`data-model.md`) aplicado de uma vez, com substituição simultânea, para `avisos` poder mudar de dono sem colisão; (2) uma migração que renomeia por introspecção do catálogo do banco, inclusive o corpo das funções; (3) um terceiro sentido de "aviso" no código (alerta de tela) vai para "alerta" antes, para o nome ficar livre.**

Pontos centrais (detalhes em [research.md](research.md)):

- **Três sentidos hoje** (D1): conteúdo (informativo), notificação (sistema `avisos`) e alerta de tela (`AvisoSair`, `AVISOS_ESTUDO`, `avisos-edicao`, avisos ao escalar). Os três ganham nomes distintos.
- **Ordem** (D2): alertas → notificações → conteúdo, numa só funcionalidade e num só commit lógico por passo, com `tsc` e testes entre os passos.
- **Migração por catálogo** (D3): uma migração nova com função de mapeamento em duas etapas (marcadores) que renomeia tipos, valores de enum, tabelas, colunas, restrições, índices, gatilhos, políticas, visões, funções e trabalhos agendados; reescreve o corpo das funções e atualiza os dados que guardam nomes (`link`, `chave`).
- **Dados** (D4): contagens e ligações conferidas antes e depois (teste de banco).
- **Endereços** (D5): pastas do App Router renomeadas; os antigos deixam de existir; `src/proxy.ts`, `public/sw.js`, o agendador do banco e a CI apontam para os novos.
- **Segredos e variáveis** (D6): os nomes de variável de ambiente e de segredos do Vault acompanham o vocabulário; é um passo manual do mantenedor em cada ambiente remoto (documentado no PR e no ADR).
- **Texto** (D7): concordância de gênero revisada à mão nas telas; o texto das mensagens de notificação não muda (RF-013).
- **Documentação** (D8): vocabulário novo na documentação viva; ADR 0036; histórico intacto.

## Contexto Técnico

**Linguagem/Versão**: TypeScript 5.x em Node.js 22 LTS; SQL (Postgres 17 do Supabase)
**Dependências principais**: as da 001 a 025. **Nenhuma nova.**
**Armazenamento**: **1 migração nova**; nenhuma tabela nova, nenhum dado novo; as migrações existentes não são editadas
**Testes**: Vitest (unitário e integração), pgTAP, Playwright; teste novo de vocabulário (busca de nomes antigos) e teste de banco de contagens e ligações
**Plataforma alvo**: web (PWA)
**Tipo de projeto**: aplicação web única
**Metas de desempenho**: sem mudança
**Restrições**: custo zero; pt-BR; histórico (migrações antigas, specs, decisões antigas) intacto; áreas obrigatórias de teste (acesso, escalas, quiz) inteiras
**Escala/Escopo**: ~210 arquivos em `src`, ~170 em `tests`, ~55 em `supabase/tests`, ~70 funções e ~10 tabelas no banco, ~195 caminhos de arquivo

## Verificação da Constituição

| Princípio | Avaliação | Como o plano atende |
|-----------|-----------|---------------------|
| I. Mobile-first, pt-BR, WCAG AA | ✅ | Só nomes; nomes acessíveis (sino, botões) revisados e cobertos pelo axe e pelos e2e |
| II. Simplicidade e YAGNI | ✅ | Um mapa, uma migração; sem camada de compatibilidade nem redirecionamento |
| III. Robustez onde importa | ✅ | Migração dentro de transação, com conferência de contagens; falha desfaz tudo |
| IV. Testes automatizados | ✅ | Suíte inteira adaptada; teste de banco de contagens; teste do vocabulário; testes de acesso, escalas e quiz inteiros |
| V. Privacidade/LGPD | ✅ | Nada novo é guardado; `registro.ts` e "Meus dados" acompanham os nomes (RF-016) |
| VI. Custo zero | ✅ | Nenhum serviço novo |
| VII. Documentação pt-BR | ✅ | ADR 0036, documentação viva atualizada |

## Estrutura do Projeto

```text
specs/026-vocabulario-avisos-notificacoes/   # spec, plan, research, data-model, contracts/nomes.md, quickstart, tasks
supabase/migrations/20261216120001_vocabulario_avisos_notificacoes.sql   # a migração de renomeação
src/app/(app)/{avisos,notificacoes,conta/notificacoes}  src/app/avisos-publicos  src/app/api/notificacoes
src/lib/{avisos,notificacoes}  src/components/*  tests/**  supabase/tests/**  docs/**
```

**Decisão de estrutura**: os diretórios e arquivos são renomeados com `git mv` (histórico preservado); o conteúdo é reescrito por um script único, fora do repositório, com o mapa de [data-model.md](data-model.md).

## Fases

1. **Alertas** (T-fase 2): `Aviso*` de alerta e afins → `Alerta*`; sem efeito em banco nem em endereço.
2. **Notificações** (fase 3): `avisos` → `notificacoes` em banco, código, endereços e testes (libera o nome).
3. **Conteúdo** (fase 4): `informativos` → `avisos`.
4. **Migração e banco** (fase 5): a migração nova + testes de banco.
5. **Textos e documentação** (fases 6 e 7): concordância, privacidade, "Meus dados", ADR, mapa de áreas.
6. **Verificação** (fase 8): busca de nomes antigos, suíte completa, build de produção, e2e.

## Riscos

- **Substituição ambígua** (`aviso` com três sentidos): mitigada pela ordem das fases, pela lista explícita de alertas e pela revisão da busca residual.
- **Corpo de função com nome antigo**: a migração reescreve cada corpo e o teste de banco chama as funções principais; o `supabase db reset` do CI exercita a migração do zero.
- **Ambientes remotos**: Vault e variável de ambiente precisam do passo manual (D6); sem ele, o envio ao aparelho para até ser feito, e o app continua funcionando.
