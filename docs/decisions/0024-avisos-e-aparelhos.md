# 0024 — Avisos, lembretes e avisos no aparelho

> **Nota (026):** o que esta decisão chama de "avisos" passou a se chamar **notificações** (ver [0036](0036-vocabulario-avisos-e-notificacoes.md)).

- **Data**: 2026-12-09
- **Situação**: Aceita
- **Origem**: plano de `015-notificacoes-avisos` ([research](../../specs/015-notificacoes-avisos/research.md), decisões D1, D2, D6, D7, D8, D9, D11 e D18)

## Contexto

A pessoa precisava abrir várias telas para descobrir que foi escalada, que há uma troca para decidir ou uma consulta aberta. Queríamos avisos dentro do app e, se a pessoa quiser,
na tela do aparelho (Web Push), sem serviço pago, sem dados novos de terceiros e sem expor conteúdo na tela de bloqueio. Outros canais (WhatsApp) virão depois.

## Decisão

1. **Avisos nascem por gatilhos no banco** (D1), na mesma transação do acontecimento, por uma função interna única `criar_aviso` que ninguém de fora executa. Ela não avisa quem agiu,
   conta sem acesso, nem categoria com "No app" desligado, e a chave de deduplicação (`unique (perfil_id, chave)`) impede o mesmo aviso duas vezes.
2. **O aviso guarda `tipo` e dados mínimos** (D2): evento, data, horário, ministério e título. A frase é montada no app (`mensagem.ts`); o texto do aparelho sai de outra tabela que só
   recebe o **tipo**, então não tem como vazar título, nome de pessoa ou de ministério (a tela de bloqueio pode ser vista por outros). Nenhum aviso guarda nome de outra pessoa, sexo ou telefone.
3. **Preferências por categoria e canal** (D6), guardando só o que a pessoa mudou; os padrões vivem em `preferencia_efetiva` e num espelho em TypeScript com teste de igualdade. O canal é um
   valor de lista: acrescentar WhatsApp é acrescentar um valor e um enviador. "No app" desligado impede também o aviso no aparelho.
4. **Entrega por Web Push com a biblioteca `web-push`** (D7), chaves VAPID, service worker sem cache e com os eventos `push` e `notificationclick`. Única dependência nova (MIT); escrever a
   criptografia do protocolo à mão seria código de segurança próprio. Em iPhone e iPad só funciona com o app instalado e a pessoa tocando no botão.
5. **Quem dispara: `pg_cron` e `pg_net` do próprio Supabase** (D8): a cada 2 minutos verifica entregas pendentes e só então chama a rota `/api/avisos/enviar`; lembretes e a limpeza de 90 dias são
   SQL puro. O endereço do app e o segredo ficam no Vault, configurados à mão por ambiente.
6. **Uma vez por aparelho** (D9): `entregas_aviso` + `reservar_entregas_aviso` (só `service_role`) marcam a entrega e devolvem os aparelhos existentes naquele instante, em uma instrução com
   `for update skip locked`. Duas execuções simultâneas nunca enviam o mesmo aviso; falha de um aparelho perde só aquela entrega.
7. **Aparelhos em tabela fechada** (D11, como `dados_pessoais` no ADR 0021): endereço de envio e chaves nunca saem; a tela e a cópia leem só nome, data e situação. Limite de cinco aparelhos com
   trava por pessoa, consentimento **por aparelho**, remoção ao sair da conta, ao receber 404/410 do serviço de entrega e ao excluir a conta.
8. **Segredos fora do Git** (D18): `VAPID_PRIVATE_KEY`, `SEGREDO_ENVIO_AVISOS` e `SUPABASE_SERVICE_ROLE_KEY` só no ambiente. O `service_role` é usado **apenas** pela rota de envio, restrito a duas
   funções de nome e finalidade fixos. Testes usam chaves geradas na hora e um enviador falso.

## Limites gratuitos (conferidos em 2026-12-08; reconferir no dia de ligar em produção)

| Serviço | Uso | Limite gratuito conhecido | O que acontece ao passar |
|---|---|---|---|
| Supabase (gratuito) | `pg_cron`, `pg_net`, Vault, banco | sem limite numérico publicado para essas extensões; vale o limite geral do projeto. Projeto **pausado após cerca de 7 dias com pouca atividade** | projeto pausado: nada é gerado nem enviado até a retomada manual |
| Vercel (Hobby) | uma Function (`/api/avisos/enviar`) | 1.000.000 de invocações por mês; plano para uso pessoal e não comercial (já assumido no ADR 0001) | recurso indisponível por até 30 dias; os avisos continuam no app e os envios pendentes saem ao voltar |
| Vercel Cron | **não usado** | Hobby: uma execução por dia | descartado |
| Web Push (Google, Apple, Mozilla) | entrega ao aparelho | sem cobrança; limites por abuso, não por volume pequeno | falha não afeta o aviso no app |

## Riscos e o que fazer

- **Pausa do projeto gratuito por inatividade**: não está confirmado que a atividade do `pg_cron` a evite. Se o projeto pausar, retomá-lo pelo painel (o Supabase avisa por e-mail cerca de uma semana antes);
  se repetir, pedir à liderança para abrir o app com mais frequência ou registrar uma emenda para um serviço de batimento externo.
- **Trocar a chave VAPID invalida todos os aparelhos ativados**: cada pessoa precisa ativar de novo. Só trocar se a chave privada vazar.
- **Rota de envio exposta**: sem o segredo ela responde 401 e não faz nada; o segredo só existe no ambiente e no Vault.

## Consequências

- Toda nova fonte de aviso é um gatilho que chama `criar_aviso` e um tipo na lista; todo novo canal é um valor de `canal_aviso` e um enviador.
- Avisos, preferências e aparelhos entram em "Meus dados" e na página de privacidade (regra da 014); avisos são apagados depois de 90 dias.
- Uma falha de entrega nunca impede o aviso no app, e o aviso no app aparece na hora, mesmo no horário de silêncio (22h às 7h só adia o aparelho).
- Fica a verificação com **aparelho real** (iPhone instalado, Android, computador) como passo manual antes de anunciar, pois o ambiente de teste usa um enviador falso.
