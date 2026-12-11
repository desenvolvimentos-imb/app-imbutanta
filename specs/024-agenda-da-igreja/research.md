# Pesquisa e decisões: Agenda da Igreja

Nenhum ponto ficou em aberto (`NEEDS CLARIFICATION`). Cada decisão segue o padrão já usado no projeto, para o mantenedor reconhecer o desenho.

## D1. Quatro tabelas, com a ocorrência como unidade

**Decisão**: `eventos` (o compromisso), `ocorrencias_evento` (cada data, **materializada**), `reacoes_evento` e `presencas_evento` (ambas ligadas à **ocorrência**).
**Por quê**: reação e presença valem por ocorrência (RF-017, RF-020); com a ocorrência como linha própria, a chave é simples (`ocorrencia_id`, `perfil_id`), a cascata de exclusão é natural e "só esta ocorrência" é um `update` de uma linha.
**Alternativas**: gerar as datas na leitura (sem tabela de ocorrências) → reação precisaria da chave `(evento, data)` solta e uma exceção viraria uma tabela de exceções, com mais regras; rejeitada. Biblioteca de recorrência (RRULE) → dependência nova e regras que não pedimos.

## D2. Repetição: só três regras, no máximo 60 ocorrências e um ano

**Decisão**: `repeticao_evento` = `nao_repete`, `semanal`, `quinzenal`, `mensal`; data final obrigatória nas três últimas e no máximo 1 ano depois da primeira data; limite de **60** ocorrências por evento (mostrado na tela, com contagem "serão criadas N").
**Mensal**: a âncora é o dia da primeira data; em meses sem esse dia, cai no **último dia do mês** (calculado sempre a partir da âncora, nunca "mês a mês", para não "derivar" de 31 para 28 e ficar no 28).
**Por quê**: cobre cultos e reuniões fixos (spec); 60 nunca é atingido por regra válida (semanal por um ano dá 53), é só um teto de segurança.
**Espelho**: `datas_da_serie(p_inicio, p_regra, p_ate)` no banco decide; `repeticao.ts` repete o cálculo para a **prévia**; um teste de integração compara os dois.

## D3. Edição de eventos que se repetem: `esta` e `todas`

**Decisão**:
- **`esta`**: altera só aquela ocorrência: horário, "dia inteiro", local e **data** (a ocorrência é movida, mesmo id), ou cancela. Marca `excecao = true`.
- **`todas`**: altera o evento (título, tipo, descrição, link, ministério, marcas) e, **das ocorrências de hoje em diante que não são exceção**, horário, "dia inteiro" e local. Ocorrências **passadas** e **exceções** não mudam. Frequência e dia da série **não** mudam (para mudar o dia da semana: cancelar e criar outro). A data final pode ser **estendida** (cria ocorrências novas) ou **encurtada** (apaga as futuras que passam da nova data, com confirmação na tela dizendo quantas reações e presenças saem).
- Evento que não repete tem uma só ocorrência e **não pergunta** o escopo.
**Por quê**: o spec exige que "Todas" não apague reação e presença passadas (RF-034) e que "Só esta" não mexa nos outros dias (RF-033); ocorrências atualizadas **no lugar** (mesmo `id`) mantêm tudo.
**Alternativa rejeitada**: regerar a série inteira em toda edição → apagaria reações.

## D4. Leitura: visão sem nomes + funções para o que tem nome

**Decisão**: `agenda_leitura` (`security_invoker`) devolve, por ocorrência, só dados do evento (sem `criado_por`, sem nomes de pessoas); lista, mês e cartão do início leem **dela**, por faixa de datas. O detalhe usa a mesma visão mais duas funções: `reacoes_da_ocorrencia` (totais **e** nomes, para quem vê o evento) e `presencas_da_ocorrencia` (totais para todos; nomes só se `pode_gerir_evento`).
**Por quê**: mesmo desenho dos informativos (007) e trilhas (019): a regra de acesso mora numa função (`pode_ver_evento`), a visão a herda; não existe segundo caminho com regra própria.
**Resposta única**: página de evento proibido e de evento inexistente usam o mesmo `notFound()`; a API devolve a mesma linha vazia (RF-039).

## D5. Escrita só por funções, com versão

**Decisão**: `criar_evento`, `editar_evento`, `cancelar_ocorrencias`, `excluir_evento`, `reagir`, `confirmar_presenca`. Nenhuma tabela tem permissão de escrita para `authenticated`. Editar recebe `p_versao`; versão diferente → erro `conflito_versao`, e a tela mantém o texto e avisa (RF-028), como nas trilhas (019).
**Por quê**: leva a regra de "líder só o próprio ministério" para o banco (RF-025, RF-040) e torna a gravação (evento + ocorrências) **atômica**.
**Erros**: `sem_permissao` (igual para "não existe" a quem não gerencia), `conflito_versao`, `dados_invalidos`, `limite_ocorrencias`, `evento_cancelado`, `reacoes_desligadas`, `presenca_nao_pedida`, `ocorrencia_passada`.

## D6. Reações e presença: uma por pessoa e ocorrência, trocar e retirar

**Decisão**: chave primária `(ocorrencia_id, perfil_id)` em cada tabela; `reagir(p_ocorrencia, p_emoji)` com `p_emoji` nulo retira; a tela chama de novo com o mesmo emoji para retirar (a função recebe o desejado, não o "toque"), então dois toques rápidos não criam duas linhas. A função devolve os totais novos. Reação exige: pode ver, reações ligadas, ocorrência **não cancelada** (RF-019). Presença exige: pode ver, pedido ligado, ocorrência não cancelada e **ainda não passada** (data ≥ hoje); retirar vale sempre.
**Por quê**: sem a regra da "ocorrência passada", alguém "confirmaria" depois do culto e distorceria os totais.
**Conjunto de emojis**: `curtir 👍`, `amei ❤️`, `orar 🙏`, `celebrar 🎉`, `sorriso 😊` (enum `emoji_reacao` guarda o **nome**; o desenho do emoji é da tela).

## D7. Cancelar e desfazer

**Decisão**: o cancelamento é da **ocorrência** (`cancelada`, `cancelada_em`); "cancelar todas" cancela as de hoje em diante. Cancelado continua visível com a marca até a data passar (RF-009) e não aceita reação nem presença; as já dadas ficam. `cancelar_ocorrencias(..., p_cancelar boolean)` também **desfaz** o cancelamento (pequena proteção contra clique errado, sem tela extra: a mesma pergunta de escopo).
**Excluir** apaga o evento e, por cascata, ocorrências, reações e presenças (RF-027), com confirmação.

## D8. Navegação: destino "Igreja", abas e ações por aba

**Decisão**: `AreaId` `informativos` passa a `igreja`; `DESTINOS` ganha `{ id: "igreja", rotulo: "Igreja", href: "/agenda" }`; `ABAS.igreja` = Agenda (`/agenda`) e Informativos (`/informativos`) (2 abas, dentro do limite de 3); todas as rotas de `/informativos…` mudam só de `area`, nunca de endereço. `ACOES_DA_AREA` passa a aceitar `abas?: string[]` (prefixos de rota onde a ação aparece), para "Novo evento"/"Gerenciar agenda" só aparecerem na aba Agenda e "Novo informativo"/"Gerenciar" só na de Informativos.
**Rotas novas** (todas com linha em `ROTAS`): `/agenda`, `/agenda/[ocorrenciaId]`, `/agenda/gerenciar`, `/agenda/gerenciar/novo`, `/agenda/gerenciar/[eventoId]`; `…/[ocorrenciaId]/evento.ics` é rota de arquivo (fora do mapa de páginas).
**Esqueleto** (023, sem `loading.tsx`): `/agenda` = lista de cartões; `/agenda/[ocorrenciaId]` = leitura; `/agenda/gerenciar` = tabela; `novo` e `[eventoId]` = formulário.
**Permissão de rota**: `/agenda/gerenciar` entra em `ADMINISTRADOR_OU_LIDER` em `permissoes.ts` (só esconde; o banco decide).

## D9. Avisos e lembretes

**Decisão**:
- Enums: categoria nova `agenda`; tipos `evento_novo`, `evento_alterado`, `evento_cancelado`, `lembrete_evento_vespera`. **Migração própria e anterior** (`…0001`), porque um valor novo de enum só pode ser usado depois de confirmado.
- Padrão: `agenda` com "No app" ligado e "No aparelho" desligado (RF-036); espelho em `tipos.ts`, conferido por `avisos-padroes.test.ts`.
- `avisos.evento_id` (cascata, entra no `num_nonnulls <= 1`): excluir o evento remove os avisos.
- **Avisar a igreja**: `criar_evento`, `editar_evento` e `cancelar_ocorrencias` recebem `p_avisar`; só então chamam `criar_aviso` para cada conta aprovada que `pode_ver_evento` (só liderança → administradores e líderes), nunca para quem agiu (regra do `criar_aviso`). **Alterar** só avisa se mudou data, horário ou local (RF-035). Chave com a versão (`evento-alterado:<evento>:<versão>`) → cada alteração avisa uma vez.
- **Lembrete de véspera**: função própria `gerar_lembretes_agenda(p_agora)` + `cron.schedule('gerar-lembretes-agenda', '*/30 * * * *', …)`, no mesmo padrão e janela (8h–9h59 de São Paulo) de `gerar_lembretes`; para quem respondeu **"Vou"** numa ocorrência de amanhã, não cancelada. `criar_aviso` já respeita "No app" da categoria; não há opção nova de tela além da categoria.
**Por quê função separada**: não reescrever `gerar_lembretes` (migração de outra feature) e testar o lembrete da agenda isoladamente.
**Texto do aparelho**: genérico, só pelo tipo (regra da 015): nunca título nem nome.

## D10. Fuso e datas

**Decisão**: data (`date`) e hora (`time`) **locais de Brasília**, sem fuso na coluna; "hoje" = `hoje_sp()`. Evento "dia inteiro" não tem hora.
**Meia-noite**: `hora_fim` **menor** que `hora_inicio` vale como **dia seguinte** (22h–1h); `hora_fim = hora_inicio` é recusado. O evento aparece no dia do início e o `.ics` usa `DTEND` no dia seguinte. "Fim depois do início" é conferido com essa regra, na tela e no banco.
**.ics**: `DTSTART;TZID=America/Sao_Paulo` com `VTIMEZONE` fixo em −03:00 (o Brasil não tem horário de verão desde 2019), `UID` estável por ocorrência, `DTSTAMP` do momento, texto escapado (vírgula, ponto e vírgula, quebra de linha) e linhas dobradas em 75 bytes. Dia inteiro usa `VALUE=DATE`.

## D11. Privacidade

**Decisão**: `reacoes_evento` e `presencas_evento` entram em `registro.ts` com `secao: "agenda"` (nova seção de "Meus dados"), colunas `ocorrencia_id`/`perfil_id` técnicas, `emoji`/`resposta` e `criado_em` entram; `eventos.criado_por` e `avisos.evento_id` classificados como os análogos dos informativos e dos avisos. `meus_dados()` é redefinida (`…0007`) copiando a versão mais recente e acrescentando a seção, com **título do evento e data da ocorrência**; `documento.ts`, `secoes.ts` e a cópia baixável acompanham. Saem com o evento (cascata) e com a conta (`perfil_id on delete cascade`). A página de privacidade ganha a frase da agenda no mesmo PR. A tela de criação mostra o aviso sobre dados de terceiros e de crianças (RF-031).
**Sem comentários, sem mensagem livre**: nenhuma coluna de texto livre por pessoa; a descrição é do evento, escrita só por quem gerencia.

## D12. Descrição: texto simples com links `https`

**Decisão**: a descrição é guardada como texto; `texto.ts` a divide em pedaços (texto e link) com uma expressão para `https://…`; React escapa tudo; links abrem com `rel="noopener noreferrer nofollow"` e `target="_blank"`. O campo "link" do evento aceita só `https://` (também conferido no banco). Nunca `dangerouslySetInnerHTML`.
**Alternativa rejeitada**: Markdown → abre superfície de ataque (HTML, imagens) sem ser pedido.

## D13. Tela: Lista, Mês, filtro e lembrança da escolha

**Decisão**: a página servidora lê `?mes=AAAA-MM`, `?filtro=` (`todos`, `meus`, `igreja` ou `m:<id>`), `?dias=` (janela da lista: 30, 60, …) e `?anteriores=1`. Entrega **lista e mês juntos** a um cliente (`AlternadorDeVisao`): o primeiro desenho usa só CSS (`data-visao="auto"`: Lista abaixo de 1024 px, Mês a partir dele), e, ao montar, o cliente aplica a escolha lembrada em `localStorage` (`agenda:visao`), sem trocar componentes por `matchMedia` (regra da 012). "Meus ministérios" filtra pelos ministérios em que a pessoa participa (consulta que já existe). "Carregar mais" e "Anteriores" são links (`scroll={false}`) que mudam o parâmetro e renderizam no servidor.
**Mês**: grade de 6 semanas; no celular, tocar no dia abre a lista dele abaixo (estado só do cliente); no computador mostra os 2–3 primeiros títulos e "+N". Teclado: papéis `grid`/`gridcell`, uma só célula na ordem de tabulação, setas movem o dia, `Home`/`End` o início/fim da semana, `PageUp`/`PageDown` o mês, Enter abre. Toda a lógica (matriz de dias, vizinhos, "+N") é função pura em `grade.ts`.

## D14. Cartão "Próximos eventos" e "Gerenciar"

**Decisão**: o cartão lê a mesma visão com `data` entre hoje e hoje+14, `limit 3`, **ordenado por data e hora**, ocorrências canceladas incluídas com a marca (como na agenda). "Gerenciar" lista `eventos` do escopo (RLS + `pode_gerir_evento`) com busca por título (`ilike` escapado) e filtro por ministério, paginada com "Mostrar mais" no padrão da 022.

## D15. Desativar ministério

**Decisão**: **não** mexer em `desativar_ministerio`. Os eventos continuam existindo e visíveis; como `eh_lider_de` só vale para ministério ativo, a gestão passa a ser só da administração (caso de borda do spec). O filtro por ministério continua listando o ministério desativado enquanto houver evento.
