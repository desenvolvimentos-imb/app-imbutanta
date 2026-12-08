# Especificação da Funcionalidade: Notificações, Lembretes e Avisos no Celular

**Branch da Funcionalidade**: `015-notificacoes-avisos`

**Criada em**: 2026-12-08

**Status**: Rascunho

**Entrada**: Descrição do usuário: "Notificações, lembretes e avisos no celular: avisar cada pessoa do que acontece e do que ela precisa fazer (ser escalada, troca pedida, consulta de disponibilidade aberta, informativo ou estudo novo, lembretes de escala e de prazo), dentro do app e, se a pessoa quiser, na tela do aparelho, com preferências por categoria e por canal."

## Objetivo

Avisar cada pessoa do que acontece e do que ela precisa fazer, sem depender de abrir várias telas para descobrir: ser escalada, uma troca pedida a ela, uma consulta de disponibilidade aberta, um informativo ou estudo novo, e lembretes antes de uma escala ou do fim de um prazo. Os avisos aparecem dentro do app e, se a pessoa quiser, também na tela do aparelho (celular, tablet ou computador), mesmo com o app fechado. Cada pessoa escolhe de que tipo de aviso quer ser notificada e por onde. Outras formas de aviso, como mensagem por WhatsApp, poderão ser acrescentadas depois, sem mudar o que a pessoa vê aqui.

## Definições

- **Aviso**: mensagem curta, destinada a uma só pessoa, dizendo que algo aconteceu, com um link para a tela onde ela pode ver ou agir.
- **Lembrete**: aviso gerado por um horário (por exemplo, a véspera de uma escala), e não por uma ação de alguém.
- **Aviso no aparelho**: aviso que aparece na tela do aparelho, mesmo com o app fechado (também chamado de *push*).
- **Aparelho ativado**: celular, tablet ou computador em que a pessoa autorizou receber avisos no aparelho.
- **Pendência**: algo que ainda espera ação da pessoa e que aparece na tela inicial; some sozinha quando a pessoa age. O aviso registra um acontecimento; a pendência mostra o que falta fazer.
- **Não lido**: aviso que a pessoa ainda não abriu.
- **Categoria**: grupo de avisos que a pessoa pode ligar ou desligar (Escalas e trocas, Disponibilidade, Informativos, Estudos e, para quem decide, Gestão).
- **Canal**: por onde o aviso chega (hoje, "No app" e "No aparelho").
- **Resolvido**: aviso que pedia uma ação e que a pessoa já cumpriu.

## Cenários de Usuário e Testes *(obrigatório)*

### História 1 - A pessoa vê seus avisos no app (Prioridade: P1)

No cabeçalho, em qualquer tela, um sino mostra quantos avisos a pessoa ainda não abriu. Ao tocar nele, ela vê a lista "Avisos", do mais recente para o mais antigo, e ao abrir um aviso vai direto para a tela onde pode ver ou agir.

**Por que esta prioridade**: é o coração da funcionalidade; sem a lista de avisos no app, nenhum outro canal tem onde se apoiar.

**Teste Independente**: Pode ser testada com uma conta fictícia que tenha avisos lidos, não lidos e resolvidos, conferindo o sino, a lista, os filtros, a marcação como lido e a abertura do aviso.

**Cenários de Aceitação**:

1. **Dado** uma pessoa logada, **Quando** vê o cabeçalho em celular ou computador, **Então** encontra o sino com a quantidade de avisos não lidos, mostrando "9+" quando houver mais de nove, e o leitor de tela anuncia, por exemplo, "Avisos, 3 não lidos".
2. **Dado** uma pessoa sem avisos não lidos, **Quando** vê o sino, **Então** ele não mostra número e o leitor de tela anuncia "Avisos, nenhum não lido".
3. **Dado** o sino, **Quando** a pessoa o toca, **Então** abre a tela "Avisos" com a lista do mais recente para o mais antigo, agrupada por dia, cada aviso com mensagem, horário e ícone da categoria.
4. **Dado** a lista, **Quando** há avisos não lidos, **Então** eles aparecem em destaque por texto e forma (por exemplo, o rótulo "Novo" e um marcador), e não apenas por cor.
5. **Dado** a lista, **Quando** a pessoa escolhe o filtro "Não lidos" ou "Todos", **Então** a lista mostra só os não lidos ou todos, respectivamente.
6. **Dado** avisos não lidos, **Quando** a pessoa usa "Marcar todos como lidos", **Então** todos passam a lidos e o sino zera.
7. **Dado** um aviso, **Quando** a pessoa o abre, **Então** ele é marcado como lido e ela é levada à tela relacionada.
8. **Dado** um aviso cuja tela não está mais disponível (por exemplo, o conteúdo foi retirado), **Quando** a pessoa o abre, **Então** o app mostra a mensagem padrão de "não disponível".
9. **Dado** um aviso que pede uma ação (responder a uma escala, a um pedido de troca ou a uma consulta), **Quando** a pessoa faz a ação, **Então** o aviso deixa de contar como não lido e passa a aparecer como "resolvido".
10. **Dado** mais de 20 avisos, **Quando** a pessoa abre a tela, **Então** vê os 20 mais recentes e pode carregar mais.
11. **Dado** uma pessoa sem nenhum aviso, **Quando** abre a tela, **Então** vê uma mensagem de que não há nada por enquanto.
12. **Dado** que chegou um aviso novo, **Quando** a pessoa navega pelo app ou volta a ele, **Então** a contagem do sino é atualizada; o app não consulta o servidor continuamente.
13. **Dado** a tela inicial, **Quando** a pessoa a abre, **Então** continua vendo as pendências; os avisos não as substituem.

---

### História 2 - Acontecimentos geram avisos para as pessoas certas (Prioridade: P1)

Quando algo relevante acontece (a pessoa é escalada, alguém pede uma troca, uma consulta é aberta, um conteúdo é publicado, chega um pedido para quem decide), o app cria um aviso para cada pessoa que precisa saber, e só para ela.

**Por que esta prioridade**: é o que torna os avisos úteis; sem os gatilhos corretos, a lista fica vazia ou, pior, mostra o que a pessoa não deveria ver.

**Teste Independente**: Pode ser testada provocando, com pessoas fictícias, cada acontecimento listado e conferindo quem recebeu aviso e quem não recebeu.

**Cenários de Aceitação**:

1. **Dado** uma escala, **Quando** ela é publicada ou a pessoa é incluída depois, **Então** a pessoa escalada recebe aviso de que foi escalada.
2. **Dado** uma escala publicada, **Quando** a data ou o horário muda, **Então** as pessoas escaladas recebem aviso da mudança.
3. **Dado** uma escala publicada, **Quando** ela é cancelada, **Então** as pessoas escaladas recebem aviso do cancelamento; e **Quando** uma pessoa é retirada da escala, **Então** ela recebe aviso da retirada.
4. **Dado** um pedido de troca, **Quando** uma pessoa o faz a outra, **Então** a outra recebe aviso do pedido.
5. **Dado** um pedido de troca feito por uma pessoa, **Quando** ele é aceito, recusado ou decidido pelo líder, **Então** quem pediu recebe aviso do resultado.
6. **Dado** um pedido de troca que precisa de aprovação, **Quando** ele chega, **Então** quem aprova recebe aviso de que há um pedido para aprovar.
7. **Dado** uma consulta de disponibilidade, **Quando** ela é aberta, **Então** as pessoas dos ministérios para os quais foi aberta recebem aviso.
8. **Dado** um informativo ou estudo, **Quando** é publicado pela primeira vez, **Então** recebem aviso apenas as pessoas que podem lê-lo (se é geral, todas com acesso; se é de ministério, só participantes desse ministério).
9. **Dado** um informativo ou estudo já publicado, **Quando** é editado, despublicado, arquivado ou publicado de novo, **Então** nenhum novo aviso é criado.
10. **Dado** um rascunho, **Quando** é salvo ou alterado, **Então** nenhum aviso é criado.
11. **Dado** um pedido de entrada em um ministério, **Quando** ele chega, **Então** quem lidera esse ministério recebe aviso; e **Quando** uma nova conta aguarda aprovação, **Então** os administradores recebem aviso.
12. **Dado** que uma pessoa realizou a ação que gerou o aviso, **Quando** o aviso seria criado para ela mesma, **Então** ela não o recebe.
13. **Dado** uma conta pendente, recusada ou sem acesso, **Quando** ocorre um acontecimento que a envolveria, **Então** nenhum aviso é criado para ela.

---

### História 3 - A pessoa escolhe o que e por onde receber (Prioridade: P1)

Em "Minha conta", em "Preferências de avisos", a pessoa liga ou desliga cada categoria para "No app" e "No aparelho" e escolhe quando quer o lembrete de escala.

**Por que esta prioridade**: o respeito à vontade da pessoa é o que evita que os avisos sejam silenciados ou ignorados por excesso; também é exigência de consentimento do canal no aparelho.

**Teste Independente**: Pode ser testada alterando cada chave com uma conta fictícia e provocando acontecimentos para conferir se o aviso é criado ou não.

**Cenários de Aceitação**:

1. **Dado** uma pessoa logada, **Quando** abre "Minha conta", **Então** encontra "Preferências de avisos".
2. **Dado** a tela de preferências, **Quando** a pessoa a abre, **Então** vê uma linha para cada categoria que lhe cabe, cada uma com as chaves "No app" e "No aparelho"; a categoria Gestão só aparece para administradores e líderes.
3. **Dado** uma pessoa que nunca mexeu nas preferências, **Quando** vê a tela, **Então** "No app" está ligado em todas as categorias e "No aparelho" está ligado em Escalas e trocas, Disponibilidade e Gestão e desligado em Informativos e Estudos.
4. **Dado** que a pessoa não ativou nenhum aparelho, **Quando** vê as chaves "No aparelho", **Então** a tela deixa claro que elas só têm efeito depois de ativar ao menos um aparelho, com o caminho para ativar.
5. **Dado** uma categoria desligada em "No app", **Quando** ocorre um acontecimento dela, **Então** nenhum aviso novo é criado; os avisos já recebidos continuam na lista.
6. **Dado** uma categoria desligada que a pessoa liga de novo, **Quando** ela volta a ligar, **Então** os avisos do período desligado não são recriados.
7. **Dado** uma categoria com "No aparelho" desligado e "No app" ligado, **Quando** ocorre um acontecimento dela, **Então** o aviso aparece no app, mas não no aparelho.
8. **Dado** uma categoria com "No app" desligado, **Quando** a pessoa vê a linha dela, **Então** "No aparelho" aparece desabilitada com a explicação de que, sem o aviso no app, nada é enviado ao aparelho.
9. **Dado** a escolha do lembrete de escala, **Quando** a pessoa escolhe véspera, três dias antes ou ambos, **Então** só passa a receber os lembretes escolhidos.

---

### História 4 - Lembretes antes de escalas e prazos (Prioridade: P2)

O app lembra a pessoa na véspera da escala, avisa quando ela ainda não respondeu à escala e avisa quando uma consulta de disponibilidade com prazo está perto de acabar sem resposta dela.

**Por que esta prioridade**: reduz faltas e respostas esquecidas, que são a dor central do dia a dia; depende dos avisos da história 1.

**Teste Independente**: Pode ser testada com escalas e consultas fictícias em datas controladas, conferindo quem recebe lembrete, quando e quantas vezes, inclusive ao repetir a rotina.

**Cenários de Aceitação**:

1. **Dado** uma pessoa escalada em uma escala publicada que ela não recusou, **Quando** chega a véspera, **Então** ela recebe um lembrete pela manhã, entre 8h e 10h (horário de São Paulo).
2. **Dado** uma pessoa escalada que ainda não respondeu, **Quando** faltam três dias para a escala, **Então** ela recebe um lembrete dizendo que falta responder, além do lembrete da véspera.
3. **Dado** uma consulta de disponibilidade com prazo, **Quando** faltam dois dias para o prazo, **Então** quem ainda não respondeu recebe um lembrete.
4. **Dado** que a rotina de lembretes roda mais de uma vez, ou que a escala é editada sem mudar a data, **Quando** o lembrete já foi gerado, **Então** a pessoa não recebe um segundo lembrete igual para o mesmo evento.
5. **Dado** que a data ou o horário da escala mudou, **Quando** os lembretes são avaliados, **Então** passam a valer para a nova data.
6. **Dado** uma escala cancelada ou já passada, **Quando** os lembretes são avaliados, **Então** nenhum lembrete é gerado; o mesmo vale para o lembrete de "falta responder" quando a pessoa já respondeu.
7. **Dado** uma pessoa que recusou a escala, **Quando** chega a véspera, **Então** ela não recebe lembrete.
8. **Dado** que a pessoa escolheu em "Preferências de avisos" receber só a véspera (ou só os três dias antes), **Quando** os lembretes são gerados, **Então** só o escolhido é gerado.

---

### História 5 - Ativar avisos no aparelho (Prioridade: P2)

A pessoa ativa os avisos no aparelho em que está, entendendo o que será enviado e podendo desligar a qualquer momento. Ela vê seus aparelhos, remove os que não usa mais e testa se o aparelho atual funciona.

**Por que esta prioridade**: sem aparelho ativado não há aviso na tela do aparelho; mas o app já é útil só com os avisos dentro dele.

**Teste Independente**: Pode ser testada com aparelhos e navegadores fictícios ou simulados, conferindo cada situação (permitido, negado, sem suporte, iPhone no navegador, limite de cinco).

**Cenários de Aceitação**:

1. **Dado** "Preferências de avisos", **Quando** a pessoa quer ativar, **Então** encontra a ação "Ativar avisos neste aparelho".
2. **Dado** qualquer tela do app, **Quando** ela é aberta, **Então** o app nunca pede a autorização do aparelho sozinho; o pedido só acontece depois que a pessoa toca em "Ativar avisos neste aparelho".
3. **Dado** que a pessoa tocou em ativar, **Quando** o pedido de autorização ainda não foi feito, **Então** a tela explica em linguagem simples o que será enviado e que ela pode desligar quando quiser.
4. **Dado** a tela inicial de uma pessoa que ainda não ativou nenhum aparelho, **Quando** ela a abre, **Então** vê um convite curto para ativar, que pode ser dispensado; se dispensado, ele volta no máximo uma vez por mês, até ela ativar ou escolher "Não quero".
5. **Dado** um iPhone ou iPad com o app aberto no navegador, **Quando** a pessoa vai ativar, **Então** a tela explica, passo a passo e com texto simples, como instalar o app na tela inicial e voltar para ativar.
6. **Dado** um aparelho ou navegador que não permite avisos no aparelho, **Quando** a pessoa abre as preferências, **Então** a tela informa isso com clareza, sem mostrar uma ação que não funciona.
7. **Dado** que a pessoa negou a autorização, **Quando** volta à tela, **Então** ela explica como liberar nas configurações do aparelho.
8. **Dado** que a pessoa desativou os avisos nas configurações do aparelho, **Quando** o app percebe, **Então** deixa de enviar a esse aparelho e o mostra como desativado.
9. **Dado** a pessoa com aparelhos ativados, **Quando** abre as preferências, **Então** vê a lista dos seus aparelhos (por exemplo, "iPhone, Safari" ou "Chrome no Windows") com a data de ativação de cada um, e pode remover qualquer um.
10. **Dado** o aparelho em que a pessoa está ativado, **Quando** ela escolhe enviar um aviso de teste, **Então** recebe um aviso de teste nesse aparelho, confirmando que funciona.
11. **Dado** uma pessoa com cinco aparelhos ativados, **Quando** tenta ativar um sexto, **Então** o app pede que ela remova algum antes.
12. **Dado** uma pessoa que sai da conta em um aparelho, **Quando** a saída termina, **Então** esse aparelho deixa de receber avisos dessa conta.

---

### História 6 - O aviso chega na tela do aparelho com segurança (Prioridade: P2)

Cada aviso criado para a pessoa em uma categoria habilitada no aparelho chega à tela de todos os aparelhos dela, com texto genérico, no horário adequado, e ao tocar leva à tela certa.

**Por que esta prioridade**: é o benefício que dá ao app o valor de avisar com o app fechado; a segurança do conteúdo e do horário é o que o torna aceitável.

**Teste Independente**: Pode ser testada com aparelhos fictícios, conferindo o texto, a quantidade de envios por aparelho, o horário, o toque e as falhas.

**Cenários de Aceitação**:

1. **Dado** um aviso criado em uma categoria habilitada "No aparelho", **Quando** ele é enviado, **Então** chega uma vez a cada aparelho ativado da pessoa e continua na lista de avisos do app.
2. **Dado** o texto do aviso no aparelho, **Quando** ele aparece na tela, **Então** é genérico e curto (por exemplo, "Você foi escalado(a) para uma nova escala" ou "Novo informativo"), sem título de informativo ou estudo, sem nome de outra pessoa e sem nome de ministério.
3. **Dado** que a pessoa toca no aviso no aparelho, **Quando** está logada, **Então** o app abre na tela relacionada; **Quando** não está logada, **Então** ela entra e é levada à mesma tela.
4. **Dado** que a tela relacionada não está mais disponível, **Quando** a pessoa toca no aviso, **Então** o app mostra a mensagem padrão de "não disponível".
5. **Dado** um aviso criado entre 22h e 7h (horário de São Paulo), **Quando** ele deve ir ao aparelho, **Então** é entregue às 7h; os demais são entregues em até alguns minutos; o aviso no app aparece na hora em qualquer caso.
6. **Dado** um aparelho que deixou de ser alcançável (app desinstalado ou autorização removida), **Quando** o app percebe, **Então** o remove da lista, sem tentar enviar indefinidamente.
7. **Dado** uma falha de entrega no aparelho, **Quando** ela ocorre, **Então** o aviso continua aparecendo no app.
8. **Dado** uma pessoa que saiu da conta no aparelho, que excluiu a conta ou cuja conta ficou sem acesso, **Quando** um aviso é criado, **Então** nada é enviado a esses aparelhos.

---

### História 7 - Cada pessoa vê só o que é seu (Prioridade: P1)

Avisos, aparelhos e preferências são individuais: ninguém os vê além da própria pessoa, e um aviso nunca revela o que ela não poderia ler.

**Por que esta prioridade**: é a regra de privacidade e de acesso que sustenta todas as outras.

**Teste Independente**: Pode ser testada com pessoas fictícias de papéis diferentes, tentando ler avisos, aparelhos e preferências alheios, inclusive por acesso direto ao servidor.

**Cenários de Aceitação**:

1. **Dado** duas pessoas, **Quando** uma tenta ler avisos, aparelhos ou preferências da outra, **Então** não consegue, nem pela interface nem por acesso direto ao servidor.
2. **Dado** líderes e administradores, **Quando** consultam o app, **Então** não veem avisos, aparelhos nem preferências de outras pessoas.
3. **Dado** uma pessoa que deixa um ministério, **Quando** ela abre seus avisos, **Então** os avisos desse ministério deixam de aparecer para ela.
4. **Dado** um informativo, estudo, escala ou consulta que é excluído, **Quando** a lista é aberta, **Então** os avisos ligados a ele foram removidos.
5. **Dado** um aviso, **Quando** a pessoa o lê (no app ou no aparelho), **Então** ele não contém sexo, telefone nem dado que ela não possa ver nas telas normais do app.

---

### História 8 - Dados e privacidade em dia (Prioridade: P1)

Os avisos, as preferências e os aparelhos entram em "Meus dados" e na cópia, a página de privacidade os explica, e a decisão de oferecer avisos no aparelho fica registrada.

**Por que esta prioridade**: a constituição exige que toda funcionalidade que guarda dados de pessoas os classifique e os explique no mesmo PR.

**Teste Independente**: Pode ser testada conferindo "Meus dados", a cópia baixada, a página de privacidade, o registro de dados pessoais e a exclusão de conta.

**Cenários de Aceitação**:

1. **Dado** a tela "Meus dados", **Quando** a pessoa a abre, **Então** vê as seções de avisos, preferências de avisos e aparelhos ativados, cada uma com a finalidade e como corrigir ou apagar.
2. **Dado** a seção de aparelhos, **Quando** ela é exibida ou entra na cópia, **Então** mostra o nome do aparelho e a data de ativação, e nunca os dados técnicos de contato do aparelho.
3. **Dado** a cópia dos dados, **Quando** a pessoa baixa nos dois formatos, **Então** os avisos, as preferências e os aparelhos aparecem com o mesmo conteúdo da tela.
4. **Dado** a página de privacidade, **Quando** alguém a lê, **Então** vê a menção aos avisos, às preferências e aos aparelhos, com a explicação de que a autorização é dada pela própria pessoa e pode ser retirada a qualquer momento.
5. **Dado** avisos com mais de noventa dias, **Quando** a limpeza automática roda, **Então** eles são apagados.
6. **Dado** uma pessoa que exclui a conta, **Quando** a exclusão termina, **Então** avisos, aparelhos e preferências dela são excluídos.
7. **Dado** o registro de dados pessoais do repositório, **Quando** a verificação automática roda, **Então** os novos locais de dados (avisos, preferências, aparelhos) estão classificados e a verificação passa.
8. **Dado** o repositório, **Quando** alguém o consulta, **Então** existe um registro de decisão sobre oferecer avisos no aparelho, e nenhuma chave ou segredo do envio está versionado.

---

### História 9 - Celular, computador e acessibilidade (Prioridade: P2)

O sino, a tela "Avisos", as preferências e a ativação seguem os padrões de tela do app em celular e computador e atendem aos mesmos requisitos de acessibilidade do restante.

**Por que esta prioridade**: o público inclui pessoas de todas as idades e usa tanto celular quanto computador.

**Teste Independente**: Pode ser testada nas larguras de celular, tablet e computador, com teclado e com leitor de tela.

**Cenários de Aceitação**:

1. **Dado** celular, tablet e computador, **Quando** a pessoa usa o sino, a tela "Avisos", as preferências e a ativação, **Então** cada tela aproveita a largura disponível sem rolagem horizontal e sem ser só a coluna de celular centralizada.
2. **Dado** o uso só com teclado, **Quando** a pessoa percorre o sino, a lista, os filtros, as chaves e as ações, **Então** consegue usar tudo, com foco visível.
3. **Dado** um leitor de tela, **Quando** a pessoa usa essas telas, **Então** cada aviso é lido com sua mensagem, horário, categoria e situação (novo, lido ou resolvido), e as chaves informam seu estado.
4. **Dado** a tela "Avisos", **Quando** a pessoa parte da tela inicial, **Então** a alcança em um toque ou clique, pelo sino.

---

### Casos Limite

- Uma pessoa recebe vários avisos quase ao mesmo tempo (por exemplo, é incluída em várias escalas): cada acontecimento gera seu aviso, e a lista continua legível e paginada.
- A mesma pessoa tem o mesmo acontecimento repetido (por exemplo, a escala é salva duas vezes sem mudança): nenhum aviso duplicado é criado.
- A escala muda de data depois de um lembrete já gerado: o lembrete antigo permanece como histórico e os novos valem para a nova data, sem duplicar para a mesma data.
- A pessoa é escalada e retirada em seguida: os dois avisos existem, na ordem em que ocorreram.
- A pessoa tem o app aberto em dois aparelhos: marcar um aviso como lido em um reflete no outro ao navegar ou voltar ao app.
- Uma pessoa com papel acumulado (por exemplo, líder e participante) recebe cada aviso uma só vez, na categoria correta.
- Uma pessoa muda de papel ou perde o acesso a um ministério: avisos futuros seguem o novo acesso, e os de ministério deixam de aparecer.
- Duas pessoas usam o mesmo aparelho em momentos diferentes: ao sair, o aparelho deixa de receber avisos da primeira; ao entrar e ativar, passa a receber os da segunda.
- O aparelho está desligado ou sem internet quando o aviso é enviado: o aviso é entregue quando o aparelho voltar, dentro do prazo em que o serviço de envio o mantém, e continua no app de qualquer forma.
- A pessoa tenta ativar o mesmo aparelho duas vezes: ele aparece uma só vez na lista.
- Um aviso de teste é pedido várias vezes seguidas: o app limita os envios e explica.
- O horário de verão ou a mudança de fuso: os horários de 8h–10h, 22h e 7h seguem o horário de São Paulo.
- O conteúdo ligado ao aviso foi movido para rascunho ou arquivado: o aviso permanece, mas ao abri-lo a pessoa vê "não disponível".

## Requisitos *(obrigatório)*

### Requisitos Funcionais

**Avisos no app**

- **RF-001**: O sistema DEVE guardar, para cada aviso, a pessoa destinatária, a categoria, uma mensagem curta, o link para a tela relacionada, a data e hora de criação e se foi lido (e quando).
- **RF-002**: O cabeçalho DEVE exibir, em celular e computador, o sino com a quantidade de avisos não lidos, mostrando "9+" acima de nove, com texto para leitor de tela no formato "Avisos, N não lidos".
- **RF-003**: A tela "Avisos" DEVE listar os avisos do mais recente para o mais antigo, agrupados por dia, mostrando mensagem, horário e ícone da categoria, com os não lidos em destaque por texto e forma, e não só por cor.
- **RF-004**: A tela DEVE oferecer os filtros "Não lidos" e "Todos" e a ação "Marcar todos como lidos".
- **RF-005**: Abrir um aviso DEVE marcá-lo como lido e levar a pessoa à tela relacionada; se ela não estiver mais disponível, o app DEVE mostrar a mensagem padrão de "não disponível".
- **RF-006**: Um aviso que pede ação (responder a uma escala, a um pedido de troca ou a uma consulta) DEVE deixar de contar como não lido e passar a "resolvido" quando a pessoa faz a ação.
- **RF-007**: A tela DEVE ser paginada, mostrando os 20 mais recentes e permitindo carregar mais, e DEVE mostrar uma mensagem quando não houver avisos.
- **RF-008**: A contagem do sino DEVE ser atualizada ao navegar pelo app e quando a pessoa volta a ele, sem consulta contínua ao servidor.
- **RF-009**: A tela inicial DEVE continuar mostrando as pendências; os avisos NÃO DEVEM substituí-las.

**Criação de avisos**

- **RF-010**: O sistema DEVE criar avisos de Escalas e trocas quando a pessoa é escalada (publicação ou inclusão posterior), quando a data ou o horário da escala dela muda, quando a escala é cancelada, quando ela é retirada da escala, quando outra pessoa lhe pede uma troca, quando um pedido de troca dela é aceito, recusado ou decidido pelo líder e, para quem aprova, quando há um pedido de troca para aprovar.
- **RF-011**: O sistema DEVE criar aviso de Disponibilidade quando uma consulta é aberta para os ministérios de que a pessoa participa.
- **RF-012**: O sistema DEVE criar aviso de Informativos ou de Estudos apenas na primeira publicação do conteúdo e apenas para quem pode lê-lo (geral ou de ministério de que participa); editar, despublicar, arquivar ou publicar de novo NÃO DEVE gerar novo aviso, e rascunhos NUNCA devem gerar aviso.
- **RF-013**: O sistema DEVE criar aviso de Gestão para quem lidera um ministério quando chega um pedido de entrada nele e, para administradores, quando uma nova conta aguarda aprovação.
- **RF-014**: A pessoa que realizou a ação NÃO DEVE receber aviso dela mesma.
- **RF-015**: Contas pendentes, recusadas ou sem acesso NÃO DEVEM receber avisos.
- **RF-016**: O sistema NÃO DEVE criar dois avisos iguais para a mesma pessoa e o mesmo acontecimento, mesmo que a ação seja repetida.

**Lembretes**

- **RF-017**: O sistema DEVE gerar, para a pessoa escalada em escala publicada que ela não recusou, um lembrete na véspera, pela manhã (entre 8h e 10h, horário de São Paulo).
- **RF-018**: O sistema DEVE gerar, para quem ainda não respondeu à escala, um lembrete três dias antes dizendo que falta responder.
- **RF-019**: O sistema DEVE gerar, para quem ainda não respondeu a uma consulta de disponibilidade com prazo, um lembrete dois dias antes do prazo.
- **RF-020**: Cada lembrete DEVE ser gerado uma única vez por pessoa e por evento, mesmo que a rotina rode mais de uma vez ou que a escala seja editada sem mudar a data.
- **RF-021**: Se a data ou o horário da escala mudar, os lembretes DEVEM passar a valer para a nova data; escalas canceladas, passadas ou já respondidas (no caso do lembrete de falta de resposta) NÃO DEVEM gerar lembrete.
- **RF-022**: A pessoa DEVE poder escolher receber o lembrete de escala na véspera, três dias antes ou em ambos, e o sistema DEVE respeitar a escolha.

**Preferências**

- **RF-023**: "Minha conta" DEVE ter "Preferências de avisos", com uma linha por categoria e as chaves "No app" e "No aparelho"; a categoria Gestão DEVE aparecer só para quem decide.
- **RF-024**: Por padrão, "No app" DEVE estar ligado em todas as categorias, e "No aparelho" DEVE estar ligado em Escalas e trocas, Disponibilidade e Gestão e desligado em Informativos e Estudos.
- **RF-025**: A tela DEVE deixar claro que "No aparelho" só tem efeito se a pessoa ativou ao menos um aparelho.
- **RF-026**: Desligar uma categoria DEVE impedir novos avisos dela, sem apagar os já recebidos; ligar de novo NÃO DEVE recriar avisos do período desligado.

**Aparelhos**

- **RF-027**: A pessoa DEVE poder ativar os avisos no aparelho em que está pela ação "Ativar avisos neste aparelho"; o app NUNCA DEVE pedir a autorização do aparelho sozinho ao abrir uma tela.
- **RF-028**: Antes de pedir a autorização, a tela DEVE explicar em linguagem simples o que será enviado e que a pessoa pode desligar quando quiser.
- **RF-029**: A tela inicial DEVE mostrar, a quem ainda não ativou, um convite curto e dispensável; dispensado, ele DEVE voltar no máximo uma vez por mês, até a pessoa ativar ou escolher "Não quero".
- **RF-030**: Em iPhone e iPad fora do app instalado, a tela DEVE explicar, passo a passo e em texto simples, como instalar o app e voltar para ativar; em aparelhos ou navegadores sem suporte, DEVE informar isso com clareza, sem mostrar uma ação que não funciona.
- **RF-031**: Se a autorização for negada, a tela DEVE explicar como liberar nas configurações do aparelho; se a pessoa desativar nas configurações do aparelho, o app DEVE deixar de enviar a ele e mostrá-lo como desativado.
- **RF-032**: A pessoa DEVE ver a lista dos seus aparelhos ativados, com nome descritivo e data de ativação, poder removê-los e enviar um aviso de teste ao aparelho em que está; o app DEVE limitar a frequência do aviso de teste.
- **RF-033**: Cada pessoa DEVE poder ter até cinco aparelhos ativados; ao ativar um sexto, o app DEVE pedir que ela remova algum.
- **RF-034**: Ao sair da conta em um aparelho, ele DEVE deixar de receber avisos dessa conta.

**Entrega no aparelho**

- **RF-035**: Cada aviso criado em uma categoria habilitada "No aparelho" DEVE ser enviado a todos os aparelhos ativados da pessoa, uma vez por aparelho, e DEVE continuar na lista do app.
- **RF-036**: O texto no aparelho DEVE ser genérico e curto, sem títulos de informativos ou estudos, sem nomes de outras pessoas e sem nomes de ministérios.
- **RF-037**: Tocar no aviso no aparelho DEVE abrir o app na tela relacionada; se a pessoa não estiver logada, DEVE entrar e ser levada à mesma tela; se a tela não estiver disponível, DEVE mostrar a mensagem padrão de "não disponível".
- **RF-038**: Avisos criados entre 22h e 7h (horário de São Paulo) DEVEM ser entregues no aparelho às 7h; os demais DEVEM ser entregues em até alguns minutos; o aviso no app DEVE aparecer na hora.
- **RF-039**: O aparelho que deixar de ser alcançável DEVE ser removido da lista, sem novas tentativas indefinidas; uma falha de entrega NUNCA DEVE impedir que o aviso apareça no app.
- **RF-040**: Nenhum aviso no aparelho DEVE ser enviado a quem não pode ver o conteúdo, a contas sem acesso e a aparelhos de pessoas que saíram da conta ou excluíram a conta.
- **RF-041**: O desenho dos avisos DEVE permitir acrescentar outros canais no futuro (como WhatsApp) sem mudar o que a pessoa vê nesta funcionalidade.

**Acesso e privacidade**

- **RF-042**: Cada pessoa DEVE ver apenas os seus avisos, aparelhos e preferências, inclusive por acesso direto ao servidor; líderes e administradores NÃO DEVEM vê-los.
- **RF-043**: Um aviso, no app ou no aparelho, NUNCA DEVE revelar conteúdo que a pessoa não poderia ler; avisos de ministério só existem para participantes.
- **RF-044**: Quando a pessoa deixa um ministério, os avisos dele DEVEM deixar de aparecer para ela; quando um informativo, estudo, escala ou consulta é excluído, os avisos ligados a ele DEVEM ser removidos.
- **RF-045**: Os avisos NÃO DEVEM conter sexo, telefone nem dados que a pessoa não possa ver nas telas normais do app.
- **RF-046**: Os avisos DEVEM ser guardados por até noventa dias e depois apagados automaticamente; ao excluir a conta, avisos, aparelhos e preferências DEVEM ser excluídos.
- **RF-047**: O app DEVE guardar, por aparelho, os dados técnicos de contato, uma descrição e a data de ativação; os dados técnicos NÃO DEVEM aparecer em nenhuma tela nem na cópia de dados, que mostra apenas o nome do aparelho e a data.
- **RF-048**: O app DEVE guardar apenas se cada aviso foi lido e quando, sem registrar tempo de leitura nem outros hábitos de uso.
- **RF-049**: Avisos, preferências e aparelhos DEVEM constar em "Meus dados" e na cópia, ser classificados no registro de dados pessoais e ser citados na página de privacidade, explicando que a autorização é dada pela própria pessoa e pode ser retirada a qualquer momento.
- **RF-050**: A decisão de oferecer avisos no aparelho DEVE ser registrada em `docs/decisions/`; testes e exemplos DEVEM usar apenas pessoas e aparelhos fictícios, e nenhuma chave ou segredo do envio DEVE ser versionado.

**Uso no celular e no computador**

- **RF-051**: O sino, a tela "Avisos", as preferências e a ativação DEVEM seguir os padrões de tela do app em celular e computador e atender aos mesmos requisitos de acessibilidade do restante (uso por teclado, leitor de tela, contraste, foco visível).

### Entidades Principais *(inclua se a funcionalidade envolver dados)*

- **Aviso**: mensagem a uma pessoa, com categoria, texto, link da tela relacionada, momento de criação, situação de leitura (lido ou não, e quando) e se está resolvido; vinculado ao conteúdo de origem (escala, troca, consulta, informativo, estudo, pedido) para ser removido junto com ele.
- **Preferência de aviso**: escolha da pessoa, por categoria, de receber "No app" e "No aparelho", mais a escolha do lembrete de escala.
- **Aparelho ativado**: aparelho da pessoa autorizado a receber avisos, com descrição legível, data de ativação, situação (ativo ou desativado) e dados técnicos de contato que nunca aparecem em tela.
- **Lembrete gerado**: registro de que um lembrete já foi gerado para uma pessoa e um evento, para que não se repita.
- **Convite de ativação**: situação do convite na tela inicial para cada pessoa (dispensado em tal data ou "Não quero").
- **Categoria de aviso**: grupo ligável e desligável (Escalas e trocas, Disponibilidade, Informativos, Estudos, Gestão).

## Critérios de Sucesso *(obrigatório)*

### Resultados Mensuráveis

- **CS-001**: Em qualquer tela, a pessoa vê quantos avisos tem por ler e chega à lista de avisos em um toque ou clique.
- **CS-002**: A pessoa abre um aviso e chega à tela onde pode agir em um toque ou clique, e o aviso sai da contagem de não lidos imediatamente.
- **CS-003**: Para cada acontecimento listado, 100% das pessoas que devem ser avisadas recebem exatamente um aviso e 0% das que não devem (quem agiu, contas sem acesso, quem não pode ler o conteúdo) o recebem.
- **CS-004**: 100% dos lembretes são gerados uma única vez por pessoa e evento, mesmo com a rotina executada várias vezes seguidas.
- **CS-005**: Avisos no aparelho criados fora de 22h–7h chegam em até 5 minutos; os criados entre 22h e 7h chegam às 7h.
- **CS-006**: Em 100% dos testes, o texto no aparelho não contém título de conteúdo, nome de pessoa nem nome de ministério.
- **CS-007**: A pessoa ativa os avisos no aparelho, a partir das preferências, em até 3 toques e 1 minuto, e confirma com o aviso de teste.
- **CS-008**: Em 100% dos testes de acesso, nenhuma pessoa (nem líder nem administrador) consegue ler avisos, aparelhos ou preferências de outra, inclusive por acesso direto ao servidor.
- **CS-009**: Uma falha de envio ao aparelho não impede o aviso de aparecer no app em nenhum caso testado.
- **CS-010**: Todas as telas novas atendem aos requisitos de acessibilidade (WCAG AA) e funcionam em celular, tablet e computador sem rolagem horizontal.
- **CS-011**: A cópia de dados contém avisos, preferências e aparelhos, e nenhum dado técnico de contato do aparelho; a verificação do registro de dados pessoais passa.

## Premissas

- O limite de cinco aparelhos, os 20 avisos por página, os noventa dias de guarda, os horários (8h–10h para lembretes, 22h–7h de silêncio) e a regra de o convite voltar no máximo uma vez por mês foram definidos pelo mantenedor e valem como estão; o limite do aviso de teste (por exemplo, poucas vezes por hora) é ajustável no planejamento.
- Todos os horários seguem o horário de São Paulo.
- O aviso no aparelho é a entrega de um aviso do app: com "No app" desligado em uma categoria, não há aviso e, portanto, nada vai ao aparelho; a tela mostra "No aparelho" desabilitada nesse caso.
- O aviso de resolvido vale apenas para avisos que pedem ação (escala, troca, consulta); os demais só têm lido e não lido.
- A prioridade das mensagens é única; não há avisos "urgentes" que furem o silêncio das 22h às 7h.
- O envio ao aparelho usa o serviço de avisos do próprio navegador e do sistema do aparelho, sem custo, e depende de o app ser instalável como aplicativo; a escolha técnica e os limites gratuitos ficam para o planejamento, conforme o princípio de custo zero.
- Outros canais, como WhatsApp, ficam fora desta funcionalidade; ela apenas deixa o modelo de aviso pronto para recebê-los depois, sem mudar o que a pessoa vê.
- Os avisos têm cópias de texto curtas e fixas por tipo de acontecimento; não há edição de texto pelos administradores.
- O app ainda não é usado por pessoas reais; as contas e os aparelhos existentes são fictícios, e os testes usam apenas dados fictícios.
- Esta funcionalidade parte do que já existe: login, papéis, aprovação, ministérios, escalas e trocas, disponibilidade, informativos, estudos, "Minha conta", "Meus dados" e a cópia dos dados (014), exclusão de conta e página de privacidade das funcionalidades 001 a 014.
- Fora do escopo desta funcionalidade: WhatsApp, e-mail e SMS como canais; avisos por mensagem entre pessoas; escolha de horário de silêncio pela pessoa; resumo diário ou semanal; histórico de avisos além de noventa dias; avisos para pessoas sem conta; painel de acompanhamento de entrega para líderes.
