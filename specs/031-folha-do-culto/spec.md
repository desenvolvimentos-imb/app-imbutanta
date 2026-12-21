# Especificação da Funcionalidade: Folha do culto

**Branch da Funcionalidade**: `031-folha-do-culto`

**Criada em**: 2026-12-20

**Status**: Escopo aprovado para implementação (2026-12-20); ver "Aprovação do escopo"

## Aprovação do escopo

- **Origem**: briefing da funcionalidade "Folha do culto", repassado pelo Conductor a pedido de Arthur (mantenedor) em 2026-12-20 para a fase `specify`. O escopo abaixo (quatro frentes, critérios de sucesso e restrições) reproduz esse briefing.
- **Autorização para implementar**: **concedida em 2026-12-20** pelo usuário do Conductor (o mantenedor, Arthur), no próprio Conductor, depois de revisar as decisões Q1–Q10 (Q1 é esta autorização; Q2–Q10 estão em [research.md](research.md) e [plan.md](plan.md)). Ela vale para o escopo aprovado abaixo e tem de ser compreensível sem a conversa original.
- **Escopo aprovado**: as quatro frentes (consultar a folha, montar e publicar a ordem, ligar escalas ao culto, imprimir/salvar em PDF e apresentar), os requisitos FR-001 a FR-025 e os critérios de sucesso SC-001 a SC-006 desta especificação, com as decisões Q2–Q10 do plano e da pesquisa e as restrições do projeto (custo zero, sem biblioteca nova, só dados fictícios no repositório, privacidade e acesso decididos no banco).
- **Fora da autorização** (a constituição exige decisão própria): publicação em produção e merge em `main`, envio de dados a terceiros e alteração do orçamento. Qualquer mudança material de escopo, permissões, tratamento de dados, custos ou efeitos irreversíveis volta ao mantenedor antes de implementar a parte afetada.

**Entrada**: Descrição do usuário: "Folha do culto: uma página por culto que reúne, num só lugar, o horário, as escalas de todos os ministérios e a ordem do culto. Quem serve sabe o que acontece antes e depois da sua parte, e quem coordena confere o culto inteiro de relance."

## Objetivo

Hoje, para saber como será um culto, é preciso juntar informações espalhadas. As escalas de cada ministério ficam separadas, a ordem do culto vive fora do app e a pessoa escalada vê só a escala do próprio ministério. Esta funcionalidade cria a **folha do culto**: uma página por culto que reúne o horário, as escalas de todos os ministérios e a ordem do culto. Quem serve sabe o que acontece antes e depois da sua parte, e quem coordena confere o culto inteiro de relance.

## Esclarecimentos

### Sessão 2026-12-20

- Pergunta: O que acontece com a escala ligada quando o culto muda de data ou horário na Agenda? → Resposta: A escala mantém sua data, seu horário e as respostas de confirmação. O líder vê um aviso de divergência para ajustar a escala.
- Pergunta: Quem recusou a escala continua acessando a folha? → Resposta: Sim, enquanto a pessoa ainda tiver vaga na escala publicada e ligada ao culto.
- Pergunta: Quando uma edição da ordem já publicada fica visível? → Resposta: Ao salvar, sem republicar.
- Pergunta: Quem mantém acesso à folha de um culto passado? → Resposta: Além do administrador, apenas quem ainda ocupa uma vaga em escala publicada ligada ao culto.
- Pergunta: Culto que a Agenda mostra só à liderança: a pessoa escalada nele abre a folha? → Resposta: Sim. A folha tem regra própria de acesso. A pessoa escalada vê a folha, mas continua sem ver o evento restrito na Agenda; entra pela própria escala ou por "Minhas escalas".

## Definições

- **Folha do culto**: a página de uma ocorrência de culto da Agenda. Mostra data e horário, as escalas de todos os ministérios daquele culto e a ordem do culto.
- **Culto**: ocorrência de um evento do tipo "culto" na Agenda (024).
- **Ordem do culto**: lista de momentos em sequência (por exemplo: abertura, louvor, oração, leitura, mensagem, ofertas, bênção).
- **Momento**: item da ordem do culto, com título, duração opcional, responsável opcional (pessoa escalada ou nome digitado) e observação em texto livre.
- **Referência bíblica no momento**: uma leitura pode ser citada por referência (por exemplo, "João 3:16"); a referência abre o texto na Bíblia do app (030). Músicas e textos de liturgia entram como texto livre, até existir um montador próprio (funcionalidade futura).
- **Ordem publicada / em edição**: a ordem publicada é a versão que as pessoas escaladas veem; a ordem em edição é o trabalho do administrador, ainda invisível a elas.
- **Pessoa escalada**: quem ocupa ao menos uma vaga em escala publicada, de qualquer ministério, ligada ao culto.
- **Escala ligada ao culto**: escala (003) em que quem a criou escolheu o culto da Agenda a que ela pertence.
- **Modo de apresentação**: exibição em tela limpa, com texto grande, para telão ou televisão, que avança momento a momento.

## Quem usa

- **Administrador**: cria e edita a ordem do culto e vê qualquer folha.
- **Pessoa escalada**: consulta a folha do culto em que está escalada, em qualquer ministério.
- **Líder de ministério e membro sem escala no culto**: por ora não veem a folha. Um líder que também esteja escalado naquele culto é pessoa escalada e a vê como tal.

## Cenários de Usuário e Testes *(obrigatório)*

### História 1 - Consultar a folha do culto

Quem está escalado em um culto abre a folha a partir da própria escala, de "Minhas escalas" ou, quando vê o evento na Agenda, da Agenda, e vê, num só lugar, o horário, a ordem do culto e as escalas de todos os ministérios.

**Por que esta história**: é o valor central: saber o que acontece antes e depois da própria parte, sem juntar informações de vários lugares.

**Teste Independente**: Com um culto que tenha escalas publicadas de dois ministérios e ordem publicada, entrar como pessoa escalada num deles e abrir a folha pelos três caminhos. Repetir com um culto que a Agenda mostra só à liderança: a pessoa escalada nele abre a folha pela escala e por "Minhas escalas".

**Cenários de Aceitação**:

1. **Dado** uma pessoa escalada num culto, **Quando** abre a própria escala, "Minhas escalas" ou o evento na Agenda (se ela o vê), **Então** encontra um caminho para a folha daquele culto.
2. **Dado** a folha aberta, **Quando** ela é exibida, **Então** mostra data, horário e nome do culto, a ordem do culto e as escalas dos ministérios, cada uma com as funções e as pessoas.
3. **Dado** escalas ligadas ao culto em rascunho ou canceladas, **Quando** a folha é exibida, **Então** elas não aparecem; só as publicadas.
4. **Dado** as escalas na folha, **Quando** são exibidas, **Então** não mostram respostas de confirmação nem motivos de recusa de outras pessoas, como já é nas escalas.
5. **Dado** uma pessoa que não está escalada naquele culto (inclusive líder ou membro de ministério com escala nele), **Quando** tenta abrir a folha, pelo caminho normal ou digitando o endereço, **Então** não acessa e recebe uma mensagem clara.
6. **Dado** o celular, **Quando** a folha abre, **Então** é uma coluna única e rolável; no computador, a ordem do culto e as escalas ficam lado a lado.
7. **Dado** um culto sem ordem publicada, **Quando** a pessoa escalada abre a folha, **Então** vê as escalas e um aviso de que a ordem ainda não foi publicada.
8. **Dado** uma escala publicada ou a ordem publicada alterada, **Quando** a pessoa reabre ou atualiza a folha, **Então** vê a versão nova, sem ação extra de ninguém.
9. **Dado** que uma pessoa recusou a escala, **Quando** abre a folha enquanto ainda tem vaga nessa escala publicada e ligada ao culto, **Então** continua com acesso.
10. **Dado** um culto que a Agenda mostra só à liderança, **Quando** a pessoa escalada nele abre a própria escala ou "Minhas escalas", **Então** encontra o caminho para a folha, mesmo sem ver o evento na Agenda; a visibilidade do evento na Agenda não muda.

---

### História 2 - Montar e publicar a ordem do culto (administrador)

O administrador abre a folha de qualquer culto da Agenda, monta a ordem (adiciona, edita, remove e reordena momentos), pode partir da ordem de um culto anterior e escolhe quando publicar.

**Por que esta história**: sem a ordem, a folha é só um agrupamento de escalas; é a ordem que responde "o que acontece antes e depois".

**Teste Independente**: Como administrador, abrir um culto novo, copiar a ordem de um culto anterior, editar dois momentos, publicar e conferir como pessoa escalada.

**Cenários de Aceitação**:

1. **Dado** o administrador, **Quando** abre a folha de qualquer culto da Agenda, escalado ou não, **Então** vê a folha completa e os controles de edição da ordem.
2. **Dado** a ordem em edição, **Quando** o administrador adiciona, edita, remove e reordena momentos, **Então** a ordem reflete essas mudanças e cada momento guarda título, duração opcional, responsável opcional e observação.
3. **Dado** um momento de leitura, **Quando** o administrador cita uma referência bíblica (por exemplo, "João 3:16"), **Então** a referência aparece como link que abre o texto na Bíblia do app.
4. **Dado** um momento com responsável, **Quando** o administrador o escolhe, **Então** pode indicar uma pessoa escalada naquele culto ou digitar um nome.
5. **Dado** um culto novo, **Quando** o administrador escolhe copiar a ordem de um culto anterior, **Então** os momentos da outra ordem são trazidos como ponto de partida e podem ser editados, sem alterar a ordem do culto de origem.
6. **Dado** a ordem em edição, **Quando** o administrador não a publicou, **Então** as pessoas escaladas veem as escalas, mas não a ordem em edição.
7. **Dado** a ordem em edição, **Quando** o administrador publica, **Então** as pessoas escaladas passam a ver a ordem.
8. **Dado** uma ordem publicada, **Quando** o administrador a despublica, **Então** as pessoas escaladas deixam de vê-la e o administrador pode corrigi-la e publicar de novo.
9. **Dado** uma ordem publicada, **Quando** o administrador salva uma edição, **Então** as pessoas escaladas veem a versão nova ao abrir ou atualizar a folha, sem nova publicação.

---

### História 3 - Ligar as escalas ao culto

Ao criar ou editar uma escala, a pessoa escolhe o culto da Agenda a que ela pertence. É assim que a escala aparece na folha daquele culto.

**Por que esta história**: sem a ligação não há como saber a quais cultos pertencem as escalas.

**Teste Independente**: Criar uma escala escolhendo um culto, publicá-la e ver que ela aparece na folha; editar uma escala antiga e ligá-la.

**Cenários de Aceitação**:

1. **Dado** o formulário de criação ou de edição de escala, **Quando** a pessoa o preenche, **Então** pode escolher o culto da Agenda a que a escala pertence.
2. **Dado** uma escala publicada ligada a um culto, **Quando** a folha daquele culto é exibida, **Então** a escala aparece nela.
3. **Dado** uma escala existente sem culto escolhido, **Quando** o app é usado, **Então** ela continua funcionando como hoje e não aparece em nenhuma folha até ser ligada.
4. **Dado** um culto cancelado na Agenda, **Quando** a folha e as escalas ligadas a ele são exibidas, **Então** mostram essa situação de forma visível.
5. **Dado** uma escala ligada cuja data ou horário é diferente da data ou do horário atuais do culto na Agenda (por exemplo, porque o culto foi remarcado, ou porque a escala foi ligada a um culto de outra data), **Quando** a folha e as escalas ligadas a ele são exibidas, **Então** mostram essa divergência de forma visível. A escala mantém a data, o horário e as respostas de confirmação, e o líder vê um aviso de divergência para ajustar a escala. Se a data e o horário voltarem a coincidir, o aviso some.

---

### História 4 - Imprimir, salvar em PDF e projetar

Qualquer pessoa que acesse uma folha pode imprimi-la ou salvá-la em PDF, e abrir o modo de apresentação para mostrar o culto num telão ou televisão.

**Por que esta história**: quem serve ou coordena muitas vezes precisa da folha no papel ou na tela grande da igreja.

**Teste Independente**: Abrir a folha de um culto típico, imprimir (ou salvar em PDF) e conferir uma página A4; abrir o modo de apresentação e avançar por todos os momentos.

**Cenários de Aceitação**:

1. **Dado** uma folha acessível, **Quando** a pessoa escolhe imprimir ou salvar em PDF, **Então** o papel (ou o PDF) usa um layout próprio, com uma página por culto sempre que couber.
2. **Dado** a versão impressa ou em PDF, **Quando** é comparada com a tela, **Então** mostra as mesmas informações.
3. **Dado** a folha, **Quando** a pessoa abre o modo de apresentação, **Então** vê tela limpa, com texto grande e legível de longe.
4. **Dado** o modo de apresentação, **Quando** a pessoa avança (e volta), **Então** passa de momento em momento, na ordem do culto.
5. **Dado** uma pessoa sem acesso à folha, **Quando** tenta imprimir, baixar o PDF ou abrir o modo de apresentação, **Então** é impedida como na própria folha.

---

### Casos de Borda

- Culto sem nenhuma escala publicada ligada: a folha mostra um aviso claro no lugar das escalas.
- Culto sem ordem (nunca criada) ou com ordem em edição: o administrador vê o estado de edição; a pessoa escalada vê o aviso de "ordem ainda não publicada".
- Pessoa escalada que é removida da escala, ou escala que é cancelada, depois de ter aberto a folha: ao reabrir, perde o acesso se não estiver mais escalada em escala publicada daquele culto.
- Culto repetido toda semana: a folha e a ligação valem para **uma ocorrência**; a ordem e as escalas de uma semana não aparecem na seguinte.
- Evento que deixa de ser do tipo "culto" (por exemplo, vira reunião): a folha deixa de existir enquanto o tipo for outro. A ordem e a ligação ficam guardadas, e voltam se o evento voltar a ser culto. Nesse período as escalas ligadas funcionam como escalas sem culto, sem perder dados.
- Culto excluído, ou data retirada ao encurtar a repetição do culto: a ordem daquela data é apagada junto, e as escalas ligadas ficam sem culto, sem perder os dados da escala. O histórico registra a exclusão ou a edição do evento, e a ordem apagada junto não tem registro próprio. As telas de excluir o evento e de editar a repetição avisam isso antes.
- Dois cultos no mesmo dia: cada um tem a própria folha, e uma escala se liga a um único culto.
- Responsável digitado com o mesmo nome de uma pessoa do app: é só texto; não cria vínculo com a pessoa.
- Responsável escolhido que perde a vaga depois: o momento continua mostrando o nome dela, o editor avisa que ela não está mais escalada, e salvar a ordem de novo (por exemplo, ao editar outro momento) conserva o vínculo. Só o administrador o troca ou remove.
- Momento de leitura com referência inexistente (ex.: "João 99:1"): o texto fica como texto comum, sem erro.
- Ordem muito longa: a folha impressa continua legível, passando para a segunda página só quando não couber.
- Modo de apresentação com um momento de texto muito longo: o texto continua legível e rolável sem sair da tela.
- Culto já passado: vale a mesma regra de acesso, pelas vagas atuais. Se a pessoa for removida e ficar sem vaga em escala publicada ligada ao culto, perde o acesso ao reabrir a folha; se ainda tiver outra vaga publicada ligada ao culto, mantém. O administrador pode corrigir a ordem de um culto já passado.
- Culto que a Agenda mostra só à liderança: a pessoa escalada nele abre a folha, mas não vê o evento na Agenda; o caminho é a própria escala ou "Minhas escalas".
- Tema escuro: a folha na tela fica legível; a impressão usa sempre o layout claro próprio para papel.

## Requisitos *(obrigatório)*

### Requisitos Funcionais

**Consulta**

- **FR-001**: Cada culto da Agenda MUST ter uma folha própria, que reúne data, horário e nome do culto, a ordem do culto e as escalas dos ministérios ligadas a ele.
- **FR-002**: A pessoa escalada MUST encontrar o caminho para a folha a partir da própria escala e de "Minhas escalas" e, quando vê o evento na Agenda, também a partir da Agenda. Num culto que a Agenda mostra só à liderança, a pessoa escalada entra pela escala ou por "Minhas escalas"; a visibilidade do evento na Agenda não muda.
- **FR-003**: A folha MUST mostrar apenas escalas publicadas; rascunhos e canceladas MUST NOT aparecer.
- **FR-004**: Cada escala na folha MUST mostrar as funções e as pessoas, e MUST NOT mostrar respostas de confirmação nem motivos de recusa de outras pessoas.
- **FR-005**: A folha MUST mostrar só o nome das pessoas escaladas, sem telefone, sexo ou outros dados de contato ou perfil.
- **FR-006**: A pessoa escalada num culto (em escala publicada, de qualquer ministério) e o administrador MUST poder acessar a folha; qualquer outra pessoa MUST NOT, nem digitando o endereço, e MUST receber uma mensagem clara. A regra MUST ser aplicada no servidor e no banco, não só na interface.
- **FR-025**: A pessoa que recusou a escala MUST continuar acessando a folha enquanto ainda tiver vaga nessa escala publicada e ligada ao culto.
- **FR-007**: A pessoa escalada MUST ver apenas a ordem publicada; a ordem em edição MUST NOT ser visível a ela.
- **FR-008**: Mudanças numa escala publicada ou na ordem publicada MUST aparecer na folha sem ação extra de quem a consulta.
- **FR-009**: No celular, a folha MUST ser uma coluna única e rolável; no computador, a ordem do culto e as escalas MUST ficar lado a lado.

**Ordem do culto**

- **FR-010**: O administrador MUST poder abrir a folha de qualquer culto da Agenda e montar a ordem: adicionar, editar, remover e reordenar momentos.
- **FR-011**: Cada momento MUST ter título; MUST aceitar duração opcional, responsável opcional (pessoa escalada naquele culto ou nome digitado) e observação em texto livre.
- **FR-012**: Um momento MUST poder citar referências bíblicas, que abrem o texto na Bíblia do app. Músicas e textos de liturgia MUST ser texto livre.
- **FR-013**: O administrador MUST poder copiar a ordem de um culto anterior como ponto de partida editável, sem alterar a ordem do culto de origem.
- **FR-014**: O administrador MUST poder publicar a ordem, despublicá-la e corrigi-la. Ao salvar uma edição de uma ordem já publicada, a versão nova MUST ficar disponível imediatamente para as pessoas escaladas, sem nova publicação.

**Ligação entre escala e culto**

- **FR-015**: Ao criar ou editar uma escala, a pessoa MUST poder escolher o culto da Agenda a que ela pertence; uma escala se liga a no máximo um culto.
- **FR-016**: Escalas existentes sem culto MUST continuar funcionando como hoje e MUST NOT aparecer em nenhuma folha até serem ligadas.
- **FR-017**: A folha e as escalas ligadas MUST mostrar de forma visível quando o culto da Agenda está cancelado e quando a data ou o horário da escala é diferente da data ou do horário atuais do culto. O aviso descreve a situação de agora (escala e culto em datas ou horários diferentes), seja por remarcação do culto, seja por ligação a um culto de outra data, e some quando os dois voltam a coincidir.
- **FR-024**: Quando o culto da Agenda muda de data ou de horário, a escala ligada MUST preservar sua data, seu horário e as respostas de confirmação. Enquanto a data ou o horário da escala for diferente dos do culto, a escala MUST exibir um aviso de divergência visível para o líder do ministério ajustar a escala.

**Impressão e apresentação**

- **FR-018**: Qualquer pessoa que acesse uma folha MUST poder imprimi-la ou salvá-la em PDF, com layout próprio para papel (uma página por culto sempre que couber) e as mesmas informações da tela.
- **FR-019**: A folha MUST ter modo de apresentação, com tela limpa e texto grande e legível de longe, que avança momento a momento.
- **FR-020**: Impressão, PDF e modo de apresentação MUST seguir a mesma regra de acesso da folha.

**Dados e histórico**

- **FR-021**: Toda criação, edição, remoção, cópia, publicação e despublicação de ordem, e a ligação de uma escala a um culto, MUST constar no histórico de atividades (029).
- **FR-022**: A funcionalidade MUST NOT guardar novos dados pessoais além do que a seção "Dados pessoais e privacidade" descreve: os nomes já existentes nas escalas, os nomes que o administrador digita como responsáveis (texto livre) e a escolha de uma pessoa escalada como responsável de um momento. Cada um MUST ter finalidade, quem vê e tratamento declarados ali; o editor MUST dizer para que serve o responsável e o que não digitar; qualquer mudança nisso MUST atualizar a página de privacidade e o registro de dados pessoais no mesmo PR.
- **FR-023**: Quando a pessoa escalada é a responsável de um momento, o app MUST mostrar o nome dela. Se ela deixar de estar escalada, o momento MUST continuar exibindo o nome dela, sem quebrar a folha, e o vínculo MUST ser conservado ao salvar a ordem de novo, por exemplo ao editar outro momento; nada converte o vínculo em texto automaticamente. Só o administrador pode trocá-lo ou removê-lo, e só pode escolher como responsável novo quem está escalado naquele culto.

### Entidades-Chave *(inclua se a funcionalidade envolver dados)*

- **Folha do culto**: a visão de um culto da Agenda; reúne dados que já existem (culto, escalas) e a ordem do culto.
- **Ordem do culto**: pertence a um único culto; tem situação (em edição ou publicada) e uma lista ordenada de momentos.
- **Momento**: item da ordem; título, duração opcional, responsável opcional (pessoa escalada ou nome digitado), observação e posição na sequência.
- **Ligação escala-culto**: relação opcional entre uma escala e o culto da Agenda a que ela pertence; no máximo um culto por escala.

## Dados pessoais e privacidade

A funcionalidade toca dados de pessoas em quatro pontos. Finalidade, quem vê e tratamento ficam registrados aqui, antes de qualquer coleta (constituição, princípio V). Finalidade comum: saber quem serve antes e depois da própria parte.

| Dado | Quem vê | Tratamento |
|---|---|---|
| Nome e função de quem está escalado, inclusive de outros ministérios do mesmo culto | O administrador e as pessoas escaladas naquele culto (folha, papel, PDF e telão). Nunca telefone, sexo ou outro contato | Só enquanto a pessoa tiver vaga em escala publicada daquele culto. É uma **ampliação** do que a escala já mostrava, que era só o próprio ministério |
| Nome digitado pelo administrador como responsável de um momento | Os mesmos | Texto livre, sem vínculo com conta nenhuma. Não entra em "Meus dados". Permanece quando uma conta é excluída, porque não é ligado a conta |
| Escolha de uma pessoa escalada como responsável de um momento (vínculo entre pessoa e momento) | Os mesmos (aparece o nome atual da conta) | Atribuição operacional do administrador, como as aptidões: não é informada nem usada pela pessoa, e por isso não entra em "Meus dados". O vínculo é **conservado** se a pessoa perder a vaga: nada o converte em texto automaticamente, e salvar a ordem de novo não o desfaz; só o administrador o troca ou remove. Ao copiar a ordem para outro culto, vira nome em texto. Se a conta for excluída, o momento fica sem responsável |
| Título e observação de cada momento (texto livre do administrador) | Os mesmos | Conteúdo do culto, não dado de cadastro. O editor orienta a não digitar telefone, e-mail nem dado sensível. O histórico nunca guarda esse conteúdo |

- **Aviso na tela**: o editor diz que o responsável aparece para as pessoas escaladas naquele culto e pede que se escreva só o nome, sem telefone, e-mail nem dado sensível. A página de privacidade descreve os quatro itens, no mesmo PR.
- **Base legal**: execução da finalidade declarada (composição e organização do culto: saber quem serve antes e depois), com a explicação mostrada no ponto de coleta (o editor) e na página de privacidade, como a especificação 013 fez para sexo e telefone. Decidido pelo mantenedor (Q10). A revisão jurídica do detalhe fica como pendência registrada, como na 013.
- **Correção e retirada**: o administrador corrige ou apaga o nome ou o texto, a pedido da pessoa. O texto livre não é localizável por pessoa, então o pedido indica o culto e o momento; o histórico nunca guarda esse conteúdo, e por isso nada mais precisa ser limpo.

## Critérios de Sucesso *(obrigatório)*

### Resultados Mensuráveis

- **SC-001**: Uma pessoa escalada encontra a folha do próximo culto em até 3 toques a partir do Início, por "Minhas escalas" ou, quando vê o evento, pela Agenda.
- **SC-002**: Uma conta que não é de administrador e não tem vaga em escala publicada naquele culto não consegue abrir a folha, nem acertando o endereço (em testes, nenhuma conta nessa situação a acessa). O administrador a abre com ou sem vaga.
- **SC-003**: O administrador monta a ordem de um culto novo, copiando a do anterior, em até 5 minutos para uma ordem típica de 8 a 10 momentos. O tempo conta desde abrir a folha do culto novo, ainda sem ordem, até a ordem copiada, com dois momentos editados e publicada; é medido por cronometragem manual, registrada no PR.
- **SC-004**: A folha impressa e a versão em PDF mostram as mesmas informações da tela e cabem numa folha A4 num culto típico (até 10 momentos e 4 escalas, com títulos de até 40 caracteres e observações de até 120).
- **SC-005**: O modo de apresentação é legível a alguns metros de distância, numa televisão comum.
- **SC-006**: Uma mudança em escala publicada ou uma edição salva na ordem publicada aparece na próxima abertura ou atualização da folha. A edição salva dispensa nova publicação.

## Premissas

- A folha reúne dados que já existem na Agenda (024) e nas escalas (003); a única informação nova é a ordem do culto e a ligação entre escala e culto.
- "Pessoa escalada" vale para escala publicada ligada ao culto, e o acesso dura enquanto a pessoa tiver vaga nessa escala. A escala cancelada ou em rascunho não dá acesso.
- O administrador é o único que monta e publica a ordem. Não há aviso automático às pessoas escaladas ao publicar ou alterar a ordem (fora do escopo, podendo ser avaliado depois junto ao 026).
- Ao copiar a ordem de um culto anterior, os momentos e suas observações são trazidos; responsáveis escolhidos entre pessoas escaladas viram nome em texto, já que as escalas do outro culto são outras.
- A consulta a cultos passados segue as vagas atuais nas escalas publicadas e ligadas ao culto.
- O culto cancelado mantém a folha e as escalas, com a marca de cancelado, como a Agenda já faz com eventos cancelados.
- Identidade visual, tema escuro e acessibilidade seguem a constituição e o guia visual; a impressão usa sempre o layout claro.
- A Bíblia do app (030) é a base dos links de referência; sem o texto publicado (gate de licença da 030), a referência continua como texto comum nos momentos.
- Músicas e liturgia em texto livre são solução provisória até existir um montador próprio (funcionalidade futura, fora desta).
