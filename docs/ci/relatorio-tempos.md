# Relatório de tempos da CI

Acompanha o tempo que cada PR espera pelas verificações automáticas (funcionalidade 018, [ADR 0027](../decisions/0027-verificacoes-por-area.md)).
**Meta**: um PR comum (uma área tocada) fica verde em **cerca de metade** do tempo de antes; a suíte completa em até 60%.

## Antes (job único e sequencial, medido no PR #32, 2026-12-09)

| Etapa | Duração |
|---|---|
| checkout, Node e `npm ci` | 15 s |
| lint | 21 s |
| tipos | 14 s |
| testes unitários | 23 s |
| subir Supabase | 55 s |
| pgTAP | 22 s |
| integração | 42 s |
| build | 27 s |
| instalar Chromium | 44 s |
| **e2e (≈ 505 testes, 1 worker)** | **12 min 25 s** |
| **Total** | **≈ 17 min** (PRs recentes: 9, 13, 11, 11, 16, 15 e 17 min; cresce ~1 min por funcionalidade) |

## Depois

(Preenchido com as execuções desta funcionalidade, abaixo.)

## Como atualizar

1. Cada execução da CI termina com o resumo "Tempo desta execução" (job `tempos`) e, em cada fragmento e2e, o resumo dos 20 testes mais lentos e dos instáveis.
2. Para refazer o equilíbrio dos fragmentos depois de mexer em muitos e2e:
   `gh run download <id> -p "duracoes-fragmento-*" -D /tmp/duracoes && node scripts/ci/atualizar-duracoes.mjs /tmp/duracoes/*/duracoes.json`
3. Acrescente uma linha na tabela "Depois" quando uma funcionalidade nova mudar o tempo de forma visível.

## Regra para o tempo não voltar a crescer

- Registre a **área** da funcionalidade no mapa (`.github/mapa-de-areas.json`); e2e fora do mapa reprova o PR.
- Antes de um e2e, pergunte se a regra cabe em teste de **banco (pgTAP)** ou de **integração**: são ordens de grandeza mais rápidos.
- Um teste por fluxo passa pela tela de login; os demais usam `entrarCom` (atalho) e dados criados direto no banco.
- Nunca `waitForTimeout`; espere por condição. Teste instável (passou só na repetição) é corrigido, não escondido.
- Se o fragmento mais lento passar de ~6 min, refaça as durações; se ainda assim passar, considere dividir o arquivo mais pesado.
