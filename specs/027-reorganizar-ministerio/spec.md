# Especificação da Funcionalidade: Reorganizar a página do ministério (Escalas, Equipe e Ajustes)

**Branch da Funcionalidade**: `027-reorganizar-ministerio`

**Criada em**: 2026-12-12

**Status**: Rascunho

**Entrada**: Descrição do usuário: "Repaginar as páginas do ministério (com foco no Louvor) para ficarem claras e enxutas, em 3 abas: Escalas, Equipe e Ajustes. Hoje há nomes redundantes (Escalas e Nova escala lado a lado; Escalas automáticas, Gerar escalas e Louvor: escalas automáticas), a mesma pessoa é editada em vários lugares e a página do ministério mistura escalas, pedidos, participantes e administração."

## Objetivo

Quem lidera ou administra um ministério hoje encontra, na mesma tela, escalas, pedidos de entrada, participantes e administração, com nomes que parecem repetidos. Para mexer em uma pessoa, precisa visitar quatro telas (funções e aptidões, participantes, cadastros de apoio, disponibilidade). Esta funcionalidade reorganiza o ministério em **três abas** com um propósito cada uma: **Escalas** (o que acontece), **Equipe** (quem faz parte) e **Ajustes** (como o ministério funciona). Nenhuma regra de acesso muda: só a organização, os nomes e o caminho até cada tarefa.

## Definições

- **Aba**: cada uma das três divisões do ministério (Escalas, Equipe, Ajustes), no mesmo padrão das abas das outras áreas.
- **Quem gere**: administrador, ou líder daquele ministério. **Participante**: quem faz parte sem liderar.
- **Ministério com geração**: o que tem regras de geração de escalas (hoje, o Louvor). Os demais são "ministérios sem geração".
- **Gerar a partir da disponibilidade**: criar rascunhos de escala a partir de uma consulta de disponibilidade e das regras do ministério (hoje "Gerar escalas" e "Escalas automáticas"). O termo "escalas automáticas" deixa de existir na interface.
- **Resultado do mês**: conferência do mês, relatório de participações e limitações da última geração, reunidos numa só seção.
- **Painel da pessoa**: painel aberto ao tocar numa pessoa da Equipe, com tudo o que se faz sobre ela naquele ministério.

## Cenários de Usuário e Testes *(obrigatório)*

### História 1 - Entrar no ministério e saber o que fazer (Escalas)

Ao abrir um ministério, quem gere cai na aba **Escalas**. No topo, uma faixa curta de atenção mostra só o que espera ação, cada item levando direto ao lugar de resolver: escalas com vaga aberta, pedidos de entrada pendentes, consultas de disponibilidade abertas. Abaixo, as escalas próximas e as passadas. Há **um único botão "Nova escala"**, que oferece "Montar à mão" e, nos ministérios com geração, "Gerar a partir da disponibilidade". A lista de consultas de disponibilidade é um link da própria aba.

**Teste Independente**: Entrar como líder de um ministério com vagas abertas, pedidos e consulta aberta; conferir a faixa, a lista e o botão; repetir num ministério sem geração.

**Cenários de Aceitação**:

1. **Dado** um ministério com vaga aberta, pedido pendente e consulta aberta, **Quando** quem gere o abre, **Então** a aba Escalas mostra a faixa com os três itens, e tocar em cada um leva ao lugar onde se resolve.
2. **Dado** a aba Escalas, **Quando** quem gere toca em "Nova escala", **Então** escolhe entre "Montar à mão" e, só em ministério com geração, "Gerar a partir da disponibilidade".
3. **Dado** um ministério sem nada pendente, **Quando** a aba abre, **Então** não há faixa de atenção.
4. **Dado** um ministério sem geração, **Quando** se toca em "Nova escala", **Então** abre direto a montagem à mão, sem escolha.
5. **Dado** a aba Escalas, **Quando** a pessoa procura "Gerar escalas", "Escalas automáticas" ou "Louvor", **Então** esses nomes não existem na interface.

---

### História 2 - Gerar a partir da disponibilidade com menos passos (Escalas)

Em "Gerar a partir da disponibilidade", a consulta mais recente que ainda está aberta já vem escolhida; a pessoa pode trocar por outra. Se não houver consulta, a tela oferece criar uma. Terminada a geração, as limitações (o que não foi possível preencher e por quê) aparecem junto do resultado, e não numa tela à parte.

**Teste Independente**: Com duas consultas abertas, iniciar a geração e conferir a pré-seleção; sem consulta, conferir a oferta de criar.

**Cenários de Aceitação**:

1. **Dado** duas consultas abertas, **Quando** a pessoa inicia a geração, **Então** a mais recente já vem escolhida e ela vai direto às datas, podendo trocar a consulta.
2. **Dado** nenhuma consulta aberta, **Quando** inicia a geração, **Então** a tela diz isso e oferece criar uma consulta.
3. **Dado** uma geração concluída, **Quando** a pessoa vê o resultado, **Então** as limitações dessa geração aparecem ali, com data e motivo.

---

### História 3 - Acompanhar o mês num só lugar (Escalas, Resultado do mês)

Nos ministérios com geração, a aba Escalas tem a seção **Resultado do mês**, com as três visões do mês (conferência, relatório de participações e limitações da última geração) em uma só tela, alternadas por um controle simples. O aviso de pessoas sem sexo informado aparece aí e na Equipe, perto de quem pode agir.

**Teste Independente**: Abrir o resultado do mês num ministério com geração, percorrer as três visões; abrir num ministério sem geração.

**Cenários de Aceitação**:

1. **Dado** um ministério com geração, **Quando** a pessoa abre "Resultado do mês", **Então** vê conferência, relatório e limitações numa só tela, trocando entre elas sem sair dela.
2. **Dado** um ministério sem geração, **Quando** a aba Escalas abre, **Então** não há "Resultado do mês".
3. **Dado** pessoas com aptidão vocal ou de ministro sem sexo informado, **Quando** quem gere abre o Resultado do mês, **Então** vê o aviso com o número de pessoas e um caminho direto para a Equipe filtrada por elas.

---

### História 4 - Gerenciar as pessoas numa só tela (Equipe)

A aba **Equipe** lista todas as pessoas do ministério numa lista compacta: nome, papel (líder ou participante), aptidões como etiquetas e contato. Tocar numa pessoa abre o **painel da pessoa**, onde quem gere faz tudo sobre ela: marcar as aptidões, promover ou rebaixar, abrir o WhatsApp e remover. Nos ministérios com geração, o painel também traz grupo familiar, dependências, exceções de acúmulo da pessoa e um selo "sexo informado" ou "sexo não informado". No topo, os pedidos de entrada pendentes aparecem como aviso ("3 pedidos de entrada") que abre a decisão de cada um; adicionar pessoa e gerenciar as funções do ministério ficam na própria aba.

**Teste Independente**: Como líder, marcar uma aptidão, promover uma pessoa e aprovar um pedido sem sair da aba; repetir como participante comum.

**Cenários de Aceitação**:

1. **Dado** um ministério com 30 pessoas, **Quando** quem gere abre a Equipe, **Então** vê todas em lista compacta (cada uma em uma linha), com busca, sem rolar por formulários.
2. **Dado** uma pessoa da lista, **Quando** quem gere toca nela, **Então** o painel abre com aptidões, papel, contato e remover; alterar uma aptidão e salvar atualiza as etiquetas da linha.
3. **Dado** um ministério com geração, **Quando** o painel abre, **Então** também mostra grupo familiar, dependências, exceções de acúmulo e o selo de sexo; num ministério sem geração esses campos não existem.
4. **Dado** pedidos de entrada pendentes, **Quando** a Equipe abre, **Então** o aviso do topo mostra quantos são e permite aprovar ou recusar ali mesmo.
5. **Dado** a Equipe, **Quando** quem gere toca em "Adicionar pessoa", **Então** busca entre as pessoas aprovadas e inclui no ministério.
6. **Dado** a Equipe, **Quando** quem gere toca em "Gerenciar funções", **Então** cria, renomeia e desativa as funções do ministério sem trocar de aba.
7. **Dado** um participante comum, **Quando** abre a Equipe, **Então** vê a lista só para leitura (sem painel de gestão, sem contato, sem pedidos), como já é hoje.
8. **Dado** ministério desativado, **Quando** a Equipe abre, **Então** tudo é só leitura.

---

### História 5 - Ajustar o ministério (Ajustes)

A aba **Ajustes**, só para quem gere, reúne: nome e descrição curta (só o administrador altera; o líder vê); nos ministérios com geração, as regras de geração (versão vigente e em edição, publicar, testar) e as exceções de acúmulo; e, só para o administrador, desativar (ou reativar) o ministério. Ações raras das regras (histórico, importar, exportar) ficam atrás de um "Mais", em vez de várias telas soltas.

**Teste Independente**: Como administrador, trocar o nome, abrir as regras, usar "Mais" e desativar; como líder, conferir que desativar não aparece.

**Cenários de Aceitação**:

1. **Dado** um líder, **Quando** abre Ajustes, **Então** vê nome e descrição só para leitura (quem altera é o administrador, como hoje) e não vê "Desativar".
2. **Dado** o administrador, **Quando** abre Ajustes, **Então** vê também desativar (com o aviso de quantas escalas futuras serão canceladas) ou, se desativado, reativar.
3. **Dado** um ministério com geração, **Quando** a pessoa abre as regras, **Então** vê a versão vigente e a em edição e consegue testar e publicar; histórico, importar e exportar aparecem em "Mais".
4. **Dado** um participante comum, **Quando** abre o ministério, **Então** a aba Ajustes não aparece.
5. **Dado** um ministério sem geração, **Quando** quem gere abre Ajustes, **Então** vê só nome, descrição e desativar.

---

### História 6 - Endereços antigos continuam funcionando

Quem tem um link ou atalho das telas antigas (funções e aptidões, painel do Louvor, gerar, conferência, relatório, limitações, cadastros de apoio, regras) chega à tela equivalente da nova organização, sem erro.

**Teste Independente**: Abrir cada endereço antigo, com quem gere e com participante comum.

**Cenários de Aceitação**:

1. **Dado** cada endereço antigo, **Quando** aberto por quem gere, **Então** leva à aba e à seção que hoje cumprem aquele papel.
2. **Dado** um endereço antigo aberto por quem não gere, **Quando** carrega, **Então** a resposta é a mesma de antes ("não encontrado"), sem revelar nada.

---

### Casos de Borda

- Pessoa que lidera mais de um ministério vê cada um com suas abas; o que ela pode fazer num ministério não vale em outro.
- Administrador que não participa do ministério vê as três abas e gere tudo, sem ser listado na Equipe.
- Quem ainda não participa vê só o ministério (nome, descrição e "Participar"), sem abas de gestão, como hoje.
- Ministério desativado: abas em leitura; só o administrador reativa, em Ajustes.
- Ministério com geração mas sem regras publicadas ainda se comporta como "com geração"; a seção de regras explica o que falta.
- Pessoa sem nenhuma aptidão aparece na lista com a indicação "sem aptidões".
- Lista com muitas pessoas: busca e "Mostrar mais" como nas demais listas de pessoas.
- Quem tem a tela aberta durante a mudança vê a nova organização no próximo carregamento.
- A faixa de atenção some quando as pendências somem; nunca mostra "0".

## Requisitos *(obrigatório)*

### Requisitos Funcionais

- **RF-001**: O ministério deve ter três abas: **Escalas** (tela inicial), **Equipe** e **Ajustes**; **Ajustes** só aparece para quem gere.
- **RF-002**: A aba Escalas deve mostrar uma faixa de atenção com escalas de vaga aberta, pedidos de entrada pendentes e consultas abertas (os dois últimos só para quem gere), cada item levando direto a onde se resolve; sem pendências, a faixa não aparece.
- **RF-003**: A aba Escalas deve listar as escalas próximas e as passadas, como hoje.
- **RF-004**: Deve existir **um único** botão "Nova escala" por tela, que oferece "Montar à mão" e, nos ministérios com geração, "Gerar a partir da disponibilidade"; sem geração, vai direto à montagem à mão.
- **RF-005**: Os nomes "Escalas automáticas", "Gerar escalas", "Louvor: escalas automáticas" e "Cadastros de apoio" não devem existir na interface; o mesmo caminho nunca tem dois nomes.
- **RF-006**: Em "Gerar a partir da disponibilidade", a consulta aberta mais recente deve vir pré-escolhida e poder ser trocada; sem consulta aberta, a tela oferece criar uma.
- **RF-007**: As limitações da última geração devem aparecer junto do resultado da geração e na seção "Resultado do mês".
- **RF-008**: Nos ministérios com geração, a aba Escalas deve ter "Resultado do mês" com conferência, relatório de participações e limitações numa só tela; sem geração, a seção não existe.
- **RF-009**: A lista de consultas de disponibilidade do ministério deve ser acessível por link na aba Escalas, para quem gere.
- **RF-010**: A aba Equipe deve listar as pessoas do ministério em lista compacta com busca, mostrando nome, papel, aptidões (etiquetas) e, para quem gere, contato.
- **RF-011**: Quem gere deve poder, pelo painel da pessoa e sem sair da aba: marcar aptidões (principal, secundária ou nenhuma), promover ou rebaixar, abrir o WhatsApp e remover.
- **RF-012**: Nos ministérios com geração, o painel da pessoa deve permitir também editar grupo familiar, dependências e exceções de acúmulo dela, e mostrar o selo "sexo informado" ou "sexo não informado" (somente leitura; o sexo continua sendo informado pela própria pessoa).
- **RF-013**: Os pedidos de entrada pendentes devem aparecer como aviso no topo da Equipe, com aprovar e recusar ali mesmo, só para quem gere.
- **RF-014**: "Adicionar pessoa" e "Gerenciar funções" (criar, renomear, desativar) devem estar na aba Equipe, só para quem gere.
- **RF-015**: O aviso de pessoas com aptidão vocal ou de ministro sem sexo informado deve aparecer na Equipe e no Resultado do mês, com acesso direto à lista dessas pessoas.
- **RF-016**: Participante comum deve ver Escalas e Equipe só para leitura, com os mesmos limites de hoje (sem contato, sem pedidos, sem edição).
- **RF-017**: A aba Ajustes deve reunir: nome e descrição (alterados só pelo administrador, como hoje; o líder vê); nos ministérios com geração, regras de geração (vigente, em edição, testar, publicar) e exceções de acúmulo gerais; para o administrador, desativar (com o aviso das escalas futuras que serão canceladas) e reativar.
- **RF-018**: Histórico, importar e exportar das regras devem ficar atrás de uma ação "Mais" nas regras, e não como telas soltas no menu do ministério.
- **RF-019**: Quem ainda não participa deve ver apenas nome, descrição e "Participar deste ministério" (ou o pedido pendente), sem abas de gestão.
- **RF-020**: Os endereços antigos das telas reorganizadas devem levar à tela equivalente da nova organização; para quem não gere, a resposta continua "não encontrado".
- **RF-021**: Nenhuma regra de acesso muda: quem lê e quem altera cada dado continua sendo decidido pelo banco; a organização só esconde ou mostra.
- **RF-022**: Os ministérios sem geração devem ter a mesma estrutura de três abas, apenas sem o que depende de geração.
- **RF-023**: A navegação (rótulos, trilha de volta e mapa de telas) e a documentação viva devem refletir a nova organização.
- **RF-024**: Mudar uma aptidão, um papel ou uma exceção deve continuar gerando os mesmos efeitos de antes (escalas, geração, notificações).

### Entidades-Chave

- **Ministério**: nome, descrição, situação (ativo ou desativado) e se tem geração. Sem campos novos.
- **Participação**: a pessoa no ministério e seu papel (líder ou participante). Sem campos novos.
- **Aptidão, grupo familiar, dependência e exceção de acúmulo**: dados da pessoa naquele ministério, hoje em telas separadas; passam a ser editados pelo painel da pessoa.
- **Pedido de entrada**: decisão pendente de entrada no ministério. Sem mudança.

## Critérios de Sucesso *(obrigatório)*

### Resultados Mensuráveis

- **SC-001**: Quem gere chega à tela de qualquer tarefa do ministério (nova escala, gerar, conferir o mês, editar uma pessoa, mudar uma regra, desativar) em no máximo **3 toques** a partir da lista de ministérios; a confirmação de uma ação já é a tarefa em si.
- **SC-002**: Marcar a aptidão de uma pessoa exige abrir **uma única tela** (a Equipe), sem trocar de página, e leva no máximo 4 toques.
- **SC-003**: A tela inicial do ministério mostra no máximo **quatro blocos** (cabeçalho, faixa de atenção, abas e lista de escalas), e a faixa só aparece quando há pendência.
- **SC-004**: Numa lista de 30 pessoas, a Equipe cabe em **menos de duas telas de celular** de rolagem (cada pessoa em uma linha).
- **SC-005**: Nenhuma tela mostra "escalas automáticas", "Gerar escalas" nem "Cadastros de apoio", e o mesmo destino nunca tem dois nomes.
- **SC-006**: Todos os endereços antigos das telas reorganizadas abrem a tela equivalente, sem erro, para quem gere; os mesmos endereços continuam "não encontrado" para quem não gere.
- **SC-007**: Quem gere o Louvor consegue iniciar a geração (consulta já escolhida) em **2 toques** a partir da aba Escalas.
- **SC-008**: A suíte de testes (unitários, integração, banco e e2e, em celular e computador) passa inteira; os testes de acesso continuam inteiros e sem alteração de comportamento.

## Premissas

- Os endereços antigos são redirecionados porque o usuário pediu, mesmo que ainda haja poucos links em uso.
- O guia de navegação limita as abas a três por área; por isso Disponibilidade, Resultado do mês e Funções entram como seção, link ou ação dentro das abas, e não como abas.
- Pedidos de entrada continuam também em "Pedidos e aprovações" no menu da pessoa; a Equipe mostra só os do ministério aberto.
- O sexo continua sendo informado pela própria pessoa (cadastro e Minha conta); a Equipe só mostra o selo.
- "Exceções de acúmulo" têm duas visões: as da pessoa, no painel dela; e a lista geral, em Ajustes.
- O texto das telas das regras (obrigatórias e preferências) e o motor de geração não mudam.
- Ministério desativado continua legível para quem já via, e só o administrador o reativa.
