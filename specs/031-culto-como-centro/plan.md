# Plano de implementação: O culto como centro

**Branch**: `031-culto-como-centro` · **Spec**: [spec.md](spec.md) · **Data**: 2026-12-22

## Resumo

O culto passa a ser a ocorrência da agenda do tipo "culto". Escalas e datas de consulta ganham a ligação com ela; uma
página nova reúne as equipes; o acesso é decidido no banco. Decisões em [research.md](research.md), modelo em
[data-model.md](data-model.md), funções em [contracts/banco-rpc.md](contracts/banco-rpc.md).

## Contexto técnico

Next.js 16 (App Router, Server Actions), TypeScript, Supabase (Postgres, RLS, funções `security definer`), Vitest, pgTAP e
Playwright. Sem dependência, serviço ou custo novo.

## Conferência da constituição

| Princípio | Situação |
|---|---|
| I Mobile e computador | telas novas nos padrões existentes (`LeituraComLateral`, grade de cartões); cartão do Início = 1 toque |
| II Simplicidade | sem entidade "culto" nova; cópia de data e horário por gatilho |
| III Robustez | regras no banco (índices únicos, gatilhos), mensagens em português |
| IV Testes | pgTAP de acesso e de escalas, unitários dos textos, e2e do fluxo |
| V Privacidade | nomes passam a quem serve no culto: página de privacidade, registro de dados pessoais, observações sem autoria |
| VI Custo zero | nada novo |
| VII pt-BR | ADR 0044, `docs/estrutura.md`, `docs/folha-de-culto.md` |

## Estrutura

```text
supabase/migrations/20261222120001..5_culto_*.sql
supabase/tests/193..195_culto_*.test.sql
src/lib/cultos/            consultas, tipos e textos
src/app/(app)/cultos/      pendências, configuração, [ocorrenciaId]
src/components/cultos/     cartão do Início, equipes, seletores
```

Alterados: agenda (redirecionamento, aviso ao excluir), escalas (culto no formulário, "Culto cancelado", avisos),
disponibilidade (escolha de cultos), Louvor (mensagem de dia com vários cultos), notificações, Início, privacidade.
