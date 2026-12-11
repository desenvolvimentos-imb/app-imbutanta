# Plano de Implementação: Agenda da Igreja

**Branch**: `024-agenda-da-igreja` | **Data**: 2026-12-10 | **Status**: Planejada | **Spec**: [spec.md](spec.md)

**Entrada**: Especificação em `specs/024-agenda-da-igreja/spec.md`

## Resumo

Vigésima quarta funcionalidade do app IM Butantã: a **Agenda** da igreja. Administradores e líderes cadastram **eventos** (únicos ou que se repetem); toda conta aprovada os vê em **lista** ou **mês**, dá **uma reação** de cinco emojis e, quando pedido, responde **"Vou" / "Não vou"**.
A Agenda é a primeira aba do destino **Igreja** (antes "Informativos"), há um cartão "Próximos eventos" no início, e avisos (015) e lembretes entram numa categoria nova **Agenda**.

A stack **não muda** (Next.js 16 + Supabase + Vercel); **nenhuma dependência nem serviço novo**. Os padrões são os já usados: acesso decidido no banco (010, 017, 019), escrita só por funções com **versão** para edição simultânea (007, 019), avisos por `criar_aviso` (015), registro de dados pessoais (014) e esqueleto/botões de 023.

> **O centro do desenho é: (1) quem vê cada evento e quem vê os nomes de presença é decidido no banco, com a mesma resposta para "não existe" e "não pode ver"; (2) reações e presenças são dados pessoais novos, entram no registro e em "Meus dados" no mesmo PR; (3) repetição por ocorrências materializadas, para que reação e presença valham por data e nada se perca ao editar.**

Pontos centrais (detalhes em [research.md](research.md)):

- **4 tabelas** (D1): `eventos`, `ocorrencias_evento` (uma linha por data, no máximo 60 por evento), `reacoes_evento`, `presencas_evento`; RLS fechada, leitura por `pode_ver_evento`, **sem escrita direta**.
- **Escrita por funções** (D5/D6): criar, editar (`esta`/`todas`), cancelar/desfazer, excluir, reagir, confirmar presença; versão (`conflito_versao`), escopo conferido no banco (líder só o próprio ministério).
- **Repetição** (D2/D3): `datas_da_serie` no banco (espelhada em TypeScript só para a prévia), `Todas` mexe de hoje em diante nas ocorrências sem exceção; passadas e suas reações ficam.
- **Leitura** (D4): visão `agenda_leitura` (`security_invoker`, sem nomes) para lista, mês e cartão do início; detalhe por função; nomes de quem reagiu por função própria, nomes de presença só para a gestão do evento.
- **Navegação** (D8): destino `igreja` → `/agenda`; abas Agenda e Informativos; endereços dos informativos intactos; ação "Novo evento" só na aba Agenda.
- **Avisos** (D9): categoria `agenda`, 3 tipos de aviso (novo, alterado, cancelado) por "Avisar a igreja" e 1 lembrete de véspera para quem respondeu "Vou", gerado por função agendada própria.
- **Privacidade** (D11): reações e presenças em `registro.ts`, `meus_dados()`, tela "Meus dados", cópia e página de privacidade.
- **Prova do acesso em três camadas** (pgTAP 168–176, API, e2e): regras **A1 a A18** e **7 sabotagens** ([contracts/matriz-permissoes.md](contracts/matriz-permissoes.md)).

## Contexto Técnico

**Linguagem/Versão**: TypeScript 5.x em Node.js 22 LTS; SQL (Postgres 17 do Supabase), igual às anteriores

**Dependências principais**: as da 001 a 023. **Nenhuma dependência nova** (sem biblioteca de calendário: grade, datas e arquivo `.ics` são código próprio, pequeno e testado).

**Armazenamento**: Supabase Postgres: 4 tabelas novas, 4 tipos novos, 1 visão, ~14 funções novas; 1 coluna nova em `avisos` (`evento_id`), 1 categoria e 4 tipos novos de aviso; `meus_dados()` redefinida. **7 migrações novas** (`20261214120001` a `…0007`). Preferência de visão (Lista/Mês) em `localStorage`.

**Testes**: Vitest (repetição, grade e teclado, links seguros, `.ics`, validação espelhada, filtros, fuso), pgTAP via `supabase test db` (168 a 176), Vitest com sessões reais (acesso pela API, concorrência de reação), Playwright (criar/repetir/cancelar, lista, mês, reagir, presença, avisos, privacidade, celular emulado, computador, axe, teclado).

**Plataforma alvo**: navegadores móveis modernos e desktop; PWA

**Tipo de projeto**: aplicação web única (Next.js com o Supabase como backend)

**Metas de desempenho**: abertura de `/agenda` = **2 consultas** à visão (janela da lista e grade do mês, ambas por faixa de datas indexada); cartão do início = **1** consulta com `limit 3`; detalhe = 1 consulta + 1 função de totais. Nenhuma tela do app existente piora além de 5% (o cartão do início é a única mudança em tela antiga).

**Restrições**: custo zero; pt-BR; WCAG AA; mobile-first (360 px sem rolagem lateral); fuso America/Sao_Paulo; nenhum comentário nem mensagem livre; nenhuma migração existente editada.

**Escala/Escopo**: dezenas de eventos por mês, ≤ 60 ocorrências por evento, poucos milhares de reações: < 5 MB. 6 telas novas (agenda, detalhe, gerenciar, novo, editar, prévia na própria tela), 1 rota de arquivo `.ics`, ~14 componentes novos, 5 telas existentes ajustadas (navegação, início, preferências de avisos, "Meus dados", privacidade).

### Limites gratuitos e o que acontece ao ultrapassar (constituição VI)

Nenhum serviço novo; os limites da 001 continuam valendo.

| Serviço | Limite relevante | Impacto desta funcionalidade |
|---------|------------------|------------------------------|
| Supabase Postgres (500 MB) | espaço | eventos, ocorrências, reações e presenças: < 5 MB por ano |
| Supabase (saída, 5 GB/mês) | banda | respostas de poucas dezenas de linhas por tela |
| Vercel Hobby | tempo das funções | 2 consultas leves por tela; `.ics` é texto de poucos bytes |
| `pg_cron` (já em uso, 015) | 1 tarefa nova a cada 30 min | SQL puro, sem chamada externa |

## Verificação da Constituição

*Portão: deve passar antes da Fase 0. Reavaliado após o design da Fase 1.*

| Princípio | Avaliação | Como o plano atende |
|-----------|-----------|---------------------|
| I. Mobile-first, PWA, pt-BR, WCAG AA | ✅ | Lista no celular, mês compacto sem rolagem lateral e dia aberto abaixo; no computador, mês na largura útil com setas e Enter; tipo e cancelado em símbolo + texto; emoji sempre com nome em texto; 3 toques do início ao evento; testes axe e de teclado |
| II. Simplicidade e YAGNI | ✅ | Sem biblioteca de calendário, sem assinatura, sem convidados externos, sem comentários; exceção por ocorrência limitada a horário, local, data e cancelamento; repetição só 3 regras |
| III. Robustez onde importa | ✅ | Versão otimista; gravação atômica (evento + ocorrências na mesma função); limite de 60 e de um ano conferidos no banco; falha mantém estado e texto |
| IV. Testes automatizados | ✅ | Permissões são área obrigatória: matriz **A1 a A18**, **7 sabotagens**, concorrência (duas reações do mesmo aparelho, duas edições); testes atuais seguem sem alteração de regra |
| V. Privacidade/LGPD | ✅ | Reações e presenças classificadas no registro, em `meus_dados()`, na tela e na cópia; saem com evento e conta; nomes de presença só para a gestão; aviso na tela de criação; página de privacidade no mesmo PR |
| VI. Custo zero | ✅ | Nenhum serviço novo; agendador é o `pg_cron` existente |
| VII. Documentação pt-BR | ✅ | ADR 0033; `docs/estrutura.md` e `docs/navegacao-e-padroes.md`; contratos; comentários com o porquê |
| Migrações automatizadas | ✅ | 7 migrações novas pelo `migracoes.yml`; nenhuma existente editada |
| Fluxo de branches | ✅ | `024-agenda-da-igreja` saiu de `develop` (já com a 023, PR #38) |
| Fluxo Spec Kit | ✅ | specify → **plan** → tasks → analyze → implement → converge → PR |

**Resultado do portão**: aprovado, sem violações e sem pontos abertos.

**Reavaliação pós-design (Fase 1)**: mantida a aprovação. Único ponto de atenção registrado: os **emojis das reações** são a exceção deliberada à regra "nunca emoji" do guia visual (são o conteúdo da funcionalidade); ficam isolados em um componente, sempre com o nome em texto (ADR 0033).

## Estratégia de testes

Conceitos (constituição IV), os mesmos da 011, 017 e 019:

- **pgTAP** testa dentro do banco **como cada pessoa** (papel e JWT do ator), nunca como dono do banco.
- **RLS não dá erro, ela some com as linhas**: cada negação tem **controle positivo**.
- **Teste do teste (sabotagem)**: estragar de propósito a regra e ver o teste **ficar vermelho** (7 sabotagens).
- **Teste de igualdade**: evento inexistente e evento proibido devolvem a **mesma resposta** (banco, API e tela).
- **Teste de concorrência**: duas edições com a mesma versão → uma passa, a outra recebe `conflito_versao`; dois toques na mesma reação → uma linha só.
- **Teste de espelho**: `datas_da_serie` (banco) e `repeticao.ts` (TypeScript) dão as mesmas datas; limites de `limites.ts` iguais aos do banco; padrões de preferência de `tipos.ts` iguais aos do banco.

Camadas: unitários (`tests/unit/agenda-*.test.ts`), banco (`supabase/tests/168…176`), API (`tests/integration/agenda-*.test.ts`), ponta a ponta (`tests/e2e/agenda-*.spec.ts`, com `*.computador.spec.ts` nos fluxos principais).
**CI** (ADR 0027): nova área `agenda` no `.github/mapa-de-areas.json` (`codigo` e `e2e`); `node scripts/ci/verificar-mapa.mjs`. Como mexe em `src/lib/navegacao/` (global), este PR roda a suíte completa.

## Estrutura do código

```text
supabase/migrations/20261214120001_agenda_avisos_tipos.sql        # valores novos dos enums de aviso (precisam ser confirmados antes de usados)
supabase/migrations/20261214120002_agenda_tabelas.sql             # tipos, 4 tabelas, índices, evento_id em avisos, RLS fechada
supabase/migrations/20261214120003_agenda_acesso.sql              # pode_ver_evento, pode_gerir_evento, políticas, agenda_leitura, detalhe e totais
supabase/migrations/20261214120004_agenda_escrita.sql             # datas_da_serie, criar/editar/cancelar/excluir
supabase/migrations/20261214120005_agenda_reacoes_presenca.sql    # reagir, confirmar_presenca
supabase/migrations/20261214120006_agenda_avisos.sql              # categoria, padrões, aviso por evento, lembrete de véspera + cron
supabase/migrations/20261214120007_agenda_meus_dados.sql          # meus_dados() com a seção Agenda
supabase/tests/168…176_agenda_*.test.sql
src/lib/agenda/{limites,tipos,validacao,erros,consultas,filtros,repeticao,grade,ics,texto,formatar,visao,mensagens}.ts
src/app/(app)/agenda/{page.tsx,acoes.ts,[ocorrenciaId]/page.tsx,[ocorrenciaId]/evento.ics/route.ts,gerenciar/…}
src/components/{ListaDaAgenda,GradeDoMes,AlternadorDeVisao,FiltroDaAgenda,CartaoEvento,DetalheDoEvento,BarraDeReacoes,QuemReagiu,PresencaDoEvento,FormularioEvento,CampoRepeticao,PerguntaEscopo,PreviaEvento,CartaoProximosEventos}.tsx
src/lib/navegacao/{definicao,forma-esqueleto}.ts · src/lib/avisos/{tipos,mensagem,texto-aparelho}.ts · src/lib/meus-dados/{registro,documento,secoes,tipos}.ts
src/app/(legal)/privacidade/… · .github/mapa-de-areas.json · docs/decisions/0033-agenda-da-igreja.md · docs/estrutura.md · docs/navegacao-e-padroes.md
```

## Complexidade e riscos

| Risco | Como é tratado |
|-------|----------------|
| **R1** Evento "Só liderança" ou nomes de presença vistos por quem não deve | `pode_ver_evento` única, usada por política, visão e funções; nomes só por função que confere `pode_gerir_evento`; A3, A4, A11, A12, S1, S4 |
| **R2** Escrita fora do escopo (líder em outro ministério ou "Igreja toda"; API direta) | Funções conferem `pode_gerir_evento` antes de tudo; tabelas sem permissão de escrita; A6 a A9, S2 |
| **R3** Dado pessoal novo fora do registro | Duas tabelas classificadas; teste `registro-dados-pessoais` falha se faltar; cascata por evento e por conta; A15, A16 |
| **R4** Editar "Todas" apaga reação e presença | Ocorrências mudam **no lugar** (mesmo id); só se apaga ocorrência futura ao encurtar a data final (com aviso na tela); A13, S5 |
| **R5** Regra de repetição diferente entre tela e banco | O banco decide (`datas_da_serie`); a tela só mostra a prévia; teste de espelho |
| **R6** Fuso e meia-noite | Data e hora locais de Brasília guardadas sem fuso; "hoje" vem de `hoje_sp()`; `.ics` com fuso explícito; testes em 22h→1h e fim de mês |
| **R7** Renomear o destino quebra testes e atalhos | `AreaId` `informativos` → `igreja` em um só lugar (`definicao.ts`); endereços intactos; atualizar os e2e que clicam em "Informativos" na barra |
| **R8** Aviso em massa indevido | Padrão é **não avisar**; `p_avisar` explícito; o aviso só vai a quem pode ver; chave por versão evita repetição; A14, S6 |
| **R9** Emoji fora do padrão visual | Isolado em um componente, com nome em texto e `aria-label`; teste de contraste e de nome acessível |
| **R10** Grade difícil no celular e no teclado | Lógica de grade e de teclado pura e testada (`grade.ts`); celular lista o dia abaixo; teste axe e e2e de teclado |
