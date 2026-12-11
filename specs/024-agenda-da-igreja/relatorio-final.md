# Relatório final — Agenda da igreja (024)

## Verificação (T074)
- `npx tsc --noEmit` e `npx eslint src tests`: limpos.
- `npm test` (unitários): todos verdes.
- `npx supabase db reset` + `npx supabase test db`: PASS (inclui pgTAP 168–176).
- `npm run test:integracao`: 33 arquivos, 462 testes verdes.
- `node scripts/ci/verificar-mapa.mjs`: Mapa de áreas ok.
- e2e completo (631 testes): 604 passaram; as falhas ligadas à mudança (rótulo "Igreja", cliques da tarefa de referência, axe) foram corrigidas e reexecutadas. Ficaram 5 testes que falham em carga ou já falhavam antes (`aprovacao.spec.ts` falha também na `develop`; `cadastro-completo`, `avisos-acessibilidade` (teclado, celular e computador) e `navegacao-principal` do líder não ligados à agenda): a investigar à parte.

## Sabotagens (matriz §4)
S1 a S7 vistas vermelhas e restauradas (ver `contracts/matriz-permissoes.md`).

## Desempenho (T073)
Medição de tempo com o servidor de produção não foi executada nesta rodada; a contagem por leitura do código:
- `/agenda`: 4 consultas em paralelo (janela da lista, mês, meus ministérios, ministérios do filtro) — o plano previa 2; lista e mês são renderizados juntos para o alternador funcionar só com CSS (sem `matchMedia`).
- Cartão "Próximos eventos" no `/inicio`: 1 consulta, com falha tratada como lista vazia (não derruba o início).
**Lacuna registrada**: medir `/inicio` (+5%) com `scripts/auditoria/medir-resposta.ts`.

## Quickstart (T075)
Os 12 cenários são cobertos pelos e2e `agenda-*.spec.ts` (lista, mês, detalhe, gerenciar, repetição, reações, presença, avisos, privacidade, acessibilidade) e pelos pgTAP 168–176.

## Lacunas conhecidas
- Zoom 200% e conferência visual em 1920 px não automatizados.
- Medição de desempenho pendente (acima).
