# Especificação da Funcionalidade: Geração Automática de Escalas do Louvor

**Branch da Funcionalidade**: `005-geracao-escalas-louvor`

**Criada em**: 2026-11-25

**Status**: Implementada e validada por testes automatizados e com dados locais em 2026-11-30 (validação manual em celular e PR pendentes)

**Entrada**: Descrição do usuário: "Geração automática de escalas do ministério de Louvor: gerar, por programação e sem inteligência artificial, uma sugestão de escala para as datas de uma consulta de disponibilidade, aplicando as regras do ministério, e mostrar o que não foi possível preencher e por quê. A sugestão vira escalas em rascunho, revisadas e ajustadas pelo líder. Substitui o processo atual (formulário externo, documentos de regras e uma IA)."

## Objetivo

Gerar, por programação e sem uso de inteligência artificial, uma sugestão de escala do ministério de Louvor para as datas de uma consulta de disponibilidade, aplicando as regras do ministério, e mostrar o que não foi possível preencher e por quê. A sugestão vira escalas em rascunho, que o líder revisa e ajusta como qualquer outra escala. A funcionalidade substitui o processo atual, que usa formulário externo, documentos de regras e uma IA.

## Definições

- **Participação**: um culto (uma escala) em que a pessoa está escalada, independentemente de quantas vagas ela ocupe nele.
- **Mês de referência**: o mês das datas escolhidas para gerar. Todas as datas de uma geração pertencem ao mesmo mês.
- **Regra obrigatória**: nunca é descumprida pelo gerador. Se não houver como atendê-la, a vaga fica em aberto e a limitação é registrada.
- **Regra de preferência**: é buscada, mas pode ser flexibilizada, e toda flexibilização é justificada no relatório.
- **Modelo de escala**: a lista de vagas que cada escala gerada contém.
- **Vocal 3**: função de participação complementar, exercida por pessoas cadastradas com essa função.
- **Limitação**: registro de uma vaga ou regra que o gerador não conseguiu atender, com a data e o motivo concreto.
- **Consulta de disponibilidade**, **resposta** e **data da consulta**: conceitos da funcionalidade 004. Só "disponível" torna uma pessoa elegível; "sem resposta" nunca é tratado como "indisponível".
- **Função, aptidão, vaga e escala** (com as situações rascunho, publicada e cancelada): conceitos da funcionalidade 003.
- **Líder**: quem lidera o Louvor. O administrador pode fazer tudo o que o líder faz.

## Cenários de Usuário e Testes *(obrigatório)*

### História 1 - Líder cadastra os dados de apoio do Louvor (Prioridade: P1)

O líder (ou um administrador) informa o sexo de cada participante do Louvor e cadastra os grupos familiares, as dependências entre pessoas e as exceções de acúmulo de funções. Esses dados alimentam as regras da geração.

**Por que esta prioridade**: sem esses dados o gerador não consegue compor os vocais nem aplicar dependências, famílias e acúmulos.

**Teste Independente**: Pode ser testada cadastrando, alterando e removendo cada tipo de dado, e conferindo quem pode vê-los, sem gerar nenhuma escala.

**Cenários de Aceitação**:

1. **Dado** que sou líder do Louvor, **Quando** informo o sexo (masculino ou feminino) de um participante, **Então** o dado é registrado e visível apenas a líderes e administradores.
2. **Dado** que sou participante comum do Louvor, **Quando** vejo a lista de participantes do ministério ou qualquer outra tela, **Então** não vejo o sexo de ninguém.
3. **Dado** um sexo já informado, **Quando** o líder o corrige ou o remove, **Então** a alteração vale imediatamente.
4. **Dado** que crio um grupo familiar com nome e pelo menos dois participantes ativos do Louvor, **Quando** salvo, **Então** o grupo fica cadastrado; **Quando** tento incluir em um grupo alguém que já está em outro, **Então** o app recusa e indica o grupo em que a pessoa já está.
5. **Dado** que cadastro a dependência "a pessoa A só pode ser escalada quando a pessoa B também estiver escalada no mesmo culto", **Quando** A e B são participantes ativos do Louvor e diferentes entre si, **Então** a dependência é salva; **Quando** A e B são a mesma pessoa, ou B já depende de A, **Então** o app recusa com mensagem clara.
6. **Dado** que cadastro uma exceção de acúmulo para uma pessoa, **Quando** escolho duas funções do Louvor nas quais ela tem aptidão, **Então** a exceção é salva; **Quando** escolho uma função em que ela não é apta, **Então** o app recusa.
7. **Dado** uma pessoa que deixa o Louvor, **Quando** o líder consulta seus vínculos (grupo, dependências, exceções), **Então** eles deixam de valer enquanto ela não participar, e voltam a valer se ela retornar.
8. **Dado** que sou líder de outro ministério ou membro comum, **Quando** tento ver ou cadastrar sexo, grupos, dependências ou exceções do Louvor, por tela ou por acesso direto, **Então** o app barra a ação.

---

### História 2 - Líder gera as escalas em rascunho respeitando as regras obrigatórias (Prioridade: P1)

O líder escolhe uma consulta de disponibilidade do Louvor e as datas a gerar, informa o evento e o horário, e o app cria uma escala em rascunho para cada data, preenchendo as vagas sem descumprir nenhuma regra obrigatória.

**Por que esta prioridade**: é o objetivo central da funcionalidade e já entrega valor mesmo antes das preferências e dos ajustes finos.

**Teste Independente**: Pode ser testada com uma consulta do Louvor com respostas variadas, gerando as escalas e conferindo, vaga a vaga, que nenhuma regra obrigatória foi descumprida.

**Cenários de Aceitação**:

1. **Dado** uma consulta de disponibilidade do Louvor, **Quando** escolho algumas de suas datas (todas do mesmo mês), informo o nome do evento (padrão "Culto") e o horário de início e gero, **Então** o app cria uma escala em rascunho para cada data escolhida, com o evento e o horário informados, contendo as vagas Áudio 1, Áudio 2, Ministro de Louvor, Vocal 1, Vocal 2, Vocal 3, Teclado, Bateria, Baixo, Guitarra e Violão.
2. **Dado** que escolho datas de meses diferentes, **Quando** tento gerar, **Então** o app recusa e explica que todas as datas devem ser do mesmo mês.
3. **Dado** uma consulta ainda aberta ou com pessoas sem resposta, **Quando** vou gerar, **Então** o app avisa (informando quantas pessoas ainda não responderam) e permite continuar.
4. **Dado** pessoas com resposta "disponível", "indisponível" e "sem resposta" em uma data, **Quando** o app gera, **Então** só as "disponíveis" são escaladas nessa data.
5. **Dado** uma pessoa disponível que não é participante ativa do Louvor ou não tem aptidão (principal ou secundária) para a função, **Quando** o app gera, **Então** ela nunca é colocada nessa vaga.
6. **Dado** que a função Cajon (ou qualquer outra fora do modelo de escala) está cadastrada, **Quando** o app gera, **Então** essa função é ignorada e não aparece nas escalas geradas.
7. **Dado** a geração de uma data, **Quando** o app preenche Ministro de Louvor, Vocal 1 e Vocal 2, **Então** os três formam sempre dois vocais femininos e um masculino, e a posição entre Vocal 1 e Vocal 2 é indiferente.
8. **Dado** que não é possível formar a composição vocal (por exemplo, não há homem disponível e apto), **Quando** o app gera, **Então** as vagas vocais que não puderem ser preenchidas respeitando a composição ficam em aberto, a composição não é apresentada como válida, e a limitação é registrada.
9. **Dado** uma pessoa com Vocal 3 como função, **Quando** o app gera, **Então** ela nunca ocupa Ministro de Louvor, Vocal 1 ou Vocal 2 nem completa a composição vocal; as demais vagas em que ela tenha aptidão (por exemplo, Áudio) continuam permitidas, respeitado o limite de uma participação por mês.
10. **Dado** que ninguém apto e disponível existe para o Vocal 3, **Quando** o app gera, **Então** a vaga fica em aberto e isso não aparece como limitação.
11. **Dado** uma pessoa de Vocal 3 já escalada uma vez no mês, **Quando** o app gera outra data do mesmo mês, **Então** ela não é escalada de novo.
12. **Dado** uma pessoa apta e disponível para duas funções, **Quando** o app gera uma data, **Então** ela ocupa no máximo uma vaga nesse culto.
13. **Dado** uma exceção de acúmulo cadastrada (por exemplo, Ministro de Louvor e Guitarra, ou Ministro de Louvor e Teclado, usando só um instrumento por culto), **Quando** o app usa a exceção em um culto, **Então** a pessoa ocupa as duas vagas e conta uma única participação.
14. **Dado** a dependência "A só com B", **Quando** B não está escalada em uma data, **Então** A não é escalada nessa data.
15. **Dado** uma vaga que não pode ser preenchida respeitando as regras obrigatórias, **Quando** o app gera, **Então** a vaga fica em aberto (representada por "-" nas listagens do resultado) e entra nas limitações.
16. **Dado** que o Louvor não tem ativa alguma função exigida pelo modelo de escala, **Quando** tento gerar, **Então** o app recusa e lista as funções que faltam.
17. **Dado** que já existe escala **em rascunho** do Louvor em alguma das datas escolhidas, **Quando** vou gerar, **Então** o app avisa e só a substitui se eu confirmar.
18. **Dado** que já existe escala **publicada** do Louvor em uma das datas escolhidas, **Quando** gero, **Então** a escala publicada nunca é substituída: o app avisa, a data é pulada e as participações dessa escala entram na contagem das demais datas.
19. **Dado** escalas do Louvor não canceladas no mesmo mês, fora das datas que estão sendo geradas, **Quando** o app gera, **Então** as participações delas entram na contagem do limite de duas participações, do equilíbrio e do limite de Vocal 3. Escalas canceladas não entram.
20. **Dado** os mesmos dados de entrada (consulta, respostas, datas, cadastros, regras, ministros, restrições e escalas existentes), **Quando** gero duas vezes, **Então** o resultado é exatamente o mesmo.

---

### História 3 - O gerador distribui as participações de forma equilibrada (Prioridade: P1)

Além das regras obrigatórias, o gerador busca as regras de preferência: limite de duas participações por pessoa no mês, equilíbrio, duas pessoas no Áudio, instrumento antes de Áudio e afinidade familiar, flexibilizando-as na ordem correta quando entram em conflito.

**Por que esta prioridade**: sem o equilíbrio, a escala seria válida, mas sobrecarregaria algumas pessoas, que é a queixa do processo atual.

**Teste Independente**: Pode ser testada com cenários de disponibilidade preparados para forçar cada conflito entre preferências e conferindo qual regra cedeu, e se a flexibilização foi justificada.

**Cenários de Aceitação**:

1. **Dado** várias pessoas aptas e disponíveis para uma função, **Quando** o app escolhe quem escalar, **Então** tem prioridade quem tem menos participações no mês (contando as existentes e as já geradas).
2. **Dado** que preencher uma vaga principal só é possível com alguém que já tem duas participações, **Quando** o app gera, **Então** a pessoa é escalada (o limite de duas é ultrapassado) e a participação acima de duas é justificada.
3. **Dado** que ninguém foi encontrado para o Áudio sem ultrapassar duas participações, **Quando** o app gera, **Então** ele ultrapassa o limite para garantir ao menos uma pessoa no Áudio, com a justificativa.
4. **Dado** que já há uma pessoa no Áudio de uma data, **Quando** a segunda vaga de Áudio só pudesse ser preenchida por quem já tem duas participações, **Então** a vaga Áudio 2 fica vazia e a limitação é registrada: ninguém passa de duas participações apenas para completar o Áudio.
5. **Dado** que nenhuma pessoa é possível para o Áudio em uma data, **Quando** o app gera, **Então** o problema é apresentado ao líder, com destaque, para decisão dele.
6. **Dado** uma pessoa disputada entre um instrumento e o Áudio na mesma data, **Quando** o app gera, **Então** ela vai para o instrumento.
7. **Dado** que as pessoas de Vocal 3 têm menos participações que as demais, **Quando** o app aplica o equilíbrio, **Então** as participações delas não são aumentadas para se igualar às dos outros.
8. **Dado** um grupo familiar com dois ou mais integrantes disponíveis na mesma data e funções compatíveis para todos, **Quando** o app gera, **Então** eles são escalados juntos, no mesmo culto, desde que isso não passe por cima de regras de ordem superior.
9. **Dado** um grupo familiar em que só um integrante está disponível, ou em que não há função adequada para outro, ou em que a aplicação da regra prejudicaria o equilíbrio, **Quando** o app gera, **Então** o grupo é separado e o motivo é registrado.
10. **Dado** a pessoa B escalada e a pessoa A (que depende de B) disponível e apta ao Áudio, **Quando** o app gera, **Então** a preferência é escalar A no Áudio, respeitando o equilíbrio; se isso não ocorrer porque A está indisponível, porque não há vaga no Áudio ou por equilíbrio, B é escalada sem A e o motivo é registrado.
11. **Dado** conflitos entre as regras, **Quando** o app decide, **Então** respeita esta ordem: regras obrigatórias; preenchimento das vagas principais (podendo ultrapassar duas participações); ao menos uma pessoa no Áudio (podendo ultrapassar duas participações); limite de duas participações e equilíbrio; segunda vaga de Áudio (sem ultrapassar duas participações); afinidade familiar.

---

### História 4 - Líder informa os ministros e as restrições do mês (Prioridade: P2)

Antes de gerar, o líder pode informar quem ministra no mês (com ou sem datas) e restrições válidas só para aquele mês.

**Por que esta prioridade**: reflete decisões que o líder já toma hoje por conta própria, mas a geração funciona sem elas.

**Teste Independente**: Pode ser testada gerando um mês com lista de ministros e restrições e conferindo que foram respeitadas, e depois gerando outro mês e conferindo que as restrições não foram reaproveitadas.

**Cenários de Aceitação**:

1. **Dado** uma lista de ministros com datas definidas (por exemplo, "Pessoa A em 08/11"), **Quando** gero, **Então** cada pessoa ministra na data informada.
2. **Dado** uma lista com apenas nomes, **Quando** gero, **Então** o app distribui uma ministração por pessoa, respeitando disponibilidade e restrições.
3. **Dado** uma lista com algumas datas definidas e outras não, **Quando** gero, **Então** as definidas são respeitadas e as demais pessoas são distribuídas nas datas restantes.
4. **Dado** que a quantidade de nomes é diferente da quantidade de datas, **Quando** tento gerar, **Então** o app mostra a divergência e pede que eu ajuste a lista antes de gerar.
5. **Dado** um nome que não é de participante ativo do Louvor com aptidão em Ministro de Louvor, **Quando** tento gerar, **Então** o app aponta o problema e pede a correção da lista.
6. **Dado** uma pessoa com data definida em que ela não está disponível, **Quando** vou gerar, **Então** o app avisa antes; se eu gerar mesmo assim, a vaga fica em aberto e a limitação é registrada (o gerador nunca escala quem não está disponível).
7. **Dado** que não informo ministros, **Quando** gero, **Então** o app sugere ministros entre quem tem aptidão e disponibilidade, de forma equilibrada.
8. **Dado** a restrição "a pessoa X não pode exercer a função F no mês", **Quando** gero, **Então** X nunca é escalada em F nesse mês.
9. **Dado** a restrição "a pessoa X só pode exercer a função F em datas específicas", **Quando** gero, **Então** X só é escalada em F nessas datas.
10. **Dado** a restrição de limite de participações diferente do padrão para a pessoa X (por exemplo, preferido duas e máximo aceito três), **Quando** gero, **Então** o gerador busca o limite preferido, só chega ao máximo se necessário e nunca o ultrapassa.
11. **Dado** restrições informadas para o mês M, **Quando** gero um mês diferente, **Então** elas não são aplicadas nem oferecidas.

---

### História 5 - Líder consulta as limitações e o relatório de participações (Prioridade: P1)

Depois de gerar, o líder vê o que não foi possível preencher (por data, com o motivo) e o relatório de participações do mês, com todos os participantes e observações.

**Por que esta prioridade**: sem a explicação do que ficou de fora, o líder precisaria conferir tudo à mão, perdendo o ganho em relação ao processo atual.

**Teste Independente**: Pode ser testada gerando um mês com falhas deliberadas (sem baixista, pessoa sem resposta, pessoa acima do limite) e conferindo cada linha das limitações e do relatório.

**Cenários de Aceitação**:

1. **Dado** uma geração concluída, **Quando** o líder abre as limitações, **Então** vê, por data, a vaga ou regra envolvida e o motivo concreto (por exemplo, "15/11, Bateria: nenhuma pessoa apta e disponível").
2. **Dado** uma geração concluída, **Quando** o líder volta às limitações dias depois, **Então** elas continuam consultáveis, até a próxima geração do Louvor, que as substitui.
3. **Dado** que o líder edita as escalas depois de gerar, **Quando** abre as limitações, **Então** elas mostram o resultado da geração (não são recalculadas); a situação atual está no relatório e na conferência.
4. **Dado** o relatório do mês, **Quando** o líder o abre, **Então** vê todos os participantes ativos do Louvor, inclusive quem tem zero participações, com nome, quantidade de participações e observações.
5. **Dado** uma pessoa que não respondeu à consulta, **Quando** ela tem zero participações, **Então** a observação é "Disponibilidade não informada para as datas solicitadas".
6. **Dado** uma pessoa que marcou "disponível" em alguma data e ficou fora, **Quando** o relatório a mostra, **Então** a observação traz o motivo concreto (por exemplo, função preenchida por quem tinha menos participações, falta de aptidão nas funções com vaga, dependência de outra pessoa, restrição do mês, limite de Vocal 3) e nunca a descreve como indisponível.
7. **Dado** uma pessoa com mais de duas participações, **Quando** o relatório a mostra, **Então** a observação justifica cada participação acima de duas.
8. **Dado** um grupo familiar escalado só em parte, **Quando** o relatório o mostra, **Então** a observação traz o motivo.
9. **Dado** a pessoa B escalada sem a pessoa A que depende dela, **Quando** o relatório mostra B, **Então** a observação explica o motivo.
10. **Dado** uma pessoa de Vocal 3, **Quando** o relatório a mostra, **Então** a observação informa a situação dela (por exemplo, "escalada uma vez no mês" ou "não escalada: sem data disponível").
11. **Dado** uma pessoa sem nada a justificar, **Quando** o relatório a mostra, **Então** a coluna de observações fica vazia.
12. **Dado** que o líder altera as escalas do mês, **Quando** reabre o relatório, **Então** ele reflete as escalas atuais, inclusive as edições, e não apenas o resultado da geração.

---

### História 6 - Líder edita as escalas geradas e confere o mês (Prioridade: P2)

O líder edita as escalas em rascunho com os mesmos recursos da funcionalidade de escalas e usa a tela de conferência do mês para ver todas as regras obrigatórias descumpridas e as preferências flexibilizadas.

**Por que esta prioridade**: a geração é só uma sugestão; a conferência garante que os ajustes manuais não deixem escalas inválidas sem que o líder perceba.

**Teste Independente**: Pode ser testada editando manualmente escalas geradas (quebrando dependência, repetindo pessoa de Vocal 3, trocando pessoas) e conferindo a tela de conferência a cada passo.

**Cenários de Aceitação**:

1. **Dado** escalas geradas em rascunho, **Quando** o líder as edita (troca pessoas, adiciona ou remove vagas, muda horário, publica), **Então** usa exatamente os recursos da funcionalidade de escalas, inclusive os avisos de conflito e de disponibilidade já existentes.
2. **Dado** o mês em que as escalas atuais não descumprem nenhuma regra obrigatória, **Quando** o líder abre a conferência, **Então** vê "sem pendências".
3. **Dado** o líder que troca uma vaga e deixa a pessoa A escalada sem a pessoa B da qual depende, **Quando** abre a conferência, **Então** vê o problema da dependência, com a data.
4. **Dado** o líder que escala manualmente uma pessoa de Vocal 3 pela segunda vez no mesmo mês, **Quando** salva a vaga, **Então** o app avisa que o limite obrigatório será ultrapassado e permite continuar.
5. **Dado** que o líder continuou após esse aviso, **Quando** abre a conferência ou o relatório, **Então** a ultrapassagem aparece como exceção feita pelo líder, e a situação do mês é "com exceções do líder", não "sem pendências".
6. **Dado** o líder que escala alguém indisponível, sem aptidão, em duas vagas do mesmo culto sem exceção de acúmulo, ou que quebra a composição vocal, **Quando** abre a conferência, **Então** cada uma dessas regras obrigatórias descumpridas aparece com data, pessoa e motivo.
7. **Dado** as escalas atuais, **Quando** o líder abre a conferência, **Então** vê também as preferências flexibilizadas (pessoas acima de duas participações, famílias separadas, Áudio com uma pessoa só, pessoa B sem A).
8. **Dado** o líder que corrige uma ultrapassagem depois de ter registrado a exceção, **Quando** abre a conferência, **Então** o item desaparece, pois a conferência reflete sempre as escalas atuais.
9. **Dado** que o mês tem vagas principais em aberto, **Quando** abre a conferência, **Então** elas aparecem em uma lista informativa de vagas em aberto, separada das regras descumpridas.

---

### História 7 - Líder consulta as regras do Louvor (Prioridade: P3)

O líder (ou um administrador) abre a tela de leitura "Regras do Louvor" e lê, em português, as regras atuais do ministério, obrigatórias e de preferência, com seus parâmetros.

**Por que esta prioridade**: dá transparência ao que o gerador faz e prepara a edição futura, mas não é necessária para gerar.

**Teste Independente**: Pode ser testada abrindo a tela e conferindo que todas as regras previstas aparecem, classificadas e legíveis, sem opção de editar.

**Cenários de Aceitação**:

1. **Dado** que sou líder do Louvor, **Quando** abro "Regras do Louvor", **Então** vejo as regras atuais em texto, separadas em obrigatórias e de preferência, cada uma com seus parâmetros (por exemplo, "limite de duas participações por pessoa no mês").
2. **Dado** a tela de regras, **Quando** procuro editar, adicionar ou remover uma regra, **Então** não há essa opção (a edição é uma funcionalidade futura).
3. **Dado** que o sistema é instalado pela primeira vez, **Quando** o líder abre a tela, **Então** as regras atuais do Louvor já estão cadastradas, sem necessidade de configuração.
4. **Dado** que sou participante comum, **Quando** tento abrir "Regras do Louvor", por tela ou por acesso direto, **Então** o app barra a ação.

---

### História 8 - Acesso restrito a líderes e administradores (Prioridade: P1)

Apenas o líder do Louvor e os administradores usam os recursos desta funcionalidade. Participantes comuns continuam vendo somente as escalas publicadas.

**Por que esta prioridade**: o gerador usa dados que revelam sexo, parentesco e disponibilidade das pessoas; o vazamento prejudicaria a confiança no app.

**Teste Independente**: Pode ser testada com quatro perfis (administrador, líder do Louvor, líder de outro ministério, participante comum) tentando cada ação por tela e por acesso direto.

**Cenários de Aceitação**:

1. **Dado** que sou líder do Louvor ou administrador, **Quando** acesso a geração, as regras, as limitações, o relatório, a conferência e os cadastros de apoio, **Então** consigo usar todos.
2. **Dado** que sou líder de outro ministério ou participante comum, **Quando** tento qualquer uma dessas ações, por tela ou por acesso direto, **Então** o app barra a ação.
3. **Dado** que sou participante comum do Louvor, **Quando** abro as escalas, **Então** vejo apenas as publicadas, como já ocorre hoje, sem sexo, grupos, dependências, regras, relatório nem limitações.
4. **Dado** uma escala gerada em rascunho, **Quando** um participante comum procura por ela, **Então** ela não aparece (rascunho é visível só a líderes e administradores, como na 003).

---

### Casos Limite

- Louvor sem nenhum grupo familiar, dependência, exceção de acúmulo ou sexo informado: a geração funciona e aplica as regras que não dependem desses dados; o app avisa antes de gerar quando falta o sexo de quem tem aptidão vocal ou de ministro.
- Consulta com uma única data: a geração funciona normalmente; a regra de mês vale para qualquer quantidade de datas.
- Datas escolhidas que já passaram: o app permite escolher só datas de hoje ou futuras para criar rascunhos, como na funcionalidade de escalas.
- Todas as pessoas indisponíveis ou sem resposta em uma data: a escala em rascunho é criada com todas as vagas em aberto e cada uma consta nas limitações; o problema do Áudio é apresentado ao líder.
- Pessoa disponível em todas as datas, mas apta apenas à função Vocal 3: é escalada no máximo uma vez no mês, e a observação do relatório explica por que não aparece mais.
- Pessoa sem sexo informado com aptidão vocal ou de ministro: não entra nas vagas da composição vocal; o app avisa antes de gerar quem está sem sexo informado e a limitação é registrada quando isso impede o preenchimento.
- Dependência em que a pessoa B não tem vaga compatível em uma data: A também não é escalada nessa data, e a limitação registra o motivo.
- Exceção de acúmulo que exigiria duas vagas, mas só uma delas pode ser preenchida: a pessoa ocupa apenas a vaga possível, sem violar nenhuma regra.
- Limite máximo informado pelo líder para a pessoa menor que o número de participações que ela já tem no mês: ela não é escalada em nenhuma data gerada, e o relatório explica o motivo.
- Líder gera de novo o mesmo mês: as escalas em rascunho são substituídas somente após a confirmação, as publicadas permanecem, e as limitações anteriores são substituídas.
- Líder altera uma escala gerada e depois gera de novo com confirmação: as edições manuais dessas datas são perdidas, o que o aviso de substituição informa.
- Pessoa que deixou o Louvor depois da geração: some das listas e contagens atuais, como já ocorre na 003, e a vaga dela fica em aberto; a conferência passa a mostrar a vaga em aberto.
- Participante responde à consulta depois da geração: a geração não muda sozinha; o líder precisa gerar de novo (com confirmação) para considerar a nova resposta.
- Duas pessoas simultâneas (líder e administrador) gerando o mesmo mês: vale a última geração concluída, sem escalas duplicadas na mesma data.
- Geração que falha no meio: nenhuma escala fica em estado parcial; ou todas as datas escolhidas são criadas, ou nenhuma muda.

## Requisitos *(obrigatório)*

### Requisitos Funcionais

**Dados de apoio**

- **RF-001**: O sistema DEVE permitir que líderes do Louvor e administradores informem, corrijam e removam o sexo (masculino ou feminino) de cada participante do Louvor, e DEVE exibir esse dado apenas a líderes e administradores. O sexo é usado somente na composição vocal e nenhum outro dado pessoal novo é coletado.
- **RF-002**: O sistema DEVE permitir cadastrar grupos familiares (nome e integrantes participantes ativos do Louvor), com cada pessoa em no máximo um grupo.
- **RF-003**: O sistema DEVE permitir cadastrar dependências entre pessoas ("A só pode ser escalada quando B também estiver escalada no mesmo culto"), recusando a dependência de uma pessoa com ela mesma e a dependência mútua.
- **RF-004**: O sistema DEVE permitir cadastrar exceções de acúmulo (pessoa autorizada a exercer duas funções no mesmo culto), exigindo aptidão da pessoa nas duas funções.
- **RF-005**: Os vínculos de uma pessoa que deixa o Louvor DEVEM deixar de valer enquanto ela não participar, sem serem descartados.

**Modelo de escala e regras**

- **RF-006**: O sistema DEVE gerar cada escala com as vagas Áudio 1, Áudio 2, Ministro de Louvor, Vocal 1, Vocal 2, Vocal 3, Teclado, Bateria, Baixo, Guitarra e Violão, tratando Vocal 3 e Áudio 2 como complementares e as demais como principais.
- **RF-007**: O sistema DEVE ignorar, na geração, funções do Louvor que não fazem parte do modelo de escala (como Cajon), e DEVE recusar a geração, listando o que falta, se o Louvor não tiver ativa alguma função do modelo.
- **RF-008**: As regras do Louvor DEVEM ser mantidas como dados do ministério, não fixas no programa; cada regra DEVE ter um tipo conhecido (limite de participações, composição por sexo, dependência entre pessoas, afinidade familiar, exceção de acúmulo, prioridade de preenchimento), parâmetros e a classificação obrigatória ou preferência. A geração, o relatório e a conferência DEVEM se basear nessas regras.
- **RF-009**: O sistema DEVE já vir com as regras atuais do Louvor cadastradas, sem dados de pessoas específicas.
- **RF-010**: O sistema DEVE oferecer a tela de leitura "Regras do Louvor", com o texto das regras em português, separadas em obrigatórias e de preferência, sem permitir editá-las.

**Geração**

- **RF-011**: O sistema DEVE permitir ao líder escolher uma consulta de disponibilidade do Louvor e as datas dela a gerar, todas do mesmo mês, e DEVE recusar datas de meses diferentes.
- **RF-012**: O sistema DEVE avisar, sem impedir, quando a consulta estiver aberta ou houver pessoas sem resposta, informando quantas pessoas ainda não responderam.
- **RF-013**: O sistema DEVE permitir informar o nome do evento (padrão "Culto") e o horário de início, aplicados a todas as datas e ajustáveis depois pela funcionalidade de escalas.
- **RF-014**: O sistema DEVE criar uma escala em rascunho para cada data escolhida, de forma atômica: ou todas as datas são criadas ou nada muda.
- **RF-015**: Se já existir escala em rascunho do Louvor em alguma data escolhida, o sistema DEVE avisar e só a substituir após confirmação do líder; escala publicada NUNCA DEVE ser substituída (a data é pulada, com aviso) e escala cancelada não é considerada.
- **RF-016**: O sistema DEVE contar, para o limite de duas participações, o equilíbrio e o limite de Vocal 3, as participações existentes no mês em escalas do Louvor não canceladas, fora das datas que estão sendo geradas.
- **RF-017**: Com os mesmos dados de entrada, o sistema DEVE produzir sempre o mesmo resultado.

**Regras obrigatórias**

- **RF-018**: O sistema DEVE escalar somente pessoas que marcaram "disponível" na data, que são participantes ativas do Louvor e que têm aptidão (principal ou secundária) para a função da vaga. "Sem resposta" e "indisponível" NUNCA DEVEM tornar uma pessoa elegível.
- **RF-019**: O sistema DEVE compor Ministro de Louvor, Vocal 1 e Vocal 2 sempre com duas mulheres e um homem; se não for possível, DEVE deixar em aberto as vagas vocais que não puderem ser preenchidas respeitando a composição, não apresentá-la como válida, não flexibilizar a regra e registrar a limitação.
- **RF-020**: O sistema NÃO DEVE escalar pessoa com Vocal 3 como função em Ministro de Louvor, Vocal 1 ou Vocal 2, nem usá-la para completar a composição vocal; a vaga Vocal 3 é de preenchimento opcional (vaga vazia não é limitação) e cada pessoa de Vocal 3 DEVE ser escalada no máximo uma vez por mês.
- **RF-021**: O sistema DEVE escalar cada pessoa em no máximo uma vaga por culto, salvo as exceções de acúmulo cadastradas; quando a exceção é usada, DEVE contar uma única participação.
- **RF-022**: O sistema DEVE escalar a pessoa dependente somente quando a pessoa da qual ela depende também estiver escalada no mesmo culto.
- **RF-023**: O sistema DEVE deixar em aberto toda vaga que não puder ser preenchida respeitando as regras obrigatórias e registrar a limitação.

**Regras de preferência e ordem de prioridade**

- **RF-024**: O sistema DEVE buscar o limite de duas participações por pessoa no mês, podendo ultrapassá-lo para preencher vagas principais ou garantir ao menos uma pessoa no Áudio, justificando no relatório toda participação acima de duas.
- **RF-025**: O sistema DEVE dar prioridade, entre pessoas aptas e disponíveis para uma função, a quem tem menos participações no mês, sem aumentar as participações das pessoas de Vocal 3 para igualá-las às dos demais.
- **RF-026**: O sistema DEVE buscar duas pessoas no Áudio, admitindo uma só com a limitação registrada; se não houver nenhuma pessoa possível em uma data, DEVE apresentar o problema ao líder para decisão; e NÃO DEVE levar ninguém acima de duas participações apenas para preencher a segunda vaga de Áudio.
- **RF-027**: O sistema DEVE, quando uma pessoa for disputada entre um instrumento e o Áudio, escalá-la no instrumento.
- **RF-028**: O sistema DEVE escalar juntos, no mesmo culto, os integrantes de um grupo familiar disponíveis na mesma data com funções compatíveis para todos, podendo separá-los quando só um estiver disponível, quando não houver função adequada para outro ou quando a aplicação prejudicar o equilíbrio, e DEVE registrar o motivo sempre que apenas parte de um grupo for escalada.
- **RF-029**: Quando a pessoa da qual outra depende estiver escalada e a dependente estiver disponível e apta ao Áudio, o sistema DEVE preferir escalar a dependente no Áudio, respeitando o equilíbrio, e DEVE escalar a primeira sem a dependente apenas quando esta estiver indisponível, quando não houver vaga no Áudio ou por equilíbrio, registrando o motivo.
- **RF-030**: Em caso de conflito entre regras, o sistema DEVE seguir esta ordem: (1) regras obrigatórias; (2) preenchimento das vagas principais, podendo ultrapassar duas participações; (3) ao menos uma pessoa no Áudio, podendo ultrapassar duas participações; (4) limite de duas participações e equilíbrio; (5) segunda vaga de Áudio, sem ultrapassar duas participações; (6) afinidade familiar.

**Ministros e restrições do mês**

- **RF-031**: O sistema DEVE permitir ao líder informar, opcionalmente, uma lista de ministros do mês, com ou sem datas definidas, e DEVE respeitá-la na geração; com apenas nomes, DEVE distribuir uma ministração por pessoa, respeitando disponibilidade e restrições.
- **RF-032**: O sistema DEVE mostrar a divergência e pedir ajuste da lista, antes de gerar, quando a quantidade de nomes for diferente da de datas ou quando um nome não for de participante ativo do Louvor com aptidão em Ministro de Louvor.
- **RF-033**: O sistema DEVE sugerir ministros de forma equilibrada, entre quem tem aptidão e disponibilidade, quando o líder não informar a lista.
- **RF-034**: O sistema DEVE permitir restrições do mês, opcionais e válidas somente para o mês informado, nunca reaproveitadas em outro mês, de três tipos: pessoa que não pode exercer determinada função no mês; pessoa que só pode exercer determinada função em datas específicas; limite de participações diferente do padrão para uma pessoa (preferido e, opcionalmente, máximo aceito, que nunca é ultrapassado). Essas restrições são regras obrigatórias.

**Resultado, edição e conferência**

- **RF-035**: O sistema DEVE apresentar as limitações da geração por data, com a vaga ou regra envolvida e o motivo concreto, mantê-las consultáveis até a próxima geração do Louvor e não as recalcular após edições manuais.
- **RF-036**: O sistema DEVE oferecer o relatório de participações do mês com todos os participantes ativos do Louvor, inclusive quem tem zero participações, com nome, quantidade de participações e observações.
- **RF-037**: As observações do relatório DEVEM trazer: o motivo concreto de quem não foi escalado; a justificativa de quem passou de duas participações; os grupos familiares escalados só em parte; a pessoa escalada sem a dependente (ou vice-versa) quando for o caso; e a situação das pessoas de Vocal 3. Quem não respondeu à consulta DEVE aparecer com "Disponibilidade não informada para as datas solicitadas"; quem marcou "disponível" e ficou fora NUNCA DEVE ser descrito como indisponível; a coluna DEVE ficar vazia quando não houver justificativa necessária.
- **RF-038**: O relatório e a conferência DEVEM ser sempre calculados a partir das escalas atuais do Louvor no mês (não canceladas), refletindo as edições do líder.
- **RF-039**: O sistema DEVE permitir editar as escalas geradas com os mesmos recursos da funcionalidade de escalas, inclusive publicá-las.
- **RF-040**: O sistema DEVE oferecer a tela de conferência do mês, que lista todas as regras obrigatórias descumpridas e as preferências flexibilizadas, com data, pessoa e motivo, e DEVE apresentar a situação "sem pendências" apenas quando nenhuma regra obrigatória estiver descumprida.
- **RF-041**: Quando o líder, ao editar manualmente, ultrapassar um limite obrigatório (por exemplo, a segunda participação de uma pessoa de Vocal 3 no mês, ou duas vagas na mesma escala sem exceção de acúmulo), o sistema DEVE avisar e permitir continuar, registrar a exceção e exibi-la na conferência e no relatório como exceção feita pelo líder.
- **RF-042**: Quando uma edição deixar de valer uma dependência (por exemplo, A escalada sem B), a conferência DEVE mostrar o problema.

**Permissões**

- **RF-043**: O sistema DEVE restringir ao líder do Louvor e aos administradores, por tela e por acesso direto, a geração de escalas, a consulta de regras, limitações, relatório e conferência, e o cadastro de sexo, grupos familiares, dependências e exceções de acúmulo.
- **RF-044**: O sistema NÃO DEVE exibir a participantes comuns o sexo, os grupos, as dependências, as regras, o relatório nem as limitações; eles veem apenas as escalas publicadas.

### Entidades Principais

- **Sexo do participante**: dado (masculino ou feminino) de um participante do Louvor, usado só na composição vocal e visível só a líderes e administradores.
- **Grupo familiar**: nome e integrantes (participantes do Louvor); cada pessoa em no máximo um grupo.
- **Dependência entre pessoas**: par (pessoa dependente, pessoa da qual depende).
- **Exceção de acúmulo**: pessoa e as duas funções que ela pode exercer no mesmo culto.
- **Regra do Louvor**: regra do ministério, com tipo conhecido, parâmetros e classificação (obrigatória ou preferência).
- **Geração**: execução do gerador para um mês, com a consulta usada, as datas, o evento, o horário, os ministros e as restrições do mês informados. Guarda as limitações produzidas, que ficam até a próxima geração.
- **Ministros do mês**: lista de nomes, com ou sem datas, informada na geração.
- **Restrição do mês**: restrição de uma pessoa válida somente para um mês (função proibida, função só em certas datas ou limite de participações).
- **Limitação**: data, vaga ou regra envolvida e motivo concreto.
- **Exceção feita pelo líder**: registro de que o líder, ao editar, ultrapassou um limite obrigatório depois de avisado.
- **Consulta, resposta, função, aptidão, vaga e escala**: já existem nas funcionalidades 003 e 004 e são apenas consultadas ou criadas por esta funcionalidade.

## Critérios de Sucesso *(obrigatório)*

### Resultados Mensuráveis

- **CS-001**: O líder gera as escalas de um mês de até 5 datas, informando evento, horário, ministros e restrições, em menos de 5 minutos.
- **CS-002**: Em 100% dos cenários de teste, as escalas geradas não descumprem nenhuma regra obrigatória.
- **CS-003**: Em 100% das repetições com os mesmos dados, o resultado da geração é idêntico.
- **CS-004**: Em 100% dos casos, toda vaga principal em aberto, vaga de Áudio incompleta e flexibilização de preferência vêm acompanhadas de um motivo concreto nas limitações ou no relatório.
- **CS-005**: O relatório lista 100% dos participantes ativos do Louvor, inclusive os com zero participações, e nenhuma pessoa que marcou "disponível" é descrita como indisponível.
- **CS-006**: O líder vê o resultado da geração (escalas, limitações e relatório) em até 10 segundos para até 5 datas e 40 participantes.
- **CS-007**: O líder identifica, na tela de conferência e em menos de 1 minuto, todos os itens que exigem decisão dele em um mês.
- **CS-008**: Nenhuma pessoa que não seja líder do Louvor ou administrador consegue ver sexo, grupos, dependências, regras, relatório, limitações ou conferência, verificado por testes de acesso direto.
- **CS-009**: No primeiro mês de uso real, o líder monta a escala do Louvor sem usar o formulário externo, os documentos de regras nem IA.
- **CS-010**: As telas da funcionalidade funcionam em telas de celular comuns (largura de 360 px), sem rolagem horizontal da página inteira.

## Premissas

- A funcionalidade depende das anteriores: login e papéis (001), ministérios e participantes (002), funções, aptidões e escalas (003) e consultas de disponibilidade (004).
- O Louvor é o ministério ativo de mesmo nome; o modelo de escala e as regras desta funcionalidade se aplicam somente a ele.
- "Pessoa de Vocal 3" é a pessoa que tem Vocal 3 entre suas funções cadastradas. Ela não ocupa Ministro de Louvor, Vocal 1 nem Vocal 2 e não completa a composição vocal, mas pode ocupar qualquer outra vaga em que tenha aptidão (inclusive Vocal 3 e, por exemplo, Áudio), sempre no máximo uma vez por mês.
- O relatório e a conferência do mês usam as respostas de **todas** as consultas do Louvor cujas datas caem no mês (a 004 garante que uma data está em no máximo uma consulta do ministério). "Datas solicitadas" são as datas do mês que estão em alguma consulta. Em data que não está em nenhuma consulta, a elegibilidade por disponibilidade **não é avaliada** (continuam valendo participante ativo e aptidão).
- O mantenedor autorizou (2026-11-25) que o assistente de desenvolvimento leia, **somente na máquina local**, os dados reais de teste e as saídas geradas a partir deles; nada disso é versionado, publicado ou colado em commits, PRs ou issues.
- A participação conta escalas em rascunho e publicadas (não canceladas), para que a contagem reflita o que o líder está montando.
- O sexo informado é o dado novo desta funcionalidade; é justificado porque a regra de composição vocal depende dele, é visível só a líderes e administradores, e pode ser corrigido ou removido pelo líder ou administrador a pedido do titular (LGPD). Pessoa sem sexo informado não entra nas vagas da composição vocal. Parentescos e dependências também são dados pessoais e seguem as mesmas regras de acesso.
- Nomes e dados de pessoas reais (dependências, famílias, exceções de acúmulo, restrições do mês) não fazem parte do que o sistema "já vem com": são cadastrados pelo líder no app, pois o repositório é público. Apenas as regras (tipos, parâmetros e classificação) vêm cadastradas.
- Os testes automatizados e os dados de exemplo do repositório usam apenas pessoas e situações fictícias. Para validar o gerador com a situação real de um mês (participantes, aptidões, respostas, cadastros de apoio, ministros e restrições), o mantenedor fornece os dados e os roda somente na máquina local, sem que nenhum dado real, nem o resultado gerado a partir dele, seja versionado, publicado ou colado em PRs e commits.
- O app funciona sem nenhum dado de apoio cadastrado: sem grupos, dependências ou exceções de acúmulo, a geração apenas não aplica essas regras.
- A preferência de escalar no Áudio a pessoa dependente cuja outra pessoa já está escalada vale para todas as dependências cadastradas em que o dependente tem aptidão em Áudio (é a generalização do caso atual do Louvor).
- Em uma geração, uma pessoa com data de ministração definida pelo líder que não esteja disponível não é escalada: a vaga fica em aberto, com aviso antes de gerar e limitação registrada, pois a elegibilidade é obrigatória.
- A lista de ministros definida pelo líder vale só para a geração; a conferência considera as restrições do mês, mas não a lista de ministros. As restrições do mês ficam ligadas ao mês e são oferecidas de novo apenas se o líder gerar de novo o mesmo mês.
- A conferência apresenta três situações: "sem pendências" (nenhuma regra obrigatória descumprida), "com exceções do líder" (só há descumprimentos que o líder aceitou ao ser avisado) e "com pendências" (há descumprimento não aceito). Vagas em aberto aparecem em lista informativa à parte e não mudam essa situação.
- Quando houver empate na escolha entre pessoas, o desempate segue um critério fixo e documentado (por exemplo, ordem alfabética dos nomes), para que o resultado seja sempre o mesmo.
- "Hoje" e o mês de referência seguem o fuso de Brasília.
- As limitações guardam apenas a última geração do Louvor; a geração seguinte as substitui. Não há histórico de gerações.
- Não há envio de notificações às pessoas escaladas; elas veem a escala quando o líder a publica, como na funcionalidade 003.
- Fora do escopo desta funcionalidade, por serem futuras: a edição das regras do Louvor, a exportação e importação de regras, e a geração para outros ministérios.
- Dados pessoais seguem as regras de privacidade (LGPD) da constituição do projeto.
