# Relatório final — 015 Notificações, lembretes e avisos

## O que foi feito

Avisos no app (sino, tela Avisos, filtros, paginação, resolvidos), gatilhos de banco para escalas, trocas, consultas, informativos, estudos e gestão, lembretes (escala e prazo),
preferências por categoria e canal, avisos no aparelho por Web Push (ativação, lista, teste, limite de cinco, saída da conta), agendador no banco (`pg_cron`/`pg_net`),
integração com "Meus dados", página de privacidade e ADR 0024. Migrações `…0001` a `…0011`; pgTAP 127–140; testes de integração `avisos-api`, `avisos-padroes`, `avisos-envio`;
e2e `avisos`, `avisos-preferencias`, `avisos-aparelho`, `avisos-acessibilidade` (celular e computador).

## Testes

Resultado da bateria final no fim deste arquivo.


## Sabotagens (contrato `contracts/banco-rpc.md` §6)

Cada uma foi aplicada no banco local, os testes rodados, vistos falhar, e a regra desfeita (o banco inteiro volta a passar: 135 arquivos pgTAP).

| # | Sabotagem | Teste que falhou |
|---|-----------|------------------|
| 1 | Tirar `perfil_id = auth.uid()` da política de `avisos` | pgTAP 127/129: "PX lê só os 3 avisos dele", "LX lê só o aviso dele, não os de PX", "o administrador não lê avisos de outras pessoas" |
| 2 | `criar_aviso` deixa de excluir quem agiu | pgTAP 128: "quem realizou a ação não recebe aviso dela mesma" |
| 3 | Remover a checagem de conta aprovada | pgTAP 128: "conta pendente não recebe", "conta sem acesso não recebe", "conta recusada não recebe" |
| 4 | Remover o `on conflict` de `criar_aviso` | pgTAP 128/135: chave repetida e salvar duas vezes (violação de unicidade) |
| 5 | Avisar a partir de rascunho (informativo) | pgTAP 133: "editar um rascunho não avisa", "a primeira publicação … avisa todas as contas aprovadas" |
| 6 | Escrever o título do conteúdo no texto do aparelho (`montarNotificacao`) | unitário `enviar.test.ts`: "traz só título, corpo genérico…", "o teste leva à tela de preferências…" e a varredura "nenhum tipo carrega título, nome de pessoa ou de ministério" |
| 7 | Conceder `select` em `aparelhos_aviso` a `authenticated` | pgTAP 127: "aparelhos_aviso é fechada para authenticated" (e `avisos-api.test.ts`) |
| 8 | `reservar_entregas_aviso` não marca a entrega como enviada | pgTAP 140: "as entregas ficam marcadas como enviadas", "a segunda chamada seguida devolve vazio" e os testes de silêncio das 7h |
| 9 | Trocar 22h por 23h em `entrega_apos_de` | pgTAP 128: "22h00: entrega às 7h do dia seguinte" |
| 10 | Esquecer o limite de cinco aparelhos | pgTAP 139: "o sexto aparelho é recusado", "PX continua com 5" |
| 11 | Remover a cascata de `escala_id` | pgTAP 127/131: excluir a escala remove os avisos |
| 12 | Mostrar avisos de ministério a quem saiu | pgTAP 129: "ao sair do ministério X, PX deixa de ver o aviso dele" |

A sabotagem 8 foi feita no banco (um teste com duas conexões simultâneas está em `tests/integration/avisos-envio.test.ts`, T071).

Observação: os pgTAP de contagem (ex.: 133) dependem de o banco local estar limpo; depois de rodar `npm run test:integracao`, rode `supabase db reset` antes de `npm run test:db`.

## Verificação manual e pendências para produção

- **Não verificado com aparelho real** (T076/T083): o navegador de testes não recebe notificações de verdade; os e2e simulam `PushManager`/`Notification` e o servidor usa envio falso.
  Falta, antes de anunciar: ativar em um Android e em um iPhone (app instalado na tela inicial), "Enviar aviso de teste", criar um aviso fora de 22h–7h, chamar a rota e tocar na notificação.
- **Vault do Supabase** (por ambiente, à mão): `url_envio_avisos` e `segredo_envio_avisos`. Sem eles o agendador não envia (avisos e lembretes seguem no app).
- **Variáveis na Vercel**: `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_ASSUNTO`, `SEGREDO_ENVIO_AVISOS`, `SUPABASE_SERVICE_ROLE_KEY`.
- **Limites gratuitos** a reconferir no dia de ligar (tabela no ADR 0024) e o risco de pausa do projeto gratuito por inatividade.
- Observação do ambiente local: o `pg_cron` do banco local roda `gerar_lembretes()` a cada 30 min; entre 8h e 10h pode criar lembretes para o seed.

## Resultado da bateria final

Rodada completa (`supabase db reset` → `test:db` → `test:integracao` → `db reset` → `test:e2e`):

- Lint e typecheck: limpos.
- Unitários: 119 arquivos, 1296 testes passam.
- Banco (pgTAP): 140 arquivos, 3426 testes, PASS.
- Integração: 21 arquivos, 379 testes passam.
- e2e: 488 passaram, 3 ignorados, 2 falharam: `informativos-inicio.spec.ts:89` e `minhas-escalas.spec.ts:60`.

As 2 falhas eram causadas por esta feature: o botão "Sair" esperava até 1,5 s pelo service worker (inexistente nesses testes) antes de sair, e os testes abriam `/entrar` antes da saída terminar. Corrigido em `enderecoDoAparelhoSemFalhar` (sem service worker registrado, responde na hora). Depois da correção: os dois testes e `avisos-aparelho.spec.ts` passam (11/11); unitários, typecheck e lint seguem limpos. A bateria e2e completa não foi repetida inteira após esse ajuste.
