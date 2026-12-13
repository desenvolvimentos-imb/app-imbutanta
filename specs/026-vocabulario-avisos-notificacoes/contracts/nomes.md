# Contrato: endereços e nomes visíveis (026)

| Endereço novo | Tela | Antes |
|---------------|------|-------|
| `/avisos`, `/avisos/[id]`, `/avisos/[id]/imagem`, `/avisos/gerenciar…`, `/avisos/arquivados` | avisos da igreja (leitura, gestão) | `/informativos…` |
| `/avisos-publicos`, `/avisos-publicos/[id]`, `…/imagem` | página pública | `/informativos-publicos…` |
| `/notificacoes`, `/notificacoes/[id]` | lista do sino e detalhe | `/avisos`, `/avisos/[id]` |
| `/conta/notificacoes` | preferências e aparelhos | `/conta/avisos` |
| `/api/notificacoes/enviar` | envio ao aparelho (agendador) | `/api/avisos/enviar` |

Os endereços da coluna "Antes" respondem 404. Rótulos visíveis: abas "Agenda" e "Avisos"; sino "Notificações"; filtro "Não lidas"; preferências "Notificações" com a categoria "Avisos"; ativação "Ativar notificações neste aparelho".

Banco: mapa em [../data-model.md](../data-model.md); a migração é `20261216120001_vocabulario_avisos_notificacoes.sql`.
