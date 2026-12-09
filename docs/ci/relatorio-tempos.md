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

Execuções do PR #33 (suíte **completa**, porque o PR muda a própria CI), 4 fragmentos, 2026-12-09:

| Execução | O que mudou | Total | Observação |
|---|---|---|---|
| 1ª | primeira CI em fragmentos | ≈ 9,5 min | 5 testes falharam por dependência de ordem/dados (corrigidos) |
| 2ª | correções + durações | ≈ 7,9 min | verde; `install-deps` do Chromium levou de 10 s a 3 min por causa do `apt` |
| 3ª | sem `apt` à toa quando o Chromium está em cache | **≈ 4 min 46 s** | verde, **nenhum teste instável** |

Etapas da 3ª execução (fragmento típico): `npm ci` 10 s, Supabase 55–65 s, build **6–9 s** (com `.next/cache`; era 27 s), Chromium do cache 3 s, **testes 1 min 55 s a 2 min 44 s**; jobs `rapidas` 1 min e `banco` 2 min 30 s rodam ao mesmo tempo.

| | Antes | Depois | Meta |
|---|---|---|---|
| **Suíte completa** (PR para `main`, push, mudança que afeta tudo) | ≈ 17 min | **≈ 4 min 46 s** (28%) | ≤ 60% do tempo anterior: **atingida** |
| **PR comum** (uma área + fumaça), estimado | 12 a 17 min | **≈ 3,5 a 4 min** (1 fragmento de ≈ 70 s de testes + preparo ≈ 2 min; o `banco` de 2,5 min corre ao lado) | em torno de metade (≈ 8 min): **atingida na estimativa** |

> **Honestidade sobre a medição do PR comum:** este PR altera a CI, então roda a suíte completa; um PR parcial real só existe depois do merge (a CI de um PR é lida do `develop`, que ainda tem o workflow antigo).
> O valor "PR comum" acima vem da soma das etapas medidas (preparo do fragmento + estimativa de testes da decisão de escopo). **Confirmar no primeiro PR de uma área depois do merge** e corrigir esta tabela se divergir.

Equilíbrio dos fragmentos (CS-003): na 3ª execução os testes levaram 2:44, 2:27, 1:55 e 2:16 (desvio de 30%, com durações da execução anterior); `.github/duracoes-e2e.json` foi refeito com as medidas desta
execução (estimativa 129 s por fragmento). O desvio deve cair; se continuar acima de 20%, dividir `acessibilidade.spec.ts` (≈ 68 s, o maior arquivo).

Custo: repositório público, só minutos gratuitos. Uma execução completa usa 8 jobs (limite gratuito de 20 simultâneos).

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
