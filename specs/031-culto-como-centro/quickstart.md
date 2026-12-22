# Como validar

1. Administrador: **Cultos → Configuração**: marcar Louvor e Liturgia como equipes e escolher o ministério responsável.
2. Criar na agenda um evento do tipo Culto.
3. Líder: **Nova escala**, escolher o culto, pôr pessoas e publicar.
4. Pessoa escalada: o Início mostra "Você serve no próximo culto"; a página mostra as equipes.
5. Membro que não serve: a agenda mostra o culto; `/cultos/<id>` responde "não encontrado".
6. Mudar o horário do culto: a escala acompanha e há notificação. Cancelar: "Culto cancelado".

Automático: `npm run test:db`, `npm run test:integracao`, `npm test`, `npm run test:e2e`.
