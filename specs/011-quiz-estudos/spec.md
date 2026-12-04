# Especificação da Funcionalidade: Quiz dos Estudos

**Branch da Funcionalidade**: `011-quiz-estudos`

**Criada em**: 2026-12-04

**Status**: Implementada

**Entrada**: Descrição do usuário: "Quiz dos estudos: permitir que quem gerencia um estudo acrescente a ele um quiz de perguntas de múltipla escolha, e que os leitores o respondam no celular para fixar o conteúdo, vendo na hora quantas perguntas acertaram. O quiz é uma ferramenta de estudo, não uma prova: pode ser refeito quantas vezes a pessoa quiser."

## Objetivo

Permitir que quem gerencia um estudo acrescente a ele um quiz de perguntas de múltipla escolha, e que os leitores o respondam no celular para fixar o conteúdo, vendo na hora quantas perguntas acertaram. O quiz é uma ferramenta de estudo, não uma prova: pode ser refeito quantas vezes a pessoa quiser, não compara pessoas e não gera pressão.

## Definições

- **Quiz**: conjunto ordenado de perguntas ligado a um único estudo. Cada estudo tem no máximo um quiz.
- **Pergunta**: enunciado com de duas a cinco alternativas, das quais exatamente uma é a correta, e uma explicação opcional, exibida depois que a pessoa responde.
- **Tentativa**: uma vez em que uma pessoa responde ao quiz inteiro e envia. Cada tentativa gera uma pontuação.
- **Pontuação**: quantidade de perguntas acertadas e o total de perguntas (por exemplo, 7 de 10). Todas as perguntas valem o mesmo.
- **Gabarito**: a indicação de qual alternativa de cada pergunta é a correta.
- **Estado do quiz**: "rascunho" (só quem gerencia vê) ou "publicado" (os leitores veem, desde que possam ler o estudo).
- **Quem gerencia**: quem gerencia o estudo ao qual o quiz pertence (administradores e, quando o estudo é de ministério, os líderes desse ministério).
- **Leitor**: qualquer pessoa que pode ler o estudo.
- **Prévia**: modo em que quem gerencia responde ao quiz como o leitor o veria, sem que a tentativa seja contada.

## Cenários de Usuário e Testes *(obrigatório)*

### História 1 - Leitor responde ao quiz e vê o resultado (Prioridade: P1)

O leitor termina de ler um estudo, encontra no final da página o bloco "Quiz", responde às perguntas uma de cada vez no celular, envia e vê na hora quantas acertou, com a correção de cada pergunta.

**Por que esta prioridade**: é o valor principal da funcionalidade: fixar o conteúdo estudado, com retorno imediato.

**Teste Independente**: Pode ser testada com um estudo publicado que já tenha um quiz publicado (criado diretamente para o teste) e contas de leitor, sem usar nenhuma tela de gestão.

**Cenários de Aceitação**:

1. **Dado** um estudo com quiz publicado de 10 perguntas, **Quando** o leitor chega ao final da página do estudo, **Então** vê o bloco "Quiz" com a quantidade de perguntas e o botão "Fazer quiz"; a partir da tela inicial, o bloco é alcançado em até três toques (atalho "Estudos", o estudo e, no fim da página, o bloco).
2. **Dado** um estudo sem quiz, ou com quiz em rascunho, **Quando** o leitor abre a página do estudo, **Então** nenhum bloco "Quiz" aparece.
3. **Dado** que o leitor toca em "Fazer quiz", **Quando** o quiz abre, **Então** as perguntas aparecem uma de cada vez, com indicação de progresso (por exemplo, "pergunta 3 de 10"), e as alternativas são botões grandes, fáceis de tocar.
4. **Dado** uma pergunta respondida, **Quando** o leitor volta a uma pergunta anterior e escolhe outra alternativa, **Então** a resposta é trocada, sem nenhuma indicação de qual alternativa é a correta.
5. **Dado** que há perguntas sem resposta, **Quando** o leitor tenta enviar, **Então** o envio não acontece e o app indica quais perguntas faltam, com acesso direto a elas.
6. **Dado** que todas as perguntas foram respondidas, **Quando** o leitor envia, **Então** o servidor calcula a pontuação e o app mostra "Você acertou X de Y" e, para cada pergunta, o enunciado, a alternativa que a pessoa marcou, a alternativa correta e a explicação (se houver).
7. **Dado** o resultado, **Quando** o leitor vê acertos e erros, **Então** cada um é indicado por texto (por exemplo, "Acertou" e "Errou") e por símbolo, além da cor, nunca só por cor.
8. **Dado** que o leitor está respondendo, **Quando** a conexão cai ou ele fecha a tela por engano e volta ao quiz, **Então** as respostas já marcadas continuam lá, e o app o leva de volta de onde parou.
9. **Dado** que o leitor envia e a conexão falha, **Quando** ele toca em tentar de novo (ou toca duas vezes no botão de enviar), **Então** a tentativa é contada uma única vez.
10. **Dado** que o leitor ainda não enviou, **Quando** alguém tenta obter o gabarito por acesso direto ao servidor, **Então** o gabarito não é entregue; só depois de enviar a tentativa o leitor recebe a correção.
11. **Dado** que o leitor é uma pessoa que usa leitor de tela, **Quando** responde e revê o resultado, **Então** consegue fazer todo o percurso, ouvindo o progresso, as alternativas, qual está marcada e, no resultado, se cada pergunta foi acertada ou errada.

---

### História 2 - Quem gerencia cria, prévia e publica um quiz (Prioridade: P1)

Na tela de gerenciamento do estudo, quem gerencia adiciona um quiz (que nasce como rascunho), escreve as perguntas e alternativas, marca a correta, reordena, vê a prévia e publica.

**Por que esta prioridade**: sem quiz publicado não há o que responder.

**Teste Independente**: Pode ser testada por um administrador (ou líder) que cria um quiz de três perguntas em um estudo, vê a prévia, publica e confere, com uma conta de leitor, que o bloco aparece no estudo.

**Cenários de Aceitação**:

1. **Dado** um estudo gerenciável por mim sem quiz, **Quando** abro sua tela de gerenciamento, **Então** vejo a ação "Adicionar quiz"; se o quiz já existe, vejo "Editar quiz".
2. **Dado** que adiciono o quiz, **Quando** o salvo pela primeira vez, **Então** ele existe como rascunho e nenhum leitor o vê.
3. **Dado** uma pergunta, **Quando** a escrevo, **Então** informo o enunciado, de duas a cinco alternativas, marco exatamente uma como correta e, se quiser, escrevo uma explicação.
4. **Dado** um quiz com 20 perguntas, **Quando** tento adicionar a 21ª, **Então** o app recusa e informa o limite; e **Quando** tento passar de cinco alternativas em uma pergunta, **Então** o app também recusa e informa o limite.
5. **Dado** várias perguntas ou alternativas, **Quando** uso os botões "subir" e "descer", **Então** o item troca de posição com o vizinho, sem exigir arrastar; o primeiro não oferece "subir" e o último não oferece "descer"; ao reordenar uma alternativa, a marca de "correta" continua com ela.
6. **Dado** uma pergunta ou alternativa, **Quando** peço para removê-la, **Então** ela some; ao remover a alternativa marcada como correta, o app passa a exigir que outra seja marcada antes de publicar.
7. **Dado** um quiz em rascunho, **Quando** tento publicar sem nenhuma pergunta, com enunciado vazio (ou só com espaços), com menos de duas alternativas preenchidas, ou sem exatamente uma alternativa correta marcada, **Então** o app recusa com mensagem clara que indica a pergunta e o campo.
8. **Dado** um quiz válido em rascunho, **Quando** o publico, **Então** os leitores que podem ler o estudo passam a ver o bloco "Quiz".
9. **Dado** um quiz em qualquer estado, **Quando** peço a prévia, **Então** respondo ao quiz exatamente como o leitor, vejo o resultado e a correção, e nenhuma tentativa é contada nem aparece nos resumos.
10. **Dado** que o salvamento falha (por exemplo, por falha de conexão), **Quando** o app mostra o erro, **Então** tudo o que escrevi continua na tela, a mensagem explica o que fazer (como tentar de novo) e o quiz guardado não fica pela metade.
11. **Dado** que fiz alterações ainda não salvas, **Quando** tento sair da tela, **Então** o app avisa que as alterações serão perdidas e pede confirmação.
12. **Dado** que sou participante comum, membro que não lidera nada, ou líder de outro ministério, **Quando** tento criar ou alterar o quiz de um estudo, por tela ou por acesso direto, **Então** o app barra a ação.

---

### História 3 - Editar um quiz publicado, voltá-lo a rascunho e excluí-lo (Prioridade: P2)

Um quiz publicado não muda por baixo de quem está respondendo: para alterá-lo, quem gerencia o volta a rascunho. Quem gerencia também pode excluir o quiz.

**Por que esta prioridade**: corrige erros e atualiza o quiz, mas o quiz já entrega valor sem isso (Histórias 1 e 2).

**Teste Independente**: Pode ser testada com um quiz publicado que já tenha tentativas: voltá-lo a rascunho, editar, republicar e excluir, conferindo as mensagens e o que os leitores veem em cada etapa.

**Cenários de Aceitação**:

1. **Dado** um quiz publicado, **Quando** quem gerencia tenta alterar suas perguntas sem antes voltá-lo a rascunho, **Então** o app não permite e explica que é preciso voltá-lo a rascunho; por acesso direto ao servidor, a alteração também é recusada.
2. **Dado** um quiz publicado, **Quando** quem gerencia o volta a rascunho, **Então** o app avisa que as pontuações já guardadas continuam registradas, mas podem não corresponder às perguntas novas, e pede confirmação; ao confirmar, o quiz deixa de aparecer para os leitores.
3. **Dado** um quiz voltado a rascunho e editado, **Quando** é publicado de novo, **Então** os leitores veem o quiz novo; as pontuações antigas continuam sendo mostradas como "X de Y" do momento em que foram feitas.
4. **Dado** que peço para excluir o quiz, **Quando** o app pede confirmação deixando claro que os resultados de todos também serão apagados e que isso não pode ser desfeito, **Então** só excluo depois de confirmar; se cancelo, nada muda.
5. **Dado** um quiz excluído, **Quando** um leitor abre o estudo, **Então** o bloco "Quiz" não aparece e nenhuma pontuação antiga é mostrada; o estudo ganha direito a um novo quiz, que começa sem resultados.
6. **Dado** que o salvamento falha ao voltar a rascunho, publicar ou excluir, **Quando** o app mostra o erro, **Então** o quiz continua no estado em que estava e a mensagem explica o que fazer.

---

### História 4 - Refazer o quiz e acompanhar a própria evolução (Prioridade: P2)

O leitor pode refazer o quiz quantas vezes quiser e vê, no próprio estudo, a pontuação da última tentativa e a melhor.

**Por que esta prioridade**: repetir é como o quiz ajuda a fixar o conteúdo, mas a primeira tentativa já entrega o valor principal.

**Teste Independente**: Pode ser testada com um leitor que faz o quiz três vezes com resultados diferentes e confere o bloco "Quiz" no estudo.

**Cenários de Aceitação**:

1. **Dado** que o leitor já enviou ao menos uma tentativa, **Quando** abre o estudo, **Então** o bloco "Quiz" mostra a pontuação da última tentativa, a melhor e o botão "Refazer quiz".
2. **Dado** três tentativas com 5, 8 e 6 acertos de 10, **Quando** o leitor vê o bloco, **Então** a última é "6 de 10" e a melhor é "8 de 10".
3. **Dado** que o leitor toca em "Refazer quiz", **Quando** o quiz abre, **Então** começa sem respostas marcadas e sem mostrar nada da tentativa anterior.
4. **Dado** que o leitor refaz o quiz, **Quando** envia, **Então** a nova tentativa guarda sua pontuação e a data, sem apagar as anteriores.
5. **Dado** que o leitor nunca respondeu ao quiz, **Quando** vê o bloco, **Então** não aparece pontuação, apenas a quantidade de perguntas e "Fazer quiz".
6. **Dado** o resultado e o bloco, **Quando** o leitor os vê, **Então** não há ranking, comparação com outras pessoas, tempo nem contagem regressiva.
7. **Dado** que o leitor responde ao quiz depois de ter sido refeito por quem gerencia (com número diferente de perguntas), **Quando** vê as pontuações antigas, **Então** cada uma mostra seu próprio total ("7 de 10", "5 de 8") e a data.

---

### História 5 - Resumo para quem gerencia, sem identificar ninguém (Prioridade: P2)

Quem gerencia vê quantas pessoas responderam e a média de acertos, sem nunca ver resultados individuais.

**Por que esta prioridade**: ajuda a saber se o quiz está sendo usado, mas o quiz funciona sem isso.

**Teste Independente**: Pode ser testada com tentativas de uma, duas e três ou mais pessoas, conferindo o resumo com contas de administrador e de líder e que nenhuma tela ou acesso direto mostra resultados individuais.

**Cenários de Aceitação**:

1. **Dado** um quiz publicado com respostas de três ou mais pessoas, **Quando** quem gerencia abre a tela do quiz, **Então** vê quantas pessoas responderam e a média de acertos.
2. **Dado** que menos de três pessoas responderam, **Quando** quem gerencia vê o resumo, **Então** aparece somente "poucas respostas ainda", sem a quantidade nem a média.
3. **Dado** uma pessoa com várias tentativas, **Quando** o resumo é calculado, **Então** ela conta como uma pessoa só, e entra na média com a última tentativa dela.
4. **Dado** qualquer pessoa que gerencia (administrador ou líder), **Quando** procura o resultado de alguém, **Então** não existe tela nem acesso, mesmo direto ao servidor, que mostre as tentativas, as pontuações ou quem acertou ou errou o quê de uma pessoa.
5. **Dado** tentativas feitas em prévia, **Quando** o resumo é calculado, **Então** elas não entram.
6. **Dado** que uma pessoa teve a conta excluída, **Quando** o resumo é calculado de novo, **Então** os resultados dela já não existem e não entram.

---

### História 6 - Acesso e mudanças ao longo do tempo (Prioridade: P2)

O quiz herda as regras de acesso do estudo e acompanha as mudanças: estudo voltado a rascunho, arquivado ou excluído, pessoa que deixa o ministério, quiz alterado durante a resposta.

**Por que esta prioridade**: mantém as regras de acesso e de privacidade coerentes ao longo do tempo.

**Teste Independente**: Pode ser testada alterando o estudo, o ministério e o quiz enquanto um leitor responde, e tentando acessar o quiz com contas sem permissão.

**Cenários de Aceitação**:

1. **Dado** um quiz publicado em um estudo de ministério, **Quando** quem não participa desse ministério tenta ver ou responder ao quiz (por tela ou acesso direto), **Então** o app barra e a resposta é igual à de um quiz inexistente.
2. **Dado** que não estou logado, **Quando** tento abrir um quiz, **Então** sou direcionado para a tela de entrada e nada é mostrado; e **Quando** abro a página pública da igreja, **Então** nenhum quiz aparece nela.
3. **Dado** uma conta pendente de aprovação ou recusada, **Quando** tento acessar um quiz, **Então** não vejo nenhum.
4. **Dado** que o estudo volta a rascunho ou é excluído, **Quando** um leitor tenta abrir o quiz, **Então** vê a mensagem de "estudo não disponível"; ao excluir o estudo, o quiz e todos os resultados são excluídos junto.
5. **Dado** um estudo arquivado, **Quando** quem pode lê-lo abre o quiz, **Então** consegue responder normalmente.
6. **Dado** que o leitor está respondendo, **Quando** o quiz é alterado ou volta a rascunho e o leitor envia, **Então** o envio é recusado com mensagem clara dizendo que o quiz mudou e que ele pode começar de novo; nada é contado e as respostas guardadas no aparelho para o quiz antigo são descartadas.
7. **Dado** que o leitor está respondendo, **Quando** perde o acesso ao estudo (por exemplo, deixou o ministério) e envia, **Então** o envio é recusado e nada é guardado.
8. **Dado** uma pessoa que deixou o ministério A, **Quando** volta a participar dele, **Então** volta a ver o quiz e as próprias pontuações antigas.
9. **Dado** que um ministério foi desativado e seus estudos publicados foram arquivados, **Quando** quem pode lê-los abre o quiz, **Então** continua disponível.

---

### Casos Limite

- **Textos só com espaços**: enunciado, alternativa e explicação só com espaços são tratados como vazios; alternativa vazia não conta como preenchida.
- **Textos muito longos**: o app recusa enunciado, alternativa ou explicação acima dos limites e informa o tamanho máximo permitido.
- **Texto com marcação ou código colado**: aparece como texto simples; nada é executado ao editar, responder ou ver o resultado.
- **Alternativas repetidas**: o app recusa duas alternativas iguais na mesma pergunta, para que a escolha seja inequívoca.
- **Quiz publicado com uma só pergunta**: permitido.
- **Duas pessoas editando o mesmo quiz**: vale a última gravação; não há bloqueio nem mesclagem.
- **Quem gerencia perde a gestão enquanto edita**: o salvamento é recusado e o app explica que a pessoa não gerencia mais esse estudo.
- **Quiz voltado a rascunho enquanto o leitor lê o resultado**: o resultado já mostrado permanece na tela; ao atualizar, o bloco "Quiz" some.
- **Duas abas ou dois aparelhos do mesmo leitor respondendo ao mesmo tempo**: cada tentativa é independente e conta uma vez cada.
- **Respostas guardadas no aparelho de outra pessoa**: ao sair da conta, as respostas em andamento guardadas naquele aparelho são apagadas, e não ficam acessíveis a quem entrar depois.
- **Leitor sem conexão ao abrir o quiz ou ao enviar**: o app informa o erro em português e permite tentar de novo, sem perder as respostas marcadas.
- **Tentativa feita por quem gerencia sem ser em prévia**: administrador ou líder que também é leitor do estudo e responde ao quiz publicado fora da prévia gera tentativa normal, como qualquer leitor.
- **Pontuação máxima ou zero**: "Você acertou 10 de 10" e "Você acertou 0 de 10" têm mensagens próprias, acolhedoras e sem tom de reprovação.
- **Quiz excluído e recriado**: o novo quiz começa sem resultados e sem tentativas antigas.
- **Leitor de tela e foco**: ao passar para outra pergunta, ao mostrar o resultado e ao recusar um envio, o foco e o anúncio levam a pessoa ao ponto certo.
- **Tela pequena ou girada**: enunciados e alternativas longos continuam legíveis, sem rolagem lateral, e os botões de navegar e enviar continuam ao alcance.

## Requisitos *(obrigatório)*

### Requisitos Funcionais

**Quiz, perguntas e estados**

- **RF-001**: Cada estudo MUST poder ter no máximo um quiz, e cada quiz MUST pertencer a um único estudo.
- **RF-002**: O quiz MUST estar em exatamente um dos estados "rascunho" ou "publicado" e MUST nascer como rascunho.
- **RF-003**: Cada pergunta MUST ter enunciado, de duas a cinco alternativas, exatamente uma alternativa correta e, opcionalmente, uma explicação. Um quiz MUST poder ter até vinte perguntas.
- **RF-004**: Todas as perguntas MUST valer o mesmo. A pontuação de uma tentativa MUST ser a quantidade de perguntas acertadas e o total de perguntas.
- **RF-005**: As alternativas de uma pergunta MUST ser mostradas na ordem definida por quem gerencia, e as perguntas na ordem do quiz.

**Quem pode ver e responder**

- **RF-006**: O quiz MUST herdar as regras de acesso do estudo: quem pode ler o estudo MUST poder ver e responder ao quiz publicado; quem não pode ler o estudo MUST NOT ver o quiz.
- **RF-007**: Enquanto o quiz for rascunho, MUST ser visto somente por quem gerencia o estudo.
- **RF-008**: Se o estudo voltar a rascunho ou for excluído, o quiz MUST deixar de ficar acessível aos leitores. Excluir o estudo MUST excluir o quiz e todos os resultados dele.
- **RF-009**: Se o estudo for arquivado, o quiz MUST continuar disponível para quem pode ler o estudo arquivado.
- **RF-010**: Quem não está logado MUST NOT ver nem responder quizzes e MUST ser direcionado para a tela de entrada. Pessoas com conta pendente de aprovação ou recusada MUST NOT ver quizzes. Quizzes MUST NOT aparecer na página pública.
- **RF-011**: Ao tentar ver um quiz a que não tem acesso (outro ministério, rascunho, sem permissão ou inexistente), a pessoa MUST receber a mesma resposta, sem nenhuma indicação de que o quiz exista.
- **RF-012**: O gabarito MUST NOT chegar ao leitor antes de ele enviar suas respostas, nem por acesso direto ao servidor, nem por dados carregados junto com a tela. Só depois de enviar a tentativa a pessoa MUST receber a correção.
- **RF-013**: Todas as regras de acesso, de gestão, de cálculo de pontuação e de privacidade MUST ser garantidas no servidor, e não apenas na tela.

**Responder**

- **RF-014**: A página do estudo MUST mostrar, no final, o bloco "Quiz" quando houver quiz publicado, com a quantidade de perguntas e o botão "Fazer quiz". Quando a pessoa já tiver respondido, o bloco MUST mostrar também a pontuação da última tentativa e a melhor, e o botão MUST passar a "Refazer quiz". O bloco MUST ser alcançado em até três toques a partir da tela inicial.
- **RF-015**: As perguntas MUST ser mostradas uma de cada vez, com indicação de progresso (por exemplo, "pergunta 3 de 10"), e a pessoa MUST poder voltar e mudar uma resposta antes de enviar.
- **RF-016**: A pessoa MUST só conseguir enviar quando todas as perguntas estiverem respondidas; se faltar alguma, o app MUST indicar quais.
- **RF-017**: As respostas em andamento MUST ficar guardadas no aparelho enquanto a pessoa responde, de modo que queda de conexão ou fechamento acidental da tela não faça perder o que foi marcado. Essas respostas MUST ser descartadas depois do envio, quando o quiz mudar, e ao sair da conta.
- **RF-018**: Ao enviar, o servidor MUST calcular a pontuação, e o app MUST mostrar "Você acertou X de Y" e, para cada pergunta, a resposta que a pessoa marcou, a alternativa correta e a explicação (se houver). Acerto e erro MUST ser indicados por texto e símbolo, nunca só por cor.
- **RF-019**: Enviar a mesma tentativa duas vezes (por duplo toque ou por reenvio após falha de conexão) MUST contar uma única vez.
- **RF-020**: A pessoa MUST poder refazer o quiz quantas vezes quiser. Cada tentativa MUST guardar a pontuação (acertos e total) e a data. O app MUST mostrar a última tentativa e a melhor.
- **RF-021**: Se o quiz foi alterado ou voltou a rascunho enquanto a pessoa respondia, o envio MUST ser recusado com mensagem clara, informando que o quiz mudou e que ela pode começar de novo; nada MUST ser contado nesse caso.
- **RF-022**: Se a pessoa não tem mais acesso ao estudo na hora de enviar, o envio MUST ser recusado e nada MUST ser guardado.

**Criar, editar e excluir**

- **RF-023**: Na tela de gerenciamento do estudo, quem gerencia MUST ter a ação "Adicionar quiz" (ou "Editar quiz", se já existe). Administradores MUST poder gerenciar o quiz de qualquer estudo, e líderes, o dos estudos dos ministérios que lideram. Participantes comuns, membros que não lideram nada e líderes de outros ministérios MUST NOT poder criar, alterar, publicar, voltar a rascunho ou excluir quizzes.
- **RF-024**: Quem gerencia MUST poder escrever o enunciado, de duas a cinco alternativas, marcar a correta e escrever a explicação opcional de cada pergunta.
- **RF-025**: Perguntas e alternativas MUST poder ser reordenadas com botões de subir e descer (sem exigir arrastar) e removidas.
- **RF-026**: Para publicar, o quiz MUST ter ao menos uma pergunta, e cada pergunta MUST ter enunciado, ao menos duas alternativas preenchidas e exatamente uma marcada como correta. Textos vazios ou só com espaços MUST ser recusados com mensagem que indique a pergunta e o campo. Um rascunho MAY ser salvo incompleto.
- **RF-027**: Quem gerencia MUST poder responder ao quiz em modo de prévia, que MUST se comportar exatamente como para o leitor, sem que a tentativa seja contada.
- **RF-028**: As perguntas MUST só poder ser alteradas com o quiz em rascunho, inclusive por acesso direto ao servidor. Para editar um quiz publicado, MUST ser preciso voltá-lo a rascunho, e o app MUST avisar que as pontuações já guardadas continuam registradas, mas podem não corresponder às perguntas novas.
- **RF-029**: Excluir o quiz MUST pedir confirmação explícita, deixando claro que os resultados de todas as pessoas também serão apagados e que isso não pode ser desfeito.
- **RF-030**: Se o salvamento falhar, o que a pessoa escreveu MUST permanecer na tela, a mensagem MUST explicar o que fazer, e o quiz MUST ser salvo por inteiro ou não ser salvo. O app MUST avisar a pessoa que tenta sair da edição com alterações não salvas.

**Resultados e privacidade**

- **RF-031**: O resultado de cada pessoa MUST ser visto apenas por ela mesma. Nem administradores nem líderes MUST ver resultados individuais, nem quem acertou ou errou o quê, por tela ou por acesso direto ao servidor.
- **RF-032**: Quem gerencia o estudo MUST ver apenas um resumo do quiz: quantas pessoas responderam e a média de acertos. Enquanto menos de três pessoas tiverem respondido, o resumo MUST mostrar somente "poucas respostas ainda", sem quantidade nem média.
- **RF-033**: O app MUST NOT guardar quais alternativas cada pessoa marcou (a não ser no aparelho dela, durante a resposta, conforme RF-017), apenas a pontuação de cada tentativa, a data e a pessoa a quem pertence. Tentativas em prévia MUST NOT ser guardadas.
- **RF-034**: Quando uma conta for excluída, os resultados dela MUST ser excluídos junto.
- **RF-035**: O quiz MUST NOT comparar pessoas, ter ranking, mostrar tempo nem contagem regressiva.
- **RF-036**: A tela de gerenciamento do quiz MUST lembrar, de forma curta, que o quiz não identifica quem acertou ou errou e que o resumo só aparece com ao menos três respostas.

**Uso no celular e acessibilidade**

- **RF-037**: Responder, rever o resultado e criar o quiz MUST ser projetados primeiro para celular, com alternativas grandes e fáceis de tocar, contraste adequado, uso por leitor de tela e por teclado, e os mesmos requisitos de acessibilidade do restante do app. Datas e horários MUST ser exibidos no formato brasileiro e no fuso de São Paulo.

### Entidades Principais

- **Quiz**: conjunto ordenado de perguntas de um estudo. Atributos: estudo a que pertence (um por estudo), estado (rascunho ou publicado), data da última alteração das perguntas (que identifica a versão que o leitor está respondendo).
- **Pergunta**: item do quiz, com posição na ordem, enunciado, explicação opcional e de duas a cinco alternativas.
- **Alternativa**: opção de uma pergunta, com posição na ordem, texto e a indicação de ser a correta (o gabarito, nunca entregue antes do envio).
- **Tentativa**: uma resposta enviada ao quiz inteiro. Atributos: pessoa a quem pertence, quiz, pontuação (acertos e total), data e identificador único da tentativa, que impede contar duas vezes o mesmo envio. Não guarda as alternativas marcadas.
- **Resumo do quiz**: quantidade de pessoas que responderam e média de acertos, calculado sem identificar ninguém e só mostrado a partir de três pessoas.
- **Estudo** (já existente): define quem pode ler e quem gerencia o quiz; quando excluído, leva o quiz e os resultados.
- **Pessoa** (já existente): leitora, com papel e situação da conta; quando a conta é excluída, leva seus resultados.

## Critérios de Sucesso *(obrigatório)*

### Resultados Mensuráveis

- **CS-001**: Um leitor chega ao bloco "Quiz" de um estudo em até 3 toques a partir da tela inicial e responde a um quiz de 10 perguntas, vendo o resultado, em menos de 3 minutos.
- **CS-002**: Quem gerencia cria e publica um quiz de 5 perguntas com 4 alternativas cada em até 10 minutos a partir da abertura da tela de gerenciamento do estudo.
- **CS-003**: Em 100% das tentativas de acesso fora das regras (visitante, conta pendente ou recusada, leitor de outro ministério, quiz em rascunho, estudo em rascunho ou excluído, por tela ou por acesso direto), o acesso é recusado, nenhum conteúdo é revelado e a resposta é idêntica à de um quiz inexistente.
- **CS-004**: Em 100% das inspeções do que o servidor entrega ao leitor antes do envio (tela e acesso direto), o gabarito não está presente.
- **CS-005**: Em 100% dos envios repetidos da mesma tentativa (duplo toque ou reenvio após falha), a tentativa é contada uma única vez, e em 100% dos envios feitos depois de o quiz mudar ou de o acesso ser perdido, nada é contado.
- **CS-006**: Em 100% das quedas de conexão ou fechamentos de tela durante a resposta, as respostas já marcadas continuam disponíveis ao voltar ao quiz.
- **CS-007**: Em 100% das tentativas de uma pessoa ou de quem gerencia obter resultados individuais de outra pessoa (por tela ou por acesso direto), nada é revelado; e o resumo nunca mostra quantidade nem média com menos de três pessoas.
- **CS-008**: Nada além da pontuação, da data e da pessoa dona de cada tentativa é guardado em lugar algum do app, e 100% dos resultados de uma conta excluída deixam de existir junto com ela.
- **CS-009**: Acertos e erros são distinguíveis sem depender de cor em 100% das telas de resultado, e todo o percurso (responder, enviar e rever o resultado) é concluído com leitor de tela e só com teclado.
- **CS-010**: Em conexão móvel comum, a primeira pergunta aparece em até 2 segundos depois do toque em "Fazer quiz", e o resultado em até 2 segundos depois do envio.
- **CS-011**: Em 100% das falhas simuladas de salvamento ao criar ou editar o quiz, nada do que foi escrito se perde na tela e nenhum quiz fica gravado pela metade.
- **CS-012**: Em um teste com líderes reais em celular, todos conseguem criar e publicar o primeiro quiz sem ajuda e sem consultar instruções.

## Premissas

- Esta funcionalidade depende das funcionalidades 001 (login, papéis e contas pendentes de aprovação), 002 (ministérios, participantes e líderes) e 010 (estudos, cujo acesso, leitura e gestão o quiz herda), já entregues.
- O quiz é opcional em cada estudo e não altera o estudo: criar, editar, publicar ou excluir o quiz não conta como "editado em" do estudo, e o estudo funciona igual sem ele. Quem gerencia o estudo é quem gerencia o quiz, sem novos papéis.
- Como o quiz herda o acesso do estudo, as regras de ministério desativado valem como nos estudos: o quiz de um estudo arquivado segue disponível para leitura e resposta, e publicar um quiz de estudo de ministério desativado é recusado com explicação, como a publicação de estudos.
- A versão do quiz que a pessoa responde é identificada pela data da última alteração das perguntas. Qualquer alteração de pergunta, alternativa, gabarito ou ordem exige voltar a rascunho e republicar, e conta como "quiz mudou" para quem estava respondendo a versão anterior. Voltar a rascunho e publicar sem mudar nada também invalida as respostas em andamento, e isso é aceito: a pessoa recomeça.
- Para evitar contar duas vezes, cada tentativa recebe um identificador único gerado no aparelho antes do envio; o reenvio com o mesmo identificador não cria nova tentativa.
- As pontuações antigas permanecem como foram registradas ("X de Y" da época), mesmo que o quiz mude depois; o app não tenta refazer o cálculo. Quando há mais de um total entre as tentativas, a "melhor" é a de maior proporção de acertos.
- O resumo para quem gerencia mostra a média de acertos como proporção do total (por exemplo, "média de 72% de acertos"), considerando a última tentativa de cada pessoa e só tentativas da versão atual do quiz, para que a média faça sentido depois de edições. Quem aparece na contagem de pessoas é quem tem tentativa da versão atual. Tentativas em prévia nunca entram.
- Limites confirmados no plano: enunciado de até 300 caracteres, alternativa de até 150, explicação de até 500. Os limites de até 20 perguntas e de 2 a 5 alternativas vêm do pedido.
- Texto de enunciados, alternativas e explicações é texto simples, sem formatação, imagens nem vídeos; o conteúdo de formação fica no estudo. Perguntas de outros tipos (verdadeiro ou falso, resposta escrita, mais de uma correta), embaralhar perguntas ou alternativas, limite de tentativas, nota mínima de aprovação e certificados não fazem parte desta funcionalidade.
- Respostas em andamento ficam apenas no aparelho, ligadas à pessoa logada e à versão do quiz, e nunca são enviadas ao servidor antes do envio da tentativa; depois do envio, o servidor não guarda quais alternativas foram marcadas, apenas a pontuação.
- Quem gerencia um estudo **em rascunho** vê o quiz e usa a prévia, mas não envia tentativa: só se responde a quiz de estudo publicado ou arquivado, como qualquer leitor.
- A tela de resultado mostra a correção só no momento do envio: ao reabrir o estudo, o bloco mostra apenas a última e a melhor pontuação, sem rever a correção daquela tentativa (porque o app não guarda as alternativas marcadas).
- Tentativas feitas por quem gerencia fora da prévia contam como as de qualquer leitor.
- Quem gerencia vê o resumo do quiz na tela de gerenciamento do estudo; leitores não veem resumo, nem média, nem quantidade de pessoas.
- Avisos fora da tela (notificações por push, e-mail ou mensagem) sobre quiz novo, lembretes para responder, certificados e relatórios exportados não fazem parte desta funcionalidade; o leitor vê o quiz ao abrir o estudo.
- O texto de quizzes é de responsabilidade de quem o publica; o app só lembra de evitar dados pessoais de membros nos textos e não verifica o conteúdo.
