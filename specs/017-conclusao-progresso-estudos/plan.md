# Plano de Implementação: Conclusão e Progresso dos Estudos

**Branch**: `017-conclusao-progresso-estudos` | **Data**: 2026-12-09 | **Status**: Planejada | **Spec**: [spec.md](spec.md)

**Entrada**: Especificação em `specs/017-conclusao-progresso-estudos/spec.md`

## Resumo

Décima sétima funcionalidade do app IM Butantã: cada pessoa marca os estudos que terminou, vê "X de Y concluídos" (área Estudos e tela inicial), filtra a lista
por "Todos / Não concluídos / Concluídos", abre a tela **Meu progresso** e retoma de onde parou pelo atalho **Continuar**. A liderança vê só **totais**
(sem nomes, e só com 5 ou mais pessoas com acesso). A conclusão é **dado pessoal**: só a dona a lê; entra em "Meus dados", na cópia, no registro de dados
pessoais e na página de privacidade, e some com a conta ou com "Limpar meu progresso".

A stack **não muda** (Next.js 16 + Supabase + Vercel), **nenhuma dependência nova** e **nenhum serviço novo**. A funcionalidade segue o padrão já provado pela
011 (tentativas do quiz: tabela fechada, só a dona lê, escrita só por funções, cascata na exclusão da conta) e pela 010 (a regra de quem lê um estudo
mora no banco, e as visões `security_invoker` herdam a RLS).

> **O centro do desenho é: (1) a conclusão nunca chega a outra pessoa, nem a líder ou administrador, por nenhum caminho; (2) o progresso e as listas só contam e só
> mostram estudos que a pessoa pode ler *agora*, sem copiar a regra de acesso; (3) os totais da liderança não identificam ninguém.** Por isso o plano trata o
> **sigilo da conclusão** e o **limiar dos totais** como risco principal.

Pontos centrais (detalhes em [research.md](research.md)):

- **Uma tabela nova** `conclusoes_estudo` (D1): chave primária `(estudo_id, pessoa_id)` (uma por pessoa e estudo, simultâneas viram uma), `on delete cascade` para o estudo e para o perfil
  (RF-014, RF-016), RLS "só a dona" e **nenhuma permissão de escrita**.
- **Escrita só por 3 funções** (D2): `marcar_conclusao_estudo`, `desmarcar_conclusao_estudo`, `limpar_meu_progresso` (todas `auth.uid()`); marcar só aceita estudo **publicado e legível**
  e responde igual para inexistente e proibido.
- **Progresso sem copiar regra de acesso** (D3): visão `estudos_com_progresso` (`security_invoker`, mesmas colunas de `estudos_leitura` + `concluido_em`) e função
  `resumo_progresso()` `security invoker`; a RLS de `estudos` decide o que existe para a pessoa (rascunho, arquivado, outro ministério somem sozinhos; sair e voltar ao ministério
  restaura o progresso porque a conclusão nunca é apagada).
- **Lista rápida** (D4): nada de blocos nem texto; o filtro "Concluídos/Não concluídos" é `concluido_em is [not] null` na visão; "Meu progresso" e a paginação reaproveitam o "Carregar mais" da lista de estudos.
- **Totais da liderança** (D5): `totais_conclusao_estudo(p_estudo)` (`security definer`, só quem gerencia), devolve `{suficiente:false}` com menos de 5 pessoas com acesso **sem número nenhum**, igual ao `resumo_quiz`.
- **Privacidade** (D6): `conclusoes_estudo` entra no registro, em `meus_dados()` (migração nova) e na tela e arquivos; título só do que a pessoa ainda pode ler.
- **Botão** (D7): componente de cliente com estado "Salvando…" (nunca mostra "Concluído" antes de guardar), erro com "Tentar de novo", anúncio por `aria-live`.
- **Prova do acesso em três camadas** (pgTAP, API, e2e) com os mesmos papéis da 010/011, regras **C1 a C12** e **5 sabotagens** ([contracts/matriz-permissoes.md](contracts/matriz-permissoes.md)).

## Contexto Técnico

**Linguagem/Versão**: TypeScript 5.x em Node.js 22 LTS; SQL (Postgres 17 do Supabase), igual às anteriores

**Dependências principais**: as da 001 a 016. **Nenhuma dependência nova.**

**Armazenamento**: Supabase Postgres: 1 tabela nova (`conclusoes_estudo`), 1 visão (`estudos_com_progresso`), 5 funções novas (`marcar_conclusao_estudo`, `desmarcar_conclusao_estudo`, `limpar_meu_progresso`,
`resumo_progresso`, `totais_conclusao_estudo`) e **1 função existente redefinida por migração nova** (`meus_dados`). Ver [data-model.md](data-model.md). Nada em Storage, nada em disco.

**Testes**: Vitest (texto do resumo, filtros, ordenação, erros), pgTAP via `supabase test db` (147 a 153), Vitest com sessões reais (acesso pela API, concorrência), Playwright (marcar, desmarcar, falha, filtro,
Meu progresso, Continuar, totais, limpar, celular emulado, axe, teclado).

**Plataforma alvo**: navegadores móveis modernos e desktop; PWA

**Tipo de projeto**: aplicação web única (Next.js com o Supabase como backend)

**Metas de desempenho** (CS-001, CS-007): o estado "Concluído" aparece em < 1 s em conexão comum; a abertura da lista de estudos não passa de **+10%** do que era; o resumo é **uma** chamada
(`resumo_progresso`, duas contagens indexadas) e não lê blocos nem texto.

**Restrições**: custo zero; pt-BR; WCAG AA; mobile-first (360 px sem rolagem lateral); dados mínimos (só `estudo`, `pessoa`, `data`); nenhuma migração existente editada; sem nota, ranking, meta ou lembrete.

**Escala/Escopo**: dezenas de estudos por pessoa, centenas de pessoas: no máximo algumas dezenas de milhares de linhas por ano (≈ 100 bytes cada, < 5 MB). 2 telas novas (`/estudos/meu-progresso`, `/estudos/meu-progresso/limpar`),
4 componentes novos (`ResumoProgresso`, `BotaoConclusao`, `MarcaConcluido`, `TotaisConclusao`), lista, estudo, início, gestão, "Meus dados" e privacidade ajustados.

### Limites gratuitos e o que acontece ao ultrapassar (constituição VI)

Nenhum serviço novo. Os limites da 001 continuam valendo.

| Serviço | Limite relevante | Impacto desta funcionalidade |
|---------|------------------|------------------------------|
| Supabase Postgres (500 MB) | espaço do banco | 1 linha ≈ 100 bytes. Pior caso exagerado: 300 pessoas × 100 estudos = 30.000 linhas ≈ **3 MB**. Irrelevante frente ao alerta de ~300 MB da 010 |
| Supabase (saída, 5 GB/mês) | banda | Respostas de poucos bytes (duas contagens e uma lista de títulos); sem imagem nova |
| Vercel Hobby | tempo das funções | 1 chamada leve por abertura da tela inicial e da lista; a marcação é 1 chamada |

## Verificação da Constituição

*Portão: deve passar antes da Fase 0. Reavaliado após o design da Fase 1.*

| Princípio | Avaliação | Como o plano atende |
|-----------|-----------|---------------------|
| I. Mobile-first, PWA, pt-BR, WCAG AA | ✅ | Botão de largura inteira com ≥ 48 px de altura no fim do estudo; "Meu progresso" a **2 toques** da tela inicial (card do início → tela) e pela aba da área Estudos; no computador, lista em grade/colunas sem esticar linhas; marca com **texto + símbolo**, barra com `role="progressbar"` e texto equivalente; foco visível e teclado; teste axe |
| II. Simplicidade e YAGNI | ✅ | 1 tabela, 3 funções de escrita, 2 de leitura, 1 visão; sem contador materializado, sem cache próprio, sem fila; "Continuar" é só uma consulta; sem metas, conquistas, lembretes |
| III. Robustez onde importa | ✅ | Chave primária garante "uma conclusão"; falha mostra erro e mantém o estado; nada de "Concluído" antes de guardar; recusa uniforme para estudo ilegível |
| IV. Testes automatizados | ✅ | Permissões são área obrigatória: matriz de acesso (papéis × estados do estudo), regras **C1 a C12**, **5 sabotagens**, testes de concorrência e de limiar; os testes atuais rodam sem alteração (CS-009) |
| V. Privacidade/LGPD | ✅ | Finalidade declarada (tela, registro, privacidade); só a dona lê; em "Meus dados" e na cópia; excluída com a conta e por "Limpar meu progresso"; totais com limiar de 5 e sem nomes; classificação no registro (teste automático); página de privacidade no mesmo PR; **nenhum uso para avisos, relatórios nominais ou ranking** (teste de varredura) |
| VI. Custo zero | ✅ | Nenhum serviço novo; consumo estimado na tabela acima |
| VII. Documentação pt-BR | ✅ | ADR 0026 (conclusão como dado pessoal, limiar dos totais, progresso pela RLS); `docs/estrutura.md` e a matriz de permissões atualizados; comentários com o porquê |
| Migrações automatizadas (constituição 1.3.0) | ✅ | 5 migrações novas pelo workflow `migracoes.yml`; **nenhuma existente é editada**; `meus_dados()` redefinida com `create or replace` mantendo o formato antigo e acrescentando a chave nova |
| Fluxo de branches | ✅ | A 016 já foi mesclada em `develop` (PR #31, conferido em 2026-12-09). A branch `017-conclusao-progresso-estudos` saiu de `origin/develop`. Nada em `main` |
| Fluxo Spec Kit | ✅ | specify → **plan** (este) → tasks → analyze → implement → converge → PR |

**Resultado do portão**: aprovado, sem violações e sem pontos abertos.

**Reavaliação pós-design (Fase 1)**: mantida a aprovação. Riscos maiores: **R1 (conclusão alheia legível por algum caminho)** e **R2 (título ou contagem de estudo ilegível)**, ambos com teste dedicado.
Nenhuma peça fora do padrão: tudo reaproveita o desenho da 011 e da 010.

## Estratégia de testes

Conceitos (para o mantenedor que está aprendendo, constituição IV), os mesmos da 011:

- **pgTAP** testa dentro do banco **como cada pessoa** (papel e JWT do ator), nunca como dono do banco.
- **RLS não dá erro, ela some com as linhas**: cada negação tem **controle positivo** (a dona vê a linha), senão "não vi nada" poderia ser "o teste quebrou".
- **Teste do teste (sabotagem)**: estragar de propósito a regra (5 sabotagens, §6 da matriz) e ver o teste **ficar vermelho**.
- **Teste de igualdade**: marcar um estudo inexistente e um estudo proibido deve devolver **o mesmo erro**.
- **Teste de concorrência**: duas marcações ao mesmo tempo resultam em uma linha (e nenhum erro para a segunda).
- **Os testes atuais rodam sem alteração** (CS-009).

Camadas: unitários (`tests/unit/progresso-*.test.ts`), banco (`supabase/tests/147…153`), API (`tests/integration/progresso-*.test.ts`), ponta a ponta (`tests/e2e/progresso-*.spec.ts`).

## Complexidade e riscos

| Risco | Como é tratado |
|-------|----------------|
| **R1** Conclusão de outra pessoa lida por visão, função, `meus_dados` ou API | Política `pessoa_id = auth.uid()` sem exceção (nem administrador); nenhuma função devolve linhas de conclusão de outra pessoa; teste de varredura das definições; C1, C4, C5, C11, S1 |
| **R2** Título ou contagem de estudo que a pessoa não pode ler (rascunho, outro ministério, ex-ministério) | Tudo parte de `estudos` pela RLS (`security_invoker`); `meus_dados()` só mostra título se `pode_ler_estudo`; C7, C12, S5 |
| **R3** Identificar quem concluiu por dedução (grupo pequeno, total mudando) | Limiar de 5 pessoas com acesso, sem número abaixo dele; só totais; a liderança nunca recebe lista; C6, S3. Limite honesto: com grupo ≥ 5, quem acompanha o total ao longo do tempo percebe **que alguém** concluiu, não **quem** |
| **R4** Duplicar a conclusão (toque duplo, dois aparelhos) | Chave primária + `on conflict do nothing`; botão desabilitado durante o envio; C3 |
| **R5** Conclusões usadas para outro fim (avisos, rankings) | Nenhum gatilho, visão ou função as lê além das funções deste contrato; teste de varredura (C10) |
| **R6** Peso da lista | Visão sem blocos; índice por `pessoa_id`; medição junto ao teste de desempenho de estudos (CS-007) |
