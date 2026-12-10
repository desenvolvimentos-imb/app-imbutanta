# Especificação da Funcionalidade: Agenda da Igreja

**Branch da Funcionalidade**: `024-agenda-da-igreja`

**Criada em**: 2026-12-10

**Status**: Rascunho

**Entrada**: Descrição do usuário: "Agenda da igreja: um lugar único para saber o que acontece e quando (cultos, reuniões, estudos, eventos especiais e compromissos dos ministérios). Administradores e líderes cadastram os eventos; todas as pessoas com conta aprovada os veem em lista ou em calendário do mês, podem reagir com emojis e, quando o evento pedir, confirmar presença."

## Objetivo

Hoje a igreja não tem um lugar único para saber o que acontece e quando: cultos, reuniões, estudos, eventos especiais e compromissos dos ministérios ficam espalhados em avisos soltos. Esta funcionalidade cria a **Agenda**: administradores e líderes cadastram os eventos; todas as pessoas com conta aprovada os veem em lista ou em calendário do mês, podem reagir com um emoji e, nos eventos que pedirem, confirmar presença.

## Definições

- **Evento**: compromisso com título, data, horário (ou "dia inteiro"), local e descrição opcional.
- **Ocorrência**: cada data de um evento que se repete (o culto de domingo é um evento com uma ocorrência por semana).
- **Tipo**: culto, reunião, estudo, evento especial ou outro, sempre mostrado com símbolo e texto, nunca só com cor.
- **Ministério do evento**: o ministério a que o evento pertence, ou "Igreja toda".
- **Só liderança**: evento visível apenas para administradores e líderes.
- **Reação**: escolha de um emoji, de um conjunto fixo de cinco (curtir, amei, orar, celebrar, sorriso), dada a um evento.
- **Confirmação de presença**: resposta opcional "Vou" ou "Não vou", só nos eventos em que quem gerencia pediu confirmação.
- **Quem gerencia**: administradores (qualquer evento) e líderes (eventos do próprio ministério; os da "Igreja toda" ficam com a administração).
- **Cancelado**: evento que não vai acontecer, mantido visível com essa marca até passar.
- **Agenda**: a aba nova do destino "Igreja" (antes "Informativos") onde os eventos são vistos e gerenciados.

## Cenários de Usuário e Testes *(obrigatório)*

### História 1 - Encontrar a agenda e ver os próximos eventos em lista (Prioridade: P1)

Quem tem conta aprovada abre o destino "Igreja", cai na aba Agenda e vê, no celular, a lista dos próximos eventos agrupados por dia. Na tela inicial, um cartão "Próximos eventos" mostra os próximos três dos próximos 14 dias.

**Por que esta prioridade**: é o valor central: saber o que acontece e quando, com o menor número de toques.

**Teste Independente**: Cadastrar eventos de exemplo, entrar como pessoa comum no celular, abrir a agenda pelo cartão da tela inicial e pelo destino "Igreja", e conferir a lista.

**Cenários de Aceitação**:

1. **Dado** a navegação principal, **Quando** a pessoa a vê, **Então** continuam existindo cinco destinos (Início, Escalas, Igreja, Estudos, Ministérios), com "Igreja" no lugar de "Informativos" e nenhum item novo.
2. **Dado** o destino "Igreja", **Quando** é aberto, **Então** mostra as abas Agenda (primeira, a que abre) e Informativos; as telas e endereços dos informativos continuam os mesmos.
3. **Dado** o celular, **Quando** a agenda abre, **Então** a tela está em "Lista", com os eventos agrupados por dia ("Hoje", "Amanhã" e, depois, a data), cada um com horário, título, tipo, local e ministério.
4. **Dado** a lista, **Quando** aberta, **Então** mostra os próximos 30 dias; um pedido de "carregar mais" traz os 30 seguintes e "Anteriores" abre os últimos 30 dias.
5. **Dado** a tela inicial, **Quando** carrega, **Então** o cartão "Próximos eventos" mostra até três eventos dos próximos 14 dias que a pessoa pode ver, com o link "Ver agenda"; sem eventos, o cartão diz isso.
6. **Dado** um evento cancelado ainda no futuro, **Quando** aparece na lista, **Então** leva a marca "Cancelado" em texto e símbolo, e continua visível até passar.
7. **Dado** uma pessoa sem eventos para ver, **Quando** abre a agenda, **Então** a tela explica que não há eventos e, só para quem gerencia, oferece "Novo evento".

---

### História 2 - Ver a agenda em calendário do mês (Prioridade: P1)

A pessoa alterna para "Mês" e vê uma grade com os dias que têm evento. No computador, a agenda abre em Mês.

**Por que esta prioridade**: no computador e para planejar o mês, a grade responde "como está o mês" de um olhar.

**Teste Independente**: Abrir a agenda no computador e no celular, alternar "Lista | Mês", navegar entre meses, filtrar e abrir um dia.

**Cenários de Aceitação**:

1. **Dado** o computador, **Quando** a agenda abre pela primeira vez, **Então** está em "Mês"; no celular, em "Lista"; um controle "Lista | Mês" alterna, e o app lembra a escolha naquele aparelho.
2. **Dado** a grade do mês, **Quando** exibida, **Então** os dias com evento têm marca com símbolo e número, não só cor.
3. **Dado** o computador, **Quando** a grade é exibida, **Então** cada dia mostra os primeiros títulos e "+N" para os demais, e a grade ocupa a largura útil.
4. **Dado** o celular, **Quando** a pessoa toca em um dia, **Então** a lista daquele dia abre logo abaixo da grade, e a grade cabe sem rolagem lateral.
5. **Dado** a tela, **Quando** a pessoa usa "Hoje", "mês anterior" e "próximo mês", **Então** a grade navega sem perder o filtro escolhido.
6. **Dado** o filtro, **Quando** a pessoa escolhe "Todos", "Meus ministérios", "Igreja toda" ou um ministério, **Então** lista e mês mostram só os eventos correspondentes.
7. **Dado** o computador, **Quando** a pessoa usa o teclado na grade, **Então** as setas mudam de dia, Enter abre o dia ou o evento, e o foco fica visível.

---

### História 3 - Abrir um evento e levá-lo para o meu calendário (Prioridade: P1)

Ao tocar num evento, a pessoa vê todos os detalhes e pode baixar um arquivo para colocá-lo no calendário do aparelho.

**Por que esta prioridade**: sem o detalhe, a agenda é só uma lista de títulos; levar para o calendário pessoal é o que evita esquecer.

**Teste Independente**: Abrir um evento com descrição e link, baixar o arquivo de calendário e importá-lo em um calendário comum.

**Cenários de Aceitação**:

1. **Dado** um evento, **Quando** a página abre, **Então** mostra título, tipo, data e horário, local, ministério, descrição e, se foi editado, "editado em".
2. **Dado** uma descrição com endereços `https`, **Quando** exibida, **Então** esses endereços viram links; qualquer outro texto, inclusive código ou marcação, aparece como texto simples.
3. **Dado** "Adicionar ao meu calendário", **Quando** a pessoa toca, **Então** baixa um arquivo `.ics` só daquele evento (daquela ocorrência, se repete), com data e horário de Brasília; não existe assinatura de calendário.
4. **Dado** um evento que se repete, **Quando** aberto, **Então** mostra a regra ("Repete toda semana") e qual ocorrência está aberta.
5. **Dado** o endereço direto de um evento que a pessoa não pode ver (ou que não existe), **Quando** o abre, **Então** recebe a mesma resposta de "não encontrado" nos dois casos.

---

### História 4 - Cadastrar e gerenciar eventos (Prioridade: P1)

Administradores e líderes criam, editam, cancelam e excluem eventos, com prévia antes de salvar e proteção contra perda do que foi escrito.

**Por que esta prioridade**: sem eventos cadastrados, a agenda não existe.

**Teste Independente**: Como líder, criar evento do próprio ministério; tentar o de outro ministério e da "Igreja toda"; editar, cancelar, excluir; repetir como administrador.

**Cenários de Aceitação**:

1. **Dado** quem gerencia, **Quando** abre a área, **Então** vê "Novo evento" junto das ações da área, como em informativos e estudos; as demais pessoas não veem essa ação.
2. **Dado** "Novo evento", **Quando** aberto, **Então** pede título (até 80 caracteres), tipo, data, horário de início e fim (ou "Dia inteiro"), local (até 120), link opcional, descrição (até 2000), ministério ou "Igreja toda", "Só liderança", "Permitir reações" e "Pedir confirmação de presença", e avisa para não colocar dados pessoais de terceiros, principalmente de crianças, na descrição.
3. **Dado** um líder, **Quando** cria ou edita, **Então** só pode escolher os ministérios que lidera; a recusa vale também por acesso direto ao servidor; "Igreja toda" fica com a administração.
4. **Dado** um formulário com título só de espaços, data inválida ou fim antes do início, **Quando** a pessoa salva, **Então** vê mensagens claras ao lado de cada campo e nada do que escreveu se perde.
5. **Dado** um formulário válido, **Quando** a pessoa pede "Prévia", **Então** vê o evento como ficará, antes de salvar.
6. **Dado** um evento, **Quando** quem gerencia o edita, cancela ou exclui, **Então** a edição aparece com "editado em"; o cancelamento mantém o evento visível como "Cancelado"; a exclusão pede confirmação e remove também reações e presenças.
7. **Dado** duas pessoas editando o mesmo evento, **Quando** a segunda salva depois da primeira, **Então** o app avisa que o evento mudou, sem perder o texto que ela escreveu, e deixa decidir como seguir.
8. **Dado** a tela "Gerenciar", **Quando** aberta, **Então** lista os eventos do escopo da pessoa (todos, para administradores; os dos ministérios que lidera, para líderes), com busca por título e filtro por ministério.
9. **Dado** qualquer data ou horário, **Quando** digitado ou exibido, **Então** é sempre o de Brasília.

---

### História 5 - Eventos que se repetem (Prioridade: P2)

Quem gerencia cadastra o culto de domingo uma vez e ele aparece toda semana; ao mudar, escolhe se vale para um dia ou para todos.

**Por que esta prioridade**: cultos e reuniões fixos são a maioria dos compromissos; sem repetição, o cadastro vira trabalho semanal.

**Teste Independente**: Criar um evento semanal por seis semanas, cancelar uma ocorrência, mudar o horário de todas e conferir reações de uma ocorrência passada.

**Cenários de Aceitação**:

1. **Dado** o formulário, **Quando** a pessoa escolhe "Toda semana", "A cada 2 semanas" ou "Todo mês no mesmo dia" (ou "Não repete"), **Então** a data final é obrigatória, com no máximo um ano, e o limite de ocorrências aparece na tela.
2. **Dado** uma data final além de um ano ou um total acima do limite, **Quando** a pessoa salva, **Então** vê a mensagem clara e nada se perde.
3. **Dado** editar ou cancelar um evento que se repete, **Quando** a pessoa confirma, **Então** o app pergunta "Só esta ocorrência" ou "Todas"; a primeira não mexe nos outros dias.
4. **Dado** uma mudança em "Todas", **Quando** salva, **Então** reações e presenças de ocorrências passadas continuam.
5. **Dado** "Todo mês no mesmo dia" em um dia que não existe em certos meses (29 a 31), **Quando** a regra gera as datas, **Então** a ocorrência cai no último dia do mês, e isso está dito na tela.

---

### História 6 - Reagir a um evento (Prioridade: P2)

Cada pessoa dá uma reação por evento, com um toque, e todos veem os totais.

**Por que esta prioridade**: dá retorno rápido de acolhimento e interesse, sem abrir comentários.

**Teste Independente**: Reagir, trocar, tirar, falhar de propósito a gravação, e conferir totais e nomes com outras contas.

**Cenários de Aceitação**:

1. **Dado** um evento com reações permitidas, **Quando** a página abre, **Então** mostra a linha de cinco reações, cada uma com emoji e nome em texto (também para leitores de tela), e os totais.
2. **Dado** uma reação dada, **Quando** a pessoa toca de novo nela, **Então** é retirada; tocar em outra troca a reação; nunca há mais de uma por pessoa por evento.
3. **Dado** os totais, **Quando** a pessoa os abre, **Então** vê quem reagiu e com qual reação.
4. **Dado** quem gerencia, **Quando** desliga "Permitir reações", **Então** a linha some daquele evento; eventos cancelados não aceitam reações.
5. **Dado** um evento que se repete, **Quando** a pessoa reage, **Então** a reação vale só para a ocorrência aberta.
6. **Dado** o toque, **Quando** a gravação começa, **Então** o botão mostra "enviando" e depois o resultado; em falha, mantém o estado anterior e oferece "Tentar de novo".
7. **Dado** a agenda, **Quando** usada, **Então** não existe campo de comentário nem mensagem livre.

---

### História 7 - Confirmar presença (Prioridade: P2)

Nos eventos em que quem gerencia pediu, a pessoa responde "Vou" ou "Não vou", e a liderança vê quantos virão.

**Por que esta prioridade**: ajuda a planejar espaço e lanche; é opcional e só nos eventos que pedirem.

**Teste Independente**: Criar um evento com confirmação, responder com duas contas, trocar a resposta, e conferir o que cada papel vê.

**Cenários de Aceitação**:

1. **Dado** um evento com "Pedir confirmação de presença" ligado, **Quando** a página abre, **Então** aparecem "Vou" e "Não vou"; sem o pedido, não aparecem.
2. **Dado** a resposta, **Quando** a pessoa toca de novo na mesma opção, **Então** a resposta é retirada; tocar na outra troca.
3. **Dado** quem gerencia aquele evento (ou administrador), **Quando** abre a página, **Então** vê os totais, com os nomes de quem respondeu cada opção.
4. **Dado** uma pessoa comum ou um líder de outro ministério, **Quando** abre a página, **Então** vê só os totais, sem nomes; líderes veem os nomes apenas dos eventos que gerenciam e administradores, de todos.
5. **Dado** um evento que se repete, **Quando** a pessoa responde, **Então** a resposta vale só para aquela ocorrência.
6. **Dado** a gravação, **Quando** feita, **Então** mostra "enviando" e depois o resultado; em falha mantém o estado anterior com "Tentar de novo".

---

### História 8 - Avisar a igreja e lembrar quem vai (Prioridade: P3)

Quem gerencia escolhe se um evento novo, alterado ou cancelado gera um aviso, e quem confirmou presença pode ser lembrado na véspera.

**Por que esta prioridade**: complementa a agenda, mas a agenda já funciona sem avisos.

**Teste Independente**: Salvar com e sem "Avisar a igreja", conferir quem recebe, e ajustar as preferências da categoria "Agenda".

**Cenários de Aceitação**:

1. **Dado** criar, alterar data, horário ou local, ou cancelar um evento, **Quando** a opção "Avisar a igreja" não está marcada, **Então** ninguém recebe aviso.
2. **Dado** "Avisar a igreja" marcada, **Quando** salva, **Então** cria um aviso no app (feature 015) só para quem pode ver o evento, sem dado de ninguém no texto do aparelho além do necessário.
3. **Dado** as preferências de avisos, **Quando** abertas, **Então** existe a categoria "Agenda", com "No app" ligado e "No aparelho" desligado por padrão.
4. **Dado** quem confirmou "Vou" e permitiu na categoria "Agenda", **Quando** chega a véspera do evento, **Então** recebe um lembrete; quem não permitiu ou respondeu "Não vou" não recebe.

---

### História 9 - Privacidade das reações e confirmações (Prioridade: P2)

A pessoa vê, baixa, troca e exclui o que reagiu e confirmou, como qualquer dado pessoal do app.

**Por que esta prioridade**: reações e confirmações ligam uma pessoa a um evento, e a LGPD e a constituição pedem isso no mesmo PR.

**Teste Independente**: Reagir e confirmar, abrir "Meus dados", baixar a cópia, excluir um evento e excluir a conta.

**Cenários de Aceitação**:

1. **Dado** "Meus dados", **Quando** aberto, **Então** lista reações e confirmações, cada uma com título e data do evento, e a cópia baixada as inclui.
2. **Dado** uma reação ou confirmação, **Quando** a pessoa a troca ou a exclui, **Então** muda ou sai de todas as telas.
3. **Dado** a exclusão de um evento ou da conta, **Quando** concluída, **Então** as reações e confirmações correspondentes saem junto.
4. **Dado** a página de privacidade, **Quando** lida, **Então** cita a agenda, as reações e as confirmações de presença.

---

### Casos de Borda

- Evento que cruza a meia-noite (início às 22h, fim às 1h): o fim é depois do início e o evento aparece no dia do início.
- Evento de "Dia inteiro": sem horários; o arquivo de calendário e a lista o tratam como dia inteiro.
- Mudança de horário de verão: datas e horários continuam sendo os de Brasília, sem deslocar horário.
- Líder que perde a liderança do ministério: deixa de gerenciar aqueles eventos; os eventos continuam existindo, com a administração.
- Ministério excluído ou arquivado com eventos: os eventos continuam visíveis e passam a ser gerenciados só pela administração.
- Evento passa a "Só liderança" depois de ter reações e presenças de pessoas que deixam de poder vê-lo: as respostas ficam guardadas, mas só quem pode ver o evento as vê.
- Conta pendente, recusada ou visitante: não vê agenda, cartão da tela inicial nem endereços de evento.
- Edição simultânea do mesmo evento: sempre avisa, nunca sobrescreve em silêncio.
- Mesma pessoa tocando duas vezes rápido na reação: vale uma gravação.
- Muitos eventos no mesmo dia: lista no celular mostra todos; a grade do computador mostra os primeiros e "+N".
- Sem internet ao reagir ou confirmar: o estado anterior é mantido e "Tentar de novo" aparece.
- Descrição com endereço que não é `https`, ou com marcação: aparece como texto, sem virar link nem código.

## Requisitos *(obrigatório)*

### Requisitos Funcionais

**Lugar da agenda no app**
- **RF-001**: O destino "Informativos" DEVE passar a se chamar "Igreja" e ter as abas Agenda (primeira) e Informativos; as telas e os endereços dos informativos NÃO DEVEM mudar.
- **RF-002**: A navegação principal DEVE continuar com cinco destinos (Início, Escalas, Igreja, Estudos, Ministérios), sem item novo.
- **RF-003**: A tela inicial DEVE ter o cartão "Próximos eventos" com os próximos três eventos dos próximos 14 dias que a pessoa pode ver e o link "Ver agenda"; sem eventos, o cartão DEVE dizer isso.
- **RF-004**: "Novo evento" DEVE aparecer na própria área, só para quem gerencia, como as ações de criar informativos e estudos.

**Ver a agenda**
- **RF-005**: A agenda DEVE abrir em "Lista" no celular e em "Mês" no computador, com o controle "Lista | Mês", e DEVE lembrar a escolha naquele aparelho.
- **RF-006**: A lista DEVE agrupar por dia ("Hoje", "Amanhã", depois a data), mostrando horário, título, tipo, local e ministério, os próximos 30 dias, "carregar mais" e "Anteriores" (últimos 30 dias).
- **RF-007**: O mês DEVE ser uma grade com marcas nos dias com evento (símbolo e número, não só cor); no computador, cada dia mostra os primeiros títulos e "+N"; no celular, tocar em um dia abre a lista dele logo abaixo, sem rolagem lateral.
- **RF-008**: DEVE haver "Hoje", mês anterior e próximo, e filtros "Todos", "Meus ministérios", "Igreja toda" e por ministério, que valem para lista e mês.
- **RF-009**: Eventos cancelados DEVEM continuar visíveis com a marca "Cancelado", em texto e símbolo, até passarem.
- **RF-010**: Sem eventos, a tela DEVE explicar isso e, para quem gerencia, oferecer "Novo evento".
- **RF-011**: O tipo (culto, reunião, estudo, evento especial, outro) DEVE aparecer sempre com símbolo e texto.

**Detalhe do evento**
- **RF-012**: A página DEVE mostrar título, tipo, data e horário, local, ministério, descrição e, se editado, "editado em".
- **RF-013**: A descrição DEVE ser texto simples; só endereços `https` viram link; nunca código nem marcação.
- **RF-014**: "Adicionar ao meu calendário" DEVE baixar um arquivo `.ics` apenas daquele evento ou ocorrência; NÃO DEVE existir assinatura de calendário.
- **RF-015**: Eventos que se repetem DEVEM mostrar a regra ("Repete toda semana") e a ocorrência aberta.

**Reações e presença**
- **RF-016**: Cada evento com reações permitidas DEVE ter uma linha de cinco reações (curtir, amei, orar, celebrar, sorriso), cada uma com emoji e nome em texto para leitores de tela.
- **RF-017**: Cada pessoa DEVE poder ter no máximo uma reação por evento (por ocorrência, se repete): tocar de novo retira; tocar em outra troca.
- **RF-018**: Todas as pessoas que veem o evento DEVEM ver os totais e quem reagiu.
- **RF-019**: Quem gerencia DEVE poder desligar reações em um evento; eventos cancelados NÃO DEVEM aceitar reações.
- **RF-020**: Com "Pedir confirmação de presença" ligado, DEVEM aparecer "Vou" e "Não vou" (resposta única por pessoa, por ocorrência, que pode ser trocada ou retirada); sem o pedido, NÃO DEVEM aparecer.
- **RF-021**: Todas as pessoas que veem o evento DEVEM ver os totais de presença; os nomes de quem respondeu DEVEM aparecer só a quem gerencia o evento (líder do ministério dele) e aos administradores, nunca às demais pessoas nem a líderes de outros ministérios.
- **RF-022**: NÃO DEVE haver comentários nem mensagens livres.
- **RF-023**: Reações e presença DEVEM mostrar "enviando" e depois o resultado; em falha, DEVEM manter o estado anterior e oferecer "Tentar de novo"; um segundo toque durante o envio NÃO DEVE gerar duas gravações.

**Cadastrar e gerenciar**
- **RF-024**: O formulário DEVE pedir título (até 80), tipo, data, horário de início e fim ou "Dia inteiro", local (até 120), link opcional, descrição (até 2000), ministério ou "Igreja toda", "Só liderança", "Permitir reações" e "Pedir confirmação de presença".
- **RF-025**: Líderes DEVEM criar e editar só eventos dos ministérios que lideram; administradores, qualquer evento; a recusa DEVE valer também por acesso direto ao servidor.
- **RF-026**: O sistema DEVE conferir título sem só espaços, data válida e fim depois do início, com mensagens claras, sem perder o que foi escrito, e DEVE oferecer prévia antes de salvar.
- **RF-027**: Quem gerencia DEVE poder editar, cancelar (visível como "Cancelado") ou excluir com confirmação; excluir DEVE remover também reações e presenças; editar DEVE registrar "editado em".
- **RF-028**: Edição simultânea do mesmo evento DEVE ser detectada: o app avisa que o evento mudou, sem perder o texto de quem está salvando.
- **RF-029**: A tela "Gerenciar" DEVE listar os eventos do escopo da pessoa, com busca por título e filtro por ministério.
- **RF-030**: Datas e horários DEVEM ser sempre os de Brasília, ao cadastrar, mostrar e baixar.
- **RF-031**: A tela de criação DEVE avisar para não colocar dados pessoais de terceiros, principalmente de crianças, na descrição.

**Eventos que se repetem**
- **RF-032**: Ao criar, DEVEM existir as opções "Não repete", "Toda semana", "A cada 2 semanas" e "Todo mês no mesmo dia", com data final obrigatória (no máximo um ano) e o limite de ocorrências mostrado na tela.
- **RF-033**: Ao editar ou cancelar, o app DEVE perguntar "Só esta ocorrência" ou "Todas"; a primeira NÃO DEVE mexer nos outros dias.
- **RF-034**: Mudar "Todas" NÃO DEVE apagar reações e presenças de ocorrências passadas.

**Avisos e lembretes**
- **RF-035**: Criar, alterar (data, horário ou local) ou cancelar um evento NÃO DEVE avisar ninguém por padrão; "Avisar a igreja" DEVE criar um aviso no app (feature 015) só para quem pode ver o evento.
- **RF-036**: As preferências de avisos DEVEM ter a categoria "Agenda", com "No app" ligado e "No aparelho" desligado por padrão.
- **RF-037**: Quem respondeu "Vou" e permitiu nas preferências DEVE poder receber lembrete na véspera.

**Quem vê o quê**
- **RF-038**: Todas as pessoas com conta aprovada DEVEM ver a agenda, exceto eventos "Só liderança" (visíveis só a administradores e líderes); visitantes e contas pendentes ou recusadas NÃO DEVEM ver nada.
- **RF-039**: Quem não pode ver um evento DEVE receber, no endereço direto, a mesma resposta de um evento que não existe.
- **RF-040**: Toda regra de acesso (ver, criar, editar, excluir, reagir, confirmar, ver nomes e totais) DEVE ser decidida no banco, com a tela apenas escondendo o que não cabe à pessoa.

**Privacidade**
- **RF-041**: Reações e confirmações DEVEM entrar no registro de dados pessoais e em "Meus dados" (com título e data do evento), poder ser trocadas, baixadas e excluídas, e sair com o evento e com a conta.
- **RF-042**: A página de privacidade DEVE ser atualizada no mesmo PR.

**Celular, computador e identidade visual**
- **RF-043**: No celular, a lista DEVE ser a tela principal e o mês, uma grade compacta sem rolagem lateral; no computador, o mês DEVE ocupar a largura útil, com teclado (setas para mudar de dia, Enter para abrir) e foco visível.
- **RF-044**: Tudo DEVE seguir a identidade visual (símbolo e texto junto de qualquer cor, "reduzir movimento") e usar o esqueleto de carregamento da 023, sem `loading.tsx` próprio.
- **RF-045**: Fluxos principais (ver os próximos eventos e abrir um evento) DEVEM caber em no máximo 3 toques a partir da tela inicial.

### Entidades-Chave

- **Evento**: título, tipo, ministério (ou "Igreja toda"), local, link, descrição, regra de repetição e data final, indicadores (só liderança, reações permitidas, pede confirmação, cancelado), autor, datas de criação e edição.
- **Ocorrência**: cada data de um evento (data, início, fim ou dia inteiro, cancelada); liga-se a um evento e pode ter exceção só daquele dia.
- **Reação**: uma pessoa, uma ocorrência, um dos cinco emojis; no máximo uma por pessoa por ocorrência.
- **Confirmação de presença**: uma pessoa, uma ocorrência, "Vou" ou "Não vou"; no máximo uma por pessoa por ocorrência.
- **Preferência de aviso "Agenda"**: categoria nova das preferências de avisos já existentes (feature 015).

## Critérios de Sucesso *(obrigatório)*

### Resultados Mensuráveis

- **SC-001**: Uma pessoa com conta aprovada chega aos próximos eventos e abre um deles em no máximo 3 toques a partir da tela inicial, no celular e no computador.
- **SC-002**: Quem gerencia cadastra um evento simples em menos de 2 minutos e um evento semanal por 6 meses em menos de 3 minutos.
- **SC-003**: Em 100% dos testes de acesso, visitantes e contas pendentes não veem evento algum, e uma pessoa sem permissão recebe a mesma resposta para um evento "Só liderança" e para um evento que não existe.
- **SC-004**: Em 100% dos testes, líderes só criam, editam, cancelam e excluem eventos dos próprios ministérios, inclusive por acesso direto ao servidor.
- **SC-005**: Em 100% dos casos, uma pessoa tem no máximo uma reação e uma presença por evento ou ocorrência, mesmo com toques repetidos ou em dois aparelhos.
- **SC-006**: Em 100% das falhas simuladas de gravação, o estado anterior é mantido e "Tentar de novo" aparece, sem perder o que foi escrito.
- **SC-007**: A conferência do registro de dados pessoais passa, e reações e confirmações aparecem em "Meus dados" e na cópia baixada com título e data do evento.
- **SC-008**: Em 100% das exclusões de evento ou de conta, não resta reação nem presença ligada a eles.
- **SC-009**: Na grade do mês, nenhuma informação depende só de cor, e a navegação por teclado (setas e Enter) funciona no computador; o celular não tem rolagem lateral em nenhuma tela da agenda.
- **SC-010**: Datas e horários mostrados e baixados no arquivo `.ics` coincidem com os de Brasília em 100% dos eventos testados, inclusive nos que cruzam a meia-noite.
- **SC-011**: Os testes de contraste e de identidade visual das funcionalidades 021 e 023 continuam passando, e toda tela nova mostra esqueleto de carregamento.
- **SC-012**: Os testes dos informativos, que mudam só de lugar na navegação, continuam passando sem alteração de endereço.

## Premissas

- A frase do texto original sobre totais de presença foi entendida assim: todos veem os totais; os nomes só quem gerencia o evento e os administradores. Para reações, todas as pessoas com acesso ao evento veem totais e quem reagiu, como pedido.
- O limite de ocorrências de um evento que se repete é de 60, mostrado na tela; com data final de no máximo um ano, "toda semana" cabe com folga.
- "Todo mês no mesmo dia" em dia que não existe no mês (29 a 31) cai no último dia do mês, com aviso na tela.
- "Só liderança" vale para administradores e para qualquer líder (de qualquer ministério) ver o evento; a gestão continua restrita ao ministério do líder.
- "Meus ministérios" são os ministérios de que a pessoa participa ou que lidera.
- O lembrete na véspera segue as preferências da categoria "Agenda": só quem respondeu "Vou" e permitiu o canal correspondente recebe.
- "Todas", ao editar um evento que se repete, vale para as ocorrências de hoje em diante que não foram alteradas individualmente; as passadas ficam como estão. Frequência e dia da série não mudam por "Todas" (para mudar o dia da semana, cancela-se e cria-se outro evento); a data final pode ser estendida ou encurtada.
- "Só esta ocorrência" pode mudar horário, local e data da ocorrência, ou cancelá-la; título, tipo, descrição e opções valem sempre para o evento inteiro. Um cancelamento pode ser desfeito por quem gerencia.
- Presença só pode ser dada ou trocada até o dia da ocorrência (depois, só retirada); reação vale a qualquer momento, exceto em evento cancelado.
- Finalidade e quem vê os dados novos (princípio V): a reação e a presença servem para o acolhimento e para a organização do evento; reações aparecem com nome a quem vê o evento, presença com nome só a quem gerencia; base legal: consentimento implícito no ato voluntário de reagir ou responder, que a pessoa pode retirar a qualquer momento; a tela diz para que serve cada resposta.
- A conta aprovada já existente (feature 001), os papéis, os ministérios (002), os avisos (015), "Meus dados" e o registro de dados pessoais (014), a identidade visual (021), as listas (022) e o esqueleto de carregamento (023) continuam como estão e são reaproveitados.
- Datas e horários são sempre os de Brasília; não há escolha de fuso.
- Não há compartilhamento fora do app, convidados externos, anexos, comentários, assinatura de calendário nem pedido de presença a quem não tem conta.
- Dados de teste usam pessoas e eventos fictícios; nenhum dado real da igreja entra no Git.
