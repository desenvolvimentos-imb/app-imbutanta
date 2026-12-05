# Especificação da Funcionalidade: Navegação e Layout para Computador

**Branch da Funcionalidade**: `012-navegacao-layout-computador`

**Criada em**: 2026-12-04

**Status**: Rascunho

**Entrada**: Descrição do usuário: "Navegação e layout para computador: tornar o app fácil de percorrer e aproveitar bem a tela em qualquer aparelho, reorganizando onde cada coisa está e como as telas se apresentam em celular, tablet e computador, sem mudar regras, permissões, textos de conteúdo ou endereços."

## Objetivo

Tornar o app fácil de percorrer e aproveitar bem a tela em qualquer aparelho. Hoje há muitas opções espalhadas: a tela inicial tem blocos de botões do mesmo peso (para o administrador, cerca de uma dúzia), a barra de navegação mistura itens de uso diário com ferramentas de administração, conteúdo muito usado (informativos e estudos) não está na navegação principal, e quem gerencia algo precisa procurar o caminho em outro lugar. No computador, o conteúdo ainda aparece espremido em uma coluna estreita no centro da tela, com faixas vazias nas laterais. Esta funcionalidade reorganiza onde cada coisa está e como as telas se apresentam, em celular, tablet e computador. Nenhuma regra, permissão, texto de conteúdo ou endereço do app muda.

## Definições

- **Tela pequena**: celular, abaixo de cerca de 640 pixels. **Tela média**: entre cerca de 640 e 1024 pixels. **Tela larga**: tablet na horizontal ou computador, a partir de cerca de 1024 pixels.
- **Navegação principal**: os poucos destinos de uso diário, sempre visíveis (barra inferior em tela pequena, coluna lateral em tela larga).
- **Menu da pessoa**: menu aberto por um botão no cabeçalho, com as opções da conta e da administração.
- **Aba de seção**: link entre telas irmãs da mesma área, mostrado no topo da área, em que a aba atual aparece destacada.
- **Painel de atenção**: lista curta, na tela inicial, do que espera uma ação da pessoa.
- **Central**: tela de uma área (por exemplo, um ministério ou o Louvor) que agrupa suas opções em poucos grupos nomeados.
- **Tarefa de referência**: uma ação comum usada para medir se o caminho é curto e claro.
- **Padrões de tela**: modelos reutilizáveis de lista, grade de cartões, tabela, formulário, leitura e janela de confirmação.
- **Quem gerencia**: administradores e, nas áreas de ministério, os líderes do ministério, conforme as regras já existentes.
- **Quem decide**: quem pode aprovar pedidos de entrada em ministérios e contas novas, conforme as regras já existentes.

## Cenários de Usuário e Testes *(obrigatório)*

### História 1 - Percorrer o app pela navegação principal (Prioridade: P1)

Qualquer pessoa logada encontra, sempre à vista, os cinco destinos de uso diário (Início, Escalas, Informativos, Estudos e Ministérios), vê em qual está e percebe quando algo espera sua ação.

**Por que esta prioridade**: é a espinha dorsal da funcionalidade; sem ela, nenhuma outra reorganização tem onde se apoiar.

**Teste Independente**: Pode ser testada logando com contas de teste de cada papel e conferindo, em largura de celular e de computador, os destinos, os nomes, a indicação da tela atual e os indicadores.

**Cenários de Aceitação**:

1. **Dado** uma pessoa logada de qualquer papel, **Quando** abre qualquer tela do app, **Então** a navegação principal mostra exatamente os destinos Início, Escalas, Informativos, Estudos e Ministérios, na mesma ordem e com os mesmos nomes, e nenhuma ferramenta de administração aparece nela.
2. **Dado** uma tela de 360 pixels de largura, **Quando** a navegação principal é exibida, **Então** todos os rótulos aparecem inteiros, sem abreviar nem quebrar linha, também com fonte maior no aparelho.
3. **Dado** qualquer tela de uma área, **Quando** a pessoa olha a navegação principal, **Então** o destino da área atual está destacado por texto e forma (por exemplo, rótulo em negrito e marcador), não só por cor, e é anunciado como atual por leitores de tela.
4. **Dado** uma pessoa com escalas sem resposta, **Quando** vê a navegação principal, **Então** o destino Escalas mostra um indicador com texto equivalente para leitores de tela (por exemplo, "Escalas, 2 pendências"); destinos sem pendência não mostram indicador.
5. **Dado** uma pessoa que abre um endereço antigo ou salvo (de uma tela que mudou de lugar na navegação), **Quando** a tela carrega, **Então** é a mesma tela de antes e a navegação destaca a área correta.

---

### História 2 - Menu da pessoa e orientação na tela (Prioridade: P1)

No cabeçalho, a pessoa abre o menu com suas iniciais para chegar à conta, às aprovações, aos usuários, aos termos e privacidade e a sair; o cabeçalho também diz onde ela está e como voltar.

**Por que esta prioridade**: tira as ferramentas de administração da navegação principal sem escondê-las, e dá orientação em todas as telas.

**Teste Independente**: Pode ser testada com contas de teste de administrador, líder e membro, abrindo o menu por toque, clique e teclado e navegando até uma tela interna.

**Cenários de Aceitação**:

1. **Dado** uma pessoa logada, **Quando** abre o menu da pessoa, **Então** vê Conta, Termos e privacidade e Sair; vê Pedidos e aprovações apenas se for quem decide; e vê Usuários apenas se for administradora.
2. **Dado** pedidos de entrada ou contas novas a decidir, **Quando** quem decide olha o cabeçalho, **Então** o botão do menu mostra um indicador (com texto equivalente para leitores de tela) e, dentro do menu, o item correspondente mostra a quantidade; sem pendências, nada disso aparece.
3. **Dado** o menu aberto, **Quando** a pessoa o fecha por toque fora dele, clique, tecla Esc ou escolhendo um item, **Então** o menu fecha e, ao fechar sem escolher destino, o foco volta ao botão que o abriu.
4. **Dado** uma pessoa usando só o teclado, **Quando** navega pelo botão, pelos itens do menu e pelas abas, **Então** a ordem de foco é lógica, o foco é sempre visível e nunca fica preso.
5. **Dado** uma tela interna (por exemplo, a regra de um ministério), **Quando** a pessoa olha o cabeçalho, **Então** vê o nome da seção atual e o botão de voltar para o nível anterior; em tela larga, vê também a trilha de navegação, e consegue voltar sem usar o botão do navegador.

---

### História 3 - Tela inicial com o que importa (Prioridade: P1)

A tela inicial deixa de ser uma lista de botões e mostra a saudação, o painel de atenção e os informativos mais recentes.

**Por que esta prioridade**: é a primeira tela de toda sessão e a base das tarefas de referência.

**Teste Independente**: Pode ser testada com contas de teste com e sem pendências, conferindo o painel, os atalhos e os informativos.

**Cenários de Aceitação**:

1. **Dado** uma pessoa logada, **Quando** abre a tela inicial, **Então** vê a saudação, o painel de atenção e os informativos mais recentes que ela pode ler, e nenhum bloco de botões de acesso.
2. **Dado** pendências (escalas sem resposta, pedidos de troca aguardando, consulta de disponibilidade aguardando e, para quem decide, pedidos de entrada e contas novas), **Quando** o painel é exibido, **Então** lista apenas o que existe, e cada linha leva direto à tela onde a ação é feita.
3. **Dado** nenhuma pendência, **Quando** o painel é exibido, **Então** mostra uma mensagem curta de que não há nada esperando.
4. **Dado** o que existia na tela inicial antes, **Quando** se confere cada acesso, **Então** todos continuam alcançáveis pela navegação principal, pelas abas, pelas centrais ou pelo menu da pessoa.

---

### História 4 - Seções com abas e gerenciar dentro da própria área (Prioridade: P2)

Escalas, Ministérios, Informativos e Estudos mostram, no topo, abas entre as telas irmãs; quem gerencia informativos ou estudos encontra criar e gerenciar dentro da própria área.

**Por que esta prioridade**: completa a estrutura e elimina caminhos paralelos, mas depende da navegação principal.

**Teste Independente**: Pode ser testada percorrendo as abas com contas de membro, líder e administrador e conferindo quem vê as ações de gerenciar.

**Cenários de Aceitação**:

1. **Dado** a área Escalas, **Quando** a pessoa a abre, **Então** vê as abas Minhas escalas, Pedidos de troca e Disponibilidade, a aba atual destacada, e o indicador de pendências em cada aba que tiver.
2. **Dado** as áreas Ministérios, Informativos e Estudos, **Quando** a pessoa as abre, **Então** vê as abas Meus ministérios e Todos os ministérios; e, nas outras duas, a lista e os arquivados.
3. **Dado** qualquer aba, **Quando** a pessoa a escolhe, **Então** chega ao mesmo endereço que essa tela já tinha antes; nenhum endereço existente deixa de funcionar.
4. **Dado** quem gerencia informativos ou estudos, **Quando** abre a área, **Então** encontra ali as ações de criar e de gerenciar, sem passar por uma lista de gestão separada; **Dado** quem não gerencia, **Então** não vê essas ações.
5. **Dado** uma pessoa, **Quando** vê qualquer lista, **Então** vê os mesmos itens que via antes: quem pode ver cada coisa continua decidido pelas mesmas regras.

---

### História 5 - Centrais de ministério e do Louvor (Prioridade: P2)

A página de um ministério e a do Louvor passam a ser centrais com poucas opções, agrupadas por finalidade.

**Por que esta prioridade**: resolve a profusão de opções nas áreas de gestão.

**Teste Independente**: Pode ser testada com contas de participante, líder e administrador, conferindo as opções e a profundidade de cada tela.

**Cenários de Aceitação**:

1. **Dado** a página de um ministério, **Quando** a pessoa a abre, **Então** vê poucas opções agrupadas por finalidade e apenas as que pode usar.
2. **Dado** o Louvor, **Quando** quem gerencia abre a central, **Então** vê dois grupos: montar a escala (gerar, conferência, relatório) e configurar (regras, limitações, cadastros); as telas de regras mantêm suas ações secundárias dentro delas.
3. **Dado** qualquer área, **Quando** se contam as opções de um mesmo nível, **Então** há no máximo sete, e nenhuma tela fica a mais de dois níveis abaixo de uma central sem trilha de volta.

---

### História 6 - Aproveitar a tela larga (Prioridade: P1)

No computador, a navegação principal vira uma coluna lateral fixa e o conteúdo usa a largura restante, com padrões de tela próprios para listas, tabelas, formulários e leitura.

**Por que esta prioridade**: é a dor original que motivou a funcionalidade (conteúdo espremido no meio da tela).

**Teste Independente**: Pode ser testada abrindo as principais telas de cada área em 360, 768, 1280 e 1920 pixels de largura.

**Cenários de Aceitação**:

1. **Dado** tela larga, **Quando** a pessoa abre qualquer tela logada, **Então** vê a coluna lateral fixa com os mesmos destinos e nomes, o menu da pessoa no topo ou no fim da coluna e nenhuma barra inferior.
2. **Dado** tela pequena, **Quando** a pessoa abre qualquer tela logada, **Então** a navegação principal fica na barra inferior e o menu da pessoa no cabeçalho.
3. **Dado** tela média, **Quando** a pessoa abre qualquer tela, **Então** a estrutura se apresenta em uma das duas formas, sem sobreposição nem corte de itens.
4. **Dado** uma lista de cartões (informativos, estudos, ministérios, participantes e semelhantes), **Quando** exibida em tela larga ou média, **Então** usa grade com mais de uma coluna; em tela pequena, uma coluna.
5. **Dado** uma tabela ou grade de trabalho (escalas, disponibilidade, escalas do Louvor, relatórios, aprovações, usuários) em tela larga, **Quando** a pessoa rola a página, **Então** vê mais colunas e dados de uma vez, com o cabeçalho sempre visível; em tela pequena, a apresentação atual é mantida.
6. **Dado** um formulário longo (informativo, estudo, quiz, regras, cadastro) em tela larga, **Quando** aberto, **Então** as seções ficam lado a lado; em tela pequena, em uma coluna.
7. **Dado** uma tela de leitura (informativo, estudo, quiz, termos e privacidade) em tela larga, **Quando** aberta, **Então** o texto mantém largura de linha confortável e informações e ações ocupam uma coluna ao lado, sem faixas vazias sem função; vídeos e fotos dos estudos podem ser mais largos que o texto.
8. **Dado** um monitor muito grande, **Quando** qualquer tela é aberta, **Então** o conteúdo não se espalha além do limite máximo de largura.

---

### História 7 - Entrada, páginas públicas e telas de conta (Prioridade: P2)

As telas de entrada, cadastro, recuperação de senha, situação da conta, termos e privacidade, e a página pública de informativos e de cada informativo também se apresentam bem em computador.

**Por que esta prioridade**: são a porta de entrada do app e de muitos links abertos no computador, mas não exigem a navegação principal.

**Teste Independente**: Pode ser testada sem login (visitante) e com contas pendentes, em 360 e 1280 pixels.

**Cenários de Aceitação**:

1. **Dado** um visitante em computador, **Quando** abre entrada, cadastro, recuperação de senha, termos e privacidade, a página pública de informativos ou um informativo público, **Então** a tela usa a largura de forma útil, sem coluna de celular isolada com faixas vazias.
2. **Dado** uma conta pendente ou recusada, **Quando** abre a tela de situação da conta, **Então** ela se apresenta bem em celular e computador, sem acesso à navegação principal além do que já tinha.

---

### História 8 - Verificação e guia do projeto (Prioridade: P2)

O repositório ganha um guia curto de navegação e de padrões de tela, a definição da navegação fica em um único lugar e a verificação automática confere celular e computador.

**Por que esta prioridade**: garante que as próximas funcionalidades já nasçam no lugar certo e que o resultado não se degrade.

**Teste Independente**: Pode ser conferida lendo o guia, alterando a definição em um único lugar e rodando a verificação automática.

**Cenários de Aceitação**:

1. **Dado** quem vai criar uma funcionalidade nova, **Quando** lê o guia, **Então** descobre o que é cada destino, as regras de agrupamento e como usar cada padrão em tela pequena, média e larga.
2. **Dado** a definição da navegação, **Quando** um destino, aba, item do menu ou linha do painel de atenção muda, **Então** a mudança é feita em um único lugar e vale para todas as telas.
3. **Dado** a verificação automática, **Quando** roda, **Então** confere os principais fluxos de cada área em largura de celular e de computador, e as tarefas de referência, e passa com os testes existentes atualizados para os novos caminhos.

---

### Casos Limite

- Janela de computador estreita: o app se comporta como tela média ou pequena, sem rolagem horizontal nem conteúdo cortado.
- Redimensionar a janela ou girar o tablet com um formulário preenchido: a estrutura se adapta na hora e nada do que foi preenchido se perde.
- Zoom do navegador até 200% e fonte maior no aparelho: nada é cortado, sobreposto ou quebrado, nem nos rótulos da navegação.
- Pessoa com pedidos a decidir em quantidade grande (por exemplo, 120): o indicador e a quantidade no menu continuam legíveis e não estouram o botão.
- Falha ao obter as pendências: a navegação e a tela inicial continuam funcionando, sem indicadores nem erro técnico, e o painel avisa de forma curta que não conseguiu verificar.
- Endereço de uma tela que não existe mais ou à qual a pessoa não tem acesso: mesmo comportamento de hoje, agora dentro da nova estrutura.
- Pessoa sem nenhum ministério ou sem nenhuma escala: as abas e a tela inicial mostram mensagem clara de vazio, não uma área em branco.
- Pessoa que perde o papel enquanto usa o app: o menu e as ações de gerenciar deixam de aparecer na próxima atualização das telas, e o acesso continua recusado pelas regras de sempre.
- Grade do Louvor com muitas linhas e colunas: segue utilizável em tela larga, com cabeçalhos à vista ao rolar.
- Tela de toque grande (tablet na horizontal): estrutura de tela larga, mas alvos de toque continuam grandes.
- Uso com leitor de tela: a aba atual, o destino atual, os indicadores e os cabeçalhos de tabela são anunciados corretamente.

## Requisitos *(obrigatório)*

### Requisitos Funcionais

**Navegação principal**

- **RF-001**: A navegação principal MUST ter exatamente os destinos Início, Escalas, Informativos, Estudos e Ministérios, iguais para qualquer papel, e MUST NOT conter ferramentas de administração.
- **RF-002**: Cada destino MUST ter um nome único, usado do mesmo modo na navegação, nos títulos e nas telas. Os rótulos MUST aparecer inteiros, sem abreviar nem quebrar, em telas de 360 pixels e com fonte maior no aparelho.
- **RF-003**: A tela atual MUST ser indicada na navegação por texto e forma, não só por cor, e MUST ser anunciada como atual por leitores de tela.
- **RF-004**: Um destino com algo que espera ação da pessoa MUST mostrar indicador com texto equivalente para leitores de tela. Indicadores MUST aparecer só para o que exige ação, e MUST NOT mudar quem vê o quê.

**Menu da pessoa**

- **RF-005**: O cabeçalho MUST ter um botão com as iniciais da pessoa que abre o menu da pessoa, com: Conta, Pedidos e aprovações (só para quem decide), Usuários (só administradores), Termos e privacidade e Sair.
- **RF-006**: Havendo pedidos ou contas a decidir, o botão MUST mostrar indicador e o item correspondente MUST mostrar a quantidade.
- **RF-007**: O menu MUST abrir e fechar por toque, clique e teclado; MUST fechar com a tecla Esc; MUST devolver o foco ao botão ao fechar sem escolher destino; e MUST NOT prender o foco.

**Seções, abas e endereços**

- **RF-008**: Escalas MUST reunir, em abas, Minhas escalas, Pedidos de troca e Disponibilidade, cada uma com o indicador de pendências quando houver. Ministérios MUST reunir Meus ministérios e Todos os ministérios. Informativos e Estudos MUST reunir a lista e os arquivados.
- **RF-009**: As abas MUST levar aos mesmos endereços de hoje. Nenhum endereço existente MUST deixar de funcionar, e quem o abrir MUST chegar à mesma tela de antes, com a navegação destacando a área correta.
- **RF-010**: A aba atual MUST aparecer destacada por texto e forma e ser anunciada como atual por leitores de tela.

**Tela inicial**

- **RF-011**: A tela inicial MUST mostrar a saudação, o painel de atenção e os informativos mais recentes que a pessoa pode ler, e MUST NOT ser uma lista de botões de acesso.
- **RF-012**: O painel de atenção MUST listar, só quando houver, escalas sem resposta, pedidos de troca aguardando, consulta de disponibilidade aguardando e, para quem decide, pedidos de entrada e contas novas. Cada linha MUST levar direto à tela onde a ação é feita. Sem pendências, MUST mostrar uma mensagem curta de que não há nada esperando.
- **RF-013**: Nenhum acesso MUST deixar de existir: tudo o que estava na tela inicial MUST estar na navegação principal, nas abas, nas centrais ou no menu da pessoa.

**Gerenciar dentro de cada área**

- **RF-014**: Quem gerencia informativos ou estudos MUST encontrar as ações de criar e de gerenciar dentro da própria área, e quem não gerencia MUST NOT vê-las. A lista de gestão separada MUST deixar de ser um caminho de navegação.
- **RF-015**: Quem pode ver, criar, alterar ou publicar cada coisa MUST continuar sendo decidido pelas mesmas regras de hoje, aplicadas no servidor; esta funcionalidade MUST mudar apenas onde cada item aparece.

**Ministérios e Louvor**

- **RF-016**: A página de um ministério MUST ser uma central com poucas opções claras, agrupadas por finalidade, mostrando apenas o que a pessoa pode usar.
- **RF-017**: O Louvor MUST ser uma central própria, com dois grupos: montar a escala (gerar, conferência, relatório) e configurar (regras, limitações, cadastros). As telas de regras MUST manter suas ações secundárias dentro delas.
- **RF-018**: Nenhuma área MUST ter mais de sete opções no mesmo nível, e nenhuma tela MUST ficar a mais de dois níveis abaixo de uma central sem trilha de volta.

**Orientação na tela**

- **RF-019**: O cabeçalho MUST mostrar o nome da seção atual; em telas internas, MUST mostrar também o botão de voltar para o nível anterior; em tela larga, MUST mostrar a trilha de navegação. A pessoa MUST conseguir voltar sem usar o botão do navegador.

**Estrutura por tamanho de tela**

- **RF-020**: Em tela pequena, a navegação principal MUST ficar na barra inferior e o menu da pessoa no cabeçalho. Em tela larga, MUST ficar em coluna lateral fixa, com os mesmos destinos e nomes, o menu da pessoa no topo ou no fim da coluna e sem barra inferior. Em tela média, a estrutura MUST adotar uma das duas formas, sem sobreposição nem corte de itens.
- **RF-021**: O conteúdo MUST usar a largura restante, com limite máximo de largura em telas muito grandes.
- **RF-022**: Ao redimensionar a janela ou girar o tablet, a estrutura MUST se adaptar na hora, sem perder o que a pessoa preencheu em formulário e sem rolagem horizontal. Com zoom até 200% e fonte maior, nada MUST ser cortado, sobreposto ou quebrado.

**Padrões de tela**

- **RF-023**: Listas de cartões MUST usar grade com mais de uma coluna em tela larga e média, e uma coluna em tela pequena.
- **RF-024**: Tabelas e grades de trabalho (escalas, disponibilidade, escalas do Louvor, relatórios, aprovações, usuários) MUST usar a largura disponível, mostrar mais colunas e dados de uma vez, manter o cabeçalho visível ao rolar e permanecer legíveis; em tela pequena MUST manter a apresentação atual.
- **RF-025**: Formulários longos MUST usar colunas ou seções lado a lado em tela larga, e uma coluna em tela pequena.
- **RF-026**: Telas de leitura MUST manter largura de linha confortável e usar o restante da tela para informações e ações em uma coluna ao lado, sem faixas vazias sem função. Vídeos e fotos dos estudos MAY ocupar mais largura que o texto.
- **RF-027**: Janelas de confirmação e avisos MUST ter largura adequada à tela.

**Telas abrangidas**

- **RF-028**: Os padrões e a estrutura MUST valer para todas as áreas logadas (início, escalas, ministérios, disponibilidade, Louvor, informativos, estudos e quiz, aprovações, usuários e conta), para as telas de entrada, cadastro, recuperação de senha e situação da conta, para as páginas de termos e privacidade, e para a página pública de informativos e a leitura pública de cada informativo.

**Teclado, mouse e acessibilidade**

- **RF-029**: Em computador, todos os controles, inclusive o menu da pessoa e as abas, MUST ser operáveis só pelo teclado, em ordem lógica, com foco visível e sem armadilhas de foco.
- **RF-030**: Elementos clicáveis MUST mostrar resposta ao passar o mouse e ter descrição acessível. Em telas de toque, os alvos MUST continuar grandes.
- **RF-031**: Cabeçalhos e rótulos de tabela e a aba atual MUST ser anunciados corretamente por leitores de tela. A acessibilidade MUST seguir WCAG AA, como no restante do app.

**Tarefas de referência**

- **RF-032**: A partir da tela inicial, ler um informativo, abrir um estudo, ver a própria escala, responder a um pedido de troca e responder a uma consulta de disponibilidade MUST levar no máximo três toques ou cliques.
- **RF-033**: Para quem gerencia, criar uma escala, publicar um informativo, publicar um estudo, aprovar um pedido de entrada e gerar a escala do Louvor MUST levar no máximo quatro toques ou cliques a partir da tela inicial.

**Adequação do projeto**

- **RF-034**: O repositório MUST ganhar um guia curto de navegação e de padrões de tela (o que é cada destino, as regras de agrupamento e como usar cada padrão em tela pequena, média e larga), referenciado a partir do guia de estrutura do projeto.
- **RF-035**: A definição da navegação (destinos, abas, menu da pessoa, painel de atenção e quem vê o quê) MUST ficar em um único lugar, sem listas repetidas em várias telas.
- **RF-036**: As telas existentes MUST passar a usar os padrões de tela em vez de ajustes de largura próprios.
- **RF-037**: A verificação automática de telas MUST conferir, nos principais fluxos de cada área, a largura de celular e a de computador, e as tarefas de referência, mantendo o tempo total das verificações dentro do que o projeto já tem. Os testes existentes MUST ser atualizados para os novos caminhos.
- **RF-038**: Os indicadores de pendência MUST NOT aumentar de forma relevante o tempo de carregamento das telas.
- **RF-039**: Medições, exemplos e dados de teste MUST usar apenas dados fictícios.

### Entidades Principais

Esta funcionalidade não cria dados novos; trabalha sobre conceitos já existentes.

- **Destino de navegação**: item da navegação principal (nome, endereço, área que o destaca, pendências associadas). São cinco, iguais para todos os papéis.
- **Aba de seção**: item de navegação entre telas irmãs de uma área (nome, endereço, indicador de pendências, quem vê).
- **Item do menu da pessoa**: opção da conta ou da administração (nome, endereço, quem vê, quantidade de pendências quando houver).
- **Pendência**: algo que espera ação da pessoa (escala sem resposta, pedido de troca, consulta de disponibilidade, pedido de entrada, conta nova), com a tela onde a ação é feita. Calculada a partir de dados existentes, sem armazenamento novo.
- **Central**: tela de área (ministério, Louvor) com grupos nomeados de opções, filtrados pelo que a pessoa pode usar.
- **Pessoa, papéis, escalas, ministérios, informativos, estudos e quiz** (já existentes): suas regras de acesso não mudam.

## Critérios de Sucesso *(obrigatório)*

### Resultados Mensuráveis

- **CS-001**: Em 100% das telas logadas, a navegação principal mostra os mesmos cinco destinos com rótulos inteiros em 360 pixels, e a área atual está destacada por texto e forma.
- **CS-002**: Em testes com pessoas de cada papel, 100% das tarefas de referência de leitura e resposta são concluídas em até 3 toques ou cliques a partir da tela inicial, e 100% das tarefas de quem gerencia em até 4.
- **CS-003**: Em 100% dos endereços que funcionavam antes da funcionalidade, a mesma tela abre com a área correta destacada.
- **CS-004**: Em 1280 pixels de largura ou mais, nenhuma tela logada mostra o conteúdo como uma coluna estreita com faixas vazias sem função; em 1920 pixels, nenhuma se espalha além do limite máximo de largura.
- **CS-005**: Em 360, 768, 1280 e 1920 pixels e com zoom de 200%, 0 telas dos fluxos principais têm rolagem horizontal da página, conteúdo cortado, itens sobrepostos ou rótulos de navegação quebrados.
- **CS-006**: Em 100% das telas, o painel de atenção e os indicadores mostram apenas pendências reais da pessoa; sem pendências, nenhum indicador aparece.
- **CS-007**: Em 100% das tentativas de ver ou usar o que o papel não permite (itens do menu, ações de gerenciar, telas por endereço direto), o resultado é idêntico ao de antes da funcionalidade.
- **CS-008**: Todos os controles, inclusive menu da pessoa e abas, são operáveis só pelo teclado em ordem lógica e sem armadilha de foco, e o menu fecha com Esc devolvendo o foco, em 100% das telas verificadas.
- **CS-009**: Nenhuma área tem mais de sete opções no mesmo nível, e 100% das telas a mais de dois níveis de uma central têm trilha de volta.
- **CS-010**: Os indicadores de pendência não aumentam o tempo de carregamento das telas de forma perceptível (a diferença fica dentro da variação normal das medições feitas com dados fictícios).
- **CS-011**: A verificação automática cobre celular e computador nos principais fluxos de cada área e as tarefas de referência, passa por inteiro, e seu tempo total não ultrapassa o que o projeto já tem por mais de 25%.
- **CS-012**: Em um teste com pessoas reais (por exemplo, uma líder e um membro), todas encontram sem ajuda onde ver a própria escala, ler o último informativo e abrir um estudo, no celular e no computador.

## Premissas

- Esta funcionalidade depende das funcionalidades 001 a 011, já entregues; reorganiza onde as telas aparecem e como se apresentam, sem alterar regras, permissões, textos de conteúdo ou endereços. Nenhum dado novo é coletado, então a página de privacidade não muda.
- "Quem decide" abrange quem já aprova pedidos de entrada e contas novas pelas regras atuais; o item Pedidos e aprovações aparece para essa pessoa, e Usuários só para administradores.
- Os limites de 640 e 1024 pixels são aproximados; o plano pode ajustá-los conforme o comportamento real, mantendo as definições de tela pequena, média e larga.
- Em tela média, a escolha entre barra inferior e coluna lateral fica para o plano, desde que respeite RF-020.
- O limite máximo de largura do conteúdo, a quantidade de colunas das grades e a largura da coluna lateral são decididos no plano, com base na leitura confortável e nas telas existentes.
- O nome "Ministérios" na navegação principal leva à aba Meus ministérios por padrão; quem não participa de nenhum vê Todos os ministérios ou mensagem de vazio, conforme as regras atuais.
- As ações de gerenciar e criar informativos e estudos aparecem na própria área só para quem já tem essa permissão; a lista de gestão separada deixa de ser caminho de navegação, mas seu endereço continua funcionando.
- O indicador de pendências é calculado a partir de dados que o app já guarda e é atualizado quando a tela é aberta ou atualizada; não há avisos em tempo real nem notificações fora do app.
- As abas "arquivados" de Informativos e Estudos mostram o que já existe hoje como arquivado, com as mesmas regras de acesso.
- Em celular, a apresentação das tabelas e grades de trabalho permanece a atual; a mudança é para tela média e larga.
- Esta funcionalidade não adiciona recursos novos (busca global, atalhos de teclado personalizados, tema escuro, notificações, personalização da navegação por pessoa).
- A verificação automática pode reaproveitar as contas de teste e os dados fictícios que o projeto já usa; nenhum dado real é versionado.
- Nas tarefas de referência, contam-se os toques ou cliques de navegação e o que conclui a ação (por exemplo, "Salvar"); não se contam o preenchimento de campos nem a escolha de datas. Para que quem gerencia cumpra o limite de quatro, a página do ministério oferece diretamente as opções "Nova escala" e "Gerar escalas".
