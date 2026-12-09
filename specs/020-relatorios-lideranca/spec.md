# Especificação da Funcionalidade: Relatórios para a Liderança

**Branch da Funcionalidade**: `020-relatorios-lideranca`

**Criada em**: 2026-12-09

**Status**: Rascunho

**Entrada**: Descrição do usuário: "Relatórios para a liderança: dar a administradores e líderes de ministério uma visão simples e confiável de como o ministério está andando (escalas preenchidas, respostas, trocas, disponibilidade e estudos), para decidir com dados e conversar nas reuniões sem montar planilhas à mão. Os relatórios são números agregados sobre o que já existe no app: não avaliam pessoas, não formam ranking e não guardam nada novo."

## Objetivo

Dar a administradores e líderes de ministério uma visão simples e confiável de como o ministério está andando, para decidir com dados e conversar nas reuniões sem montar planilhas à mão. Os relatórios são números agregados sobre o que já existe no app: não avaliam pessoas, não formam ranking e não guardam nada novo.

## Definições

- **Relatório**: uma tela de números e listas sobre um período, com cartões de resumo no alto e detalhes abaixo.
- **Período**: intervalo de datas do relatório. Opções: "Este mês", "Mês passado", "Últimos 3 meses" e "Personalizado" (no máximo 12 meses).
- **Escopo do relatório**: um ministério (para líderes e administradores) ou "Todos os ministérios" (só administradores).
- **Quem vê**: administradores veem qualquer ministério e a visão geral; líderes veem só os ministérios que lideram; participantes comuns não veem relatórios.
- **Total anônimo**: contagem sem identificar pessoas. Totais de estudos, quizzes e trilhas seguem a regra já existente de só aparecer com cinco ou mais pessoas com acesso.
- **Equilíbrio das escalas**: lista, em ordem alfabética, de quantas vezes cada pessoa do ministério foi escalada no período. É só contagem; não é nota nem classificação.
- **Número com fórmula**: cada número do relatório tem nome claro e, ao lado, o texto que diz como foi calculado.

## Cenários de Usuário e Testes *(obrigatório)*

### História 1 - Líder acompanha as escalas do ministério (Prioridade: P1)

Na área de gestão há a tela "Relatórios". O líder escolhe o ministério e o período e vê quantas escalas foram publicadas, canceladas e estão em rascunho; vagas totais, preenchidas e sem pessoa, com o percentual preenchido; respostas (confirmadas, pendentes, recusadas) em totais e percentuais; pedidos de troca (feitos, resolvidos, em aberto, recusados); e a lista das escalas dos próximos 14 dias que ainda têm vagas sem pessoa ou pendências de resposta, com atalho para cada escala.

**Por que esta prioridade**: é o núcleo do valor: saber, sem planilha, se as escalas estão fechadas e onde agir.

**Teste Independente**: Com dados fictícios de escalas em vários estados, abrir o relatório de um ministério e conferir cada número contra a contagem feita à mão.

**Cenários de Aceitação**:

1. **Dado** um ministério com escalas publicadas, canceladas e em rascunho no período, **Quando** o líder abre o relatório, **Então** vê as três quantidades corretas.
2. **Dado** escalas publicadas com vagas preenchidas e vagas sem pessoa, **Quando** o relatório é aberto, **Então** vê vagas totais, preenchidas, sem pessoa e o percentual "vagas preenchidas ÷ vagas totais das escalas publicadas".
3. **Dado** respostas confirmadas, pendentes e recusadas, **Quando** o relatório é aberto, **Então** vê só totais e percentuais, sem nomes de quem recusou.
4. **Dado** pedidos de troca no período, **Quando** o relatório é aberto, **Então** vê pedidos feitos, resolvidos, em aberto e recusados, como totais.
5. **Dado** escalas nos próximos 14 dias com vagas sem pessoa ou pendências, **Quando** o relatório é aberto, **Então** elas aparecem listadas por data, cada uma com atalho para a escala; escalas sem pendência não aparecem.
6. **Dado** escalas em rascunho ou canceladas, **Quando** os números de vagas e respostas são calculados, **Então** só entram escalas publicadas.

---

### História 2 - Líder confere o equilíbrio das escalas (Prioridade: P1)

No relatório do ministério, uma seção "Equilíbrio das escalas" lista, em ordem alfabética, o nome de cada pessoa do ministério e quantas vezes foi escalada no período, para a liderança conferir se a distribuição está justa.

**Por que esta prioridade**: responde à pergunta mais comum das lideranças ("estou escalando sempre os mesmos?"), mas é a única informação por pessoa e exige o cuidado maior com privacidade.

**Teste Independente**: Com um ministério fictício de pessoas escaladas em quantidades diferentes, conferir a lista, a ordem e a ausência dela nas saídas (planilha, impressão) e para quem não pode vê-la.

**Cenários de Aceitação**:

1. **Dado** o relatório de um ministério, **Quando** o líder abre "Equilíbrio das escalas", **Então** vê nome e quantidade de vezes escalada, em ordem alfabética.
2. **Dado** qualquer pessoa na lista, **Quando** a lista é exibida, **Então** não há ordenação por quantidade, nem recusas, nem faltas por pessoa, nem marca de "mais" ou "menos" disponível.
3. **Dado** o escopo "Todos os ministérios", **Quando** o relatório é aberto, **Então** a lista de equilíbrio não aparece (só existe por ministério).
4. **Dado** a planilha baixada ou a versão para imprimir, **Quando** geradas, **Então** não contêm a lista de equilíbrio nem nomes de pessoas.
5. **Dado** uma pessoa sem escalas no período, **Quando** a lista é exibida, **Então** ela aparece com "0 vezes", sem destaque.

---

### História 3 - Líder acompanha disponibilidade e pessoas (Prioridade: P2)

O relatório mostra as consultas de disponibilidade abertas e encerradas no período, com o percentual de respostas recebido em cada uma; nas abertas, quantas respostas faltam (total), com atalho para a tela de consulta existente. Mostra também participantes ativos, pedidos de entrada pendentes e novas entradas e saídas no período, como totais.

**Por que esta prioridade**: complementa as escalas com a saúde da participação, sem mudar o fluxo existente.

**Teste Independente**: Com consultas abertas e encerradas e movimentação de participantes fictícias, conferir os totais e os atalhos.

**Cenários de Aceitação**:

1. **Dado** consultas de disponibilidade no período, **Quando** o relatório é aberto, **Então** cada consulta aparece como aberta ou encerrada, com o percentual de respostas recebido.
2. **Dado** uma consulta aberta, **Quando** exibida, **Então** mostra quantas respostas faltam (só o total) e o atalho para a tela da consulta, onde a liderança acompanha quem falta.
3. **Dado** o ministério, **Quando** o relatório é aberto, **Então** mostra participantes ativos, pedidos de entrada pendentes e novas entradas e saídas no período, sem nomes.

---

### História 4 - Liderança vê estudos, trilhas e quiz (Prioridade: P2)

O relatório mostra, por estudo e por trilha do escopo, quantas pessoas concluíram e quantas podem lê-los, com a regra de cinco pessoas; e, por quiz, o resumo que o dono do quiz já vê (tentativas e pontuação média), sem identificar quem respondeu.

**Por que esta prioridade**: reúne em um lugar o que a liderança já pode ver em telas separadas, sem abrir exceção de privacidade.

**Teste Independente**: Com estudos, trilhas e quizzes fictícios com menos e com mais de cinco pessoas com acesso, conferir os totais e a mensagem de poucas pessoas.

**Cenários de Aceitação**:

1. **Dado** um estudo ou trilha do escopo com cinco ou mais pessoas com acesso, **Quando** o relatório é aberto, **Então** mostra "N de M concluíram", sem nomes.
2. **Dado** menos de cinco pessoas com acesso, **Quando** exibido, **Então** mostra "poucas pessoas para exibir totais" no lugar dos números.
3. **Dado** um quiz do escopo, **Quando** exibido, **Então** mostra tentativas e pontuação média com a mesma regra de cinco pessoas, sem identificar quem respondeu nem quem tirou qual pontuação.
4. **Dado** estudos e trilhas arquivados ou em rascunho, **Quando** exibidos, **Então** seguem as mesmas regras de totais já existentes (arquivados não entram).

---

### História 5 - Administração tem a visão geral (Prioridade: P2)

Em "Todos os ministérios", o administrador vê uma tabela com um ministério por linha, em ordem alfabética, com vagas preenchidas, respostas pendentes e pedidos de troca em aberto. A pessoa pode ordenar por coluna para ver o que precisa de atenção; a tabela não destaca nenhum ministério como "melhor" ou "pior" e o texto do relatório avisa que os números não comparam o valor dos ministérios.

**Por que esta prioridade**: ajuda a administração a ver onde agir, mas depende dos números por ministério.

**Teste Independente**: Com vários ministérios fictícios, abrir a visão geral, ordenar por coluna e conferir que a ordem inicial é alfabética e que não há destaque nem posição.

**Cenários de Aceitação**:

1. **Dado** o administrador, **Quando** escolhe "Todos os ministérios", **Então** vê uma linha por ministério, em ordem alfabética, com os três números principais.
2. **Dado** a tabela, **Quando** a pessoa ordena por uma coluna, **Então** a ordem muda por escolha dela, sem marcar ninguém como melhor ou pior, e voltar à ordem alfabética é possível.
3. **Dado** a visão geral, **Quando** aberta, **Então** o aviso "os números não comparam o valor dos ministérios" está visível.
4. **Dado** ministérios desativados, **Quando** a visão geral é montada, **Então** não aparecem.

---

### História 6 - Escolher, lembrar, baixar e imprimir (Prioridade: P1)

A pessoa escolhe escopo e período; os números mudam sem recarregar a página inteira; o app lembra a última escolha no aparelho. "Baixar planilha" gera um CSV só com os números agregados da tela; "Imprimir / salvar em PDF" abre uma versão limpa para reuniões; nenhum dos dois contém nomes de pessoas nem a lista de equilíbrio.

**Por que esta prioridade**: sem escolher período e levar os números para a reunião, o relatório não substitui a planilha manual.

**Teste Independente**: Trocar escopo e período, recarregar e conferir a escolha lembrada; baixar o CSV e imprimir e conferir que os números batem com a tela e que não há nomes.

**Cenários de Aceitação**:

1. **Dado** a tela, **Quando** a pessoa muda escopo ou período, **Então** os números atualizam sem recarregar a página inteira.
2. **Dado** "Personalizado", **Quando** a pessoa escolhe mais de 12 meses ou datas invertidas, **Então** é recusado com mensagem que diz o limite.
3. **Dado** uma escolha anterior no mesmo aparelho, **Quando** a tela é aberta, **Então** escopo e período voltam como estavam, desde que ainda sejam permitidos; caso contrário, volta ao padrão.
4. **Dado** "Baixar planilha", **Quando** acionado, **Então** gera um CSV com os números agregados da tela, sem lista de equilíbrio e sem nomes.
5. **Dado** "Imprimir / salvar em PDF", **Quando** acionado, **Então** abre uma versão limpa, sem menus e sem nomes.
6. **Dado** consulta lenta ou com falha, **Quando** ocorre, **Então** o app mostra mensagem clara, mantém o que já estava na tela e permite tentar de novo.
7. **Dado** período ou escopo sem dados, **Quando** exibido, **Então** mostra "nada neste período" em vez de zeros enganosos; escopo sem escalas explica isso.
8. **Dado** duas pessoas com permissão para o mesmo escopo e período, **Quando** abrem o relatório, **Então** veem os mesmos números.

---

### História 7 - Quem vê o quê e privacidade (Prioridade: P1)

Participantes comuns não veem relatórios; líderes veem só os ministérios que lideram; administradores veem tudo. A regra vale na tela e no acesso direto ao servidor. Nada novo é guardado sobre pessoas e o app não registra quem consultou o quê.

**Por que esta prioridade**: sem isso, os números poderiam vazar para quem não deve vê-los.

**Teste Independente**: Com contas fictícias de participante, líder de dois ministérios e administrador, tentar abrir cada escopo por tela e por acesso direto ao servidor; perder a liderança e repetir.

**Cenários de Aceitação**:

1. **Dado** um participante comum, **Quando** abre o endereço do relatório diretamente, **Então** vê a mesma resposta de uma página que não existe, e a tela não aparece em nenhum menu.
2. **Dado** um líder, **Quando** tenta ver um ministério que não lidera (por tela ou pelo servidor), **Então** é recusado.
3. **Dado** um administrador, **Quando** abre qualquer ministério ou a visão geral, **Então** vê normalmente.
4. **Dado** a perda da liderança ou a desativação do ministério, **Quando** a pessoa tenta abrir o relatório, **Então** perde o acesso imediatamente, inclusive na escolha lembrada no aparelho.
5. **Dado** qualquer relatório, **Quando** exibido, baixado ou impresso, **Então** não contém sexo nem telefone de ninguém.
6. **Dado** o uso dos relatórios, **Quando** concluído, **Então** nada novo é guardado sobre pessoas: o registro de dados pessoais, "Meus dados" e a cópia baixada permanecem sem mudança, e um teste automático confirma isso.
7. **Dado** a página de privacidade, **Quando** lida, **Então** ganha frase que declara a finalidade do "equilíbrio das escalas" (conferir se a distribuição das escalas é justa), visível só para quem já vê essas escalas, e que o app não registra quem consultou relatórios.

---

### História 8 - Celular, computador, acessibilidade e desempenho (Prioridade: P2)

No celular, resumos em cartões empilhados com os detalhes abaixo; no computador, cartões lado a lado e tabelas sem esticar as linhas. Tudo operável por teclado, sem depender só de cor, e o resumo aparece antes dos detalhes.

**Por que esta prioridade**: qualidade de uso; depende das histórias anteriores.

**Teste Independente**: Operar a tela no celular e no computador só com teclado e com leitor de tela, contar toques desde a tela inicial e medir a abertura do resumo e dos detalhes.

**Cenários de Aceitação**:

1. **Dado** a tela inicial, **Quando** a pessoa busca "Relatórios", **Então** chega em até três toques, pelo mesmo caminho dos demais itens de gestão.
2. **Dado** o celular, **Quando** a tela é aberta, **Então** não há rolagem horizontal obrigatória; tabelas largas viram listas empilhadas.
3. **Dado** o computador, **Quando** a tela é aberta, **Então** os cartões ficam lado a lado e as tabelas usam a largura sem esticar as linhas.
4. **Dado** teclado e leitor de tela, **Quando** a pessoa navega, **Então** os filtros de escopo e período são campos acessíveis, o foco é visível e a ordem de foco é lógica.
5. **Dado** variações e alertas, **Quando** exibidos, **Então** têm texto e símbolo, nunca só cor.
6. **Dado** gráficos (se houver), **Quando** exibidos, **Então** são simples, sem biblioteca pesada, e acompanhados da mesma informação em tabela.
7. **Dado** um período longo (12 meses), **Quando** a tela é aberta, **Então** o resumo aparece primeiro, os detalhes carregam depois e a tela não trava.

---

### Casos Limite

- Líder de dois ministérios: escolhe entre eles; não vê "Todos os ministérios".
- Administrador que também lidera: vê tudo como administrador.
- Ministério sem escalas no período: explica que não há escalas, sem zeros enganosos nem percentual de divisão por zero.
- Escala publicada depois cancelada no período: conta como cancelada, não como publicada.
- Escala sem nenhuma vaga: não entra no percentual.
- Pedido de troca iniciado no período e resolvido depois: conta como feito no período e, na data da consulta, como resolvido.
- Consulta de disponibilidade que abre antes do período e fecha dentro dele: aparece como encerrada.
- Pessoa que saiu do ministério e foi escalada no período: aparece no equilíbrio daquele período com as escalas que teve.
- Período personalizado com datas no futuro: aceito; mostra só o que existir.
- Escolha lembrada no aparelho que deixou de ser permitida (liderança perdida, ministério desativado): ignorada, volta ao padrão.
- Perda de conexão ao trocar o período: mostra mensagem, mantém o que estava na tela e permite tentar de novo.
- Troca rápida de filtros em sequência: vale sempre o último pedido; resposta antiga não sobrescreve a nova.
- Menos de cinco pessoas com acesso a um estudo, trilha ou quiz: "poucas pessoas para exibir totais", sem número parcial.
- Ministério com um nome muito longo ou muitos itens: tabelas e listas continuam legíveis sem rolagem horizontal no celular.

## Requisitos *(obrigatório)*

### Requisitos Funcionais

**Acesso e privacidade**

- **RF-001**: A tela "Relatórios" MUST existir na área de gestão e ser alcançável em até três toques a partir da tela inicial, pelo mesmo caminho dos demais itens de gestão; MUST NOT aparecer para participantes comuns.
- **RF-002**: Administradores MUST poder abrir qualquer ministério ativo e "Todos os ministérios"; líderes MUST poder abrir só os ministérios que lideram; participantes comuns MUST NOT abrir nenhum relatório, vendo, no endereço direto, a mesma resposta de uma página inexistente.
- **RF-003**: A regra de acesso MUST ser aplicada no banco e não só na interface: tentar outro ministério por acesso direto ao servidor MUST ser recusado; perder a liderança ou ter o ministério desativado MUST tirar o acesso na hora.
- **RF-004**: Os relatórios MUST NOT guardar nada novo sobre pessoas e MUST NOT registrar quem consultou qual relatório; o registro de dados pessoais, "Meus dados" e a cópia baixada MUST permanecer sem mudança, confirmado por teste automático.
- **RF-005**: Sexo e telefone MUST NOT aparecer em nenhum relatório, planilha ou versão impressa.
- **RF-006**: A página de privacidade MUST ser atualizada, no mesmo PR, com a finalidade do "equilíbrio das escalas" e a informação de que o app não registra quem consultou relatórios.

**Escalas**

- **RF-007**: O relatório MUST mostrar a quantidade de escalas publicadas, canceladas e em rascunho no período.
- **RF-008**: O relatório MUST mostrar vagas totais, preenchidas e sem pessoa das escalas publicadas, com o percentual preenchido.
- **RF-009**: O relatório MUST mostrar respostas confirmadas, pendentes e recusadas como totais e percentuais do ministério, sem listar quem recusou.
- **RF-010**: O relatório MUST mostrar pedidos de troca no período: feitos, resolvidos, em aberto e recusados, como totais.
- **RF-011**: O relatório MUST listar, por data, as escalas dos próximos 14 dias com vagas sem pessoa ou pendências de resposta, cada uma com atalho para a escala; essa lista não depende do período escolhido.

**Equilíbrio das escalas**

- **RF-012**: O relatório de um ministério MUST mostrar a lista de equilíbrio: nome e quantidade de vezes escalada no período, em ordem alfabética.
- **RF-013**: A lista MUST NOT ser ordenável por quantidade, MUST NOT mostrar recusas nem faltas por pessoa e MUST NOT marcar ninguém como "mais" ou "menos" disponível.
- **RF-014**: A lista MUST aparecer só para líderes do próprio ministério e administradores (quem já tem acesso a essas escalas) e MUST NOT entrar na planilha nem na versão impressa.

**Disponibilidade e pessoas**

- **RF-015**: O relatório MUST mostrar as consultas de disponibilidade abertas e encerradas no período, com o percentual de respostas recebido em cada uma; nas abertas, MUST mostrar quantas respostas faltam (total) e o atalho para a tela da consulta.
- **RF-016**: O relatório MUST mostrar participantes ativos, pedidos de entrada pendentes e novas entradas e saídas no período, como totais.

**Estudos, trilhas e quiz**

- **RF-017**: O relatório MUST mostrar, por estudo e por trilha do escopo, quantas pessoas concluíram e quantas podem lê-los; com menos de cinco pessoas com acesso MUST exibir "poucas pessoas para exibir totais".
- **RF-018**: O relatório MUST mostrar, por quiz, tentativas e pontuação média (o mesmo resumo que o dono do quiz já vê) com a regra de cinco pessoas, sem identificar quem respondeu.
- **RF-019**: Nenhum relatório MUST mostrar quem concluiu, quem fez trilha ou quem tirou qual pontuação.

**Visão geral**

- **RF-020**: Em "Todos os ministérios", o relatório MUST mostrar uma tabela com um ministério ativo por linha, em ordem alfabética, com vagas preenchidas, respostas pendentes e pedidos de troca em aberto.
- **RF-021**: A tabela MUST NOT ordenar por padrão nem destacar ministérios como "melhor" ou "pior"; a ordenação por coluna MUST ser escolha de quem consulta, e o texto MUST avisar que os números não comparam o valor dos ministérios.

**Uso**

- **RF-022**: A pessoa MUST poder escolher escopo e período ("Este mês", "Mês passado", "Últimos 3 meses", "Personalizado" de até 12 meses); os números MUST mudar sem recarregar a página inteira; o app MUST lembrar a última escolha no aparelho (só no aparelho) e ignorá-la se deixou de ser permitida.
- **RF-023**: Cada número MUST ter nome claro e o texto de como foi calculado.
- **RF-024**: Períodos ou escopos sem dados MUST mostrar "nada neste período" (ou a explicação de que o escopo não tem escalas) em vez de zeros enganosos; percentuais sem base MUST NOT mostrar "0%" nem dividir por zero.
- **RF-025**: "Baixar planilha" MUST gerar um CSV só com os números agregados da tela, e "Imprimir / salvar em PDF" MUST abrir uma versão limpa; ambos MUST NOT conter nomes de pessoas nem a lista de equilíbrio.
- **RF-026**: Se uma consulta demorar ou falhar, o app MUST mostrar mensagem clara em português, manter o que já estava na tela e permitir tentar de novo; respostas antigas MUST NOT sobrescrever pedidos mais novos.
- **RF-027**: Os números MUST ser os mesmos para todas as pessoas com permissão para o mesmo escopo e período.
- **RF-028**: Gráficos, se houver, MUST ser simples, sem biblioteca pesada nova, e sempre acompanhados da mesma informação em tabela.

**Celular, computador, acessibilidade e desempenho**

- **RF-029**: No celular, cartões empilhados e tabelas largas como listas empilhadas, sem rolagem horizontal obrigatória; no computador, cartões lado a lado e tabelas sem esticar as linhas.
- **RF-030**: Tudo MUST ser operável por teclado, com foco visível e filtros acessíveis; variações e alertas MUST ter texto e símbolo, nunca só cor.
- **RF-031**: O resumo MUST aparecer primeiro e os detalhes depois; períodos longos MUST NOT travar a tela.
- **RF-032**: Dados reais MUST NOT entrar no repositório; testes e exemplos MUST usar apenas dados fictícios.

### Entidades Principais *(inclua se a funcionalidade envolver dados)*

- **Relatório**: visão calculada sobre escopo e período; não é guardada.
- **Escopo e período**: a escolha da pessoa; só o último valor, no aparelho dela.
- **Equilíbrio das escalas**: lista calculada de pessoa e quantidade de escalas; única informação por pessoa; não é guardada.
- **Totais anônimos**: contagens agregadas, sem identificar pessoas; as de estudos, trilhas e quiz só existem com cinco ou mais pessoas com acesso.

## Critérios de Sucesso *(obrigatório)*

### Resultados Mensuráveis

- **CS-001**: A liderança responde "como estão as escalas do próximo mês?" em até 3 toques a partir da tela inicial e em menos de 1 minuto, sem planilha.
- **CS-002**: 100% dos números de cada relatório de teste conferem com a contagem feita à mão sobre os mesmos dados fictícios.
- **CS-003**: 100% das tentativas de abrir relatório fora do escopo permitido (participante comum, líder de outro ministério, ministério desativado, liderança perdida), por tela ou acesso direto ao servidor, são recusadas.
- **CS-004**: 0 tabelas, colunas ou envios ao servidor guardam quem consultou relatórios ou dados novos de pessoas; o registro de dados pessoais e "Meus dados" permanecem iguais.
- **CS-005**: 0 nomes de pessoas, sexos ou telefones aparecem na planilha baixada e na versão impressa; a lista de equilíbrio aparece só na tela e só para quem pode vê-la.
- **CS-006**: Para estudos, trilhas e quizzes com menos de cinco pessoas com acesso, 0 totais são exibidos.
- **CS-007**: 0 vezes um relatório mostra ranking, nota, "quem mais faltou" ou ordenação por quantidade de pessoas.
- **CS-008**: O resumo aparece em até 2 segundos em conexão comum, mesmo com período de 12 meses; trocar o período atualiza os números sem recarregar a página.
- **CS-009**: 0 rolagens horizontais obrigatórias no celular; todos os filtros e ações operáveis só com teclado.
- **CS-010**: Todos os testes atuais continuam passando sem alteração.

## Premissas

- Esta funcionalidade parte do que já existe: escalas, pedidos de troca, disponibilidade, participantes, estudos, trilhas, quiz, papéis, área de gestão, "Meus dados", registro de dados pessoais e página de privacidade das funcionalidades 001 a 019.
- O limite mínimo para exibir totais de estudos, trilhas e quiz é de cinco pessoas com acesso, o mesmo das funcionalidades 017 e 019.
- Os períodos "Este mês", "Mês passado" e "Últimos 3 meses" usam o calendário do fuso da igreja; "Últimos 3 meses" é o mês atual e os dois anteriores.
- "Resposta pendente" é a de quem foi escalado e ainda não confirmou nem recusou; o percentual de respostas de uma consulta é o de participantes do ministério que responderam.
- Os dados do período são os registrados com data dentro dele; o estado "em aberto" ou "resolvido" de um pedido de troca é o da hora da consulta.
- A lista de equilíbrio conta escalas publicadas em que a pessoa estava escalada no período, independentemente da resposta dela.
- Os relatórios são calculados na hora a partir dos dados existentes; não há histórico de relatórios nem comparações automáticas entre períodos.
- O app ainda não é usado por pessoas reais; os testes usam apenas dados fictícios.
- Fora do escopo: relatórios nominais de recusas, faltas, conclusões ou notas; comparação ou ranking entre pessoas ou ministérios; envio automático de relatórios; histórico de quem consultou; metas; relatórios para participantes comuns.
