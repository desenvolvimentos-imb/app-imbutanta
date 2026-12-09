# Especificação da Funcionalidade: Conclusão e Progresso dos Estudos

**Branch da Funcionalidade**: `017-conclusao-progresso-estudos`

**Criada em**: 2026-12-09

**Status**: Rascunho

**Entrada**: Descrição do usuário: "Conclusão e progresso dos estudos: permitir que cada pessoa marque os estudos que já terminou e acompanhe o próprio progresso, para saber o que já leu, o que falta e retomar de onde parou. O progresso é pessoal: não é nota, não é ranking e não gera pressão. A liderança vê apenas totais, nunca quem concluiu o quê."

## Objetivo

Permitir que cada pessoa marque os estudos que já terminou e acompanhe o próprio progresso, para saber o que já leu, o que falta e retomar de onde parou. O progresso é pessoal e serve à própria pessoa: não é nota, não é ranking e não gera pressão. A liderança vê apenas totais, nunca quem concluiu o quê.

## Definições

- **Conclusão**: o registro de que uma pessoa marcou um estudo como concluído. Cada pessoa tem no máximo uma conclusão por estudo, com a data em que foi marcada.
- **Estudo concluído**: estudo que a pessoa marcou como concluído.
- **Progresso**: a quantidade de estudos concluídos entre os estudos que a pessoa pode ler (por exemplo, 5 de 12).
- **Meu progresso**: a tela pessoal que lista os estudos que a pessoa pode ler, separados em "Não concluídos" e "Concluídos".
- **Leitor, quem gerencia e escopo**: os mesmos conceitos dos estudos já existentes. Só se conclui um estudo que a pessoa pode ler.
- **Totais**: contagens agregadas de conclusões de um estudo, sem identificar pessoas.

## Cenários de Usuário e Testes *(obrigatório)*

### História 1 - A pessoa marca um estudo como concluído (Prioridade: P1)

Na página de um estudo, no fim do conteúdo (antes do quiz, se houver), a pessoa toca em "Marcar como concluído". O estudo passa a "Concluído" na hora, com a data, e o botão vira "Desmarcar conclusão".

**Por que esta prioridade**: sem o registro da conclusão não há progresso; é o núcleo da funcionalidade.

**Teste Independente**: Com uma conta fictícia e um estudo publicado, marcar, desmarcar, marcar de novo, tocar duas vezes seguidas e simular falha de rede, conferindo o que fica guardado.

**Cenários de Aceitação**:

1. **Dado** um estudo que a pessoa pode ler, **Quando** ela chega ao fim do conteúdo, **Então** vê o botão "Marcar como concluído" (antes do quiz, se houver).
2. **Dado** o botão, **Quando** a pessoa toca, **Então** o estudo passa a "Concluído" na hora, com a data, e o botão vira "Desmarcar conclusão", sem confirmação extra.
3. **Dado** um estudo concluído, **Quando** a pessoa toca em "Desmarcar conclusão", **Então** a conclusão é removida e o botão volta a "Marcar como concluído", sem confirmação extra.
4. **Dado** que a pessoa rola a página, passa tempo nela ou responde ao quiz (mesmo com nota alta), **Quando** isso acontece, **Então** o app não marca o estudo como concluído; e concluir não exige o quiz.
5. **Dado** um estudo concluído que foi alterado depois, **Quando** a pessoa o abre, **Então** a conclusão continua valendo e ela vê o aviso "Editado depois de concluir" com a data da alteração.
6. **Dado** que o salvamento falha (sem internet, por exemplo), **Quando** a pessoa toca no botão, **Então** o app mostra o erro, mantém o botão no estado anterior, permite tentar de novo e nunca mostra "concluído" sem ter guardado.
7. **Dado** dois toques seguidos, ou a marcação em dois aparelhos ao mesmo tempo, **Quando** ambos chegam, **Então** resulta em uma única conclusão.
8. **Dado** um estudo que a pessoa não pode ler, **Quando** ela tenta concluí-lo (inclusive por acesso direto ao servidor), **Então** é recusado, sem revelar o título nem a existência do estudo.

---

### História 2 - A pessoa vê o próprio progresso (Prioridade: P1)

A pessoa vê a marca "Concluído" na lista, filtra por "Todos", "Não concluídos" e "Concluídos", vê "X de Y concluídos" com uma barra de progresso no topo da área "Estudos" e abre a tela "Meu progresso".

**Por que esta prioridade**: é o valor para quem estuda: saber o que já leu e o que falta.

**Teste Independente**: Com uma pessoa fictícia que concluiu alguns estudos, conferir a lista, o filtro, o resumo, "Meu progresso" e a contagem de toques desde a tela inicial.

**Cenários de Aceitação**:

1. **Dado** a lista de estudos, **Quando** a pessoa a abre, **Então** cada estudo concluído mostra uma marca clara com texto e símbolo (nunca só cor), e a lista pode ser filtrada por "Todos", "Não concluídos" e "Concluídos".
2. **Dado** o topo da área "Estudos", **Quando** a pessoa o vê, **Então** aparece "X de Y concluídos" com uma barra de progresso e o texto equivalente para leitores de tela.
3. **Dado** a tela inicial, **Quando** a pessoa quer ver o progresso, **Então** chega a "Meu progresso" em até três toques ou cliques.
4. **Dado** "Meu progresso", **Quando** a pessoa a abre, **Então** vê primeiro os não concluídos (do mais recente ao mais antigo) e depois os concluídos (do concluído mais recentemente ao mais antigo), com paginação.
5. **Dado** a tela inicial, **Quando** a pessoa a vê, **Então** o resumo mostra o progresso e o atalho "Continuar" para o estudo não concluído mais recente que ela pode ler.
6. **Dado** que entram estudos novos publicados, **Quando** a pessoa vê o resumo, **Então** eles contam no total, o percentual pode diminuir e o texto explica com clareza ("12 estudos disponíveis agora").
7. **Dado** que não há nenhum estudo disponível, **Quando** a pessoa abre a tela, **Então** ela explica isso em vez de mostrar "0 de 0".
8. **Dado** que a pessoa ainda não concluiu nenhum, **Quando** vê o resumo, **Então** a mensagem é acolhedora, sem cobrança.

---

### História 3 - A conclusão acompanha as mudanças de acesso (Prioridade: P1)

Estudos que saem do alcance da pessoa (rascunho, arquivado, excluído, saída de ministério) deixam de aparecer e de contar; as conclusões são guardadas ou excluídas conforme o caso.

**Por que esta prioridade**: o progresso não pode contar nem mostrar o que a pessoa não pode ler.

**Teste Independente**: Com contas fictícias, voltar um estudo a rascunho, arquivar, excluir, tirar e devolver a pessoa de um ministério e excluir a conta, conferindo lista, total e dados guardados.

**Cenários de Aceitação**:

1. **Dado** um estudo voltado a rascunho, arquivado ou excluído, **Quando** a pessoa vê a lista e o progresso, **Então** ele sai de ambos; se for excluído, as conclusões dele são excluídas junto.
2. **Dado** uma pessoa que deixa um ministério, **Quando** ela vê a lista e o progresso, **Então** os estudos exclusivos desse ministério deixam de aparecer e de contar; a conclusão fica guardada e, se ela voltar ao ministério, o progresso volta como estava.
3. **Dado** uma conta excluída, **Quando** a exclusão termina, **Então** as conclusões dela são excluídas junto.
4. **Dado** qualquer tela, **Quando** a pessoa a vê, **Então** nunca aparece o título de um estudo que ela não pode ler, nem ele entra no total.

---

### História 4 - A liderança vê só totais (Prioridade: P2)

Quem gerencia um estudo vê, na tela de gerenciamento, quantas pessoas o concluíram entre as que podem lê-lo, sem nomes, e só quando o grupo é grande o bastante.

**Por que esta prioridade**: ajuda a liderança a saber se o estudo é lido, sem expor ninguém; depende do registro da História 1.

**Teste Independente**: Com um estudo fictício de 31 pessoas com acesso e outro de 3, conferir o que a gestão vê, e tentar obter nomes por todos os caminhos.

**Cenários de Aceitação**:

1. **Dado** um estudo com acesso para ao menos cinco pessoas, **Quando** quem gerencia abre a tela de gerenciamento, **Então** vê o total de quem concluiu e de quem pode lê-lo (por exemplo, "9 de 31 concluíram"), sem nomes.
2. **Dado** um estudo com menos de cinco pessoas com acesso, **Quando** quem gerencia o vê, **Então** o app não mostra o total e exibe "poucas pessoas para exibir totais".
3. **Dado** qualquer perfil de liderança ou administração, **Quando** tenta ver quem concluiu, o progresso individual de alguém ou um ranking, **Então** isso não existe nem pela tela nem por acesso direto ao servidor.
4. **Dado** um líder de ministério, **Quando** vê totais, **Então** são apenas os dos estudos que gerencia.
5. **Dado** a tela de gerenciamento, **Quando** é visitada, **Então** o total não é recalculado do zero a cada visita (a consulta é leve) e o resultado é o mesmo para todas as pessoas que podem vê-lo.

---

### História 5 - Privacidade e controle dos próprios dados (Prioridade: P1)

A conclusão é um dado pessoal, visível só para a própria pessoa. Ela pode vê-la em "Meus dados", baixá-la, desmarcá-la, limpar todo o progresso e tê-la excluída com a conta.

**Por que esta prioridade**: o que alguém estudou pode indicar sua vida de fé; a constituição exige finalidade, transparência e controle do titular.

**Teste Independente**: Com contas fictícias, tentar ler conclusões alheias por todos os caminhos; conferir "Meus dados", a cópia baixada, "Limpar meu progresso", a exclusão de conta e a página de privacidade.

**Cenários de Aceitação**:

1. **Dado** conclusões de uma pessoa, **Quando** qualquer outra pessoa (inclusive líder ou administrador) tenta lê-las, **Então** não consegue, individualmente, por nenhum caminho.
2. **Dado** a tela de progresso e o registro de dados pessoais, **Quando** conferidos, **Então** a finalidade está declarada: ajudar a própria pessoa a acompanhar seus estudos e permitir à liderança ver totais.
3. **Dado** "Meus dados", **Quando** a pessoa o abre ou baixa a cópia, **Então** as conclusões aparecem com título do estudo e data.
4. **Dado** "Limpar meu progresso", **Quando** a pessoa confirma, **Então** todas as suas conclusões são excluídas; sem confirmação, nada acontece.
5. **Dado** a página de privacidade, **Quando** lida, **Então** informa o que é guardado e quem vê, e foi atualizada no mesmo PR.
6. **Dado** qualquer outra funcionalidade (avisos, relatórios, rankings), **Quando** em operação, **Então** nenhuma usa as conclusões sem consentimento específico.

---

### História 6 - Celular, computador e desempenho (Prioridade: P2)

O botão tem área de toque grande e fica acessível sem voltar ao topo; no computador é alcançável por teclado com foco visível; "Meu progresso" aproveita a largura sem esticar as linhas; a lista continua rápida.

**Por que esta prioridade**: qualidade de uso e acessibilidade; depende das histórias anteriores.

**Teste Independente**: Operar o fluxo no celular e no computador só com teclado, com leitor de tela, e medir a abertura da lista com e sem progresso.

**Cenários de Aceitação**:

1. **Dado** o celular, **Quando** a pessoa lê um estudo, **Então** o botão de concluir tem área de toque grande, está no fim do estudo e também acessível sem ter que rolar de volta ao topo.
2. **Dado** o computador, **Quando** a pessoa navega só com teclado, **Então** o botão é alcançável e tem foco visível.
3. **Dado** "Meu progresso" no computador, **Quando** aberta, **Então** usa a largura disponível sem esticar as linhas.
4. **Dado** o resumo "X de Y", **Quando** visto, **Então** não depende de cor para ser entendido.
5. **Dado** um leitor de tela, **Quando** a pessoa percorre a lista, **Então** a marca "Concluído" é anunciada junto ao título.
6. **Dado** a lista de estudos, **Quando** aberta, **Então** continua rápida: o app não carrega o conteúdo dos estudos para calcular o progresso.

---

### Casos Limite

- Estudo concluído e depois arquivado: sai da lista e do cálculo; se for desarquivado, volta a contar como concluído.
- Pessoa que perde e recupera acesso a um ministério várias vezes: as conclusões guardadas voltam sempre iguais.
- Estudo excluído enquanto a pessoa está na página: ao marcar, o app explica que o estudo não está mais disponível e não registra nada.
- Estudo voltado a rascunho enquanto a pessoa está na página: marcar é recusado com mensagem clara.
- Marcar e desmarcar em dois aparelhos quase ao mesmo tempo: o último pedido vale e nunca há duas conclusões.
- Lista com muitos estudos: "Meu progresso" pagina e o resumo continua correto.
- Estudo com poucas pessoas com acesso que passa a ter cinco ou mais: o total passa a aparecer; ao voltar a menos de cinco, deixa de aparecer.
- Pessoa sem nenhum estudo disponível: sem "0 de 0", com explicação.
- Perda de conexão ao marcar: falha explicada, nada guardado pela metade.

## Requisitos *(obrigatório)*

### Requisitos Funcionais

**Marcar a conclusão**

- **RF-001**: Na página de um estudo, no fim do conteúdo e antes do quiz (se houver), o app MUST oferecer "Marcar como concluído".
- **RF-002**: Ao tocar, o estudo MUST passar a "Concluído" na hora, com a data, e o botão MUST virar "Desmarcar conclusão"; marcar e desmarcar MUST NOT exigir confirmação extra.
- **RF-003**: A conclusão MUST ser sempre uma ação da pessoa: o app MUST NOT marcar sozinho (por rolagem, tempo ou resposta ao quiz). Responder ao quiz MUST NOT concluir o estudo, e concluir MUST NOT exigir o quiz.
- **RF-004**: Cada pessoa MUST ter no máximo uma conclusão por estudo; toques repetidos ou marcações simultâneas em dois aparelhos MUST resultar em uma única conclusão.
- **RF-005**: Se o estudo for alterado depois de concluído, a conclusão MUST continuar valendo e a pessoa MUST ver o aviso "Editado depois de concluir" com a data da alteração.
- **RF-006**: Se o salvamento falhar, o app MUST mostrar o erro, manter o botão no estado anterior e permitir tentar de novo; MUST NOT mostrar "concluído" quando não foi guardado.
- **RF-007**: Só MUST ser possível concluir um estudo que a pessoa pode ler; para os demais, o pedido MUST ser recusado sem revelar a existência nem o título do estudo.

**Ver o progresso**

- **RF-008**: Na lista de estudos, cada estudo concluído MUST mostrar uma marca com texto e símbolo (nunca só cor), e a lista MUST poder ser filtrada por "Todos", "Não concluídos" e "Concluídos".
- **RF-009**: No topo da área "Estudos", o app MUST mostrar "X de Y concluídos" com barra de progresso e texto equivalente para leitores de tela.
- **RF-010**: A tela "Meu progresso" MUST ser alcançável em até três toques ou cliques a partir da tela inicial e MUST listar primeiro os não concluídos (do mais recente ao mais antigo) e depois os concluídos (do concluído mais recentemente ao mais antigo), com paginação.
- **RF-011**: O resumo da tela inicial MUST mostrar o progresso e o atalho "Continuar" para o estudo não concluído mais recente que a pessoa pode ler.
- **RF-012**: Estudos novos publicados MUST entrar no total, e o texto MUST explicar que o percentual pode diminuir ("12 estudos disponíveis agora").
- **RF-013**: Sem nenhum estudo disponível, a tela MUST explicar isso em vez de mostrar "0 de 0"; sem nenhuma conclusão, a mensagem MUST ser acolhedora e sem cobrança.

**Mudanças de acesso**

- **RF-014**: Estudo voltado a rascunho, arquivado ou excluído MUST sair da lista e do cálculo do progresso; ao excluir o estudo, suas conclusões MUST ser excluídas junto.
- **RF-015**: Quando a pessoa deixa um ministério, os estudos exclusivos dele MUST deixar de aparecer e de contar; as conclusões MUST ficar guardadas e voltar como estavam se ela retornar.
- **RF-016**: Ao excluir uma conta, as conclusões dela MUST ser excluídas junto.
- **RF-017**: O app MUST NOT mostrar o título de um estudo que a pessoa não pode ler, nem o contar no total.

**Totais para a liderança**

- **RF-018**: Quem gerencia um estudo MUST ver, na tela de gerenciamento, o total de pessoas que o concluíram e o total de pessoas que podem lê-lo, sem nomes.
- **RF-019**: Para estudos com menos de cinco pessoas com acesso, o app MUST NOT mostrar o total e MUST exibir "poucas pessoas para exibir totais".
- **RF-020**: A liderança MUST NOT ver quem concluiu, o progresso individual de ninguém nem qualquer ranking; líderes de ministério MUST ver totais só dos estudos que gerenciam.
- **RF-021**: Os totais MUST ser obtidos por consulta leve, sem recalcular tudo a cada visita, e MUST ser iguais para todas as pessoas que podem vê-los.

**Privacidade**

- **RF-022**: A conclusão MUST ser visível apenas para a própria pessoa, nunca para outras pessoas, inclusive líderes e administradores, individualmente; isso MUST ser aplicado no servidor e no banco, não só na interface.
- **RF-023**: A finalidade (ajudar a própria pessoa a acompanhar seus estudos e permitir à liderança ver totais) MUST estar declarada na tela e no registro de dados pessoais.
- **RF-024**: A pessoa MUST poder ver (em "Meus dados", com título do estudo e data), corrigir (desmarcar), baixar e excluir as conclusões; MUST existir "Limpar meu progresso", que exclui todas as conclusões, com confirmação.
- **RF-025**: A página de privacidade MUST ser atualizada no mesmo PR, informando o que é guardado e quem vê.
- **RF-026**: As conclusões MUST NOT ser usadas para nenhum outro fim sem consentimento específico: não alimentam avisos, relatórios nominais nem rankings.

**Celular, computador e desempenho**

- **RF-027**: O botão de concluir MUST ter área de toque grande, ficar no fim do estudo e também estar acessível sem rolar de volta ao topo; no computador MUST ser alcançável por teclado, com foco visível.
- **RF-028**: "Meu progresso" MUST usar a largura disponível no computador sem esticar as linhas, e o resumo "X de Y" MUST NOT depender de cor.
- **RF-029**: A marca "Concluído" MUST ser anunciada por leitores de tela junto ao título.
- **RF-030**: A lista de estudos MUST continuar rápida: o app MUST NOT carregar o conteúdo dos estudos para calcular o progresso.
- **RF-031**: Dados reais MUST NOT entrar no repositório; testes e exemplos MUST usar apenas dados fictícios.

### Entidades Principais *(inclua se a funcionalidade envolver dados)*

- **Conclusão**: liga uma pessoa a um estudo, com a data em que foi marcada; no máximo uma por pessoa e estudo. Dado pessoal, visível só ao titular.
- **Progresso**: valor derivado (concluídos entre os estudos que a pessoa pode ler); não é guardado como dado próprio.
- **Total do estudo**: contagem agregada de conclusões e de pessoas com acesso, sem identificar ninguém; só existe para estudos com cinco ou mais pessoas com acesso.

## Critérios de Sucesso *(obrigatório)*

### Resultados Mensuráveis

- **CS-001**: A pessoa marca um estudo como concluído em um único toque, e o estado "Concluído" aparece em menos de 1 segundo em conexão comum.
- **CS-002**: 100% das tentativas de ver conclusões de outra pessoa (por tela ou acesso direto ao servidor, por qualquer papel) são recusadas.
- **CS-003**: 0 vezes o app mostra "concluído" sem a conclusão estar guardada, inclusive com falha de rede e toques repetidos.
- **CS-004**: A pessoa chega a "Meu progresso" em no máximo 3 toques ou cliques a partir da tela inicial, no celular e no computador.
- **CS-005**: 0 títulos de estudos fora do alcance da pessoa aparecem em listas, totais ou progresso, em todos os cenários de mudança de acesso testados.
- **CS-006**: Para estudos com menos de cinco pessoas com acesso, 0 totais são exibidos, e em nenhum caso a liderança consegue identificar quem concluiu.
- **CS-007**: A abertura da lista de estudos não fica mais de 10% mais lenta que a de antes da funcionalidade.
- **CS-008**: 100% das conclusões da pessoa aparecem em "Meus dados" e na cópia baixada, e 0 sobram após a exclusão da conta ou "Limpar meu progresso".
- **CS-009**: Todos os testes atuais continuam passando sem alteração.

## Premissas

- "Concluído mais recentemente" e "não concluído mais recente" se medem pela data da conclusão e pela data de publicação do estudo, respectivamente.
- O limite mínimo para exibir totais é de cinco pessoas com acesso ao estudo; o número pode ser ajustado no planejamento sem mudar a funcionalidade.
- O aviso "Editado depois de concluir" compara a data da última alteração do estudo com a data da conclusão.
- Estudo arquivado sai da lista e do progresso, mas a conclusão fica guardada e volta se ele for desarquivado.
- A base legal e a finalidade seguem o que a constituição pede (necessidade, transparência, controle do titular); a conclusão é tratada como dado que pode sugerir vida de fé, portanto fica restrita ao titular.
- Esta funcionalidade parte do que já existe: estudos, quiz, papéis, ministérios, tela inicial, "Meus dados", registro de dados pessoais e página de privacidade das funcionalidades 001 a 016.
- O app ainda não é usado por pessoas reais; os testes usam apenas dados fictícios.
- Fora do escopo: notas, ranking, metas, lembretes de estudo, conquistas, tempo de leitura e relatórios nominais.
