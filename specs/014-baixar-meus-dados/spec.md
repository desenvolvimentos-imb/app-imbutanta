# Especificação da Funcionalidade: Baixar Meus Dados

**Branch da Funcionalidade**: `014-baixar-meus-dados`

**Criada em**: 2026-12-08

**Status**: Rascunho

**Entrada**: Descrição do usuário: "Baixar meus dados: permitir que cada pessoa veja, em linguagem simples, os dados pessoais que o app guarda sobre ela e baixe uma cópia desses dados, como a LGPD garante ao titular, e deixar um mecanismo para que as próximas funcionalidades também entrem nessa cópia."

## Objetivo

Permitir que cada pessoa veja, em linguagem simples, os dados pessoais que o app guarda sobre ela e baixe uma cópia desses dados, como a LGPD garante ao titular. A pessoa já pode ver e corrigir o nome, o sexo e o telefone na sua conta e pode excluir a conta; esta funcionalidade acrescenta o acesso ao restante do que o app registrou sobre ela e deixa um mecanismo para que as próximas funcionalidades também entrem nessa cópia.

## Definições

- **Meus dados**: o conjunto de dados pessoais que a própria pessoa informou ou que o app registrou em decorrência do uso dela, em qualquer área.
- **Cópia dos dados**: o arquivo que a pessoa baixa com seus dados.
- **Registro de dados pessoais**: lista única, no repositório, de onde o app guarda dados ligados a uma pessoa, informando para cada local se ele entra na cópia e, quando não entra, o motivo.
- **Dado de outra pessoa**: nome ou qualquer informação que identifique alguém diferente do titular.
- **Classificações operacionais do Louvor**: informações que líderes registram para montar as escalas do Louvor (funções, restrições do mês, exceções, grupos familiares e dependências). Não fazem parte de "Meus dados".
- **Sessão recente**: entrada feita há poucos minutos, usada para confirmar que quem pede a cópia é a própria pessoa.
- **Titular**: a pessoa a quem os dados pertencem.

## Cenários de Usuário e Testes *(obrigatório)*

### História 1 - A pessoa vê o que o app guarda sobre ela (Prioridade: P1)

Em "Minha conta", a pessoa abre "Meus dados" e vê, seção por seção e em português simples, o que o app registrou sobre ela, com uma frase explicando para que serve cada seção e o que ela pode fazer para corrigir ou apagar o dado.

**Por que esta prioridade**: é o direito de acesso da LGPD e a base da cópia: a cópia traz exatamente o que a tela mostra.

**Teste Independente**: Pode ser testada com uma conta fictícia que tenha dados em todas as áreas, abrindo "Meus dados" e conferindo cada seção; e com uma conta sem nada além do cadastro, conferindo as seções vazias.

**Cenários de Aceitação**:

1. **Dado** uma pessoa logada, **Quando** abre "Minha conta", **Então** encontra a opção "Meus dados".
2. **Dado** a tela "Meus dados", **Quando** a pessoa a abre, **Então** vê as seções: dados da conta (nome, e-mail, sexo, telefone, papel, situação e data de criação), ministérios e pedidos de entrada, escalas (vagas, respostas e pedidos de troca em que aparece), disponibilidade (respostas e observações), resultados do quiz e conteúdos que criou (títulos e datas de informativos e estudos, quando for o caso).
3. **Dado** cada seção, **Quando** a pessoa a lê, **Então** há uma frase curta dizendo para que o app guarda aquilo e uma indicação de como corrigir ou apagar (por exemplo, "editar em Minha conta" ou "peça ao líder do ministério").
4. **Dado** uma seção sem dados, **Quando** a pessoa a vê, **Então** ela mostra que não há nada registrado.
5. **Dado** um pedido de troca de escala que envolve outra pessoa, **Quando** a pessoa vê a seção de escalas, **Então** a tela mostra que o registro existe e do que se trata, sem nome nem qualquer identificação da outra pessoa.
6. **Dado** a tela "Meus dados", **Quando** a pessoa a lê, **Então** vê o atalho para excluir a conta (que já existe) e a explicação de que a exclusão apaga os dados descritos nessa tela.
7. **Dado** que a pessoa corrige um dado (por exemplo, o telefone) em "Minha conta", **Quando** volta a "Meus dados", **Então** vê o valor atualizado.

---

### História 2 - A pessoa baixa a cópia dos dados (Prioridade: P1)

A pessoa baixa a cópia em dois formatos: um arquivo de leitura, fácil de abrir e imprimir, com os mesmos textos e seções da tela, e um arquivo estruturado, para levar os dados a outro serviço. O app avisa que o arquivo contém dados pessoais e deve ser guardado com cuidado.

**Por que esta prioridade**: é o direito de portabilidade e o objetivo central da funcionalidade.

**Teste Independente**: Pode ser testada baixando os dois formatos com uma conta fictícia e comparando o conteúdo com a tela.

**Cenários de Aceitação**:

1. **Dado** a tela "Meus dados", **Quando** a pessoa escolhe baixar, **Então** pode escolher o arquivo de leitura ou o arquivo estruturado.
2. **Dado** a escolha do formato, **Quando** a pessoa confirma, **Então** o app avisa que o arquivo contém dados pessoais e deve ser guardado com cuidado, e o download é feito.
3. **Dado** o arquivo de leitura, **Quando** a pessoa o abre, **Então** vê os mesmos textos e seções da tela e consegue imprimi-lo.
4. **Dado** o arquivo estruturado, **Quando** a pessoa o abre, **Então** encontra os mesmos dados da tela, no mesmo nível de detalhe, organizados de forma que outro serviço consiga lê-los.
5. **Dado** qualquer um dos arquivos, **Quando** conferido com a tela, **Então** não traz nada além do que a tela mostra e nada de outras pessoas.
6. **Dado** que o download terminou, **Quando** a pessoa volta à tela, **Então** vê a data e a hora do último download que fez.
7. **Dado** que a pessoa não tem dados além do cadastro, **Quando** baixa a cópia, **Então** o arquivo traz as seções vazias indicando que não há nada registrado.

---

### História 3 - Só a própria pessoa obtém a cópia (Prioridade: P1)

Antes de gerar a cópia, o app confirma que é a própria pessoa. Quem não está logado não obtém nada, e ninguém, nem administrador nem líder, vê ou baixa a cópia de outra pessoa.

**Por que esta prioridade**: a cópia concentra dados pessoais; um vazamento aqui seria o pior erro possível da funcionalidade.

**Teste Independente**: Pode ser testada com contas de teste (administrador, líder, participante, membro sem ministério, pendente e sem login), tentando obter a cópia própria e a de terceiros pela tela e por acesso direto ao servidor.

**Cenários de Aceitação**:

1. **Dado** uma pessoa com entrada recente, **Quando** pede a cópia, **Então** ela é gerada.
2. **Dado** uma pessoa cuja entrada não é recente, **Quando** pede a cópia, **Então** o app pede que entre de novo, pelo mesmo meio que ela usa (senha ou Google), e, depois de entrar, volta a "Meus dados" com o formato já escolhido, para baixar com um toque.
3. **Dado** alguém sem login, **Quando** tenta obter a cópia ou a tela por acesso direto ao servidor, **Então** não recebe nenhum dado.
4. **Dado** um administrador ou líder, **Quando** tenta ver ou baixar a cópia de outra pessoa, pela tela ou por acesso direto ao servidor, **Então** é recusado; só consegue ver e baixar os próprios dados.
5. **Dado** uma pessoa logada, **Quando** altera o pedido para indicar outra pessoa, **Então** o app ignora a indicação e entrega apenas os dados de quem está logado.
6. **Dado** o download, **Quando** concluído, **Então** o app não guarda o arquivo no servidor e não há endereço que possa ser compartilhado para baixá-lo de novo.

---

### História 4 - Limite de downloads e falhas explicadas (Prioridade: P2)

Para evitar abuso, só se pode gerar a cópia algumas vezes por hora. Quando passa do limite ou quando a geração falha, o app explica em português o que aconteceu e o que fazer.

**Por que esta prioridade**: protege o app e deixa o comportamento previsível, mas o fluxo principal funciona sem isso.

**Teste Independente**: Pode ser testada gerando a cópia repetidas vezes até o limite e provocando uma falha de geração.

**Cenários de Aceitação**:

1. **Dado** que a pessoa atingiu o limite por hora, **Quando** tenta gerar outra cópia, **Então** o app não a gera e informa quando poderá tentar de novo.
2. **Dado** que passou o tempo informado, **Quando** a pessoa tenta de novo, **Então** a cópia é gerada.
3. **Dado** que a geração falha, **Quando** a pessoa a pede, **Então** o app informa em português que não conseguiu e que ela pode tentar de novo, sem mostrar erro técnico.
4. **Dado** uma geração que falhou, **Quando** a pessoa confere o que ficou guardado, **Então** não há arquivo nem registro parcial (e a falha não conta como download feito).

---

### História 5 - Registro de dados pessoais que cresce com o app (Prioridade: P1)

O repositório tem um registro único dos locais onde o app guarda dados ligados a uma pessoa, e a cópia é montada a partir dele. Uma verificação automática falha quando existe um local de dados ligado a uma pessoa fora do registro.

**Por que esta prioridade**: sem esse mecanismo, cada funcionalidade futura poderia guardar dados pessoais que ficariam fora da cópia sem ninguém decidir isso.

**Teste Independente**: Pode ser testada rodando a verificação automática com o estado atual do app e depois acrescentando, de forma temporária, um local de dados ligado a uma pessoa sem registrá-lo, e conferindo que a verificação falha.

**Cenários de Aceitação**:

1. **Dado** o registro, **Quando** alguém o abre, **Então** vê, para cada local de dados ligado a uma pessoa, se entra na cópia e, quando não entra, o motivo (por exemplo, "classificação operacional do Louvor").
2. **Dado** o estado atual do app, **Quando** a verificação automática roda, **Então** ela passa.
3. **Dado** um novo local de dados ligado a uma pessoa que não está no registro, **Quando** a verificação roda, **Então** ela falha e diz qual local falta.
4. **Dado** um local registrado que deixou de existir, **Quando** a verificação roda, **Então** ela falha e diz qual registro está sobrando.
5. **Dado** o guia do projeto, **Quando** alguém vai criar uma funcionalidade que guarda dados de pessoas, **Então** o guia diz que os dados devem ser acrescentados ao registro e, quando entrarem na cópia, à tela "Meus dados", no mesmo PR.

---

### História 6 - Página de privacidade atualizada (Prioridade: P2)

A página de privacidade passa a informar que a pessoa pode ver e baixar seus dados e como, e que líderes do Louvor registram classificações operacionais usadas para montar as escalas.

**Por que esta prioridade**: é a transparência exigida pela constituição e pela LGPD, e complementa o acesso do titular.

**Teste Independente**: Pode ser testada lendo a página de privacidade e conferindo cada item.

**Cenários de Aceitação**:

1. **Dado** a página de privacidade, **Quando** a pessoa a lê, **Então** vê que pode ver e baixar seus dados e o caminho para isso ("Minha conta" e "Meus dados").
2. **Dado** a página de privacidade, **Quando** a pessoa a lê, **Então** vê que os líderes do Louvor registram classificações operacionais (funções, restrições, exceções e grupos) para montar as escalas e que ela pode pedir informações sobre elas ao líder ou à igreja.
3. **Dado** que a página é pública, **Quando** alguém sem login a abre, **Então** a lê sem precisar entrar.

---

### História 7 - Celular, computador e acessibilidade (Prioridade: P2)

"Meus dados" e o download funcionam bem em celular e computador, com os mesmos padrões de tela e de acessibilidade do restante do app.

**Por que esta prioridade**: é requisito da constituição para toda tela nova.

**Teste Independente**: Pode ser testada abrindo a tela e baixando a cópia em celular e computador, só com teclado e com leitor de tela.

**Cenários de Aceitação**:

1. **Dado** um celular, **Quando** a pessoa abre "Meus dados", **Então** lê tudo sem rolagem horizontal e sem sobreposição, e os botões de baixar são fáceis de tocar.
2. **Dado** um computador, **Quando** a pessoa abre "Meus dados", **Então** o conteúdo aproveita a largura (sem apenas centralizar a coluna de celular) e o texto mantém largura de leitura confortável.
3. **Dado** uma pessoa que usa só teclado ou leitor de tela, **Quando** percorre a tela e baixa a cópia, **Então** conclui o percurso, com seções identificadas por títulos e avisos (limite, falha, entrada de novo) lidos pelo leitor de tela.

---

### Casos Limite

- Pessoa com a entrada feita por Google: pedir a cópia sem sessão recente leva à entrada por Google, não por senha; quem entra por senha, a senha.
- Pessoa que entra de novo e não conclui: nada é gerado nem registrado como download.
- Dois downloads quase ao mesmo tempo (duas abas): ambos contam para o limite por hora, e o limite não pode ser ultrapassado por esse meio.
- Pessoa com muitos dados (muitas escalas, respostas e resultados): a cópia é gerada completa, sem cortar dados, e a falha por demora é tratada como falha de geração.
- Pedido de troca de escala com outra pessoa, ou vaga em que outra pessoa aparece junto: a cópia mostra só o que é da pessoa e que o registro existe, sem identificar a outra.
- Conteúdo criado pela pessoa (informativo ou estudo) que tem texto ou arquivos: a cópia traz apenas título e data, não o conteúdo.
- Pessoa com cadastro pendente ou recusada: vê e baixa os próprios dados normalmente.
- Pessoa que exclui a conta: os dados descritos na tela são apagados, e o registro de datas de download também.
- Nome da pessoa com acentos ou caracteres especiais: aparece corretamente nos dois formatos de arquivo.
- Dado novo de uma funcionalidade futura que entra no registro como "não entra na cópia": a verificação exige o motivo.
- Falha ao ler ou montar a cópia (inclusive de rede com o servidor): o app informa que não conseguiu e a pessoa pode tentar de novo; nada é gravado e a data de download não muda. A data registrada é a da entrega do arquivo pelo servidor: se a conexão da pessoa cair depois que ele foi enviado, a data já conta.

## Requisitos *(obrigatório)*

### Requisitos Funcionais

**Tela "Meus dados"**

- **RF-001**: Em "Minha conta", a pessoa MUST encontrar a opção "Meus dados".
- **RF-002**: A tela MUST mostrar, por seção e em português simples, o que o app guarda sobre a pessoa, com uma frase curta explicando para que serve cada seção.
- **RF-003**: As seções MUST ser: dados da conta (nome, e-mail, sexo, telefone, papel, situação e data de criação), ministérios de que participa e pedidos de entrada, escalas (vagas, respostas e pedidos de troca em que aparece), disponibilidade (respostas e observações), resultados do quiz e conteúdos que ela criou (títulos e datas de informativos e estudos, quando for o caso).
- **RF-004**: Seções sem dados MUST mostrar que não há nada registrado.
- **RF-005**: Cada seção MUST mostrar apenas dados da própria pessoa. Quando um dado envolve outra pessoa, a tela MUST mostrar que o registro existe e do que se trata, sem nome nem qualquer identificação da outra pessoa.
- **RF-006**: Cada seção MUST indicar o que a pessoa pode fazer para corrigir ou apagar o dado.
- **RF-007**: A tela MUST mostrar o atalho para a exclusão de conta que já existe e MUST explicar que a exclusão apaga os dados descritos na tela.
- **RF-008**: A tela MUST mostrar a data e a hora do último download da cópia feito pela pessoa, quando houver.

**Baixar a cópia**

- **RF-009**: A pessoa MUST poder baixar a cópia em dois formatos: um arquivo de leitura (fácil de abrir e imprimir, com os mesmos textos e seções da tela) e um arquivo estruturado (para levar os dados a outro serviço).
- **RF-010**: A cópia MUST trazer exatamente o que a tela mostra, no mesmo nível de detalhe, e MUST NOT conter dados de outras pessoas.
- **RF-011**: Antes de gerar a cópia, o app MUST confirmar que é a própria pessoa: se a entrada não for recente, MUST pedir que entre de novo pelo mesmo meio de acesso que usa (senha ou Google) e, depois, voltar a "Meus dados" com o formato já escolhido.
- **RF-012**: A cópia MUST ser gerada na hora, MUST NOT ficar guardada no servidor depois do download e MUST NOT ter endereço que possa ser compartilhado.
- **RF-013**: Quem não está logado MUST NOT obter nenhuma cópia nem os dados da tela, inclusive por acesso direto ao servidor.
- **RF-014**: O app MUST limitar quantas vezes por hora a cópia pode ser gerada por pessoa e, ao passar do limite, MUST informar quando a pessoa poderá tentar de novo.
- **RF-015**: Se a geração falhar, o app MUST informar em português que não conseguiu e que a pessoa pode tentar de novo, sem mostrar erro técnico; nada MUST ser guardado de forma parcial, e a falha MUST NOT contar como download feito.
- **RF-016**: Ao baixar, o app MUST avisar que o arquivo contém dados pessoais e deve ser guardado com cuidado.

**Quem pode ver**

- **RF-017**: Cada pessoa MUST ver e baixar somente os próprios dados.
- **RF-018**: Administradores e líderes MUST NOT conseguir ver nem baixar a cópia de outra pessoa por esta funcionalidade, nem por acesso direto ao servidor. A pessoa de quem são os dados MUST ser sempre a da sessão, nunca uma indicada no pedido.
- **RF-019**: As regras desta seção MUST ser aplicadas no servidor, e não somente na interface.

**Registro de dados pessoais**

- **RF-020**: O repositório MUST ter um registro único dos locais onde o app guarda dados ligados a uma pessoa, e a cópia MUST ser montada a partir dele.
- **RF-021**: Para cada local, o registro MUST informar se entra na cópia e, quando não entra, o motivo (por exemplo, "classificação operacional do Louvor").
- **RF-022**: Uma verificação automática MUST falhar se existir um local de dados ligado a uma pessoa que não esteja no registro, e MUST falhar também se o registro apontar um local que não existe mais.
- **RF-023**: O guia do projeto MUST passar a dizer que toda funcionalidade que guardar dados de pessoas deve acrescentá-los ao registro e, quando entrarem na cópia, à tela "Meus dados", no mesmo PR.
- **RF-024**: As classificações operacionais do Louvor MUST constar no registro como "não entram na cópia", com o motivo.

**Privacidade**

- **RF-025**: A página de privacidade MUST informar que a pessoa pode ver e baixar seus dados e como, e que os líderes do Louvor registram classificações operacionais (funções, restrições, exceções e grupos) usadas para montar as escalas, que a pessoa pode pedir informações sobre elas ao líder ou à igreja.
- **RF-026**: O app MUST NOT registrar o conteúdo das cópias geradas; MUST registrar apenas a data e a hora em que a pessoa baixou a cópia, para que ela possa ver quando fez isso.
- **RF-027**: O registro de datas de download MUST ser apagado junto com a conta.
- **RF-028**: Dados reais de pessoas MUST NOT entrar no repositório; testes e exemplos MUST usar apenas pessoas fictícias.

**Celular e computador**

- **RF-029**: "Meus dados" e o download MUST funcionar bem em celular e computador, seguindo os padrões de tela do app, e atender aos mesmos requisitos de acessibilidade do restante.

### Entidades Principais *(inclua se a funcionalidade envolver dados)*

- **Registro de dados pessoais**: lista, mantida no repositório, dos locais onde o app guarda dados ligados a uma pessoa; para cada um, se entra na cópia e, quando não entra, o motivo.
- **Seção de "Meus dados"**: grupo de dados de uma área (conta, ministérios, escalas, disponibilidade, quiz, conteúdos), com a explicação do uso e como corrigir ou apagar.
- **Cópia dos dados**: arquivo gerado na hora, em formato de leitura ou estruturado, com o que a tela mostra; não é guardado.
- **Data de download**: data e hora em que a pessoa baixou a cópia; sem o conteúdo; apagada junto com a conta.

## Critérios de Sucesso *(obrigatório)*

### Resultados Mensuráveis

- **CS-001**: Uma pessoa encontra "Meus dados" e baixa a cópia em até 3 toques ou cliques a partir de "Minha conta", em celular e em computador.
- **CS-002**: A cópia é entregue em até 10 segundos para uma pessoa com volume de dados típico, e o app mostra que está trabalhando enquanto espera.
- **CS-003**: Em 100% dos testes com contas fictícias, a cópia nos dois formatos traz exatamente os dados da tela, no mesmo nível de detalhe.
- **CS-004**: Nos testes com as contas de teste (administrador, líder, participante, membro sem ministério, pendente, recusada e sem login), 0 casos em que alguém obtém dados de outra pessoa ou sem login, pela tela e por acesso direto ao servidor.
- **CS-005**: Em 100% dos casos testados com dados que envolvem outra pessoa (por exemplo, pedido de troca), nenhum nome ou identificação da outra pessoa aparece na tela nem nos arquivos.
- **CS-006**: Em 100% dos casos testados, nenhuma cópia fica guardada no servidor depois do download.
- **CS-007**: Depois do limite por hora, 100% dos pedidos extras são recusados com mensagem que diz quando tentar de novo; nenhuma falha de geração deixa dado parcial.
- **CS-008**: A verificação automática falha em 100% dos casos de teste em que um local de dados ligado a uma pessoa é acrescentado sem registro, e passa no estado atual do app.
- **CS-009**: "Meus dados" e o download funcionam sem rolagem horizontal e sem sobreposição em celular e em computador, e uma pessoa que usa só teclado e leitor de tela conclui todo o percurso.
- **CS-010**: A página de privacidade traz 100% dos itens novos exigidos (ver e baixar os dados e como; classificações operacionais do Louvor e como pedir informações).

## Premissas

- O limite de geração é de 5 cópias por hora por pessoa, e "entrada recente" significa entrada feita nos últimos 10 minutos; esses valores podem ser ajustados no planejamento sem mudar a funcionalidade.
- A cópia traz só o que a tela mostra; conteúdos criados pela pessoa (informativos e estudos) entram apenas com título e data, e não com o texto nem os arquivos, pois não são dados pessoais dela.
- O arquivo de leitura é um documento comum, fácil de abrir e imprimir em qualquer aparelho, e o arquivo estruturado é um formato aberto, legível por outros serviços; a escolha técnica fica para o planejamento.
- Dados de outras pessoas nunca entram, nem de forma resumida; o app mostra apenas que o registro existe e do que se trata.
- As classificações operacionais do Louvor não fazem parte de "Meus dados" porque são registros dos líderes para montar escalas, não dados informados pela pessoa; a página de privacidade diz como pedir informações sobre elas.
- O registro de datas de download existe só para a pessoa ver quando baixou; o app não registra o conteúdo nem quem mais acessou.
- Esta funcionalidade parte do que já existe: login por senha e Google, papéis, aprovação, ministérios, escalas, disponibilidade, quiz, informativos, estudos, "Minha conta", exclusão de conta e página de privacidade das funcionalidades 001 a 013.
- O app ainda não é usado por pessoas reais; as contas existentes são fictícias, e os testes usam apenas dados fictícios.
- Fora do escopo desta funcionalidade: a cópia de outra pessoa por administradores ou líderes, o histórico de cópias além da data do último download, o envio da cópia por e-mail ou mensagem, a correção de dados dentro da tela "Meus dados" (a correção continua nas telas atuais) e a portabilidade das classificações operacionais do Louvor.
