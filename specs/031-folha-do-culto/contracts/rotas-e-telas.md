# Rotas e telas: Folha do culto

Quem vê o quê é do banco ([matriz-permissoes.md](matriz-permissoes.md)). Aqui: endereços, estados, comportamento em celular e computador, papel e telão. Todas as telas: português do Brasil,
só tokens de cor, **sem `loading.tsx`** (ADR 0032), `params`/`searchParams` assíncronos (Next 16), leitura dinâmica (sem cache de página: SC-006).

## 1. Rotas

| Rota | Grupo | O que é | Acesso |
|---|---|---|---|
| `/agenda/[ocorrenciaId]/folha` | `(app)` | A folha na tela (leitura; administrador também edita a ordem) | Conta aprovada chega à rota; `ler_folha_culto` decide. Sem acesso, inexistente ou id inválido: **mesma** página de indisponível, status 404 |
| `/agenda/[ocorrenciaId]/folha/imprimir` | `(impressao)` | Versão para papel/PDF, com `BotaoImprimir` | Mesma regra, mesma consulta, mesma página, mesmo status |
| `/agenda/[ocorrenciaId]/folha/apresentar` | `(apresentacao)` (novo) | Modo de apresentação (telão/TV) | Mesma regra, mesma consulta, mesma página, mesmo status |

`src/lib/auth/permissoes.ts` **não** ganha regra nova. `proxy.ts` já manda quem não está logado para `/entrar` (o retorno da identidade volta à folha). Mapa de rotas de `definicao.ts`:
"Folha do culto", área `igreja`, pai o detalhe da ocorrência. Sem item de menu e sem aba.

**Como a mesma resposta chega às três rotas.** Um `not-found.tsx` de `(app)` **não** é herdado pelas rotas irmãs de `(impressao)` e `(apresentacao)`. Por isso: (1) o conteúdo vive num componente compartilhado `FolhaIndisponivel` (`src/components/folha-culto/FolhaIndisponivel.tsx`, sem depender do casco do app); (2) cada um dos três segmentos tem o próprio `not-found.tsx`, que só renderiza `FolhaIndisponivel`; (3) as três páginas usam a **mesma** função de consulta de servidor (`lerFolha`, em `consultas.ts`), que valida o formato do id (UUID) antes de ir ao banco e devolve `null` para id malformado, inexistente e sem acesso, e chamam `notFound()` com `null`; (4) o status esperado é 404 nos três e é verificado no e2e (T021, T058).

`FolhaIndisponivel` (único para os três casos): título "Folha do culto indisponível" e texto "Esta folha aparece só para quem está escalado neste culto e para a administração. Se você
acha que deveria vê-la, fale com o líder do seu ministério." Botão "Voltar para Minhas escalas". **Não** diz se o culto existe.

## 2. Pontos de entrada (FR-002, SC-001)

| Onde | O que aparece | Quando |
|---|---|---|
| Minhas escalas (`CartaoMinhaEscala`) | Botão secundário "Ver folha do culto" | A escala publicada tem culto válido (`cultos_das_minhas_escalas`). Culto cancelado ou com data/horário diferente da escala mostra a `Etiqueta` correspondente. **Entrada garantida**, também em culto restrito à liderança (Q2) |
| Detalhe da escala (`…/escalas/[escalaId]`) | "Ver folha do culto" + aviso de divergência/cancelamento (para o líder e para quem lê) | `culto_da_escala` não nulo; botão só se `pode_ver_folha`. **Entrada garantida** em culto restrito à liderança (Q2) |
| Lista de escalas do ministério (`…/ministerios/[id]`) | Etiqueta "Data/horário diferente do culto" / "Culto cancelado" no item da escala (só gestor) | `divergencias_do_ministerio` |
| Detalhe da Agenda (`/agenda/[ocorrenciaId]`) | Botão "Folha do culto" no painel lateral, abaixo do `.ics` | `pode_ver_folha` verdadeiro **e** o evento visível na Agenda (todo culto para o administrador; só o seu para quem está escalado). A página do detalhe responde 404 a quem não vê o evento (culto "só liderança" para a pessoa escalada): **nessa situação o botão da Agenda não existe e a entrada é a escala ou "Minhas escalas"**. A regra de visibilidade do evento **não muda** |
| Formulário de escala (criar e editar) | Campo **"Culto"** (select: "Sem culto" + próximos cultos) | Gestor; ao escolher, sugere data e horário |

Contagem de toques (SC-001), a partir do **Início**, para o **próximo culto**: Início → Escalas → "Ver folha do culto" (3); ou Início → cartão da Agenda → evento → "Folha do culto" (3, só se a pessoa vê o evento). O detalhe da escala é um atalho de quem já está na escala, fora da contagem.

## 3. A folha (`/folha`)

Cabeçalho (`CabecalhoDoCulto`): nome do culto, data e horário (ou "Dia inteiro"), local; `Etiqueta` **"Cancelado"** (tom erro, ícone, texto) e **"Data/horário diferente do culto"**
(enquanto alguma escala diverge do culto, por remarcação ou por ter sido ligada a culto de outra data: texto "A escala X está em 27/12 às 19h; o culto está em 28/12 às 19h"; some quando coincidem). Ações: **Imprimir / salvar em PDF** (link para `/imprimir`), **Apresentar** (link para `/apresentar`, só
se houver ordem visível), e, para o administrador, "Editar ordem".

| Largura | Layout |
|---|---|
| Celular (≥ 360 px) | Coluna única, rolável: cabeçalho → ordem → escalas |
| Computador | Duas colunas lado a lado: ordem (≈ 60%) e escalas (≈ 40%), dentro do padrão de leitura do app (`LeituraComLateral` ou grade de `padroes/`; **nenhuma largura de contêiner fora de `padroes/`/`casco/`**) |

**Ordem** (`OrdemDoCulto`): lista numerada; cada momento com título (referências bíblicas como link, pelo `TextoComReferencias`; texto comum se o catálogo estiver vazio ou a referência não
existir), duração ("5 min"), responsável (nome) e observação. Momentos em que a pessoa é responsável ganham a etiqueta "Sua parte" (texto, não só cor). Totais: "Duração prevista: 62 min" quando todas
as durações existem (somente leitura; não é regra).

**Escalas** (`EscalasDoCulto`): um cartão por escala publicada: ministério, evento, horário, selo de divergência; lista função → pessoa (ou "Vaga em aberto"). A vaga da própria pessoa em destaque
("Você") com texto. Nenhuma resposta, motivo ou contato.

### Estados (todos com texto e ícone, nunca só cor)

| Estado | O que a pessoa escalada vê | O que o administrador vê |
|---|---|---|
| Sem escalas publicadas ligadas | Aviso "Nenhuma escala publicada está ligada a este culto" no lugar das escalas | O mesmo aviso + dica de como ligar |
| Ordem inexistente ou em edição | Aviso "A ordem do culto ainda não foi publicada" | O editor (vazio ou com o trabalho) e a etiqueta "Em edição — as pessoas escaladas não veem" |
| Ordem publicada | A ordem | A ordem, etiqueta "Publicada", ação "Despublicar" |
| Culto cancelado | Etiqueta "Cancelado" no cabeçalho; tudo o mais permanece | idem |
| Escala com data/horário diferente do culto (remarcação ou ligação a outra data) | Selo "Data/horário diferente do culto" na escala; some quando coincidem | idem |
| Culto passado | A folha igual | A folha, editável (Q4-A) |

Sem acesso, não existe, id malformado: `not-found.tsx`.

## 4. Editor da ordem (administrador, componente de cliente)

- Lista de momentos com **adicionar**, **remover** (com confirmação curta), **mover para cima/baixo** (botões com rótulo acessível; funciona no teclado e no celular; arrastar é opcional e fora do plano) e
  campos: título (obrigatório, contador de caracteres), duração (minutos, opcional), responsável (escolher entre as **pessoas escaladas** naquele culto, ou digitar um nome), observação.
- Botões: **Salvar** (um envio de `salvar_ordem_culto` com a lista inteira e a `versao` lida), **Publicar** / **Despublicar**, **Copiar de outro culto** (abre a lista de `listar_ordens_para_copiar`, com
  confirmação se já houver momentos; ao copiar, a tela recarrega com a ordem nova em edição).
- Aviso fixo quando publicada: "Esta ordem está publicada: salvar já vale para todos" (R8). `conflito_versao`: mensagem "A ordem foi alterada por outra pessoa. Recarregue para ver a versão atual" e os dados
  digitados **não** se perdem (ficam na tela até recarregar por escolha).
- Pessoa escalada **nunca** recebe o componente do editor nem os dados de `edicao` (o servidor só os monta para o administrador).
- Mensagens de erro em português (`erros.ts`), nunca o código cru.

## 5. Impressão e PDF (`/imprimir`)

- Grupo `(impressao)`: fundo branco, texto preto, fonte do sistema; o tema escuro **não** se aplica (só vale em `@media screen`).
- `@page { size: A4; margin: 12mm }`; corpo 10–11 pt; duas colunas (ordem | escalas) para caber o culto típico (**≤ 10 momentos e 4 escalas em uma página**, SC-004);
  `break-inside: avoid` em momento e em cartão de escala; ordem longa passa para a segunda página **entre** momentos, nunca no meio de um.
- Mesmo modelo de visão da tela (`montarFolha`): mesmas informações (FR-018). Referências bíblicas aparecem como **texto** (link não serve no papel); botões e abas **não** aparecem
  (`print:hidden`). Rodapé: "Folha do culto · impressa em dd/mm/aaaa". Para "Salvar em PDF" o texto de ajuda do botão diz: "No diálogo de impressão, escolha *Salvar como PDF* e desmarque cabeçalhos e rodapés."
- Sem editor, sem dados de `edicao`; o administrador imprime a ordem **que está visível a ele** (em edição também, com a etiqueta "Em edição" impressa para não ser confundida com a publicada).

## 6. Modo de apresentação (`/apresentar`)

- Grupo `(apresentacao)`: layout próprio, sem casco (sem menu, abas, barra inferior). Tokens do app, contraste AA, `prefers-reduced-motion` respeitado (sem transição).
- Tela 0: nome do culto, data e horário. Telas 1..n: **um momento por tela** (título muito grande, responsável, duração, observação em tamanho menor e **rolável** se longa; nunca sai da tela). Última: "Fim da ordem do culto".
- Texto com `clamp()` em `vw`: título ≥ 4–5 vw, legível a alguns metros em TV de 1080p (SC-005; verificação manual no quickstart).
- Controles: **→ / Espaço / PageDown** avançam; **← / PageUp** voltam; toque nos botões grandes "Anterior" e "Próximo" (≥ 44 px, também no celular); **Esc** e "Sair" voltam à folha; "Tela cheia" (Fullscreen API,
  só se existir). Indicador textual "3 de 9" com `aria-live="polite"`. A posição vai para `?m=N` (histórico substituído, sem empilhar), assim atualizar a página não perde o lugar.
- Botão "Atualizar" recarrega os dados do servidor e mantém a posição (R6). Sem avanço automático, sem Wake Lock (fora do escopo).
- Referências bíblicas como **texto** (sem link). Ordem não publicada: a pessoa escalada vê a mensagem de que a ordem ainda não foi publicada em vez de telas; o administrador apresenta a ordem em
  edição com a etiqueta "Em edição" na tela 0.

## 7. Formulário de escala (`FormularioEscala`)

- Campo "Culto da Agenda (opcional)": `select` com "Sem culto" e os cultos de `listar_cultos_para_escala`, rótulo "Culto de domingo 27/12, 19h". Ao escolher, **sugere** data e horário (o líder pode mudar; Q6-A).
  Texto de apoio: "A escala aparece na folha deste culto quando for publicada."
- **Estados do campo** (a ação do servidor distingue quatro, nunca confunde "não mexi" com "desligar"):
  1. **Omitido/inalterado** (o campo não foi tocado, ou o valor enviado é igual ao vínculo gravado): a ação **não chama** `ligar_escala_culto`; o vínculo gravado, inclusive dormente, cancelado ou passado, fica como está.
  2. **Trocado** (outro culto escolhido): chama `ligar_escala_culto(escala, novo)`.
  3. **Desligado de propósito** (a pessoa escolheu "Sem culto" depois de a escala ter vínculo): chama `ligar_escala_culto(escala, null)`.
  4. **Criação**: sem culto = não chama; com culto = chama depois de `criar_escala`.
- **O editor carrega o vínculo real**: as páginas `…/escalas/nova` e `…/escalas/[escalaId]` leem `culto_da_escala` e `listar_cultos_para_escala` e passam ao formulário o vínculo atual e as opções. O vínculo atual entra como opção mesmo fora da janela do seletor (cancelado, passado, > 90 dias), rotulado ("… (cancelado)", "… (já passou)"). Vínculo dormente (Q5) aparece como "Sem culto" **sem** marcar o campo como alterado.
- **Sugestão de data e horário só em escolha deliberada**: acontece no `onChange` do select, nunca ao abrir o formulário de edição. Em escala **publicada**, `editar_escala` apaga as respostas e encerra pedidos de troca quando data ou horário mudam; por isso a sugestão **não** é aplicada em silêncio: o formulário mantém o aviso já existente ("se você mudar a data ou o horário, as respostas voltam para pendente") junto do campo alterado.
- Ao salvar, a ação chama `criar_escala`/`editar_escala` e, **se o estado do campo pedir** (itens 2 a 4), `ligar_escala_culto`. A segunda chamada pode falhar sem desfazer a primeira. A tela informa **o estado persistido**: "Escala salva, mas não foi possível ligar ao culto: <motivo>. A escala continua [sem culto | ligada a <culto anterior>]." O campo continua editável para nova tentativa. Em reedição, falhar na troca **conserva o vínculo anterior** (não desliga).
- Escala editada cuja data/horário diverge do culto ligado: aviso no topo do formulário ("O culto está em 28/12 às 19h; esta escala está em 27/12 às 19h. Ajuste a data e o horário ou ligue a outro culto").

## 8. Acessibilidade e responsividade a verificar

360 px e 1280 px; foco visível; rótulos nos botões de mover; ordem de leitura = ordem visual; contraste AA em tema claro e escuro (tela) e tinta preta (papel); tela de apresentação com
rolagem por teclado; sem informação só por cor; testes `axe` nas três telas no e2e de acessibilidade. Alvos de toque ≥ 44 px.
