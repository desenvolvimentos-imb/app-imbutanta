# Como verificar (026)

```bash
npm run typecheck && npm run lint && npm test         # unitários, incluindo o teste de vocabulário
npx supabase db reset && npm run test:db              # aplica a migração sobre todo o histórico e roda o pgTAP
npm run test:integracao
npm run test:e2e:completo                             # build de produção, suíte inteira
```

Conferência manual (celular e computador): "Igreja → Agenda | Avisos"; sino → "Notificações"; Conta → Notificações (ativar aparelho, escolhas); página pública `/avisos-publicos`; abrir `/informativos`, `/informativos-publicos`, `/conta/avisos` e ver "não encontrado".

Depois do merge, em cada ambiente remoto: renomear a variável `SEGREDO_ENVIO_AVISOS` para `SEGREDO_ENVIO_NOTIFICACOES` na Vercel, e no Supabase apontar o segredo `url_envio_notificacoes` para `…/api/notificacoes/enviar`.
