# Especificação da Funcionalidade: Histórico de atividades

**Branch da Funcionalidade**: `029-historico-atividades`

**Criada em**: 2026-12-16

**Status**: Rascunho

**Entrada**: Descrição do usuário: "Histórico de atividades: registrar automaticamente tudo o que é feito no app (quem fez, quando, o quê e em qual item), para que a administração e a liderança descubram o que aconteceu (por exemplo, quem apagou um estudo) e tenham prestação de contas e segurança. O histórico só se lê: ninguém consegue alterá-lo nem apagá-lo pelo app."

## Objetivo

Hoje, se um estudo some ou uma escala muda, ninguém consegue dizer quem fez nem quando. Esta funcionalidade cria um **histórico de atividades**: cada criação, alteração, exclusão, publicação, cancelamento, aprovação, recusa e entrada no app deixa uma anotação com autor, momento, área, item e ministério. Administradores consultam tudo; líderes consultam os ministérios que lideram. O histórico **só se lê**: nem administradores conseguem alterá-lo ou apagá-lo, e uma atividade que não consegue ser anotada não acontece. O que o app promete manter privado (reações, presenças, conclusões, respostas de quiz) e valores sensíveis (telefone, sexo, senhas, códigos, chaves) nunca entram.

## Definições

- **Atividade**: ação feita no app que cria, altera, exclui, publica, cancela, aprova, recusa ou muda a situação de algo, ou uma entrada no app.
- **Registro**: a anotação de uma atividade no histórico.
- **Autor**: a pessoa que fez a atividade, ou "Sistema" quando foi uma rotina automática (geração de escalas, limpeza de notificações antigas).
- **Área**: a parte do app a que a atividade pertence: Escalas, Louvor, Disponibilidade, Estudos, Quiz, Trilhas, Avisos, Agenda, Ministérios e equipe, Contas e aprovações, Perfil, Notificações e preferências, Relatórios.
- **Item**: o objeto afetado (um estudo, uma escala, um evento, um ministério, uma conta...).
- **Quem consulta**: administradores (tudo) e líderes (apenas as áreas e itens dos ministérios que lideram).
- **Prazo de guarda**: 24 meses; registros mais antigos deixam de existir.
- **Lote**: operação que afeta muitos itens de uma vez (por exemplo, gerar uma escala inteira).

## Cenários de Usuário e Testes *(obrigatório)*

### História 1 - Descobrir quem fez o quê

Uma pessoa da administração percebe que um estudo sumiu. Abre "Histórico de atividades", no menu da pessoa ao lado de "Relatórios", e vê a lista agrupada por dia, mais recente primeiro. Cada linha diz em português claro o que aconteceu ("Maria Souza excluiu o estudo 'Romanos 8'"), com hora, área e ministério. Ao tocar na linha, abre o detalhe com o antes e o depois.

**Por que esta história**: é o motivo da funcionalidade; sem ela, nada mais tem valor.

**Teste Independente**: Excluir um estudo como uma pessoa, entrar como administrador e achar a linha com o nome do estudo, o autor e a hora de Brasília.

**Cenários de Aceitação**:

1. **Dado** um estudo excluído por uma pessoa, **Quando** o administrador abre o histórico, **Então** vê "<nome> excluiu o estudo '<título>'" no dia certo, com hora, área e ministério (quando houver).
2. **Dado** que o estudo não existe mais, **Quando** a linha é aberta, **Então** o detalhe ainda mostra o título e os dados básicos que ele tinha.
3. **Dado** uma alteração de campos, **Quando** o detalhe abre, **Então** mostra cada campo com o valor antes e o valor depois.
4. **Dado** uma alteração em texto longo (conteúdo de estudo, descrição), **Quando** o detalhe abre, **Então** mostra "alterou o texto", sem repetir o texto inteiro.
5. **Dado** uma participante comum, **Quando** tenta abrir a tela ou o endereço dela, **Então** recebe a mesma resposta de uma tela que não existe, e o item não aparece no menu.

---

### História 2 - Nada acontece sem deixar rastro

Toda criação, alteração e exclusão de conteúdo e de configuração, em todas as áreas, é anotada no mesmo instante da ação. Se a anotação falhar, a ação não acontece e a pessoa vê uma mensagem de erro clara.

**Por que esta história**: um histórico com buracos não presta contas; o pedido é "nada é feito sem deixar rastro".

**Teste Independente**: Impedir a anotação (simulando falha) e tentar excluir um estudo; o estudo continua lá e a mensagem aparece. Em seguida, fazer uma ação em cada área e conferir o registro.

**Cenários de Aceitação**:

1. **Dado** uma ação em qualquer área (criar, alterar, excluir, publicar, cancelar, aprovar, recusar), **Quando** ela termina com sucesso, **Então** existe exatamente um registro dela, com autor, papel que o autor tinha na hora, data e hora, área, ação, item (tipo e nome legível) e ministério.
2. **Dado** que o registro falha, **Quando** a pessoa faz a ação, **Então** nada é alterado e ela vê uma mensagem de erro em português.
3. **Dado** uma rotina automática (gerar escalas, limpar notificações antigas), **Quando** ela roda, **Então** o autor é "Sistema".
4. **Dado** uma operação em lote, **Quando** termina, **Então** há um registro resumido ("gerou a escala de dezembro: 35 vagas"), não dezenas de linhas.
5. **Dado** a hora da atividade, **Quando** o registro é criado, **Então** vale a hora do servidor, nunca a informada pelo aparelho.
6. **Dado** uma entrada no app, **Quando** a pessoa faz login, **Então** há um registro com a categoria do aparelho (celular ou computador), sem endereço de rede e sem o texto completo do navegador.

---

### História 3 - Líderes consultam o que é do seu ministério

Uma pessoa que lidera um ministério abre o mesmo histórico e vê apenas atividades dos ministérios que lidera: escalas, equipe, agenda do ministério e conteúdos do ministério. Ao deixar de liderar, perde o acesso na hora.

**Por que esta história**: liderança também precisa saber quem mexeu na escala, mas não deve ver o resto da igreja.

**Teste Independente**: Com duas líderes de ministérios diferentes e um administrador, conferir o que cada uma vê; remover a liderança e recarregar.

**Cenários de Aceitação**:

1. **Dado** uma líder do ministério A, **Quando** abre o histórico, **Então** só vê atividades do ministério A.
2. **Dado** uma atividade de outro ministério ou de área geral (contas, entradas no app), **Quando** a líder tenta abri-la pelo endereço, **Então** recebe a resposta de tela inexistente.
3. **Dado** que a pessoa deixa de liderar, **Quando** recarrega, **Então** a opção some do menu e o acesso é negado na hora.
4. **Dado** uma líder, **Quando** usa o filtro por pessoa, **Então** só aparecem autores de atividades que ela pode ver.
5. **Dado** uma líder, **Quando** olha a tela, **Então** não há botão de baixar planilha.

---

### História 4 - Filtrar e achar rápido

A lista tem filtros que se combinam: pessoa (autor), área, ação (criou, alterou, excluiu, publicou, cancelou, aprovou, entrou), ministério, período e texto do item. A lista é paginada. A tela diz desde quando o histórico existe e, se o filtro não achar nada, diz isso.

**Teste Independente**: Combinar autor, área e período e conferir o resultado; limpar os filtros; buscar um título.

**Cenários de Aceitação**:

1. **Dado** vários filtros escolhidos, **Quando** a lista atualiza, **Então** só aparecem atividades que atendem a todos.
2. **Dado** um filtro sem resultados, **Quando** a lista atualiza, **Então** aparece "Nenhuma atividade encontrada" com o jeito de limpar os filtros.
3. **Dado** a tela aberta, **Quando** a pessoa olha o topo, **Então** lê "histórico desde <data>" e o prazo de guarda de 24 meses.
4. **Dado** muitos registros, **Quando** a pessoa rola até o fim, **Então** vê o período recente primeiro e carrega mais sob demanda.
5. **Dado** os filtros aplicados, **Quando** a pessoa recarrega ou compartilha o endereço, **Então** a tela abre com os mesmos filtros.

---

### História 5 - Ver o histórico de um item a partir da gestão

Nas páginas de gestão de estudo, escala, evento, informativo, trilha e ministério há "Ver histórico deste item", que abre o histórico já filtrado para aquele item. O botão só aparece para quem pode consultar o histórico daquele item.

**Teste Independente**: Abrir um estudo na gestão, tocar no botão e conferir que só aparecem atividades dele.

**Cenários de Aceitação**:

1. **Dado** quem gerencia o item e pode consultar, **Quando** abre a gestão, **Então** vê "Ver histórico deste item".
2. **Dado** o botão tocado, **Quando** a tela abre, **Então** o filtro de item já está aplicado e pode ser removido.
3. **Dado** quem gerencia o item mas não consulta o histórico daquela área, **Quando** abre a gestão, **Então** o botão não aparece.
4. **Dado** um item já excluído, **Quando** o histórico dele é aberto pelo endereço, **Então** as atividades antigas continuam legíveis.

---

### História 6 - Administradores baixam o resultado em planilha

Administradores podem baixar o resultado do filtro atual em planilha (CSV). O próprio download também vira um registro.

**Teste Independente**: Filtrar, baixar e conferir as linhas; ver o registro do download.

**Cenários de Aceitação**:

1. **Dado** um filtro aplicado, **Quando** o administrador baixa, **Então** a planilha tem as mesmas atividades do filtro, com as mesmas colunas e a hora de Brasília.
2. **Dado** o download, **Quando** ele termina, **Então** aparece um registro "baixou a planilha do histórico" com o resumo do filtro.
3. **Dado** valores que começam com símbolos de fórmula, **Quando** a planilha é aberta, **Então** nenhum é executado como fórmula.
4. **Dado** uma líder, **Quando** tenta o endereço do download, **Então** recebe a resposta de tela inexistente.

---

### História 7 - O histórico não pode ser alterado nem por quem administra

Ninguém altera ou apaga registros pelo app, nem administradores, e a regra vale também por acesso direto ao servidor.

**Teste Independente**: Tentar editar e apagar um registro como administrador, pelo app e pelo acesso direto à API; ambos falham.

**Cenários de Aceitação**:

1. **Dado** um administrador, **Quando** tenta alterar ou apagar um registro por qualquer caminho, **Então** é recusado e o registro permanece igual.
2. **Dado** uma pessoa autenticada qualquer, **Quando** tenta criar um registro por acesso direto, **Então** é recusada: só as ações do próprio app anotam.
3. **Dado** a única rotina que remove registros, **Quando** roda, **Então** apaga só os mais antigos que 24 meses.

---

### História 8 - Privacidade das pessoas

As atividades que a própria pessoa fez entram na cópia de "Meus dados". Quando uma conta é excluída, os registros ficam até o fim do prazo, mas o autor aparece como "Conta excluída", sem e-mail, telefone ou ligação com a pessoa. A página de privacidade explica o histórico.

**Teste Independente**: Baixar "Meus dados" de uma conta com atividades; excluir uma conta e conferir como o autor aparece.

**Cenários de Aceitação**:

1. **Dado** uma pessoa com atividades, **Quando** baixa "Meus dados", **Então** a cópia traz as atividades que ela fez (sem as de outras pessoas).
2. **Dado** uma conta excluída, **Quando** o histórico é consultado, **Então** as atividades dela mostram "Conta excluída" e nenhum dado que identifique a pessoa.
3. **Dado** uma pessoa citada dentro de um item (por exemplo, "escalou Pessoa 12"), **Quando** a conta dela é excluída, **Então** o nome some desse texto também.
4. **Dado** a página de privacidade, **Quando** a pessoa a lê, **Então** vê o histórico, a finalidade (segurança e prestação de contas da igreja), quem consulta e os 24 meses.
5. **Dado** um registro com mais de 24 meses, **Quando** a limpeza automática roda, **Então** ele deixa de existir e a tela mostra a nova data de início.

---

### História 9 - Nenhuma funcionalidade futura nasce sem histórico

Uma verificação automática falha se uma tabela ou ação nova do app não estiver coberta pelo histórico nem marcada como "não registrada" com o motivo, como já ocorre com o registro de dados pessoais. A regra é descrita no `CONTRIBUTING.md` e em `docs/estrutura.md`.

**Teste Independente**: Acrescentar uma tabela de mentira sem cobertura e ver a verificação falhar; marcá-la com motivo e ver passar.

**Cenários de Aceitação**:

1. **Dado** uma tabela nova sem cobertura, **Quando** a verificação roda, **Então** falha e diz qual tabela.
2. **Dado** uma tabela marcada como "não registrada" sem motivo, **Quando** a verificação roda, **Então** falha.
3. **Dado** uma tabela coberta ou marcada com motivo, **Quando** a verificação roda, **Então** passa.
4. **Dado** o `CONTRIBUTING.md` e `docs/estrutura.md`, **Quando** alguém os lê, **Então** acha a regra e o que fazer ao criar uma funcionalidade.

---

### História 10 - Celular e computador

No celular, a lista é uma coluna de cartões com os filtros numa folha aberta por um botão. No computador, uma tabela com filtros fixos ao lado. A tela carrega o período recente primeiro e o resto sob demanda, com a identidade visual e o esqueleto de carregamento padrão.

**Teste Independente**: Abrir a tela em 360 px e em 1280 px, filtrar, abrir um detalhe.

**Cenários de Aceitação**:

1. **Dado** o celular, **Quando** a tela abre, **Então** vê cartões em coluna e um botão "Filtros" que abre uma folha; não há rolagem horizontal.
2. **Dado** o computador, **Quando** a tela abre, **Então** vê tabela com filtros fixos ao lado.
3. **Dado** a tela carregando, **Quando** o conteúdo ainda não chegou, **Então** aparece o esqueleto padrão.
4. **Dado** o tema escuro, **Quando** a tela abre, **Então** segue o tema como as demais.

---

### Casos de Borda

- Pessoa com nome mudado depois: o histórico mostra o nome atual dela (o registro não copia o nome, só a liga à conta; assim, excluir a conta apaga a ligação).
- Autor sem nome (conta recusada ou removida): "Conta excluída" ou "Sistema", nunca vazio.
- Item com nome muito longo: o texto da linha corta com reticências e o detalhe mostra inteiro.
- Item sem ministério (por exemplo, uma conta): a coluna Ministério fica vazia e só administradores veem.
- Ministério renomeado ou excluído: o registro guarda o nome da hora e, se for excluído, as atividades antigas continuam visíveis a administradores; líderes só enxergam enquanto lideram o ministério.
- Ação que altera vários campos ao mesmo tempo: um único registro com todos os campos.
- Alteração sem mudança real (salvar sem mexer): não gera registro.
- Duas pessoas agindo ao mesmo tempo: cada ação gera seu registro, sem perda nem duplicação.
- Entrada repetida por renovação automática da sessão: não conta como nova entrada.
- Relógio errado no aparelho: o histórico mostra a hora do servidor.
- Período sem atividade: a tela diz que não há atividades no período.
- Texto do item buscado com acentos ou caixa diferente: a busca os ignora.
- Pessoa que ganha a liderança: passa a ver as atividades do ministério desde o início do histórico, incluindo as anteriores à liderança.
- Edição de campos que são segredo (senha, código, chave): o registro diz que foi alterado, sem valor.
- Atividade de conta recusada ou pendente: aparece só para administradores.
- Exclusão em cascata (excluir ministério leva escalas junto): um registro resumido da exclusão do ministério com a contagem do que foi junto.
- Falha do registro numa rotina automática: a rotina não conclui e tenta de novo na próxima execução.

## Requisitos *(obrigatório)*

### Requisitos Funcionais

**O que é registrado**

- **RF-001**: Toda criação, alteração e exclusão de conteúdo e de configuração, em todas as áreas, feita por qualquer pessoa ou pelo sistema, deve gerar um registro.
- **RF-002**: Cada registro deve guardar o autor e o papel que ele tinha na hora, a data e hora (fuso de Brasília), a área, a ação, o item (tipo e nome legível) e o ministério, quando houver.
- **RF-003**: Exclusões devem guardar o nome e os dados básicos do item, de modo que o registro continue legível depois que o item deixa de existir.
- **RF-004**: Em alterações, o registro deve mostrar o que mudou, campo a campo, com o valor antes e depois; textos longos devem aparecer como "alterou o texto", sem o texto inteiro.
- **RF-005**: Também devem ser registrados: entrada no app (categoria do aparelho, celular ou computador), aprovação e recusa de contas, mudança de papel e de liderança, entrada e saída de ministérios, publicações e cancelamentos, geração de escalas e o download da cópia de "Meus dados".
- **RF-006**: Operações em lote devem gerar um registro resumido, não um por item.
- **RF-007**: O registro deve ser feito junto com a atividade, de modo que, se o registro falhar, a atividade não aconteça e a pessoa veja uma mensagem de erro em português.
- **RF-008**: A data e hora do registro devem ser sempre as do servidor.
- **RF-009**: Salvar sem alterar nenhum valor não deve gerar registro.

**O que não é registrado**

- **RF-010**: Reações e confirmações de presença da agenda, conclusões de estudo e de trilha, respostas e tentativas de quiz não devem aparecer individualmente; no máximo entram contagens que não identificam pessoas.
- **RF-011**: Valores de telefone, sexo, senhas, códigos e chaves nunca devem entrar no histórico, nem como antes nem como depois; aparece só o fato de ter sido alterado.
- **RF-012**: Leitura de telas, buscas e cada envio de notificação não devem ser registrados; ficam registradas a configuração e as rotinas do sistema.
- **RF-013**: Não se deve guardar endereço de rede nem o texto completo do navegador.

**Consulta**

- **RF-014**: Deve existir a tela "Histórico de atividades", no menu da pessoa ao lado de "Relatórios", visível só a quem consulta.
- **RF-015**: Cada atividade deve aparecer em uma linha em português claro, agrupada por dia, com hora, área e ministério; tocar abre o detalhe com o antes e o depois.
- **RF-016**: A lista deve ter filtros combináveis por pessoa, área, ação, ministério, período e texto do item, e deve ser paginada; os filtros valem pelo endereço da tela.
- **RF-017**: As páginas de gestão de estudo, escala, evento, informativo, trilha e ministério devem ter "Ver histórico deste item", que abre o histórico já filtrado, só para quem pode consultá-lo.
- **RF-018**: Administradores devem poder baixar o resultado do filtro em CSV; o download deve ser registrado.
- **RF-019**: Líderes devem ver só atividades dos ministérios que lideram (escalas, equipe, agenda do ministério e conteúdos do ministério); perder a liderança tira o acesso na hora.
- **RF-020**: A tela deve mostrar o período coberto ("histórico desde <data>"), o prazo de guarda e, quando o filtro não achar nada, dizer isso.

**Segurança**

- **RF-021**: Ninguém, inclusive administradores, deve conseguir alterar ou apagar registros, pelo app ou por acesso direto ao servidor; só a limpeza do prazo de guarda remove registros.
- **RF-022**: Ninguém deve conseguir criar registros por acesso direto; só as ações do app anotam.
- **RF-023**: Participantes comuns não veem o histórico geral; quem não pode ver uma atividade recebe a mesma resposta de uma tela que não existe.

**Privacidade**

- **RF-024**: O histórico deve constar no registro de dados pessoais, com a finalidade declarada (segurança e prestação de contas da igreja), e a página de privacidade deve ser atualizada no mesmo PR.
- **RF-025**: As atividades feitas pela própria pessoa devem entrar na cópia de "Meus dados".
- **RF-026**: Registros com mais de 24 meses devem ser apagados automaticamente.
- **RF-027**: Quando uma conta é excluída, os registros ficam até o fim do prazo, mas o autor passa a aparecer como "Conta excluída", sem e-mail, telefone ou qualquer ligação com a pessoa; nomes dessa pessoa citados dentro dos registros também deixam de aparecer.

**Cobertura**

- **RF-028**: Uma verificação automática deve falhar se uma tabela ou ação nova do app não estiver coberta pelo histórico nem marcada como "não registrada" com o motivo.
- **RF-029**: A regra deve estar descrita no `CONTRIBUTING.md` e em `docs/estrutura.md`.

**Uso**

- **RF-030**: No celular, a lista deve ser uma coluna de cartões com filtros numa folha aberta por um botão; no computador, uma tabela com filtros fixos ao lado.
- **RF-031**: A tela deve carregar o período recente primeiro e o resto sob demanda, com a identidade visual e o esqueleto de carregamento padrão, no tema claro e no escuro.

### Entidades-Chave

- **Registro de atividade**: uma anotação imutável com autor (pessoa, "Sistema" ou "Conta excluída"), papel do autor na hora, momento, área, ação, tipo e nome do item, ministério (quando houver), resumo em português e o que mudou (campos com antes e depois, sem valores sensíveis).
- **Cobertura do histórico**: a lista, mantida no repositório, de cada tabela e ação do app com o motivo de estar registrada ou de não estar.
- Autor, ministério e item são referências por nome da hora; o registro não depende de o item ou o ministério continuarem existindo.

## Critérios de Sucesso *(obrigatório)*

### Resultados Mensuráveis

- **SC-001**: Em até 3 toques a partir do menu, a administração chega ao registro de uma exclusão feita há mais de uma semana e lê quem, quando e o quê.
- **SC-002**: Em 100% das ações de criar, alterar, excluir, publicar, cancelar, aprovar e recusar de todas as áreas, existe exatamente um registro correspondente; em 100% dos casos de falha do registro a ação não acontece.
- **SC-003**: Nenhum registro contém valor de telefone, sexo, senha, código ou chave, nem identifica quem reagiu, confirmou presença, concluiu ou respondeu quiz, conferido por varredura automática do que foi gravado.
- **SC-004**: Nenhuma tentativa de alterar, apagar ou criar registro por pessoa autenticada, inclusive administradora, por qualquer caminho, tem sucesso.
- **SC-005**: Uma líder nunca vê atividade de ministério que não lidera, e perde o acesso em no máximo a próxima carga de tela depois de deixar a liderança.
- **SC-006**: Com 50 mil registros, a primeira página (período recente) aparece em menos de 2 segundos em conexão móvel comum, e aplicar um filtro leva menos de 2 segundos.
- **SC-007**: A planilha tem exatamente as linhas do filtro e abre sem erro em planilhas comuns; o download gera registro em 100% das vezes.
- **SC-008**: Após excluir uma conta, em 100% dos registros dela não resta nome, e-mail nem telefone da pessoa, e o autor aparece como "Conta excluída".
- **SC-009**: Com uma tabela nova sem cobertura, a verificação automática falha em 100% dos casos e passa quando ela é coberta ou justificada.
- **SC-010**: Em 320, 360, 768, 1024 e 1920 px, a tela não tem rolagem horizontal e o detalhe é legível; no tema escuro os contrastes seguem o mínimo do app.
- **SC-011**: Nenhuma funcionalidade existente piora de tempo de resposta perceptível ao salvar (diferença menor que 0,3 s por ação) e a suíte de testes passa inteira.
- **SC-012**: A cópia de "Meus dados" traz as atividades da própria pessoa e nenhuma de outra.

## Premissas

- O histórico começa quando a funcionalidade entra no ar: atividades anteriores não são reconstruídas, e a tela avisa a data de início.
- Quem consulta é definido pelo papel e pela liderança atuais; "áreas gerais" (contas, aprovações, entradas no app, perfil, notificações do sistema) são só da administração.
- Atividades de uma pessoa sobre o próprio perfil e preferências ficam na área "Perfil" e "Notificações e preferências", visíveis só à administração e à própria pessoa em "Meus dados".
- O papel guardado no registro é o papel da hora (administrador, líder, membro), para não reescrever o passado; o nome da pessoa, ao contrário, é lido da conta no momento da consulta.
- Respostas pessoais de disponibilidade (as datas que a pessoa marca) são uso pessoal, como as reações: não aparecem individualmente; ficam registradas a abertura, as datas e o fechamento da consulta e as restrições do líder.
- "Entrada no app" é o login; renovação automática da sessão não conta.
- A categoria do aparelho (celular ou computador) é deduzida do tipo de tela do navegador; se não for possível saber, fica "desconhecido".
- O prazo de 24 meses é o proposto no pedido; mudá-lo exige nova decisão.
- O registro identifica pessoas citadas apenas pelo nome da hora, e os nomes somem quando a conta é excluída.
- A planilha traz as mesmas colunas da tabela do computador mais o detalhe resumido; o antes e depois completo fica na tela.
- O envio de notificações e o conteúdo individual de reações, presenças, conclusões e quiz seguem fora do histórico, por decisão do pedido.
- A área que o pedido chama de "Informativos" usa o nome atual do app, **Avisos** (vocabulário da 026); "Notificações e preferências" continua como está.
- Os conceitos de teste usados serão explicados no plano, como pede a constituição.
