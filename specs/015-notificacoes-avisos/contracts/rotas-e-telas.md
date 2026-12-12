# Contrato de telas, rotas e textos fixos

Padrões de tela: `docs/navegacao-e-padroes.md` e `src/components/padroes/` (012). Todas as telas abaixo ficam em `(app)` (conta aprovada), exceto onde dito.

## Rotas

| Rota | Tipo | O que é |
|---|---|---|
| `/avisos` | tela | lista "Avisos" (agrupada por dia, filtros, "Marcar todos como lidos", "Carregar mais") |
| `/avisos/[id]` | tela sem conteúdo | abre o aviso: marca como lido e redireciona ao destino; sem acesso, mostra "não disponível" |
| `/conta/avisos` | tela | "Preferências de avisos": categorias (três opções cada), lembrete de escala, ativação e lista de aparelhos |
| `POST /api/avisos/enviar` | rota do servidor | usada só pelo agendador do banco; ver [envio-aparelho.md](envio-aparelho.md) |
| `GET /sw.js` | arquivo | service worker com `push` e `notificationclick` (já existe; ganha os eventos) |

Outros pontos de contato: sino no cabeçalho (`CabecalhoApp`), convite na tela inicial (`/inicio`), cartão "Preferências de avisos" em `/conta`, seções novas em `/meus-dados`, itens novos em `/privacidade`.
`/avisos` e `/conta/avisos` entram em `src/lib/navegacao/definicao.ts` (fonte única), como qualquer destino novo (checklist de `docs/navegacao-e-padroes.md`).

## Sino (RF-002, RF-008, RF-051)

- Elo `<a>` com `aria-label="Avisos, N não lidos"` (ou `"Avisos, nenhum não lido"`); mostra o número, **"9+"** acima de nove, e nada quando zero.
- Mínimo 44 px de toque; foco visível; presente em celular e computador (no cabeçalho, ao lado do menu da pessoa).
- Atualiza a cada navegação e ao voltar ao app (no máximo uma vez a cada 30 s); sem consulta contínua.

## Tela "Avisos"

- Título "Avisos". Filtros "Não lidos" / "Todos" (botões de alternância com `aria-pressed`; "Todos" é o padrão, "Não lidos" quando a pessoa chega pelo sino com não lidos — a definir na implementação **sem** mudar o contrato).
- Cada aviso: ícone da categoria + **nome da categoria em texto**, mensagem, horário (HH:MM de São Paulo) e situação em **texto e forma**: "Novo" (selo e marcador), "Lido" ou "Resolvido" (selo com ✓). Cabeçalhos de dia: "Hoje", "Ontem" e a data por extenso.
- Ação "Marcar todos como lidos" (desabilitada sem não lidos). Vazio: "Nenhum aviso por enquanto." e, no filtro de não lidos, "Você não tem avisos novos."
- Computador: lista em coluna de leitura com largura confortável e filtros e ação em barra lateral ou acima, conforme o padrão `central`; sem coluna de celular esticada.

## Tela "Preferências de avisos"

- Uma linha por categoria que cabe à pessoa (Gestão só para quem decide): nome, frase curta do que traz e **uma escolha entre três opções** (`radiogroup`): "Não me notificar", "Só dentro do app" (aparece no sino) e "Dentro do app e notificação no celular". Por baixo continuam os dois canais do banco; "só aparelho" não existe. Mudança marcada na hora (otimista) e desfeita se o servidor recusar. Antes da decisão 0035 eram duas chaves, "No app" e "No aparelho".
- "Dentro do app e notificação no celular" fica **desabilitada com explicação** quando não há aparelho ativado ("Para receber notificação no celular, ative primeiro este aparelho, no topo da página").
- Bloco "Lembrete de escala": "Na véspera", "Três dias antes (se eu ainda não respondi)" ou "Os dois".
- Bloco "Avisos no aparelho": explicação, depois a ação **"Ativar avisos neste aparelho"**, e a lista dos aparelhos (nome, "ativado em DD/MM/AAAA", situação, "Remover") e **"Enviar aviso de teste"** para o aparelho atual.

### Situações do bloco "Avisos no aparelho" (texto simples; nenhuma ação que não funcione)

| Situação | O que a tela mostra |
|---|---|
| Aparelho ou navegador sem suporte | "Este aparelho ou navegador não consegue receber avisos fora do app. Você continua vendo os avisos aqui no app." (sem botão) |
| iPhone/iPad no navegador | passo a passo: 1) toque em Compartilhar; 2) "Adicionar à Tela de Início"; 3) abra o app pelo ícone novo e volte a esta tela (sem botão de ativar) |
| Pronto para ativar | explicação do que será enviado e de que pode desligar quando quiser; botão "Ativar avisos neste aparelho" (só então o sistema pede autorização) |
| Autorização negada | como liberar nas configurações do aparelho (texto separado para iPhone, Android e computador) |
| Ativo neste aparelho | "Avisos ativados neste aparelho", "Enviar aviso de teste", "Remover" |
| Aparelho desativado | "Você desativou os avisos nas configurações deste aparelho" + como reativar |
| Já são 5 aparelhos | "Você já tem 5 aparelhos. Remova um para ativar este." |
| Teste enviado / frequente demais | "Enviamos um aviso de teste. Pode demorar alguns segundos." / "Espere um minuto para enviar outro teste." |

## Convite na tela inicial

Cartão curto "Receba seus avisos na tela do aparelho", com **"Ver como ativar"** (leva a `/conta/avisos`), **"Agora não"** (dispensa; volta em 30 dias ou mais) e **"Não quero"** (encerra). Só aparece a quem não tem aparelho, não recusou e não dispensou há menos de 30 dias. Nunca abre o pedido do sistema.

## Aviso padrão "não disponível"

Reaproveita a tela de "não disponível" que as áreas já mostram para conteúdo retirado; `/avisos/[id]` redireciona ao destino e é o destino que mostra a mensagem, **ou** (aviso inexistente/invisível) a própria `/avisos/[id]` mostra a mesma tela.

## Saída da conta

O botão "Sair" envia, junto, o endereço de envio do aparelho atual (se houver); a ação do servidor chama `remover_aparelho_pelo_endpoint` e só depois encerra a sessão; o navegador cancela a assinatura localmente.
