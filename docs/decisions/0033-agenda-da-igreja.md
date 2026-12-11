# 0033 — Agenda da igreja: eventos com ocorrências, acesso no banco e destino "Igreja"

- **Data**: 2026-12-10
- **Situação**: Aceita (implementada na funcionalidade 024)
- **Origem**: `024-agenda-da-igreja` ([spec](../../specs/024-agenda-da-igreja/spec.md), [plano](../../specs/024-agenda-da-igreja/plan.md), [pesquisa](../../specs/024-agenda-da-igreja/research.md))

## Contexto

A igreja não tinha um lugar único para saber o que acontece e quando. A agenda traz eventos que se repetem, reações, confirmação de presença, avisos e dados pessoais (reações e presenças), e precisa caber no app sem uma sexta área na navegação.

## Decisão

1. **Evento + ocorrência.** `eventos` guarda a regra (título, tipo, repetição, `versao`); `ocorrencias_evento` guarda cada data materializada (limite de 60, até um ano). Reação e presença valem **por ocorrência**; editar "Só esta" marca a ocorrência como exceção; editar "Todas" regenera só as datas futuras e **não apaga** reações e presenças das passadas.
2. **Acesso decidido no banco**: RLS + funções `security definer` (`pode_ver_evento`, `pode_gerir_evento`, `exigir_gestor_evento`); toda escrita passa por funções (`criar_evento`, `editar_evento`, `cancelar_ocorrencias`, `excluir_evento`, `reagir`, `confirmar_presenca`). Evento invisível responde `sem_permissao`, igual a um inexistente (404 na tela). Edição concorrente: `versao` → `conflito_versao`.
3. **Navegação**: o destino "Informativos" vira **"Igreja"** (`/agenda` primeiro; abas Agenda e Informativos; endereços de `/informativos` inalterados); continuam cinco destinos. A fonte única segue sendo `src/lib/navegacao/definicao.ts`.
4. **Lista e Mês sem `matchMedia`**: o padrão (lista no celular, mês no computador) é CSS; só a escolha explícita fica em `localStorage` (`AlternadorDeVisao`).
5. **Emoji nas reações (exceção)**: a regra "nada de emoji na interface" (ADR 0030) tem **uma exceção**, as cinco reações, porque o emoji **é** o conteúdo da reação. Cada uma leva também o nome em texto (nome acessível e rótulo visível) e o estado é `aria-pressed`.
6. **Avisos** (feature 015): nada é avisado por padrão; "Avisar a igreja" cria avisos só para quem **pode ver** o evento e nunca para quem agiu (`criar_aviso`). Categoria nova `agenda` ("No app" ligado, "No aparelho" desligado, sem mudar `preferencia_efetiva`); mudar só título ou descrição não avisa; o lembrete na véspera (8h a 9h59, `pg_cron` a cada 30 min) vai a quem disse "Vou".
7. **Privacidade**: `reacoes_evento`, `presencas_evento` e `eventos.criado_por` entram em `registro.ts`, em `meus_dados()` (seção `agenda`) e na página de privacidade; saem com o evento (cascata) e com a conta.
8. **Descrição**: texto simples com links `https` (`texto-com-links.ts`), nunca HTML. O arquivo `.ics` é gerado por `ics.ts` (puro), sem assinatura de calendário.

## Consequências

- O mapa de áreas do CI ganha a área `agenda`.
- Mudar uma regra de acesso da agenda é criar migração nova e atualizar `specs/024…/contracts/matriz-permissoes.md` (com as sabotagens S1 a S7).
- O destino "Igreja" absorve as telas de informativos sem mudar seus endereços.
