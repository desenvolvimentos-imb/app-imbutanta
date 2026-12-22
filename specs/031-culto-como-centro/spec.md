# Especificação da Funcionalidade: O culto como centro

**Branch da Funcionalidade**: `031-culto-como-centro`

**Criada em**: 2026-12-22

**Status**: Rascunho

**Entrada**: texto do specify em [docs/folha-de-culto.md](../../docs/folha-de-culto.md), enviado pelo mantenedor.

## Objetivo

Fazer de cada culto um lugar único no app, onde quem serve nele vê quando e onde acontece e quem está em cada equipe, e
onde a liderança percebe o que ainda falta. É a base da futura folha de culto.

## Definições

- **Culto**: cada ocorrência da agenda do tipo "culto". É identificado por si mesmo, nunca apenas pela data.
- **Equipe**: um ministério que serve nos cultos.
- **Ministério responsável pelo culto**: o ministério que, junto com os administradores, organiza os cultos.
- **Organizador**: administrador ou pessoa que lidera o ministério responsável ou participa dele.
- **Escalado no culto**: pessoa que está em uma escala publicada daquele culto e não recusou.
- **Página do culto**: a tela com as equipes e as observações de um culto.
- **Observações para a equipe**: anotações internas de um culto.

## Cenários de Usuário e Testes *(obrigatório)*

### História 1 - Ligar as escalas ao culto

Ao criar uma escala, o líder escolhe o culto em vez de digitar data e horário. As escalas que já existiam são ligadas
sozinhas quando não há dúvida.

**Teste Independente**: criar uma escala escolhendo um culto e conferir data, horário e a ligação.

**Cenários de Aceitação**:

1. **Dado** um culto futuro, **Quando** o líder cria uma escala e o escolhe, **Então** a escala nasce com a data e o horário do culto.
2. **Dado** um ensaio, **Quando** o líder cria a escala sem culto, **Então** informa nome, data e horário como hoje.
3. **Dado** um ministério que já tem escala no culto, **Quando** tenta criar ou ligar outra ao mesmo culto, **Então** o app recusa com mensagem clara.
4. **Dado** uma escala ligada, **Quando** a data ou o horário do culto mudam, **Então** a escala acompanha e as pessoas escaladas (se publicada) são notificadas.
5. **Dado** uma escala ligada, **Quando** o culto é cancelado, **Então** ela mostra "Culto cancelado", as pessoas escaladas são notificadas e nada é apagado.
6. **Dado** um culto com escalas, **Quando** alguém vai excluí-lo, **Então** o app avisa antes de confirmar e, confirmado, as escalas ficam sem culto.
7. **Dado** uma escala antiga com exatamente um culto na mesma data e horário, **Quando** a funcionalidade é instalada, **Então** ela aparece ligada a esse culto.
8. **Dado** uma escala antiga sem correspondência única, **Quando** o líder quiser, **Então** escolhe o culto na própria escala.
9. **Dado** a geração do Louvor, **Quando** há um só culto na data, **Então** a escala gerada já nasce ligada; com mais de um, não liga e pede que o líder escolha.

---

### História 2 - Ver a página do culto

Quem serve no culto abre a página dele e vê quando, onde e quem está em cada equipe.

**Teste Independente**: com duas equipes com escala publicada e uma sem, abrir a página como escalado e como membro comum.

**Cenários de Aceitação**:

1. **Dado** uma pessoa escalada, **Quando** toca no culto na agenda, **Então** vê título, data, horário, local, descrição e as equipes com pessoas e funções.
2. **Dado** uma equipe sem escala publicada, **Então** ela aparece como "Ainda não definida".
3. **Dado** um membro aprovado que não serve no culto, **Quando** abre o endereço da página, **Então** recebe a mesma resposta de uma tela que não existe, e na agenda continua vendo título, data, horário, local e descrição.
4. **Dado** um visitante ou conta pendente, **Então** não vê nada.
5. **Dado** uma pessoa que recusou, foi retirada ou passou a vaga numa troca, **Então** deixa de ver; quem assumiu passa a ver.
6. **Dado** rascunhos, respostas, motivos de recusa e pedidos de troca, **Então** a página não os mostra.
7. **Dado** uma pessoa escalada no próximo culto, **Quando** abre a tela inicial, **Então** vê o cartão "Você serve no próximo culto" com a função, e ele leva à página.
8. **Dado** a página aberta, **Então** dá para ir ao culto anterior e ao próximo entre os que a pessoa pode ver.

---

### História 3 - Organizar o culto

Administradores configuram quais ministérios servem e quem organiza; o organizador marca equipes que não servem, escreve
observações e acompanha o que falta.

**Teste Independente**: configurar equipes e responsável, escrever observações e conferir as pendências de um culto.

**Cenários de Aceitação**:

1. **Dado** um app recém-atualizado, **Então** nenhum ministério vem marcado como equipe e não há ministério responsável.
2. **Dado** sem ministério responsável, **Então** só administradores organizam.
3. **Dado** um organizador, **Quando** marca que uma equipe não serve naquele culto, **Então** ela deixa de contar como pendência e aparece como não servindo; e pode desfazer.
4. **Dado** um organizador, **Quando** escreve observações para a equipe, **Então** quem vê a página as lê, e a tela avisa para não registrar dados sensíveis, principalmente de crianças.
5. **Dado** os próximos cultos, **Então** o organizador vê, por culto, quais equipes estão sem escala, com vagas vazias ou com respostas pendentes.
6. **Dado** um organizador que não lidera uma equipe, **Então** não ganha acesso às escalas dela além do que a página mostra, e não a altera.

---

### História 4 - Consultar disponibilidade por culto

O líder escolhe os cultos de um período em vez de digitar datas, e usa as respostas ao montar a escala daquele culto.

**Teste Independente**: criar consulta com cultos, responder e montar a escala de um deles.

**Cenários de Aceitação**:

1. **Dado** uma consulta nova, **Quando** o líder escolhe um período, **Então** vê os cultos dele e marca quais entram; datas avulsas continuam possíveis.
2. **Dado** quem responde, **Então** vê cada culto com data e horário.
3. **Dado** dois cultos no mesmo dia, **Então** cada um tem sua própria resposta.
4. **Dado** a escala de um culto, **Quando** o líder escala pessoas, **Então** vê as respostas dadas para aquele culto.

---

### História 5 - Saber de conflitos

O líder é avisado quando a pessoa já serve em outra equipe no mesmo culto ou em outro culto no mesmo dia.

**Teste Independente**: escalar a mesma pessoa em duas equipes do mesmo culto.

**Cenários de Aceitação**:

1. **Dado** uma pessoa numa escala publicada de outra equipe no mesmo culto, **Quando** o líder a escala, **Então** é avisado e pode prosseguir.
2. **Dado** que ela recusou a outra, **Então** não há aviso.
3. **Dado** que ela serve em outro culto no mesmo dia, **Então** o líder é apenas informado.

### Casos de borda

- Culto de uma série que se repete: mudar ou excluir "esta", "esta e as próximas" ou "todas" MUST manter a ligação das ocorrências que continuam existindo.
- Evento que deixa de ser do tipo "culto": as escalas ficam sem culto, com o mesmo aviso da exclusão.
- Ministério desmarcado como equipe: some das equipes sem escala publicada; escalas existentes continuam.
- Ministério que não é equipe mas liga uma escala a um culto: aparece na página desse culto quando publicada.
- Escala ligada tem data e horário travados (vêm do culto); para mudá-los, desliga-se a escala ou muda-se o culto.
- Culto cancelado e depois reativado: as escalas deixam de mostrar "Culto cancelado".
- Culto passado: a página continua disponível a quem podia vê-la; mudanças em culto passado não geram notificação.
- Ministério arquivado: não aparece como equipe.
- Culto de dia inteiro (sem horário): tem página, mas não pode ser escolhido numa escala.
- Mudança de data ou horário de culto em escala publicada: as respostas voltam a "pendente" e os pedidos de troca perdem efeito, como na edição manual.
- Mudança de data de um culto presente numa consulta: as respostas daquele culto são descartadas (eram sobre outro dia).

## Requisitos *(obrigatório)*

### Requisitos Funcionais

**Configuração**

- **FR-001**: Administradores MUST poder marcar quais ministérios servem nos cultos; nenhum vem marcado.
- **FR-002**: Administradores MUST poder escolher ou retirar o ministério responsável pelo culto; sem ele, só administradores organizam.

**Acesso**

- **FR-003**: A página do culto MUST ser visível apenas a: escalados naquele culto, líderes das equipes, organizadores e administradores, todos com conta aprovada.
- **FR-004**: Para os demais, o endereço da página MUST responder como uma tela inexistente, e a agenda MUST continuar mostrando o culto sem equipes, nomes ou observações.
- **FR-005**: Quem vê a página MUST ver nomes e funções das escalas publicadas de todas as equipes, e MUST NOT ver por ela rascunhos, respostas, motivos de recusa nem pedidos de troca.
- **FR-006**: O acesso MUST acompanhar a escala no mesmo instante (recusa, retirada, troca, publicação, entrada).
- **FR-007**: Organizar o culto MUST NOT dar acesso de leitura ou escrita às escalas de outros ministérios além do que a página e as pendências mostram.

**Página do culto**

- **FR-008**: A página MUST ser aberta pelo culto na agenda (para quem pode) e pelo cartão da tela inicial.
- **FR-009**: A página MUST mostrar título, data, horário, local, descrição, situação (cancelado) e as equipes com pessoas e funções; equipe sem escala publicada aparece como "Ainda não definida".
- **FR-010**: Organizadores MUST poder marcar e desmarcar que uma equipe não serve naquele culto, desde que ela não tenha escala publicada nele.
- **FR-011**: Organizadores MUST poder escrever e apagar as observações para a equipe; a tela MUST avisar para não registrar dados sensíveis.
- **FR-012**: A tela inicial MUST mostrar "Você serve no próximo culto", com a função, somente a quem está escalado em um culto futuro não cancelado.
- **FR-013**: A página MUST ter navegação para o culto anterior e o próximo entre os que a pessoa pode ver.

**Escalas**

- **FR-014**: Ao criar ou editar uma escala, o líder MUST poder escolher o culto, de onde vêm data e horário; sem culto, continua informando nome, data e horário.
- **FR-015**: Cada ministério MUST ter no máximo uma escala não cancelada por culto.
- **FR-016**: Mudança de data ou horário do culto MUST ser aplicada às escalas ligadas, com notificação às pessoas escaladas em escalas publicadas.
- **FR-017**: Culto cancelado MUST aparecer nas escalas como "Culto cancelado", com notificação às pessoas escaladas; nada é apagado.
- **FR-018**: Excluir um culto MUST preservar as escalas (ficam sem culto), com aviso antes da confirmação.
- **FR-019**: Escalas existentes MUST ser ligadas automaticamente quando há exatamente um culto na mesma data e horário.
- **FR-020**: A geração automática do Louvor MUST ligar cada escala ao culto da data; havendo mais de um, MUST NOT ligar e MUST pedir a escolha.

**Disponibilidade**

- **FR-021**: Ao criar uma consulta de disponibilidade, o líder MUST poder escolher os cultos de um período sem digitar datas; datas avulsas continuam possíveis.
- **FR-022**: Quem responde MUST ver o culto com data e horário, e dois cultos no mesmo dia MUST ter respostas separadas.
- **FR-023**: Ao montar a escala de um culto, o líder MUST ver as respostas daquele culto.

**Pendências e conflitos**

- **FR-024**: Organizadores MUST ver, nos próximos cultos, quais equipes estão sem escala, com vagas vazias ou com respostas pendentes (contagens e situação, sem revelar quem respondeu o quê nem o conteúdo de rascunhos).
- **FR-025**: Ao escalar pessoa que já está em escala publicada de outra equipe no mesmo culto e não recusou, o líder MUST ser avisado, sem bloqueio.
- **FR-026**: Serviço em outro culto no mesmo dia MUST ser apenas informado ao líder.

**Privacidade**

- **FR-027**: A página de privacidade MUST informar que os nomes das pessoas escaladas são vistos por quem serve no mesmo culto e pelos líderes das equipes.
- **FR-028**: As observações MUST NOT guardar quem as escreveu, e a tela MUST orientar a não registrar dados sensíveis.

### Entidades principais

- **Culto**: ocorrência da agenda do tipo "culto" (data, horário, local, situação).
- **Equipe de culto**: ministério marcado como servindo nos cultos.
- **Configuração do culto**: o ministério responsável.
- **Detalhe do culto**: observações para a equipe e equipes que não servem naquele culto.
- **Escala**: ganha a ligação opcional com um culto.
- **Data de consulta**: ganha a ligação opcional com um culto.

## Critérios de Sucesso *(obrigatório)*

- **SC-001**: Uma pessoa escalada chega à página do próximo culto em 1 toque a partir da tela inicial.
- **SC-002**: 100% das tentativas de acesso por quem não serve no culto (tela ou acesso direto) não revelam equipes, nomes nem observações.
- **SC-003**: Criar uma escala de culto não exige digitar data nem horário.
- **SC-004**: Criar uma consulta para os cultos de um mês não exige digitar nenhuma data.
- **SC-005**: O organizador identifica as equipes pendentes dos próximos cultos em uma única tela.
- **SC-006**: Nenhuma escala é apagada por mudança, cancelamento ou exclusão de culto.

## Premissas

- Organizam o culto todas as pessoas do ministério responsável (líderes e participantes) e os administradores.
- "Próximos cultos" nas pendências são os futuros dos próximos 35 dias, não cancelados.
- Vaga vazia é a função prevista na escala sem pessoa, ou com pessoa que recusou; resposta pendente é pessoa escalada que ainda não respondeu à escala.
- Escalas canceladas não contam como escala do ministério no culto.
- Fora desta funcionalidade: ordem do culto, pregação, músicas, impressão e publicação da folha.
