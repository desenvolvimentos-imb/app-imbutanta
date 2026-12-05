# Especificação da Funcionalidade: Cadastro Completo e Perfil

**Branch da Funcionalidade**: `013-cadastro-completo-perfil`

**Criada em**: 2026-12-04

**Status**: Rascunho

**Entrada**: Descrição do usuário: "Cadastro completo e perfil: fazer com que cada pessoa informe, no cadastro, além do nome, o seu sexo e o seu telefone (WhatsApp), e possa ver e corrigir esses dados quando quiser. O sexo é usado na composição vocal das escalas do Louvor, e o telefone permite que líderes entrem em contato com os participantes sobre as escalas. Os dados são pedidos com a finalidade explicada, ficam visíveis apenas a quem precisa deles e podem ser corrigidos ou apagados pela própria pessoa."

## Objetivo

Fazer com que cada pessoa informe, no cadastro, além do nome, o seu sexo e o seu telefone (WhatsApp), e possa ver e corrigir esses dados quando quiser. O sexo é usado na composição vocal das escalas do Louvor, e o telefone permite que líderes entrem em contato com os participantes sobre as escalas. Os dados são pedidos com a finalidade explicada, ficam visíveis apenas a quem precisa deles e podem ser corrigidos ou apagados pela própria pessoa.

## Definições

- **Dados de perfil**: nome, sexo e telefone da pessoa.
- **Telefone (WhatsApp)**: número de celular que a pessoa usa no WhatsApp, brasileiro ou de outro país.
- **Número brasileiro**: celular com DDD, no formato (11) 95673-2628.
- **Número internacional**: número de outro país, com código do país, código local (de área ou de operadora, quando o país usa) e número.
- **Cadastro completo**: conta que tem nome, sexo e telefone informados e válidos.
- **Quem decide**: administradores e líderes de ministério.
- **Participante do ministério**: pessoa aprovada que participa de um ministério.
- **Sexo**: valor escolhido pela própria pessoa no cadastro, na tela "Complete seu cadastro" ou em "Minha conta". É a única fonte do sexo no app: nem líderes nem administradores o preenchem ou alteram por outra pessoa.
- **Confirmação de idade**: declaração de que a pessoa tem 18 anos ou mais, ou de que tem autorização de um responsável para usar o app.

## Cenários de Usuário e Testes *(obrigatório)*

### História 1 - Cadastro novo com sexo, telefone e confirmação de idade (Prioridade: P1)

Uma pessoa nova abre o cadastro, informa nome, e-mail, senha, sexo e telefone (WhatsApp), escolhe os ministérios de que quer participar, confirma a idade e conclui. A conta segue para aprovação, como hoje.

**Por que esta prioridade**: sem pedir os dados na entrada, toda conta nova nasceria incompleta e o trabalho de completar cadastros só cresceria.

**Teste Independente**: Pode ser testada criando uma conta nova pelo formulário, com um telefone fictício, e conferindo que ela aparece para aprovação com sexo e telefone preenchidos.

**Cenários de Aceitação**:

1. **Dado** a tela de cadastro, **Quando** a pessoa a abre, **Então** vê os campos nome, e-mail, senha, sexo ("Masculino" ou "Feminino"), telefone (WhatsApp), ministérios e a confirmação de idade.
2. **Dado** os campos de sexo e telefone, **Quando** a pessoa os vê, **Então** ao lado de cada um há uma explicação curta: o sexo é usado para compor as vozes das escalas do Louvor e só líderes e administradores o veem; o telefone serve para líderes e administradores entrarem em contato sobre escalas.
3. **Dado** que sexo, telefone ou confirmação de idade faltam ou são inválidos, **Quando** a pessoa tenta concluir, **Então** o cadastro não é concluído e o app indica quais campos corrigir, sem apagar o que já foi digitado.
4. **Dado** que todos os dados são válidos, **Quando** a pessoa conclui, **Então** a conta é criada com sexo, telefone e confirmação de idade guardados e fica pendente de aprovação, como hoje.
5. **Dado** que a pessoa escolheu entrar pelo Google, **Quando** faz a primeira entrada, **Então**, antes de usar o app, ela completa o que falta (sexo, telefone, ministérios e confirmação de idade) e só depois a conta segue para a aprovação.
6. **Dado** o cadastro por Google que ainda não foi completado, **Quando** a pessoa tenta abrir outra tela do app, **Então** é levada de volta para completar o cadastro.
7. **Dado** que alguém tenta criar a conta por acesso direto ao servidor sem sexo, sem telefone válido ou sem a confirmação de idade, **Quando** envia o pedido, **Então** a conta não é criada.

---

### História 2 - Telefone brasileiro com máscara, exemplo e validação clara (Prioridade: P1)

O campo de telefone pede, por padrão, um número brasileiro. Aplica a máscara enquanto a pessoa digita, mostra um exemplo, abre o teclado numérico no celular, aceita colar um número em outros formatos e recusa números inválidos explicando o motivo.

**Por que esta prioridade**: um telefone errado inutiliza o motivo de pedi-lo; a validação clara evita que líderes encontrem números que não funcionam.

**Teste Independente**: Pode ser testada digitando e colando números válidos e inválidos no campo de telefone do cadastro ou de "Minha conta".

**Cenários de Aceitação**:

1. **Dado** o campo de telefone, **Quando** a pessoa o vê, **Então** ele mostra o exemplo "(11) 95673-2628", tem rótulo e, no celular, abre o teclado numérico.
2. **Dado** que a pessoa digita só números, **Quando** digita, **Então** a máscara é aplicada enquanto ela digita, no formato (11) 95673-2628.
3. **Dado** que a pessoa cola "+55 11 95673-2628", "11 95673 2628" ou "(11) 95673-2628", **Quando** cola, **Então** o campo ajusta o número para (11) 95673-2628.
4. **Dado** um número com letras, **Quando** a pessoa tenta salvar, **Então** é recusado com mensagem que diz que o telefone só pode ter números e mostra o exemplo.
5. **Dado** um número com tamanho errado, **Quando** a pessoa tenta salvar, **Então** é recusado com mensagem que diz que faltam ou sobram dígitos e mostra o exemplo.
6. **Dado** um DDD que não existe (por exemplo, 00 ou 20), **Quando** a pessoa tenta salvar, **Então** é recusado com mensagem que diz que o DDD não existe.
7. **Dado** um número de telefone fixo (sem o 9 inicial depois do DDD), **Quando** a pessoa tenta salvar, **Então** é recusado com mensagem que diz que o app precisa de um celular, com o 9 na frente, e mostra o exemplo.
8. **Dado** um número formado só por dígitos repetidos (por exemplo, (11) 99999-9999), **Quando** a pessoa tenta salvar, **Então** é recusado com mensagem clara.
9. **Dado** um telefone inválido, **Quando** alguém tenta salvá-lo por acesso direto ao servidor, **Então** o servidor o recusa do mesmo modo.
10. **Dado** um telefone válido, **Quando** é salvo, **Então** fica guardado em formato único e padronizado, com o código do país, e é mostrado formatado como (11) 95673-2628.
11. **Dado** duas pessoas que informam o mesmo número, **Quando** a segunda salva, **Então** o número é aceito, sem aviso de repetição.

---

### História 3 - Telefone de outro país (Prioridade: P1)

Quem tem número de outro país marca "Meu número é de outro país", escolhe o país em uma lista (com o código do país) e digita o número completo, incluindo o código local quando o país usa um.

**Por que esta prioridade**: a igreja tem membros que moram ou têm familiares fora do Brasil; sem esta opção eles não conseguiriam concluir o cadastro.

**Teste Independente**: Pode ser testada marcando a opção, escolhendo um país (por exemplo, Portugal, +351) e digitando números válidos e inválidos.

**Cenários de Aceitação**:

1. **Dado** o campo de telefone, **Quando** a pessoa marca "Meu número é de outro país", **Então** o campo muda para número internacional: aparecem uma lista de países com o código de cada um (por exemplo, +351) e o campo do número completo, com exemplo adequado ao país escolhido.
2. **Dado** um país escolhido e um número válido naquele país, incluindo o código local quando houver, **Quando** a pessoa salva, **Então** o telefone é aceito e guardado com o código do país.
3. **Dado** um número impossível naquele país (tamanho ou formato que o país não usa), **Quando** a pessoa tenta salvar, **Então** é recusado com mensagem que indica se o problema está no país, no código local ou no número.
4. **Dado** um país em que celular e fixo se distinguem pelo número, **Quando** a pessoa informa um número fixo, **Então** é recusado com mensagem que diz que é preciso um celular.
5. **Dado** que a pessoa digitou um número brasileiro e marca "Meu número é de outro país", **Quando** muda de modo e volta, **Então** o que havia digitado em cada modo continua lá.
6. **Dado** um telefone internacional salvo, **Quando** a pessoa o vê em "Minha conta", **Então** a opção "Meu número é de outro país" já aparece marcada, com o país escolhido e o número formatado conforme o país.

---

### História 4 - Quem já tem conta completa o cadastro (Prioridade: P1)

No primeiro acesso depois desta mudança, quem tem conta sem sexo ou telefone vê a tela "Complete seu cadastro", com a explicação de cada dado. Pode completar na hora ou adiar com "Agora não".

**Por que esta prioridade**: todas as contas atuais estão sem telefone e sem sexo informado pela própria pessoa; sem esta tela o recurso só valeria para contas novas.

**Teste Independente**: Pode ser testada com uma conta de teste antiga, sem sexo e sem telefone, entrando no app e completando ou adiando a tela.

**Cenários de Aceitação**:

1. **Dado** uma conta aprovada sem sexo ou sem telefone, **Quando** a pessoa entra no app, **Então** vê a tela "Complete seu cadastro" com a explicação de para que servem o sexo e o telefone e quem os vê.
2. **Dado** a tela "Complete seu cadastro", **Quando** a pessoa informa sexo e telefone válidos e salva, **Então** vê uma confirmação, a tela deixa de aparecer e ela segue para o app.
3. **Dado** a tela "Complete seu cadastro", **Quando** a pessoa toca em "Agora não", **Então** continua usando o app normalmente e a tela volta a aparecer no acesso seguinte, até o cadastro ser completado.
4. **Dado** que a tela foi adiada, **Quando** a pessoa quer ler escalas, informativos ou estudos, **Então** consegue, sem nenhum bloqueio.
5. **Dado** uma conta já completa, **Quando** a pessoa entra no app, **Então** a tela não aparece.

---

### História 5 - A pessoa vê e corrige os próprios dados em "Minha conta" (Prioridade: P1)

Em "Minha conta", a pessoa vê e edita nome, sexo e telefone e vê o seu e-mail e o seu papel.

**Por que esta prioridade**: é o direito do titular de ver e corrigir os próprios dados, exigido pela constituição, e é o caminho para corrigir um telefone que mudou.

**Teste Independente**: Pode ser testada editando nome, sexo e telefone de uma conta de teste e recarregando a tela.

**Cenários de Aceitação**:

1. **Dado** a área "Minha conta", **Quando** a pessoa a abre, **Então** vê nome, sexo e telefone preenchidos e editáveis, e e-mail e papel apenas para leitura.
2. **Dado** o e-mail, **Quando** a pessoa o vê, **Então** a tela informa que ele é o login da conta e não pode ser alterado aqui.
3. **Dado** alterações válidas, **Quando** a pessoa salva, **Então** o app confirma com mensagem clara, e os novos valores aparecem ao recarregar a tela.
4. **Dado** um telefone inválido, **Quando** a pessoa tenta salvar, **Então** recebe as mesmas mensagens do cadastro (brasileiro ou internacional) e nada é salvo, nem o nome.
5. **Dado** que a pessoa tenta apagar o telefone e salvar, **Quando** envia, **Então** o app recusa, explicando que o telefone é obrigatório e que, para remover todos os dados, existe a exclusão da conta.
6. **Dado** que a pessoa muda o sexo em "Minha conta", **Quando** salva, **Então** o novo valor passa a ser usado na composição vocal do Louvor nas próximas gerações de escala.
7. **Dado** a exclusão da conta, **Quando** a pessoa a confirma, **Então** nome, sexo e telefone são apagados junto com a conta.

---

### História 6 - Quem decide vê sexo e telefone, só de quem lhe cabe (Prioridade: P1)

Administradores veem sexo e telefone de todas as pessoas aprovadas; líderes veem dos participantes dos ministérios que lideram; os demais não veem de ninguém.

**Por que esta prioridade**: pedir os dados só se justifica se ficarem protegidos; é o núcleo de privacidade da funcionalidade.

**Teste Independente**: Pode ser testada com contas de teste de administrador, líder de dois ministérios, participante comum, membro sem ministério e pessoas pendente e recusada, consultando o que cada uma enxerga, na tela e por acesso direto ao servidor.

**Cenários de Aceitação**:

1. **Dado** uma pessoa com conta, **Quando** abre os próprios dados, **Então** vê sexo e telefone completos.
2. **Dado** um administrador, **Quando** consulta qualquer pessoa com conta aprovada, **Então** vê o sexo e o telefone dela.
3. **Dado** um líder do ministério A, **Quando** consulta um participante aprovado de A, **Então** vê o sexo e o telefone dele.
4. **Dado** o mesmo líder, **Quando** consulta uma pessoa que só participa do ministério B (que ele não lidera), um membro sem ministério, ou uma pessoa com cadastro pendente ou recusada, **Então** não vê o sexo nem o telefone dela.
5. **Dado** um participante comum ou um membro sem ministério, **Quando** consulta a lista de colegas do mesmo ministério, **Então** vê apenas nome e papel, como hoje, e não vê sexo nem telefone de ninguém.
6. **Dado** um participante comum, **Quando** tenta ler sexo ou telefone de um colega por acesso direto ao servidor, **Então** o servidor não os entrega.
7. **Dado** um participante que deixa o ministério A, **Quando** o líder de A volta a consultá-lo, **Então** o líder já não vê o sexo nem o telefone dele (a menos que outro ministério liderado por esse líder também o tenha como participante).
8. **Dado** um líder que deixa de liderar o ministério A, **Quando** consulta os participantes de A, **Então** não vê mais sexo nem telefone deles.

---

### História 7 - Líder abre uma conversa no WhatsApp com o participante (Prioridade: P2)

Na lista de participantes de um ministério, quem decide vê o telefone formatado e a ação "Abrir conversa no WhatsApp", que abre o WhatsApp no aparelho com a conversa já aberta com aquele número.

**Por que esta prioridade**: é a finalidade do telefone, mas depende de os dados já estarem coletados e protegidos.

**Teste Independente**: Pode ser testada com uma conta de líder de teste, tocando na ação de um participante com número brasileiro e de outro com número internacional, e conferindo que o WhatsApp abre com o número certo.

**Cenários de Aceitação**:

1. **Dado** um líder na lista de participantes do ministério que lidera, **Quando** ele vê um participante com telefone, **Então** vê o telefone formatado e a ação "Abrir conversa no WhatsApp".
2. **Dado** que o líder toca na ação de um número brasileiro ou internacional, **Quando** o WhatsApp está disponível no aparelho, **Então** ele abre com a conversa já aberta com aquele número, sem mensagem escrita pelo app.
3. **Dado** um administrador, **Quando** vê a lista de participantes de qualquer ministério ou o detalhe de uma pessoa, **Então** vê também o telefone formatado e a ação.
4. **Dado** um participante comum, **Quando** vê a lista do ministério, **Então** não vê telefone nem a ação.
5. **Dado** qualquer tela do app além da lista de participantes do ministério e do detalhe da pessoa (listas gerais, escalas, relatórios, arquivos exportados), **Quando** quem decide a abre, **Então** o telefone não aparece.
6. **Dado** o uso do app, **Quando** qualquer pessoa o usa, **Então** o app não envia nenhuma mensagem de WhatsApp por conta própria.

---

### História 8 - O sexo informado pela pessoa é a fonte da composição vocal do Louvor (Prioridade: P2)

O sexo informado pela própria pessoa passa a ser a única fonte usada na composição vocal do Louvor. O líder deixa de preenchê-lo e passa a vê-lo, sem poder alterá-lo.

**Por que esta prioridade**: é o benefício concreto para o Louvor, mas só aparece depois que as pessoas informarem o sexo.

**Teste Independente**: Pode ser testada com participantes do Louvor com e sem sexo informado, gerando uma escala e conferindo qual valor foi usado e o que a tela do líder mostra.

**Cenários de Aceitação**:

1. **Dado** um participante do Louvor que informou o sexo, **Quando** uma escala é gerada, **Então** a composição vocal usa o sexo informado por ele.
2. **Dado** um participante do Louvor que ainda não informou o sexo, **Quando** uma escala é gerada, **Então** ele é tratado como "sem sexo informado": não ocupa vaga de composição vocal, e o líder é avisado de quem está nessa situação, como o app já faz hoje para quem não tem sexo.
3. **Dado** a tela de cadastros do Louvor, **Quando** o líder a abre, **Então** vê o sexo de cada participante apenas para leitura, e para quem não informou vê a indicação "ainda não informado pela pessoa", sem nenhum campo para preencher.
4. **Dado** um líder, **Quando** tenta gravar ou alterar o sexo de um participante por acesso direto ao servidor, **Então** o servidor recusa.
5. **Dado** que a pessoa troca o sexo em "Minha conta", **Quando** o líder gera uma nova escala, **Então** a geração usa o novo valor.
6. **Dado** a exportação de dados para IA externa, relatórios e conferências do Louvor, **Quando** são gerados, **Então** nenhum deles traz nome junto com sexo ou telefone.

---

### História 9 - Transparência: a página de privacidade e os usos limitados (Prioridade: P2)

A página de privacidade lista nome, e-mail, sexo e telefone, com a finalidade de cada um, quem os vê e como corrigi-los ou apagá-los.

**Por que esta prioridade**: a constituição exige a página atualizada no mesmo PR de qualquer mudança nos dados coletados; hoje ela diz que nome e e-mail são os únicos dados.

**Teste Independente**: Pode ser testada lendo a página de privacidade, com e sem login, e conferindo cada dado listado.

**Cenários de Aceitação**:

1. **Dado** a página de privacidade, **Quando** alguém a abre, **Então** vê listados nome, e-mail, sexo e telefone, cada um com finalidade, quem o vê e como corrigi-lo ou apagá-lo.
2. **Dado** a página de privacidade, **Quando** alguém a lê, **Então** ela já não afirma que nome e e-mail são os únicos dados e informa que as mensagens automáticas por WhatsApp não existem e, se vierem a existir, exigirão consentimento próprio, separado e revogável.
3. **Dado** a confirmação de idade no cadastro, **Quando** a pessoa a lê, **Então** há um acesso direto aos termos e à página de privacidade.

---

### Casos Limite

- Uma pessoa com a conta recusada tenta preencher o cadastro: não pode usar o app; o comportamento de conta recusada continua como hoje, e sexo e telefone dela não ficam visíveis a líderes.
- A pessoa começa o cadastro por Google e abandona a tela de completar o cadastro: a conta fica sem aprovação pedida e, ao voltar, a tela reaparece com o que já havia sido informado.
- O Google já fornece o nome: a pessoa vê o nome preenchido e pode corrigi-lo; sexo e telefone nunca são presumidos.
- A pessoa digita só o DDD, ou o número sem DDD: o app indica que falta DDD ou que o número está incompleto e mostra o exemplo.
- A pessoa cola um número com o prefixo +55 e DDD válido, mas sem o 9 inicial: é recusado como telefone fixo.
- A pessoa cola um número internacional com o código de país diferente do escolhido na lista (por exemplo, "+351..." com Brasil marcado): o número é recusado com a mensagem de país ("Escolha o país do número na lista"), sem trocar o país sozinho.
- A pessoa escolhe um país e digita o código do país de novo no começo do número: o app reconhece e não duplica o código.
- Número internacional com tamanho possível, mas formato de fixo em país que distingue: é recusado como "não é celular".
- Duas contas com o mesmo número (famílias): ambas aceitas; o líder vê o mesmo número nas duas.
- Um líder lidera dois ministérios e a mesma pessoa participa de ambos: os dados aparecem uma só vez para ele, sem conflito.
- Um líder também participa de ministérios que não lidera: nesses, vê como participante comum (sem sexo e telefone dos colegas).
- Contas de teste que hoje têm sexo preenchido por líder: esse valor é descartado e elas passam a aparecer como "sem sexo informado" até completarem o cadastro.
- A pessoa informa o sexo enquanto o líder está com a tela de cadastros aberta: ao recarregar, o líder vê o valor informado.
- A pessoa tem uma escala já gerada e muda o sexo: as escalas já geradas não são alteradas; só as próximas gerações usam o novo valor.
- A pessoa exclui a conta: sexo e telefone são apagados; escalas e registros que dependiam da conta seguem as regras de exclusão que já existem.
- O app está sem o WhatsApp instalado no aparelho: a ação "Abrir conversa no WhatsApp" abre a versão web do WhatsApp ou mostra uma mensagem clara, sem erro técnico.
- Acesso direto ao servidor por quem não tem permissão (pedido de leitura de sexo ou telefone de outra pessoa): negado, sem revelar se o dado existe.

## Requisitos *(obrigatório)*

### Requisitos Funcionais

**Cadastro novo**

- **RF-001**: O cadastro MUST pedir nome, e-mail e senha (ou entrada pelo Google), sexo, telefone (WhatsApp) e os ministérios de que a pessoa quer participar, como hoje.
- **RF-002**: O sexo MUST ser escolhido entre "Masculino" e "Feminino", sem valor preenchido de antemão.
- **RF-003**: Ao lado dos campos de sexo e telefone, a tela MUST explicar de forma curta para que cada um serve e quem poderá vê-lo (sexo: composição vocal das escalas do Louvor, visível só a líderes e administradores; telefone: contato de líderes e administradores sobre escalas).
- **RF-004**: Sexo e telefone MUST ser obrigatórios para concluir o cadastro; se faltarem ou forem inválidos, o app MUST indicar quais campos corrigir, sem apagar o que a pessoa já digitou.
- **RF-005**: O cadastro MUST ter a confirmação de idade (18 anos ou mais, ou autorização de um responsável) e MUST NOT ser concluído sem ela. O app MUST guardar que a confirmação foi dada e quando.
- **RF-006**: Quem entra pelo Google MUST completar, antes de usar o app, o que falta (sexo, telefone, ministérios e confirmação de idade); só então a conta MUST seguir para a aprovação, como hoje.
- **RF-007**: Aprovação, papéis e ministérios MUST continuar funcionando como antes, apenas passando a incluir os dados novos.
- **RF-008**: As regras de obrigatoriedade e validade de sexo, telefone e confirmação de idade MUST ser aplicadas também no servidor, não só na tela.

**Telefone (WhatsApp)**

- **RF-009**: O campo de telefone MUST pedir, por padrão, um número brasileiro, mostrar o exemplo "(11) 95673-2628", aplicar a máscara enquanto a pessoa digita, abrir o teclado numérico no celular e aceitar colar números com espaços, traços, parênteses ou o prefixo +55, ajustando-os ao formato.
- **RF-010**: Um número brasileiro MUST ser aceito somente se tiver DDD existente seguido de um número de celular de nove dígitos começando por 9.
- **RF-011**: Números brasileiros com letras, tamanho errado, DDD inexistente, formato de telefone fixo ou formados só por dígitos repetidos MUST ser recusados com mensagem clara que diz o que está errado e mostra um exemplo.
- **RF-012**: Abaixo do campo MUST existir a opção "Meu número é de outro país"; ao marcá-la, o campo MUST mudar para número internacional, com a escolha do país em uma lista (com o código de cada país, por exemplo +351) e a digitação do número completo, incluindo o código local quando o país usar um.
- **RF-013**: Um número internacional MUST ser aceito somente se o código do país existir e se o código local e o número tiverem tamanho e formato possíveis naquele país; quando o país distinguir celular de fixo pelo número, só celular MUST ser aceito.
- **RF-014**: Números internacionais impossíveis MUST ser recusados com mensagem clara que indica se o problema está no país, no código local ou no número.
- **RF-015**: O telefone MUST ser aceito somente se válido, no cadastro e ao salvar o perfil, inclusive por acesso direto ao servidor.
- **RF-016**: O telefone MUST ser guardado em um formato único e padronizado, com o código do país, e MUST ser exibido formatado conforme o país (no Brasil, "(11) 95673-2628"). A pessoa não precisa digitar no formato certo; o app padroniza.
- **RF-017**: Ao alternar entre "número brasileiro" e "outro país" e voltar, o app MUST preservar o que a pessoa já digitou em cada modo.
- **RF-018**: O app MUST aceitar o mesmo telefone em mais de uma conta, sem recusar nem avisar de repetição.

**Quem já tem conta**

- **RF-019**: No primeiro acesso depois desta mudança, quem tem conta sem sexo ou telefone MUST ver a tela "Complete seu cadastro", com a explicação de cada dado.
- **RF-020**: A tela "Complete seu cadastro" MUST poder ser adiada com "Agora não"; a pessoa MUST continuar usando o app e a tela MUST voltar no acesso seguinte, até o cadastro ser completado. A tela MUST NOT bloquear a leitura de escalas, informativos e estudos.
- **RF-021**: A tela "Complete seu cadastro" MUST pedir só o que falta (sexo, telefone ou ambos) e MUST mostrar o que a pessoa já tem preenchido.

**Minha conta**

- **RF-022**: Em "Minha conta", a pessoa MUST poder ver e editar nome, sexo e telefone (com a mesma validação do cadastro, brasileira ou internacional) e ver o e-mail e o papel; salvar MUST confirmar a alteração com mensagem clara.
- **RF-023**: O e-mail MUST NOT ser alterado nesta funcionalidade; a tela MUST informar que ele é o login da conta.
- **RF-024**: O telefone MUST ser obrigatório para quem tem conta, podendo ser corrigido a qualquer momento; a tela MUST explicar que, para remover todos os dados, a pessoa usa a exclusão da conta.
- **RF-025**: A exclusão de conta que já existe MUST passar a apagar também sexo e telefone.
- **RF-026**: A página de privacidade MUST listar nome, e-mail, sexo e telefone, com a finalidade de cada um, quem os vê e como corrigi-los ou apagá-los, e MUST informar que mensagens automáticas por WhatsApp não existem e, se vierem a existir, exigirão consentimento específico, separado e revogável.

**Quem pode ver**

- **RF-027**: Cada pessoa MUST ver os próprios dados completos.
- **RF-028**: Administradores MUST ver sexo e telefone de todas as pessoas com conta aprovada.
- **RF-029**: Líderes de um ministério MUST ver sexo e telefone apenas dos participantes dos ministérios que lideram; quem deixa um ministério MUST deixar de ter sexo e telefone visíveis aos líderes dele; quem deixa de liderar um ministério MUST deixar de ver os dados dos participantes dele.
- **RF-030**: Participantes comuns e membros sem ministério MUST NOT ver sexo nem telefone de ninguém, nem mesmo dos colegas do mesmo ministério, inclusive por acesso direto ao servidor; os colegas continuam vendo apenas nome e papel, como hoje.
- **RF-031**: Pessoas com cadastro pendente ou recusado, ou fora de um ministério que o líder gerencia, MUST NOT ter sexo e telefone visíveis ao líder.
- **RF-032**: As regras de visibilidade MUST ser aplicadas no servidor, e não somente na interface.
- **RF-046**: O sexo MUST aparecer somente na tela de cadastros do Louvor (somente leitura, para quem gerencia o Louvor) e no cartão da pessoa em Usuários (administrador); nenhuma outra tela o mostra, nem a líderes de outros ministérios, pois sua única finalidade é a composição vocal do Louvor.

**Uso do telefone**

- **RF-033**: Na lista de participantes de um ministério, quem decide MUST ver o telefone formatado e a ação "Abrir conversa no WhatsApp", que abre o WhatsApp no aparelho de quem toca, com a conversa já aberta com aquele número, brasileiro ou internacional. O app MUST NOT enviar mensagens por conta própria.
- **RF-034**: O telefone MUST aparecer somente na lista de participantes do ministério e no detalhe da pessoa, e MUST NOT aparecer em listas gerais, relatórios, escalas nem arquivos exportados para outras ferramentas.
- **RF-035**: O envio de mensagens automáticas por WhatsApp MUST NOT fazer parte desta funcionalidade.

**Sexo e o Louvor**

- **RF-036**: O sexo informado pela própria pessoa MUST ser a única fonte usada na composição vocal do Louvor. O preenchimento do sexo pelo líder, para cada ministério, MUST deixar de existir (tela e servidor), e os valores que líderes já haviam preenchido MUST ser descartados.
- **RF-037**: Quem ainda não informou o sexo MUST ser tratado pelo Louvor como "sem sexo informado" (sem ocupar vaga de composição vocal e com aviso ao líder), como o app já faz hoje.
- **RF-038**: A tela de cadastros do Louvor MUST mostrar o sexo de cada participante somente para leitura, ou a indicação "ainda não informado pela pessoa", e MUST NOT oferecer edição.
- **RF-039**: Mudança de sexo em "Minha conta" MUST valer nas próximas gerações de escala; escalas já geradas MUST NOT ser alteradas.
- **RF-040**: Nenhum arquivo para IA externa, relatório ou conferência MUST exportar nome junto com sexo ou telefone.

**Privacidade**

- **RF-041**: O app MUST NOT usar sexo nem telefone para nenhuma finalidade além das descritas nesta especificação.
- **RF-042**: Quando uma conta é excluída, sexo e telefone MUST ser excluídos junto.
- **RF-043**: Dados reais de pessoas MUST NOT entrar no repositório; testes e exemplos MUST usar apenas pessoas e números fictícios.

**Celular e computador**

- **RF-044**: Cadastro, "Complete seu cadastro" e "Minha conta" MUST funcionar bem em celular e computador, seguindo os padrões de formulário do app.
- **RF-045**: Nessas telas, o campo de telefone MUST ter rótulo; o exemplo de formato e as mensagens de erro MUST ser lidos por leitores de tela; e a máscara MUST NOT atrapalhar quem usa teclado.

### Entidades Principais *(inclua se a funcionalidade envolver dados)*

- **Perfil da pessoa**: nome, sexo e telefone de uma conta, mais a data da confirmação de idade. Cada conta tem um único perfil; é apagado junto com a conta.
- **Telefone**: número padronizado com código do país, de um país escolhido (Brasil por padrão), sempre de celular, sem exigência de ser único entre contas.
- **Participação em ministério** (já existe): liga pessoas a ministérios e define quais líderes podem ver sexo e telefone de quais pessoas.
- **Confirmação de idade**: registro de que a pessoa declarou ter 18 anos ou mais, ou autorização de um responsável, e quando.

## Critérios de Sucesso *(obrigatório)*

### Resultados Mensuráveis

- **CS-001**: Uma pessoa nova conclui o cadastro completo (dados, telefone, ministérios e confirmação) em até 3 minutos, sem ajuda, no celular.
- **CS-002**: Pessoa com conta antiga completa a tela "Complete seu cadastro" em até 1 minuto.
- **CS-003**: 100% dos números brasileiros dos exemplos de aceitação (válidos e inválidos, de formatos colados diferentes) são classificados corretamente e cada recusa mostra uma mensagem que diz o que corrigir.
- **CS-004**: 100% dos telefones salvos ficam em formato padronizado e são exibidos formatados do mesmo jeito em todas as telas onde aparecem.
- **CS-005**: Nos testes de acesso com as contas de teste (administrador, líder, participante comum, membro sem ministério, pendente, recusada), 0 leituras indevidas de sexo ou telefone, na tela e por acesso direto ao servidor.
- **CS-006**: Quem deixa um ministério ou deixa de liderá-lo deixa de ter os dados visíveis ao líder imediatamente, em 100% dos casos testados.
- **CS-007**: Em 100% das gerações de escala testadas, a composição vocal usa o sexo informado pela pessoa, e quem não informou é sinalizado ao líder.
- **CS-008**: Um líder abre a conversa no WhatsApp com um participante em até 2 toques a partir da lista de participantes do ministério.
- **CS-009**: Cadastro, "Complete seu cadastro" e "Minha conta" funcionam sem rolagem horizontal e sem sobreposição em celular e em computador, e uma pessoa que usa só teclado e leitor de tela conclui todo o percurso.
- **CS-010**: Em até 30 dias depois da entrega, pelo menos 80% das contas aprovadas ativas têm sexo e telefone informados.
- **CS-011**: A página de privacidade lista 100% dos dados pessoais que o app guarda (nome, e-mail, sexo e telefone), com finalidade, quem vê e como corrigir ou apagar.

## Premissas

- O sexo tem só duas opções ("Masculino" e "Feminino") porque a finalidade é a composição vocal do Louvor; outras opções não têm uso nas regras atuais e podem ser discutidas em outra funcionalidade.
- O app ainda não é usado por pessoas reais; as contas existentes são fictícias (de teste). Por isso o sexo preenchido por líderes é descartado, sem período de transição.
- A confirmação de idade é pedida no cadastro novo e na primeira entrada por Google; contas que já existem não a recebem na tela "Complete seu cadastro", pois já foram aprovadas sem ela.
- A confirmação de idade é uma declaração da própria pessoa; o app não verifica documento, idade nem autorização do responsável.
- A obrigatoriedade do telefone vale para contas aprovadas; quem adia "Complete seu cadastro" continua usando o app normalmente.
- O telefone pode ser compartilhado entre pessoas (famílias); por isso não há verificação de unicidade nem confirmação por código enviado ao número.
- A base legal de coleta de sexo e telefone é a execução da finalidade declarada (composição das escalas e contato sobre elas), com a explicação mostrada no ponto de coleta; a revisão jurídica do detalhe fica como pendência registrada na constituição.
- A participação em ministérios pode indicar filiação religiosa (dado sensível); esta funcionalidade não altera como ela já é tratada.
- Abrir a conversa no WhatsApp usa o próprio aplicativo ou o WhatsApp Web do aparelho de quem toca; o app não usa serviço pago e não envia mensagens.
- A lista de países e as regras de numeração internacional vêm de uma fonte pronta e gratuita, mantida atualizada; o app não mantém tabela própria de países.
- Esta funcionalidade parte do que já existe: login, papéis, aprovação, ministérios, "Minha conta", exclusão de conta, página de privacidade e o Louvor das funcionalidades 001 a 012.
- Fora do escopo desta funcionalidade, e sem mudar nada hoje: alteração do e-mail, envio de mensagens por WhatsApp (próprio consentimento, separado e revogável, e decisão registrada), exportação de contatos e filtros por sexo ou telefone nas listas.
