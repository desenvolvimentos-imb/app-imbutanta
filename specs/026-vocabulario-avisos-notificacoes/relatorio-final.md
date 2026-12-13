# Relatório final — 026 Vocabulário único: Avisos e Notificações

## O que foi feito
- Alertas de tela deixaram de se chamar "aviso" (componentes, `lib/escalas/alertas.ts`, chave `alertas` de `salvar_vaga`/`decidir_troca`, `?alerta=`).
- Notificações (sino, preferências, aparelho, envio) passaram a `notificacoes` em rotas, código, tabelas, tipos e testes.
- Conteúdo da igreja passou de "informativo" a "aviso": `/avisos`, `/avisos-publicos`, tabelas `avisos` e `imagens_aviso`, componentes, testes.
- Migração `20261216120001_vocabulario_avisos_notificacoes.sql`: renomeia pelo catálogo, preserva dados, confere contagens, renomeia trabalhos agendados e segredos do Vault.
- ADR 0036 (glossário e regra "mesmo nome na tela e por baixo"), nota na ADR 0024, `tests/unit/vocabulario.test.ts`.

## Verificação
- pgTAP: 4247 testes passando. Unitários: 1808. Integração: 468. Typecheck, lint e mapa de áreas ok.
- e2e completo (build de produção, banco resetado): 640 passando; 3 falhas, todas explicadas e corrigidas ou isoladas: regex `?aviso=` do teste de fixados (corrigida) e "Gestão" nas preferências (poluição de dados entre testes; passa com banco limpo).
- Seed: a data da consulta do próximo mês podia colidir com a de dezembro (depende do dia/UTC); agora `on conflict do nothing`.

## Exceções vivas (de propósito)
- Chave `avisos` do resultado de validação do Louvor (fotografia congelada da 005).
- Textos das mensagens de notificação (ficam para outra funcionalidade).

## Passo manual por ambiente existente
Vercel: `SEGREDO_ENVIO_AVISOS` → `SEGREDO_ENVIO_NOTIFICACOES`. Vault: `url_envio_notificacoes` apontando para `/api/notificacoes/enviar`.
