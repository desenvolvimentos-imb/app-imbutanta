# 0036 — Vocabulário único: Avisos e Notificações

- **Data**: 2026-12-16
- **Situação**: Aceita
- **Origem**: funcionalidade 026 ([spec](../../specs/026-vocabulario-avisos-notificacoes/spec.md))

## Contexto

A igreja chama de "aviso" o que o app chamava de "informativo", e o app usava "aviso" para o que o celular chama de "notificação". O mesmo nome servia a duas coisas, e o nome na tela era diferente do nome por baixo (endereços, tabelas, código). O app ainda não estava em uso, então era a hora de alinhar tudo.

## Decisão

1. **Glossário**

   | Termo | Significa | Antes |
   |---|---|---|
   | **Aviso** | conteúdo publicado pela igreja ou por um ministério (texto, imagem, fixado, arquivado, versão pública) | informativo |
   | **Notificação** | o que o app diz à pessoa que algo aconteceu: item do sino e mensagem na tela do aparelho | aviso |
   | **Alerta** | advertência que a tela ou o servidor mostra antes de uma ação (sair sem salvar, escalar sem aptidão) | aviso |
   | **Aparelho** | o dispositivo que recebe notificações | não muda |

2. **Mesmo nome na tela e por baixo**: endereços, tabelas, tipos, pastas, componentes, arquivos e testes usam os nomes que a pessoa lê. Um nome novo nasce já nos dois lugares.
3. **Troca de uma vez só**, em ordem que libera o nome: alertas → notificações → avisos. Os endereços antigos (`/informativos`, `/informativos-publicos`, `/avisos` do sino, `/conta/avisos`, `/api/avisos/enviar`) deixam de existir, sem redirecionamento.
4. **Banco**: uma migração nova renomeia (tabelas, tipos, valores, colunas, restrições, índices, gatilhos, políticas, funções e seus corpos, trabalhos agendados, segredos do Vault e os dados `link` e `chave`) e confere que nenhum registro se perdeu. As migrações antigas não são reescritas.
5. **Histórico fica como estava**: migrações antigas, specs e decisões anteriores. Exceções vivas, de propósito: a chave `avisos` do resultado de validação do Louvor (fotografia congelada da funcionalidade 005) e os textos das mensagens de notificação, que serão revistos em outra funcionalidade.

## Passo manual em cada ambiente já existente

- Vercel: renomear `SEGREDO_ENVIO_AVISOS` para `SEGREDO_ENVIO_NOTIFICACOES` (e, onde houver, `AVISOS_ENVIADOR_DE_TESTE` para `NOTIFICACOES_ENVIADOR_DE_TESTE`).
- Supabase (Vault): os segredos passam a se chamar `url_envio_notificacoes` e `segredo_envio_notificacoes`; a URL deve apontar para `/api/notificacoes/enviar`. A migração tenta renomear os nomes; o valor da URL é do ambiente.

## Consequências

- Os testes de acesso, escalas e quiz continuam passando inteiros: só os nomes mudaram.
- O teste `tests/unit/vocabulario.test.ts` impede a volta dos nomes antigos no código vivo.
