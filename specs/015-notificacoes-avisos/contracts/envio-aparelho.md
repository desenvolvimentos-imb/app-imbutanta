# Contrato do envio ao aparelho

## Rota `POST /api/avisos/enviar`

- **Quem chama**: só o agendador do banco (`pg_net`, tempo limite de 30 s), com `Authorization: Bearer <SEGREDO_ENVIO_AVISOS>`. O `src/proxy.ts` **deixa a rota passar sem exigir login** e sem renovar sessão (D20); quem protege é o segredo. Sem o cabeçalho ou com valor errado: **401** (nunca 307 para `/entrar`), sem corpo e sem tocar no banco. Qualquer método que não seja `POST`: 405.
- **Efeito**: pede ao banco `reservar_entregas_aviso(50)`, monta a notificação de cada aviso e envia a cada aparelho; para respostas 404 ou 410, chama `remover_aparelhos_inalcancaveis`. Repete a reserva enquanto vier resultado (até 5 rodadas ou 20 s) e responde 200 com `{ enviados, removidos }` (só números).
- **Usa**: cliente com `SUPABASE_SERVICE_ROLE_KEY` (única rota do app que o usa), biblioteca `web-push` com as chaves VAPID.
- **Falhas**: erro de um aparelho nunca interrompe os outros nem o aviso no app; o servidor registra só tipo de erro e código de resposta, **sem endpoint, chave, texto ou nome de pessoa**.

## Notificação (o que atravessa o serviço de entrega e aparece na tela de bloqueio)

```json
{ "titulo": "IM Butantã", "corpo": "<texto genérico do tipo>", "url": "/avisos/<id do aviso>", "etiqueta": "<id do aviso>" }
```

- O corpo vem de `texto-aparelho.ts`, que **só recebe o tipo**. Tabela fixa:

| Tipo | Corpo |
|---|---|
| `escala_incluida` | Você foi escalado(a) para uma nova escala |
| `escala_alterada` | Uma escala sua mudou |
| `escala_cancelada` | Uma escala sua foi cancelada |
| `escala_retirada` | Você saiu de uma escala |
| `troca_pedida` | Você recebeu um pedido de troca |
| `troca_resultado` | Seu pedido de troca teve uma resposta |
| `troca_para_aprovar` | Há um pedido de troca para aprovar |
| `lembrete_escala_vespera` | Lembrete: você tem escala amanhã |
| `lembrete_escala_resposta` | Falta você responder a uma escala |
| `consulta_aberta` | Nova consulta de disponibilidade |
| `lembrete_consulta_prazo` | Falta pouco para responder a uma consulta |
| `informativo_novo` | Novo informativo |
| `estudo_novo` | Novo estudo |
| `pedido_entrada` | Há um pedido de entrada em um ministério |
| `conta_nova` | Há uma nova conta para aprovar |
| (teste) | Aviso de teste: está tudo certo |

- Nenhum corpo contém título de conteúdo, nome de pessoa ou nome de ministério (RF-036). Teste: varredura contra dados de exemplo com nomes e títulos conhecidos.
- `etiqueta` agrupa repetições do mesmo aviso (o sistema substitui em vez de empilhar).
- Prazo de vida da notificação no serviço de entrega: 12 horas (`TTL`); depois disso o aparelho que estava desligado não a recebe, mas o aviso continua no app.

## Service worker (`public/sw.js`)

- Mantém `install`, `activate` e **sem interceptar `fetch`** (continua sem cache de páginas).
- `push`: lê o JSON e mostra a notificação (`showNotification`) com `corpo`, ícone do app e `data.url`.
- `notificationclick`: fecha a notificação; se há janela do app aberta, a foca e navega para `data.url`; senão abre `data.url`. A rota `/avisos/<id>` cuida do login com retorno (`caminhoVoltarSeguro`) e do "não disponível".
- O `sw.js` fica fora do `proxy.ts` (já está no `matcher`). O registro continua **só em produção** (`RegistrarServiceWorker`); para testar a ativação no computador, usar `npm run build && npm start`.

## Ativação no navegador (componente de cliente)

1. Detecta suporte: `serviceWorker`, `PushManager`, `Notification`; em iPhone/iPad fora do app instalado (`navigator.standalone` falso), mostra o passo a passo.
2. Só ao toque em "Ativar avisos neste aparelho": `Notification.requestPermission()`; se `granted`, `pushManager.subscribe` com a chave pública; chama `ativar_aparelho_aviso(endpoint, p256dh, auth, nome)`.
3. `nome` é montado no navegador ("iPhone, Safari", "Chrome no Windows") e limitado a 60 caracteres.
4. Ao abrir o app logado: `sincronizar_aparelho_aviso(endpoint, Notification.permission)` (uma vez por carga).

## Agendador (banco)

| Trabalho | Frequência | O que faz |
|---|---|---|
| `enviar-avisos` | a cada 2 min | `disparar_envio_avisos()`: chama a rota só se há entrega vencida |
| `gerar-lembretes` | a cada 30 min | `gerar_lembretes()`; só age entre 8h e 9h59 (São Paulo) |
| `limpar-avisos` | diário, 3h (São Paulo) | `limpar_avisos_antigos()` |

Configuração **manual, uma vez por ambiente** (documentada no README e no ADR 0024; nunca em migração): no Vault do Supabase, `url_envio_avisos` (endereço do app + `/api/avisos/enviar`) e `segredo_envio_avisos` (o mesmo valor de `SEGREDO_ENVIO_AVISOS` da Vercel). As migrações criam as extensões, as funções e os trabalhos; sem o Vault, o disparo não faz nada.

## Variáveis de ambiente (todas fora do Git; `.env.example` só com os nomes)

| Variável | Onde | Para que serve |
|---|---|---|
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` | Vercel e local | chave pública para assinar o envio no navegador |
| `VAPID_PRIVATE_KEY` | Vercel e local (servidor) | chave privada do envio |
| `VAPID_ASSUNTO` | Vercel e local | contato do remetente (`mailto:`), a partir de `EMAIL_CONTATO` |
| `SEGREDO_ENVIO_AVISOS` | Vercel e local | autoriza a rota de envio |
| `SUPABASE_SERVICE_ROLE_KEY` | Vercel (servidor) | só a rota de envio |

Chaves VAPID geram-se uma vez por ambiente (`npx web-push generate-vapid-keys`); **trocar a chave invalida todos os aparelhos** (as pessoas precisariam ativar de novo): registrado no ADR.
