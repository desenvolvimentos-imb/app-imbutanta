# Relatório final: Baixar meus dados (014)

Data: 2026-12-08.

## Bateria (T060)

| Teste | Resultado |
|---|---|
| `npm run lint` e `npm run typecheck` | limpos |
| `npm test` (unitários) | 1229 passam (108 arquivos) |
| `npm run test:db` (pgTAP) | 3105 passam (126 arquivos), com o banco recém-recriado |
| `npm run test:integracao` | 351 passam (18 arquivos) |
| `npm run test:e2e` | 452 passam, 3 ignorados, 1 falha fora da feature (abaixo) |

Observações:
- `informativos-publicos-leitura.spec.ts` (axe) falhou uma vez na bateria completa e passa rodado sozinho; é da funcionalidade de informativos, instável com dados deixados por outros e2e.
- `090_listar_gestao_informativos` (pgTAP) depende de banco limpo: depois de uma rodada de e2e falha até `supabase db reset`. Já era assim; não é desta funcionalidade.
- Logo depois de `supabase db reset`, o primeiro teste de integração pode falhar porque a API ainda não recarregou o esquema; esperar alguns segundos resolve.
- As falhas de vídeo do YouTube vistas numa rodada anterior eram de ambiente (servidor de desenvolvimento reaproveitado sem as variáveis do YouTube falso); sumiram com servidor novo.

## Sabotagens (T043, T047, T065)

| # | Sabotagem | Resultado |
|---|---|---|
| S4 | sem checagem de entrada recente | falhou: pgTAP 125 (testes 4, 5, 6) e integração |
| S5 | limite 6 em vez de 5 | falhou: pgTAP 125 (testes 3, 12, 13) e integração |
| S6 | sem a trava por pessoa | **não falhou** com o teste original; o teste de concorrência foi reforçado (5 rodadas × 30 chamadas) e agora falha na sabotagem |
| S9, S10, S12 | registro | falharam como esperado (teste de integração do registro) |

Todas foram desfeitas (a migração é idêntica ao original).

## Tempo (T059, CS-002)

Nos e2e, cada download (HTML ou JSON) com o volume de uma conta de teste levou cerca de 1 segundo, bem abaixo dos 10 segundos. Não foi feita medição formal com o seed completo (`scripts/auditoria/medir-telas.ts`). A tela mostra "Gerando a cópia…" enquanto o servidor trabalha.

## Decisões e pontos de atenção

- `aptidoes` e a autoria de atos de gestão não entram na cópia (classificação operacional); recomendada revisão jurídica (ver emenda 1.5.0 da constituição).
- "Data do download" significa "entregue pelo servidor".
- O seed (T003/T067) não foi alterado: acrescentar dados mudaria contagens de outros testes, e os testes novos criam as próprias contas fictícias.

## Verificação manual (T055, T061)

Feita pelo responsável em 2026-12-08 com `membro@teste.local` (tela e downloads). Abrir o `.html` em celular físico e imprimir ficam como conferência do revisor do PR.
