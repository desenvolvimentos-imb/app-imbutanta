# Mapa de nomes (026)

Substituição **simultânea** (nunca em sequência) e só em limites de palavra; `supavisor` e palavras que apenas contêm "aviso" (ex.: "avisar", "avisa") não entram.

## Conteúdo: informativo → aviso

| Antes | Depois |
|-------|--------|
| `informativo(s)` (tabela `informativos`, `imagens_informativo`, tipo `situacao_informativo`, visão `informativos_leitura`, funções `*_informativo*`, gatilhos, índices, políticas) | `aviso(s)` (`avisos`, `imagens_aviso`, `situacao_aviso`, `avisos_leitura`, `*_aviso*`) |
| coluna `informativo_id` | `aviso_id` |
| tipo de notificação `informativo_novo`; categoria `informativos` | `aviso_novo`; `avisos` |
| `/informativos…`, `/informativos-publicos…` | `/avisos…`, `/avisos-publicos…` |
| `Informativo`/`Informativos` em tela e componentes (`ItemInformativo`, `FiltroInformativos`…) | `Aviso`/`Avisos` (`ItemAviso`, `FiltroAvisos`…) |
| área da CI `informativos`, `informativos-publicos` | `avisos`, `avisos-publicos` |

## Notificação: aviso → notificação

| Antes | Depois |
|-------|--------|
| tabela `avisos`; `preferencias_aviso`, `entregas_aviso`, `aparelhos_aviso`, `configuracoes_aviso` | `notificacoes`; `preferencias_notificacao`, `entregas_notificacao`, `aparelhos_notificacao`, `configuracoes_notificacao` |
| tipos `categoria_aviso`, `tipo_aviso`, `canal_aviso` | `categoria_notificacao`, `tipo_notificacao`, `canal_notificacao` |
| coluna `aviso_id` (em entregas) | `notificacao_id` |
| funções `criar_aviso`, `abrir_aviso`, `avisos_*`, `*_aviso`, `*_avisos`, `ler_preferencias_avisos`… | `criar_notificacao`, `abrir_notificacao`, `notificacoes_*`, … |
| trabalhos agendados `enviar-avisos`, `limpar-avisos` | `enviar-notificacoes`, `limpar-notificacoes` |
| segredos do Vault `url_envio_avisos`, `segredo_envio_avisos` | `url_envio_notificacoes`, `segredo_envio_notificacoes` |
| variáveis `SEGREDO_ENVIO_AVISOS`, `AVISOS_ENVIADOR_DE_TESTE` | `SEGREDO_ENVIO_NOTIFICACOES`, `NOTIFICACOES_ENVIADOR_DE_TESTE` |
| `/avisos`, `/avisos/[id]`, `/conta/avisos`, `/api/avisos/enviar` | `/notificacoes`, `/notificacoes/[id]`, `/conta/notificacoes`, `/api/notificacoes/enviar` |
| `src/lib/avisos/`; `ListaDeAvisos`, `SinoDeAvisos`, `PreferenciasDeAvisos`, `ConviteAvisos`, `AtivarAvisosNoAparelho`, `AvisosVaga`; `TipoAviso`, `DadosDoAviso`… | `src/lib/notificacoes/`; `ListaDeNotificacoes`, `SinoDeNotificacoes`, … |
| texto: "aviso(s)" (o que chega no sino/celular), "Preferências de avisos", "Ativar avisos neste aparelho" | "notificação(ões)", "Preferências de notificações", "Ativar notificações neste aparelho" |
| dados guardados: `link` (`/avisos/…`, `/informativos/…`) e `chave` | atualizados pelo mesmo mapa |

## Alerta de tela: aviso → alerta (feito antes)

`AvisoSair`→`AlertaSair`, `AvisoLimiteFixados`→`AlertaLimiteFixados`, `AvisoLimiteRegra`→`AlertaLimiteRegra`, `AvisoMeusDados`→`AlertaMeusDados`, `AvisoTrilhas`→`AlertaTrilhas`, `AvisoAfrouxar`→`AlertaAfrouxar`, `AvisoDoGuia`→`AlertaDoGuia`, `AvisoDeInstalacao`→`AlertaDeInstalacao`, `AVISO_CUIDADO`→`ALERTA_CUIDADO`, `AVISO_DE_IA_EXTERNA`→`ALERTA_DE_IA_EXTERNA`, `AVISO_DA_ACAO`→`ALERTA_DA_ACAO`, `AVISOS_ESTUDO`→`ALERTAS_ESTUDO`, `?aviso=`→`?alerta=`, `lib/escalas/avisos.ts`→`alertas.ts`, `lib/louvor/avisos-edicao.ts`→`alertas-edicao.ts`, `validacao.avisos`→`validacao.alertas` e afins (lista final fechada na T-fase 2).
