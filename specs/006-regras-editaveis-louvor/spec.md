# Especificação da Funcionalidade: Regras Editáveis do Ministério de Louvor

**Branch da Funcionalidade**: `006-regras-editaveis-louvor`

**Criada em**: 2026-12-01

**Status**: Implementada e validada por testes automatizados em 2026-12-01 (validação manual em celular real e PR pendentes)

**Entrada**: Descrição do usuário: "Regras editáveis do ministério de Louvor: permitir que o líder do Louvor veja, edite, crie e desative as regras que a geração automática de escalas usa, sem depender de programação, com segurança (testar antes de valer e poder voltar atrás). Também permitir exportar as regras em um arquivo e importar o arquivo de volta, para que o líder possa pedir a uma IA externa as alterações e trazer o resultado para o app. O app não chama nenhuma IA."

## Objetivo

Permitir que o líder do Louvor veja, edite, crie e desative as regras que a geração automática de escalas usa, sem depender de programação, com segurança: cada mudança é feita em uma cópia de trabalho, testada contra um mês real antes de valer e, depois de publicada, pode ser desfeita restaurando uma versão anterior. Também permitir exportar as regras em um arquivo (ou em um texto pronto para levar a uma IA externa) e importar o arquivo devolvido, para que o líder peça as alterações a uma IA fora do app e traga o resultado de volta. O app não chama nenhuma IA.

## Definições

- **Conjunto de regras**: todas as regras do ministério de Louvor (obrigatórias e de preferência) que a geração, o relatório e a conferência usam.
- **Versão vigente**: o conjunto de regras que está valendo agora. É a única que a geração, o relatório e a conferência usam.
- **Versão em edição**: cópia de trabalho do conjunto, onde as alterações são feitas e testadas. Só passa a valer quando o líder a publica. Existe uma única versão em edição por ministério.
- **Versão publicada**: versão que já foi vigente em algum momento, identificada por um número sequencial (1, 2, 3...), data, quem publicou e uma nota opcional. Fica guardada para sempre.
- **Tipo de regra**: categoria de regra que o app sabe executar (limite de participações, composição por sexo, dependência entre pessoas, afinidade familiar, exceção de acúmulo, prioridade de preenchimento, além da elegibilidade). Cada regra tem um tipo, parâmetros, um código estável e a classificação obrigatória ou preferência.
- **Código da regra**: identificador estável de uma regra (por exemplo, `limite_mensal`). Não muda ao longo das versões e é o que liga uma regra à sua versão anterior.
- **Regra essencial**: regra sem a qual a geração não funciona (como a elegibilidade, que só considera quem marcou "disponível"). Seus parâmetros podem ser ajustados dentro do que o app permite, mas ela não pode ser desativada.
- **Afrouxar uma regra obrigatória**: desativá-la, passá-la para preferência ou alterar seus parâmetros de modo que ela proíba menos do que antes (por exemplo, aumentar um limite máximo).
- **Arquivo de regras**: arquivo em formato JSON com o conjunto de regras, usado para exportar e importar. Não contém dados de pessoas.
- **Prompt**: texto pronto, em português, que o líder copia e leva a uma IA externa; já inclui o arquivo de regras e as instruções.
- **Teste de regras**: execução da geração com as regras da versão em edição, sobre uma consulta de disponibilidade e datas escolhidas, sem criar escalas e sem alterar nenhum dado.
- **Líder**: quem lidera o Louvor. O administrador pode fazer tudo o que o líder faz.
- **Regra obrigatória**, **regra de preferência**, **limitação**, **participação**, **geração**, **relatório**, **conferência**: conceitos da funcionalidade 005.
- **Consulta de disponibilidade**, **resposta** e **data da consulta**: conceitos da funcionalidade 004.
- **Função, aptidão, vaga e escala**: conceitos da funcionalidade 003.

## Cenários de Usuário e Testes *(obrigatório)*

### História 1 - Líder edita as regras em uma versão em edição (Prioridade: P1)

O líder abre a tela "Regras do Louvor", cria a versão em edição (cópia da vigente) e altera as regras: parâmetros, classificação, ativação, ordem de prioridade em caso de conflito e observação. A geração e a conferência continuam usando a versão vigente enquanto isso.

**Por que esta prioridade**: é o objetivo central da funcionalidade; sem ela o líder continua dependendo de programação para mudar qualquer regra.

**Teste Independente**: Pode ser testada criando a versão em edição, alterando cada tipo de dado de uma regra e conferindo, sem publicar, que a geração e a conferência seguem iguais.

**Cenários de Aceitação**:

1. **Dado** que sou líder do Louvor, **Quando** abro "Regras do Louvor", **Então** vejo a versão vigente (número, data, quem publicou e nota), e a versão em edição, se houver, com as regras escritas em português, separadas em obrigatórias e de preferência, cada uma indicando se está ativa.
2. **Dado** que não há versão em edição, **Quando** peço para começar a editar, **Então** o app cria uma versão em edição igual à vigente; **Quando** já existe uma, **Então** o app abre a existente em vez de criar outra.
3. **Dado** uma versão em edição, **Quando** altero qualquer coisa nela e gero escalas ou abro a conferência, **Então** o resultado continua usando só a versão vigente.
4. **Dado** uma regra de limite de participações na versão em edição, **Quando** mudo o limite preferido de duas para três participações e salvo, **Então** a descrição em português da regra passa a dizer "três" e a versão vigente continua dizendo "duas".
5. **Dado** uma regra de limite de participações (por pessoa ou por função), **Quando** troco sua classificação entre obrigatória e preferência, **Então** a mudança fica salva na versão em edição, a descrição passa a refletir a nova classificação e a geração passa a tratá-la assim (obrigatória: o limite nunca é ultrapassado; preferência: pode ceder, com justificativa).
6. **Dado** uma regra de outro tipo (por exemplo, a composição vocal), **Quando** abro o formulário, **Então** a classificação aparece como fixa, com a explicação de por que não pode ser trocada.
7. **Dado** uma regra que não é essencial, **Quando** a desativo e depois a ativo de novo, **Então** ela continua no conjunto nos dois casos, sem nunca ser apagada.
8. **Dado** a lista de prioridades em caso de conflito, **Quando** reordeno seus itens, **Então** a nova ordem fica salva na versão em edição, mas o item "regras obrigatórias" permanece sempre em primeiro lugar.
9. **Dado** uma regra, **Quando** escrevo uma observação explicando o porquê dela, **Então** a observação fica salva junto da regra; **Quando** a deixo em branco, **Então** nada é exigido.
10. **Dado** uma regra obrigatória, **Quando** tento desativá-la, passá-la para preferência ou afrouxar um parâmetro, **Então** o app pede confirmação e explica, em linguagem simples, a consequência (por exemplo, "a geração poderá escalar a mesma pessoa em duas vagas no mesmo culto"); só altera depois que eu confirmo.
11. **Dado** uma regra essencial (como a elegibilidade), **Quando** tento desativá-la, **Então** o app não permite e explica que ela é essencial e por quê; **Quando** ajusto um parâmetro dentro do que o app permite, **Então** a alteração é aceita.
12. **Dado** um limite de participações negativo, ou uma função que não existe no ministério, **Quando** salvo a regra, **Então** o app mostra o erro em português apontando a regra e o campo, e a versão em edição passa a constar como "com erros".
13. **Dado** uma versão em edição com erros, **Quando** procuro publicá-la ou testá-la, **Então** o app não deixa e lista todos os erros.
14. **Dado** que escrevo uma observação que contém o nome de um participante do Louvor, **Quando** salvo, **Então** o app recusa e explica que observações não podem trazer nomes de pessoas.
15. **Dado** que o líder e um administrador abriram a versão em edição ao mesmo tempo, **Quando** um deles salva uma regra e o outro tenta salvar a mesma regra sem ter recarregado a tela, **Então** o app avisa que a regra mudou e pede para recarregar antes de salvar.
16. **Dado** uma versão em edição que não quero mais, **Quando** a descarto e confirmo, **Então** ela some e a versão vigente continua exatamente como estava.

---

### História 2 - Líder cria uma regra nova a partir de um tipo conhecido (Prioridade: P2)

O líder acrescenta uma regra nova escolhendo um dos tipos que o app sabe executar e preenchendo um formulário em português.

**Por que esta prioridade**: permite ao líder ir além das regras que já existem (por exemplo, um limite de participações para outra função), mas a edição das regras existentes já entrega muito valor sozinha.

**Teste Independente**: Pode ser testada criando uma regra de cada tipo permitido na versão em edição, tentando criar uma de tipo desconhecido, e conferindo as descrições geradas.

**Cenários de Aceitação**:

1. **Dado** uma versão em edição, **Quando** escolho "nova regra", **Então** vejo a lista de tipos conhecidos, cada um com uma explicação em português do que faz.
2. **Dado** um tipo escolhido, **Quando** preencho o formulário (campos em português, com explicações e sem código nem texto técnico) e salvo, **Então** a regra nova entra na versão em edição, com um código gerado pelo app, sem repetir o de outra regra, e com a descrição em português gerada a partir do tipo e dos parâmetros.
3. **Dado** que tento salvar uma regra nova sem preencher um parâmetro obrigatório do tipo, **Quando** salvo, **Então** o app recusa e aponta o campo.
4. **Dado** um tipo que admite apenas uma regra por ministério e já há uma regra desse tipo, **Quando** tento criar outra, **Então** o app recusa e sugere editar a existente.
5. **Dado** que preciso de um comportamento que nenhum tipo conhecido cobre, **Quando** tento criar a regra pela tela ou pelo arquivo, **Então** o app recusa e explica que um tipo novo exige desenvolvimento do aplicativo e não pode ser criado por aqui.
6. **Dado** o texto em português de qualquer regra, **Quando** os parâmetros mudam, **Então** o texto muda junto, de modo que sempre descreve exatamente o que o programa vai executar.

---

### História 3 - Líder testa as regras em edição antes de publicar (Prioridade: P1)

Com uma versão em edição válida, o líder escolhe uma consulta de disponibilidade e as datas de um mês e pede um teste. O app mostra o resultado com as regras em edição ao lado do resultado com a versão vigente, destacando as diferenças, sem criar nem alterar nada.

**Por que esta prioridade**: é o que torna a edição segura: o líder vê o efeito da mudança sobre um mês real antes de ela valer.

**Teste Independente**: Pode ser testada alterando uma regra, rodando o teste sobre uma consulta com respostas variadas, conferindo as diferenças mostradas e verificando que nenhuma escala, limitação ou relatório existente mudou.

**Cenários de Aceitação**:

1. **Dado** uma versão em edição sem erros, **Quando** escolho uma consulta de disponibilidade do Louvor e datas dela (todas do mesmo mês) e peço o teste, **Então** o app mostra as limitações e o relatório de participações do resultado com as regras em edição.
2. **Dado** o teste concluído, **Quando** olho o resultado, **Então** ele aparece ao lado do resultado com a versão vigente, gerado a partir exatamente dos mesmos dados, com a indicação de qual é qual.
3. **Dado** que a regra alterada fez uma vaga passar a ser preenchida, ou a ficar em aberto, **Quando** vejo a comparação, **Então** essa vaga está destacada, com a data e se passou a ser preenchida ou a ficar em aberto.
4. **Dado** que a regra alterada mudou a quantidade de participações de pessoas, **Quando** vejo a comparação, **Então** cada pessoa cuja quantidade mudou está destacada, com a quantidade antes e depois.
5. **Dado** um teste executado, **Quando** confiro as escalas do Louvor, as limitações da última geração, o relatório e a conferência do mês, **Então** nada mudou: o teste não cria escalas, não substitui limitações e não registra uma geração.
6. **Dado** que escolho datas de meses diferentes, **Quando** peço o teste, **Então** o app recusa e explica que todas as datas devem ser do mesmo mês, como na geração.
7. **Dado** um teste com a versão em edição igual à vigente, **Quando** vejo a comparação, **Então** o app informa que não há diferenças.
8. **Dado** que não existe versão em edição, **Quando** procuro a opção de testar, **Então** ela não está disponível e o app explica que é preciso começar uma edição.

---

### História 4 - Líder publica a versão e consulta o histórico (Prioridade: P1)

O líder publica a versão em edição com uma nota opcional; ela vira a versão vigente com um novo número. O histórico guarda todas as versões, mostra o que mudou entre elas e permite restaurar uma antiga.

**Por que esta prioridade**: é o passo que faz a mudança valer e o que garante que se possa voltar atrás.

**Teste Independente**: Pode ser testada publicando duas versões em sequência, conferindo números, histórico e diferenças, restaurando a primeira e publicando de novo, e gerando escalas para conferir qual versão foi usada.

**Cenários de Aceitação**:

1. **Dado** uma versão em edição sem erros, **Quando** a publico (com ou sem nota), **Então** ela vira a versão vigente com o número seguinte ao da última publicada, a versão anterior continua guardada e a versão em edição deixa de existir.
2. **Dado** que a versão em edição tem erros, **Quando** tento publicar, **Então** o app impede e lista os erros.
3. **Dado** que outra pessoa publicou uma versão depois que comecei a editar a partir da anterior, **Quando** tento publicar, **Então** o app avisa que a base mudou, mostra as diferenças entre a minha versão em edição e a vigente atual e só segue se eu revisar e confirmar.
4. **Dado** o histórico, **Quando** o abro, **Então** vejo as versões publicadas, da mais recente à mais antiga, com número, data, quem publicou e nota.
5. **Dado** uma versão do histórico, **Quando** peço para ver o que mudou em relação à anterior, **Então** vejo as regras criadas, alteradas, ativadas ou desativadas, cada alteração descrita em texto legível (por exemplo, "limite preferido de participações por pessoa no mês: de 2 para 3").
6. **Dado** uma versão antiga, **Quando** peço para restaurá-la, **Então** o app cria uma versão em edição igual a ela, sem mudar a vigente; **Quando** já existe uma versão em edição, **Então** o app avisa que ela será substituída e só faz isso após confirmação.
7. **Dado** uma versão restaurada em edição, **Quando** a testo e a publico, **Então** ela vira uma nova versão com número seguinte (as versões antigas não são reescritas).
8. **Dado** uma geração de escalas do Louvor, **Quando** ela termina, **Então** fica registrado qual versão das regras foi usada e o resultado da geração mostra o número e a data dessa versão.
9. **Dado** a tela de conferência do mês, **Quando** o líder a abre, **Então** ela mostra o número e a data da versão vigente usada na conferência.
10. **Dado** que publico uma nova versão, **Quando** abro uma conferência ou gero de novo, **Então** ambas já usam a nova versão vigente.
11. **Dado** que a publicação falha no meio, **Quando** consulto as regras, **Então** a versão vigente e a versão em edição estão exatamente como antes, sem estado parcial.

---

### História 5 - Líder exporta as regras para uma IA externa (Prioridade: P2)

O líder exporta a versão em edição (ou a vigente, se não houver edição) baixando o arquivo de regras ou copiando um prompt pronto que já inclui o arquivo, para pedir a uma IA externa as alterações que deseja.

**Por que esta prioridade**: poupa o líder de montar as regras à mão e preserva a privacidade (só regras genéricas saem do app), mas a edição pela tela já entrega valor sem ela.

**Teste Independente**: Pode ser testada exportando nos dois formatos, com e sem versão em edição, e conferindo o conteúdo exportado e o aviso mostrado.

**Cenários de Aceitação**:

1. **Dado** que há versão em edição, **Quando** exporto, **Então** o conteúdo exportado é o da versão em edição; **Quando** não há, **Então** é o da vigente, e o app informa de qual versão se trata.
2. **Dado** a opção "baixar o arquivo de regras", **Quando** a uso, **Então** recebo um arquivo JSON com a versão do formato e, para cada regra: código, tipo, classificação, parâmetros, ordem, se está ativa e a observação.
3. **Dado** o arquivo exportado, **Quando** o examino, **Então** não há nomes de pessoas, sexo, grupos familiares, dependências, exceções de acúmulo, restrições do mês nem qualquer outro dado pessoal.
4. **Dado** a opção "copiar o prompt", **Quando** a uso, **Então** o texto copiado explica em português o contexto (regras de escala de um ministério de louvor), o formato do arquivo, os tipos de regra aceitos com seus parâmetros e exemplos, as instruções (alterar apenas o que o líder pedir, manter os códigos das regras existentes, não inventar tipos novos, não incluir dados de pessoas, devolver o arquivo completo), o arquivo de regras e um espaço marcado para o líder escrever o que quer mudar.
5. **Dado** que vou exportar, **Quando** o app mostra a opção, **Então** avisa que o texto será levado a uma IA externa, fora do app, e que não devem ser acrescentados nomes de pessoas.
6. **Dado** o uso do app, **Quando** exporto ou importo, **Então** o app não envia nada a nenhuma IA nem a serviço externo: apenas entrega o arquivo e o texto ao líder.

---

### História 6 - Líder importa o arquivo devolvido pela IA (Prioridade: P2)

O líder cola o conteúdo (ou envia o arquivo) que a IA devolveu. O app valida, mostra as diferenças em linguagem simples e, depois da confirmação do líder, coloca o resultado na versão em edição. A partir daí vale o fluxo de testar e publicar.

**Por que esta prioridade**: fecha o ciclo com a IA externa, mas depende da exportação e da edição.

**Teste Independente**: Pode ser testada exportando, alterando o arquivo de várias formas (válidas e inválidas) e importando cada variação.

**Cenários de Aceitação**:

1. **Dado** o arquivo exportado e não modificado, **Quando** o importo, **Então** o app informa que não há diferenças.
2. **Dado** um arquivo válido com alterações, **Quando** o importo, **Então** o app mostra as regras criadas, alteradas, desativadas e inalteradas em relação à versão em edição (ou à vigente, se não houver edição), cada alteração descrita em texto legível, sem exigir que eu leia JSON.
3. **Dado** uma regra que existe no conjunto e não está no arquivo, **Quando** vejo as diferenças, **Então** ela aparece como desativada (e não some); **Quando** essa regra é essencial, **Então** o app recusa o arquivo e explica o problema.
4. **Dado** um arquivo com formato ou versão de formato desconhecidos, **Quando** importo, **Então** o app recusa e explica.
5. **Dado** um arquivo com uma regra de tipo desconhecido, **Quando** importo, **Então** o app recusa, aponta a regra e explica que um tipo novo exige desenvolvimento.
6. **Dado** um arquivo com parâmetro inválido (por exemplo, limite negativo), função inexistente no ministério, código repetido ou campo desconhecido, **Quando** importo, **Então** cada problema é apontado em português, com a regra e o campo, e nada é importado.
7. **Dado** um arquivo que traz o nome de um participante do Louvor ou qualquer campo de dados pessoais, **Quando** importo, **Então** o app recusa e aponta onde está.
8. **Dado** um arquivo válido, **Quando** vejo as diferenças e confirmo, **Então** a versão em edição passa a ter o conteúdo do arquivo; **Quando** já havia uma versão em edição com alterações, **Então** o app avisa que ela será substituída antes de eu confirmar.
9. **Dado** um arquivo válido, **Quando** não confirmo (cancelo ou fecho a tela), **Então** nada muda na versão em edição nem na vigente.
10. **Dado** qualquer importação, **Quando** ela termina, **Então** a versão vigente continua intacta; ela só muda quando eu publicar a versão em edição.
11. **Dado** um arquivo que desativa ou afrouxa uma regra obrigatória, **Quando** vejo as diferenças, **Então** essa alteração aparece com a mesma explicação de consequência usada na edição pela tela.

---

### História 7 - Acesso restrito a líderes e administradores (Prioridade: P1)

Apenas o líder do Louvor e os administradores veem e usam qualquer parte desta funcionalidade.

**Por que esta prioridade**: as regras definem como as pessoas são escaladas; mudá-las indevidamente afeta toda a igreja.

**Teste Independente**: Pode ser testada com quatro perfis (administrador, líder do Louvor, líder de outro ministério, participante comum) tentando cada ação por tela e por acesso direto.

**Cenários de Aceitação**:

1. **Dado** que sou líder do Louvor ou administrador, **Quando** acesso as regras, a edição, o teste, a publicação, o histórico, a restauração, a exportação e a importação, **Então** consigo usar todos.
2. **Dado** que sou líder de outro ministério ou participante comum, **Quando** tento qualquer uma dessas ações, por tela ou por endereço direto, **Então** o app barra a ação sem revelar nenhum conteúdo das regras.
3. **Dado** que sou participante comum, **Quando** navego pelo app, **Então** não vejo menção às regras, ao histórico nem às ferramentas de exportação e importação.
4. **Dado** que um líder de outro ministério tenta ler ou alterar versões do Louvor por acesso direto ao serviço de dados, **Quando** a requisição chega, **Então** ela é recusada pelo próprio servidor, não só pela interface.

---

### Casos Limite

- Duas pessoas (líder e administrador) editando a versão em edição ao mesmo tempo: não há duas versões em edição; quem salva uma regra que a outra pessoa já alterou é avisado e precisa recarregar antes de salvar.
- Alguém publica enquanto outra pessoa edita a partir da versão antiga: o aviso de base mudada aparece na hora de publicar, com as diferenças, e a publicação só segue após confirmação.
- Duas publicações ao mesmo tempo: só uma vence; a outra recebe o aviso de base mudada e não gera número repetido.
- Geração em andamento no momento da publicação: usa por inteiro a versão que estava vigente quando começou; nunca mistura regras de duas versões, e o número registrado é o da que foi usada.
- Escalas já geradas antes da publicação continuam como estão, e a conferência passa a usar a nova versão vigente; o resultado antigo continua indicando a versão com que foi gerado.
- Funções renomeadas ou desativadas no ministério depois de uma regra citá-las: a versão em edição passa a apontar o erro na regra e no campo, e a versão vigente continua como está até a publicação de uma versão corrigida.
- Versão em edição idêntica à vigente: pode ser testada (sem diferenças) e publicada, mas o app avisa que não há alterações antes de criar uma nova versão.
- Arquivo vazio, em branco, com texto que não é JSON ou grande demais: o app recusa com mensagem clara, sem erro técnico.
- Arquivo com regra de código repetido, ou que muda o tipo de uma regra existente mantendo o código: o app recusa e aponta a regra.
- Regra obrigatória que passa a preferência (ou o inverso) na importação: aparece nas diferenças como alteração de classificação.
- Observação com nome de participante: recusada ao salvar e ao importar, para que o arquivo exportado nunca traga dados de pessoas.
- Ministério sem versão vigente (instalação nova): a versão 1 é criada com as regras atuais do Louvor, sem configuração.
- Teste sobre consulta sem respostas ou com todas as vagas em aberto: o teste funciona e a comparação mostra as diferenças (ou a falta delas) normalmente.
- Teste com a versão em edição que deixa de cumprir uma regra obrigatória que a vigente cumpria: o teste apenas mostra o resultado; o aviso de consequência já foi dado na edição.
- Líder tenta descartar ou substituir a versão em edição por engano: o app pede confirmação antes de qualquer perda.

## Requisitos *(obrigatório)*

### Requisitos Funcionais

**Versões e tela de regras**

- **RF-001**: O sistema DEVE manter, para o ministério de Louvor, uma única versão vigente e, no máximo, uma versão em edição, além do histórico de todas as versões já publicadas, cada uma numerada em sequência (1, 2, 3...).
- **RF-002**: O sistema DEVE já vir com as regras atuais do Louvor como versão 1, vigente, sem necessidade de configuração.
- **RF-003**: O sistema DEVE oferecer a tela "Regras do Louvor", que mostra a versão vigente (número, data, quem publicou e nota) e a versão em edição, se houver, com cada regra descrita em português, separadas em obrigatórias e de preferência, com a indicação de ativa ou desativada.
- **RF-004**: O sistema DEVE permitir criar a versão em edição como cópia da vigente, sem criar uma segunda quando já existir uma, e DEVE garantir que, enquanto não publicada, nada mude na geração, no relatório nem na conferência.
- **RF-005**: O sistema DEVE permitir descartar a versão em edição, após confirmação, sem afetar a vigente nem o histórico.

**Edição das regras**

- **RF-006**: O sistema DEVE permitir, na versão em edição, alterar os parâmetros de uma regra, alterar sua classificação entre obrigatória e preferência (nos tipos em que o app permite: os limites de participações; nos demais a classificação é fixa e o app explica o porquê), ativar ou desativar uma regra, reordenar a lista de prioridades em caso de conflito (mantendo "regras obrigatórias" em primeiro lugar) e escrever uma observação opcional que explica o porquê da regra.
- **RF-007**: O sistema DEVE oferecer, para cada tipo de regra, um formulário próprio com campos em português e explicações, sem exigir que o líder edite código, JSON ou texto técnico.
- **RF-008**: O sistema DEVE permitir criar uma regra nova exigindo a escolha de um tipo conhecido e o preenchimento dos parâmetros, gerando um código estável e único para ela; DEVE recusar, na tela e na importação, qualquer regra de tipo desconhecido, explicando que um tipo novo exige desenvolvimento do aplicativo; e DEVE recusar a criação de uma segunda regra de um tipo que admite apenas uma.
- **RF-009**: O sistema NÃO DEVE apagar regras; DEVE apenas desativá-las, preservando o histórico.
- **RF-010**: O sistema DEVE indicar quais regras são essenciais e por quê, permitir ajustar seus parâmetros dentro do que o app permite e NÃO DEVE permitir desativá-las.
- **RF-011**: O sistema DEVE validar a versão em edição e mostrar os erros em português, apontando a regra e o campo (por exemplo, limite de participações negativo, função inexistente no ministério, limite preferido maior que o máximo), e NÃO DEVE permitir testar nem publicar uma versão com erros.
- **RF-012**: O sistema DEVE pedir confirmação e explicar a consequência, em linguagem simples, antes de desativar ou afrouxar uma regra obrigatória.
- **RF-013**: O texto em português que descreve cada regra DEVE ser gerado a partir do tipo e dos parâmetros, de modo que sempre corresponda ao que o programa executa; o líder não escreve esse texto.
- **RF-014**: Os dados de pessoas (sexo, grupos familiares, dependências, exceções de acúmulo e restrições do mês) NÃO DEVEM fazer parte das regras nem do arquivo de regras; continuam sendo cadastrados nas telas da funcionalidade 005.
- **RF-015**: O sistema NÃO DEVE aceitar, na observação nem em qualquer parâmetro de texto de uma regra, o nome de um participante do ministério, avisando o líder do motivo.
- **RF-016**: O sistema DEVE avisar, ao salvar uma regra da versão em edição que foi alterada por outra pessoa depois de a tela ser aberta, e pedir que a tela seja recarregada antes de salvar.

**Testar antes de publicar**

- **RF-017**: O sistema DEVE permitir, com uma versão em edição sem erros, escolher uma consulta de disponibilidade do Louvor e datas dela (todas do mesmo mês) e executar o teste de regras, que roda a geração com as regras em edição sem criar escalas, sem substituir as limitações da última geração e sem alterar nenhum outro dado.
- **RF-018**: O sistema DEVE mostrar as limitações e o relatório de participações do teste ao lado do resultado da versão vigente, ambos calculados com exatamente os mesmos dados de entrada, indicando qual é qual.
- **RF-019**: O sistema DEVE destacar as diferenças entre os dois resultados: vagas que passaram a ser preenchidas, vagas que passaram a ficar em aberto, e mudanças na quantidade de participações por pessoa (antes e depois); e DEVE informar quando não houver diferenças.

**Publicação e histórico**

- **RF-020**: O sistema DEVE permitir publicar a versão em edição, com nota opcional; a publicação cria uma nova versão numerada, que passa a ser a vigente, mantém a anterior guardada e encerra a versão em edição.
- **RF-021**: O sistema DEVE tratar a publicação como atômica: se algo falhar, a vigente e a versão em edição continuam exatamente como estavam.
- **RF-022**: O sistema DEVE avisar, na hora de publicar, quando outra versão foi publicada depois de a versão em edição ser criada, mostrar as diferenças entre a versão em edição e a vigente atual e exigir confirmação do líder antes de continuar.
- **RF-023**: O sistema DEVE oferecer o histórico com as versões publicadas (número, data, quem publicou e nota) e, para cada versão, o que mudou em relação à anterior (regras criadas, alteradas, ativadas e desativadas), em texto legível.
- **RF-024**: O sistema DEVE permitir restaurar uma versão antiga, criando uma versão em edição igual a ela (com confirmação quando houver uma versão em edição a ser substituída), sem alterar a vigente nem reescrever o histórico.
- **RF-025**: O sistema DEVE registrar, em cada geração de escalas, qual versão das regras foi usada, e DEVE mostrar o número e a data dessa versão no resultado da geração e na conferência.
- **RF-026**: A geração, o relatório e a conferência DEVEM sempre usar a versão vigente; uma geração em andamento durante uma publicação DEVE usar por inteiro uma única versão.

**Exportar para IA externa**

- **RF-027**: O sistema DEVE permitir exportar a versão em edição (ou, se não houver, a vigente) de duas formas: baixar o arquivo de regras, ou copiar o prompt que já inclui o arquivo.
- **RF-028**: O arquivo de regras DEVE trazer a versão do formato e, para cada regra: código, tipo, classificação, parâmetros, ordem, se está ativa e a observação.
- **RF-029**: O arquivo de regras e o prompt NÃO DEVEM conter nomes de pessoas, sexo, grupos familiares nem qualquer outro dado pessoal.
- **RF-030**: O prompt DEVE explicar, em português, o contexto (regras de escala de um ministério de louvor), o formato do arquivo, os tipos de regra aceitos com seus parâmetros e exemplos, e as instruções (alterar apenas o que o líder pedir, manter os códigos das regras existentes, não inventar tipos novos, não incluir dados de pessoas, devolver o arquivo completo), e DEVE trazer um espaço marcado para o líder escrever o que quer mudar.
- **RF-031**: O sistema DEVE avisar o líder, antes de exportar, de que o texto será levado a uma IA externa e de que ele não deve acrescentar nomes de pessoas.
- **RF-032**: O sistema NÃO DEVE chamar nenhuma IA nem serviço externo para exportar ou importar regras.

**Importar do arquivo**

- **RF-033**: O sistema DEVE permitir ao líder colar o conteúdo ou enviar o arquivo de regras devolvido pela IA.
- **RF-034**: O sistema DEVE validar o arquivo quanto a: formato e versão do formato, tipos conhecidos, parâmetros de cada tipo, códigos únicos, funções existentes no ministério e ausência de dados de pessoas, e DEVE apontar cada problema em português com a regra e o campo envolvidos; um arquivo com problemas NÃO DEVE ser importado.
- **RF-035**: Para um arquivo válido, o sistema DEVE mostrar as diferenças em relação à versão em edição (ou à vigente, se não houver edição): regras criadas, alteradas, desativadas e inalteradas, cada alteração descrita em texto legível, incluindo a explicação de consequência quando uma regra obrigatória é desativada ou afrouxada.
- **RF-036**: O sistema DEVE tratar como desativada uma regra que estava no conjunto e não está no arquivo (ela não some), e DEVE recusar o arquivo se isso atingir uma regra essencial.
- **RF-037**: O arquivo importado DEVE substituir a versão em edição somente depois de o líder confirmar (com aviso extra se houver alterações a serem substituídas), e NUNCA DEVE alterar a versão vigente diretamente; a partir daí vale o fluxo de testar e publicar.

**Permissões**

- **RF-038**: O sistema DEVE restringir ao líder do Louvor e aos administradores, por tela e por acesso direto, o acesso às regras, à edição, ao teste, à publicação, ao histórico, à restauração, à exportação e à importação, aplicando a restrição também no servidor.
- **RF-039**: O sistema NÃO DEVE exibir a participantes comuns nem a líderes de outros ministérios nenhuma parte desta funcionalidade.

### Entidades Principais

- **Conjunto de regras**: as regras de um ministério em um dado momento, com a classificação, a ordem e se cada uma está ativa.
- **Versão de regras**: instantâneo do conjunto, que pode estar vigente, em edição ou publicada (histórico). Tem número (quando publicada), data, quem publicou, nota opcional e a versão em que a edição se baseou.
- **Regra do Louvor**: código estável, tipo conhecido, classificação (obrigatória ou preferência), parâmetros, ordem, se está ativa, se é essencial e observação opcional.
- **Tipo de regra**: categoria executável pelo app, com seus parâmetros permitidos, explicações e limites do que pode ser ajustado.
- **Diferença entre versões**: lista de regras criadas, alteradas, ativadas, desativadas e inalteradas entre duas versões ou entre um arquivo e uma versão, em texto legível.
- **Arquivo de regras**: representação em JSON do conjunto de regras, com a versão do formato; sem dados de pessoas.
- **Teste de regras**: resultado temporário (limitações e relatório) de uma geração simulada com as regras em edição, comparado ao da vigente; não é gravado como geração.
- **Geração, limitação, relatório, conferência, consulta de disponibilidade, função, aptidão, vaga e escala**: já existem nas funcionalidades 003, 004 e 005. A geração passa a registrar a versão das regras que usou.

## Critérios de Sucesso *(obrigatório)*

### Resultados Mensuráveis

- **CS-001**: O líder altera um parâmetro de uma regra, testa em um mês real e publica a versão em menos de 10 minutos, sem ajuda de quem programa.
- **CS-002**: Em 100% dos casos, enquanto uma versão não é publicada, a geração, o relatório e a conferência produzem resultados idênticos aos que produziam antes de a edição começar.
- **CS-003**: Em 100% dos testes de regras, nenhuma escala, limitação, relatório, conferência ou registro de geração é criado ou alterado.
- **CS-004**: O líder vê o resultado do teste, com a comparação, em até 15 segundos para até 5 datas e 40 participantes.
- **CS-005**: Em 100% dos casos, uma versão com erros não pode ser testada nem publicada, e cada erro é mostrado em português com a regra e o campo.
- **CS-006**: Em 100% das publicações, a versão anterior continua consultável e restaurável, e a numeração é sequencial e sem repetição, inclusive com publicações simultâneas.
- **CS-007**: Toda geração registra a versão de regras usada, e 100% dos resultados e conferências exibem o número e a data dessa versão.
- **CS-008**: Em 100% das exportações, o arquivo e o prompt não contêm nome, sexo, grupo familiar nem outro dado de pessoa.
- **CS-009**: Exportar uma versão e importar o mesmo arquivo sem modificação resulta em "sem diferenças" em 100% dos casos.
- **CS-010**: Em 100% dos arquivos inválidos usados nos testes (formato, tipo desconhecido, parâmetro inválido, código repetido, função inexistente, dados de pessoas), nada é importado e cada problema é apontado com a regra e o campo.
- **CS-011**: Nenhuma pessoa que não seja líder do Louvor ou administrador consegue ver ou alterar regras, versões, testes, exportações ou importações, verificado por testes de acesso direto.
- **CS-012**: Em pelo menos 90% das tentativas do líder em um teste de uso, ele consegue desativar uma regra de preferência e entender a consequência mostrada sem precisar de explicação adicional.
- **CS-013**: As telas da funcionalidade funcionam em telas de celular comuns (largura de 360 px), sem rolagem horizontal da página inteira.

## Premissas

- A funcionalidade depende das anteriores: login e papéis (001), ministérios e participantes (002), funções, aptidões e escalas (003), consultas de disponibilidade (004) e geração de escalas do Louvor com regras como dados (005).
- As regras atuais do Louvor, já cadastradas pela funcionalidade 005, tornam-se a versão 1 e a primeira versão vigente; não há dados de pessoas nelas.
- As regras e o arquivo de regras contêm só parâmetros genéricos (funções, quantidades, vagas, classificações). Todos os dados de pessoas continuam nas telas da 005, o que mantém o repositório público e a IA externa livres de dados pessoais.
- Os tipos de regra aceitos são os que a funcionalidade 005 já executa. Criar um tipo novo exige desenvolvimento do aplicativo e está fora do alcance do líder, por esta tela ou por arquivo.
- O app define quais regras são essenciais; no ponto de partida, são a elegibilidade e as regras de que a geração depende para funcionar (como a que impede a mesma pessoa em duas vagas no mesmo culto, salvo exceção cadastrada, e a ordem de prioridade em caso de conflito). A lista final é definida no planejamento e exibida ao líder com o motivo de cada uma.
- Cada tipo define o que pode ser ajustado (limites mínimos e máximos aceitos para os parâmetros), quais classificações permite e se admite mais de uma regra; o app mostra isso nos formulários e nas mensagens de erro.
- Decisão do mantenedor (2026-12-01): a classificação obrigatória/preferência só pode ser trocada nos limites de participações (por pessoa e por função); a geração da 005 passa a obedecê-la nesses tipos. Os demais tipos têm classificação fixa.
- Como as regras padrão já ocupam todos os tipos, o único tipo que admite regras novas é o limite de participações por função (uma regra por função); os outros tipos têm uma regra só e a tela manda editar a existente. Estender isso a outros tipos exige desenvolvimento e fica para uma funcionalidade futura.
- Para o gerador respeitar essas escolhas, o motor da 005 é ajustado nesta funcionalidade (classificação nos limites e vários limites por função), com garantia de que, com as regras padrão, o resultado seja idêntico ao da 005.
- O código de uma regra nova é gerado pelo app a partir do tipo e de um número de ordem, não é editável pelo líder e nunca é reutilizado; no arquivo importado, uma regra nova precisa trazer um código ainda não usado.
- A reordenação da lista de prioridades em caso de conflito vale para os itens que o app já conhece; "regras obrigatórias" fica sempre em primeiro lugar, porque a geração nunca descumpre uma regra obrigatória.
- O teste de regras usa os cadastros de apoio e as restrições do mês já registrados e, quando houver, as escalas existentes do mês; não pede lista de ministros (o app sugere ministros de forma equilibrada nos dois resultados). Ambos os resultados do teste partem exatamente dos mesmos dados.
- O teste não substitui as limitações da última geração e não é guardado depois que o líder sai da tela.
- A verificação de "ausência de dados de pessoas" é feita comparando os textos do arquivo (observações e parâmetros) com os nomes dos participantes do ministério e rejeitando campos desconhecidos; ela reduz o risco, mas não substitui o cuidado do líder ao pedir alterações à IA.
- Quando a base mudou na publicação, "revisar as diferenças" significa ver o que a versão em edição tem de diferente da vigente atual e confirmar que quer publicá-la mesmo assim; o app não mescla alterações automaticamente.
- O texto em português que descreve cada regra e as explicações de consequência são produzidos pelo app a partir do tipo e dos parâmetros, não por IA.
- O histórico guarda todas as versões publicadas; não há limite nem remoção de versões antigas nesta funcionalidade.
- O app não envia notificações sobre publicações de regras; o líder e os administradores veem a versão vigente na tela.
- "Hoje" e as datas seguem o fuso de Brasília.
- O arquivo de regras tem um tamanho máximo razoável (recusando arquivos desproporcionais) e a tela de importação informa esse limite.
- Fora do escopo desta funcionalidade: criação de novos tipos de regra, regras de outros ministérios, edição dos dados de pessoas (cadastros de apoio), chamadas automáticas a qualquer IA, mesclagem automática de versões e remoção de versões do histórico.
- Dados pessoais seguem as regras de privacidade (LGPD) da constituição do projeto; esta funcionalidade não coleta nenhum dado pessoal novo, apenas registra quem publicou cada versão (o nome já existente no app).
