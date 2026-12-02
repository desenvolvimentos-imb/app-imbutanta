# Especificação da Funcionalidade: Informativos da Igreja e dos Ministérios

**Branch da Funcionalidade**: `007-informativos-igreja-ministerios`

**Criada em**: 2026-12-02

**Status**: Implementada

**Entrada**: Descrição do usuário: "Informativos da igreja e dos ministérios: a liderança publica avisos, eventos e comunicados, e os membros os leem dentro do app. Há informativos gerais, para toda a igreja, e informativos de um ministério, para quem participa dele. Cada informativo geral pode ser marcado como 'público' na criação, para que no futuro possa ser exibido a qualquer pessoa, sem login. A página pública em si é uma funcionalidade futura."

## Objetivo

Permitir que a liderança publique informativos (avisos, eventos, comunicados) e que os membros os leiam dentro do app. Há informativos gerais, para toda a igreja, e informativos de um ministério, para quem participa dele. Cada informativo geral pode ser marcado como "público" para que, no futuro, possa ser exibido a qualquer pessoa, sem login. A página pública em si é uma funcionalidade futura (a funcionalidade 8 do roteiro do projeto).

## Definições

- **Informativo**: uma publicação com título e texto e, opcionalmente, uma imagem.
- **Escopo**: "geral" (para todos os membros) ou "de um ministério" (para os participantes e líderes daquele ministério e para os administradores). O escopo é definido na criação e não muda depois. Para mudar o escopo, cria-se outro informativo.
- **Situação**: "rascunho" (só quem gerencia o informativo o vê), "publicado" (quem pode ler o informativo o vê) ou "arquivado" (deixa de aparecer na lista principal, mas continua consultável).
- **Público**: marcação que indica que o informativo poderá ser visto sem login quando a página pública existir. Nesta funcionalidade, a marcação só é registrada e exibida a quem gerencia o informativo, e não muda quem o vê dentro do app. Só pode ser marcada em informativos gerais.
- **Fixado**: marcação que mantém um informativo publicado no topo da lista.
- **Membro**: qualquer pessoa com conta ativa no app, em qualquer papel.
- **Líder**: quem lidera o ministério em questão. O administrador pode fazer tudo o que o líder pode, em qualquer ministério.
- **Quem gerencia um informativo**: os administradores (em qualquer informativo) e, nos informativos de um ministério, os líderes desse ministério.
- **Quem pode ler um informativo**: os administradores (todos os informativos) e os demais membros, apenas nos informativos gerais e nos dos ministérios de que participam ou que lideram.

## Cenários de Usuário e Testes *(obrigatório)*

### História 1 - Membro lê os informativos que lhe dizem respeito (Prioridade: P1)

Todo membro abre a tela "Informativos" e vê, do mais recente para o mais antigo, os informativos publicados que lhe dizem respeito, com os fixados no topo. Pode filtrar por "Todos", "Gerais" ou por um de seus ministérios e abrir qualquer item para ler o conteúdo completo.

**Por que esta prioridade**: é o valor principal da funcionalidade: a igreja deixa de depender de grupos de mensagens para dar avisos.

**Teste Independente**: Pode ser testada com informativos já publicados (criados diretamente para o teste) e membros de perfis diferentes lendo a lista e o conteúdo completo, sem usar nenhuma tela de gestão.

**Cenários de Aceitação**:

1. **Dado** que sou membro do ministério A e não participo do ministério B, **Quando** abro "Informativos", **Então** vejo os informativos gerais publicados e os do ministério A, e não vejo nenhum do ministério B nem rascunhos de qualquer escopo.
2. **Dado** que há informativos fixados e não fixados, **Quando** abro a lista, **Então** os fixados aparecem no topo e, dentro de cada grupo, o mais recentemente publicado vem primeiro.
3. **Dado** um informativo na lista, **Quando** o observo, **Então** vejo se ele é geral ou de qual ministério, o título, a data de publicação, um trecho do texto e, se houver, a imagem em tamanho reduzido.
4. **Dado** um informativo publicado há sete dias ou menos, **Quando** vejo a lista, **Então** ele traz a indicação "Novo"; **Quando** passam mais de sete dias, **Então** a indicação some.
5. **Dado** que participo de dois ministérios, **Quando** uso o filtro, **Então** posso escolher "Todos" (padrão), "Gerais" ou um dos meus ministérios, e a lista mostra apenas o escolhido.
6. **Dado** a lista de informativos, **Quando** toco em um item, **Então** abre o informativo completo, com título, escopo, data de publicação, texto formatado e a imagem em tamanho de leitura com sua descrição.
7. **Dado** um informativo que foi editado depois de publicado, **Quando** o abro, **Então** vejo "editado em" com a data da última edição.
8. **Dado** um texto com links, **Quando** toco em um link, **Então** o endereço abre sem tirar o membro do app de forma inesperada (em nova aba ou janela).
9. **Dado** que não há informativos que eu possa ler, **Quando** abro a tela, **Então** vejo uma mensagem amigável dizendo que não há informativos no momento.
10. **Dado** que sou administrador, **Quando** abro "Informativos", **Então** vejo todos os informativos publicados e não arquivados, gerais e de todos os ministérios, e o filtro oferece cada ministério ativo.
11. **Dado** que minha conta ainda está pendente de aprovação, **Quando** tento acessar informativos, **Então** não vejo nenhum.
12. **Dado** que sou membro do ministério A, **Quando** acesso por endereço direto um informativo do ministério B ou um rascunho, **Então** o app responde como se o informativo não existisse, sem revelar nada sobre ele.

---

### História 2 - Líder ou administrador cria, visualiza e publica um informativo (Prioridade: P1)

Quem gerencia cria um informativo (nasce como rascunho), escolhe o escopo, escreve título e texto com formatação simples, opcionalmente anexa uma imagem, visualiza como os leitores o veriam e publica. Depois de publicado, pode editá-lo.

**Por que esta prioridade**: sem criar e publicar não há o que ler.

**Teste Independente**: Pode ser testada por um líder (ou administrador) que cria um informativo, o visualiza, publica e depois o edita, conferindo em seguida, com uma conta de membro, que ele aparece na lista.

**Cenários de Aceitação**:

1. **Dado** que lidero apenas o ministério X, **Quando** crio um informativo, **Então** o escopo já vem definido como o ministério X e não posso escolher outro; **Dado** que lidero X e Y, **Então** escolho entre os dois; **Dado** que sou administrador, **Então** escolho entre "geral" e qualquer ministério ativo.
2. **Dado** que estou criando um informativo, **Quando** deixo o título ou o texto em branco (ou só com espaços), **Então** o app recusa com mensagem clara.
3. **Dado** um informativo salvo, **Quando** consulto sua situação, **Então** ele está como "rascunho" e só quem o gerencia o vê.
4. **Dado** que estou escrevendo o texto, **Quando** uso parágrafos, negrito, listas e links, **Então** a formatação é guardada e aparece para os leitores.
5. **Dado** que colo no texto conteúdo executável (como um script), **Quando** salvo, visualizo ou um membro lê, **Então** o conteúdo executável é descartado e nada é executado em nenhum momento.
6. **Dado** que anexo uma imagem, **Quando** tento salvar sem escrever a descrição curta dela (texto alternativo), **Então** o app recusa e explica que a descrição serve a quem usa leitor de tela.
7. **Dado** que anexo uma foto grande de celular, **Quando** salvo, **Então** o app reduz o tamanho da imagem antes de guardá-la, e a imagem continua legível na lista (em tamanho reduzido) e na leitura completa.
8. **Dado** que tento anexar um arquivo que não é uma imagem aceita, **Quando** envio, **Então** o app recusa com mensagem clara.
9. **Dado** um informativo com imagem, **Quando** troco ou removo a imagem, **Então** a nova imagem substitui a anterior; ao remover, a descrição também é removida e a imagem antiga deixa de existir.
10. **Dado** um rascunho, **Quando** peço para visualizar, **Então** vejo o informativo como os leitores o veriam (item da lista e leitura completa) sem publicá-lo.
11. **Dado** um rascunho, **Quando** o publico, **Então** o app registra a data e a hora da publicação e os membros que podem lê-lo passam a vê-lo.
12. **Dado** um informativo publicado, **Quando** edito o título, o texto ou a imagem e salvo, **Então** os leitores veem o conteúdo novo e o app passa a mostrar "editado em" com a data dessa edição.
13. **Dado** um rascunho que ainda nunca foi publicado, **Quando** o edito, **Então** não aparece "editado em" depois que for publicado pela primeira vez.
14. **Dado** um informativo já criado, **Quando** abro a edição, **Então** não existe opção para mudar o escopo.

---

### História 3 - Gerenciar informativos: listar, arquivar, voltar a publicar e excluir (Prioridade: P1)

Na tela "Gerenciar informativos", administradores veem todos os informativos (inclusive rascunhos) e líderes veem os dos ministérios que lideram. Dali, cada informativo pode ser editado, publicado, arquivado, publicado de novo ou excluído.

**Por que esta prioridade**: é o painel de controle da liderança; sem ele os rascunhos e arquivados ficam inacessíveis.

**Teste Independente**: Pode ser testada com informativos em todas as situações, conferindo a lista, os filtros e cada ação com contas de administrador e de líder.

**Cenários de Aceitação**:

1. **Dado** que sou administrador, **Quando** abro "Gerenciar informativos", **Então** vejo todos os informativos, gerais e de todos os ministérios, em qualquer situação.
2. **Dado** que sou líder de X e Y, **Quando** abro "Gerenciar informativos", **Então** vejo apenas os informativos de X e Y, em qualquer situação, e nenhum geral nem de outros ministérios.
3. **Dado** a lista de gestão, **Quando** observo um item, **Então** vejo o escopo, a situação, a data e as marcações "fixado" e "público" (esta última só nos gerais).
4. **Dado** a lista de gestão, **Quando** filtro por escopo (geral ou um ministério) e por situação (rascunho, publicado, arquivado), **Então** vejo apenas os que atendem aos filtros escolhidos; os dois filtros podem ser combinados.
5. **Dado** um informativo "rascunho", **Quando** vejo suas ações, **Então** posso editar, publicar e excluir; se "publicado", editar, arquivar e excluir; se "arquivado", editar, voltar a publicar e excluir.
6. **Dado** um informativo publicado, **Quando** o arquivo, **Então** ele sai da lista principal dos leitores e passa a aparecer na seção "Arquivados".
7. **Dado** um informativo arquivado, **Quando** volto a publicá-lo, **Então** ele volta à lista principal dos leitores, mantendo a data da primeira publicação.
8. **Dado** um informativo arquivado cuja validade já passou, **Quando** tento voltar a publicá-lo sem alterar a validade, **Então** o app exige que eu informe uma nova validade ou remova a validade.
9. **Dado** que peço para excluir um informativo, **Quando** o app pede confirmação avisando que a exclusão é definitiva, **Então** só excluo depois de confirmar; se cancelo, nada muda.
10. **Dado** que peço para excluir um informativo publicado, **Quando** o app pede confirmação, **Então** ele também sugere arquivar, caso o objetivo seja apenas tirá-lo da lista.
11. **Dado** um informativo excluído, **Quando** consulto a lista ou o endereço dele, **Então** ele não existe mais, nem sua imagem.
12. **Dado** que sou líder de X, **Quando** edito, arquivo ou excluo um informativo de X criado por um administrador ou por outro líder de X, **Então** a ação é permitida.
13. **Dado** que sou líder de X, **Quando** tento criar, editar, publicar, arquivar ou excluir um informativo geral ou de outro ministério, por tela ou por acesso direto, **Então** o app barra a ação.
14. **Dado** que sou participante comum ou membro que não lidera nada, **Quando** procuro a tela "Gerenciar informativos", **Então** ela não é oferecida e, por endereço direto, o acesso é barrado.

---

### História 4 - Fixar informativos e definir validade (Prioridade: P2)

Quem gerencia pode fixar até três informativos publicados no escopo geral e até três em cada ministério, e pode definir uma validade para que o informativo seja arquivado sozinho.

**Por que esta prioridade**: melhora a organização, mas a funcionalidade já entrega valor sem ela.

**Teste Independente**: Pode ser testada fixando informativos até o limite e definindo validades próximas, observando a ordem da lista e o arquivamento automático.

**Cenários de Aceitação**:

1. **Dado** um informativo publicado, **Quando** o marco como "fixado", **Então** ele passa a aparecer no topo da lista dos leitores.
2. **Dado** que já há três informativos publicados e fixados no escopo geral, **Quando** tento fixar um quarto geral, **Então** o app avisa que o limite foi atingido, indica quais estão fixados e não salva a marcação.
3. **Dado** que o ministério A tem três fixados, **Quando** fixo um do ministério B ou um geral (que ainda tenham vaga), **Então** o app permite, pois o limite é contado separadamente por escopo.
4. **Dado** um rascunho marcado como "fixado", **Quando** tento publicá-lo e o limite do escopo já foi atingido, **Então** o app avisa e não publica até que eu desmarque "fixado" neste informativo ou em outro do mesmo escopo.
5. **Dado** um escopo com o limite atingido, **Quando** um dos fixados é arquivado (manualmente ou por validade) ou excluído, **Então** abre-se uma vaga.
6. **Dado** um informativo arquivado marcado como "fixado", **Quando** volto a publicá-lo, **Então** o mesmo limite é verificado.
7. **Dado** duas pessoas que tentam fixar, ao mesmo tempo, o último lugar livre de um escopo, **Quando** ambas salvam, **Então** apenas uma consegue e a outra recebe o aviso de limite atingido.
8. **Dado** que informo uma validade, **Quando** ela é anterior a hoje, **Então** o app recusa com mensagem clara.
9. **Dado** um informativo publicado com validade, **Quando** termina o dia da validade, **Então** ele passa a valer como arquivado sem intervenção, sai da lista principal, aparece em "Arquivados" e libera a vaga de "fixado".
10. **Dado** um informativo com validade, **Quando** removo a validade antes do fim do dia, **Então** ele permanece publicado.

---

### História 5 - Administrador marca um informativo geral como "público" (Prioridade: P2)

O administrador pode marcar um informativo geral como "público", na criação ou depois, deixando registrado que ele poderá ser visto sem login quando a página pública existir.

**Por que esta prioridade**: prepara a funcionalidade futura, mas não altera a leitura dentro do app.

**Teste Independente**: Pode ser testada marcando e desmarcando um informativo geral e conferindo que nada muda para os leitores.

**Cenários de Aceitação**:

1. **Dado** que sou administrador criando ou editando um informativo geral, **Quando** marco "público", **Então** o app avisa que o informativo ficará visível a qualquer pessoa, sem login, quando a página pública existir, recomenda não incluir dados pessoais nele e só registra a marcação depois que eu confirmar.
2. **Dado** um informativo marcado como "público", **Quando** o vejo na edição e na lista de gestão, **Então** a marcação aparece; os leitores comuns não a veem.
3. **Dado** um informativo marcado como "público", **Quando** um membro o lê dentro do app, **Então** quem o vê continua sendo definido apenas pelas regras de leitura.
4. **Dado** um informativo geral já publicado, **Quando** o administrador marca ou desmarca "público", **Então** a mudança é salva e não conta como edição do conteúdo ("editado em" não muda).
5. **Dado** que sou líder, **Quando** edito um informativo de ministério, **Então** a opção "público" não é oferecida; e, por acesso direto, o app recusa a marcação.
6. **Dado** que um informativo é de um ministério, **Quando** qualquer pessoa tenta marcá-lo como "público", **Então** o app recusa, pois só informativos gerais podem ser públicos.

---

### História 6 - Informativos na tela inicial (Prioridade: P2)

A tela inicial mostra ao membro os informativos fixados e os mais recentes que ele pode ler, com acesso rápido à lista completa.

**Por que esta prioridade**: faz o membro ver os avisos sem procurá-los, mas a lista completa já existe na História 1.

**Teste Independente**: Pode ser testada abrindo a tela inicial com membros de perfis diferentes e conferindo o resumo e o acesso à lista completa.

**Cenários de Aceitação**:

1. **Dado** que há informativos que posso ler, **Quando** abro a tela inicial, **Então** vejo até cinco informativos (os fixados primeiro e depois os mais recentes), com título, escopo e a indicação "Novo" quando for o caso.
2. **Dado** a seção de informativos da tela inicial, **Quando** toco em um item, **Então** abre o informativo completo (um toque).
3. **Dado** a seção de informativos da tela inicial, **Quando** toco em "Ver todos", **Então** abre a tela "Informativos".
4. **Dado** que não há informativos que eu possa ler, **Quando** abro a tela inicial, **Então** a seção informa que não há informativos no momento, em vez de aparecer vazia ou quebrada.
5. **Dado** que minha conta está pendente de aprovação, **Quando** abro a tela inicial, **Então** a seção de informativos não aparece.

---

### História 7 - Arquivados e mudanças de participação nos ministérios (Prioridade: P2)

Os informativos arquivados ficam em uma seção separada. O que cada pessoa vê acompanha as mudanças de participação nos ministérios e a desativação de ministérios.

**Por que esta prioridade**: mantém o histórico consultável e as regras de acesso coerentes ao longo do tempo.

**Teste Independente**: Pode ser testada arquivando informativos, movendo pessoas entre ministérios e desativando um ministério.

**Cenários de Aceitação**:

1. **Dado** informativos arquivados, **Quando** abro a seção "Arquivados", **Então** vejo apenas os que eu veria se estivessem publicados, do mais recente para o mais antigo (pela data de publicação), e posso abri-los normalmente.
2. **Dado** a seção "Arquivados", **Quando** uso o filtro, **Então** posso escolher "Todos", "Gerais" ou um ministério.
3. **Dado** que participo do ministério A, **Quando** deixo A, **Então** deixo de ver todos os informativos dele, publicados e arquivados.
4. **Dado** que entro no ministério A, **Quando** abro "Informativos", **Então** passo a ver os publicados de A na lista principal e os arquivados de A na seção "Arquivados".
5. **Dado** um ministério com informativos publicados, **Quando** ele é desativado, **Então** os informativos publicados passam a arquivados, e os rascunhos continuam rascunhos.
6. **Dado** um ministério desativado, **Quando** alguém tenta publicar ou voltar a publicar informativos dele, **Então** o app recusa e explica que o ministério está desativado.
7. **Dado** um ministério reativado, **Quando** um gestor volta a publicar um de seus informativos arquivados, **Então** a ação é permitida; nada é republicado automaticamente.
8. **Dado** uma pessoa que deixa de liderar o ministério X, **Quando** tenta gerenciar informativos de X, **Então** o app barra a ação; se ainda participa de X, continua lendo os publicados e arquivados dele.

---

### Casos Limite

- **Título ou texto só com espaços ou só com formatação vazia**: tratados como vazios e recusados.
- **Textos muito longos**: o app recusa título ou texto acima dos limites e informa o tamanho máximo permitido.
- **Link inválido ou perigoso no texto** (por exemplo, endereço que executa código): é descartado; somente endereços comuns da web e de e-mail permanecem como links.
- **Texto colado de editor externo** (por exemplo, Word): mantém apenas a formatação aceita (parágrafos, negrito, listas e links); o resto é descartado.
- **Imagem ilegível, corrompida ou muito grande**: o app recusa com mensagem clara, sem perder o que a pessoa já escreveu.
- **Imagem de um informativo que a pessoa não pode ler**: também não pode ser acessada, nem por endereço direto da imagem; o mesmo vale para imagens de rascunhos.
- **Informativo excluído enquanto alguém o lê**: ao tentar abrir de novo ou atualizar, o membro vê mensagem de que o informativo não está mais disponível.
- **Informativo arquivado enquanto alguém o lê**: ao atualizar a lista, ele deixa de aparecer na lista principal.
- **Duas pessoas editando o mesmo informativo**: vale a última gravação; não há bloqueio nem mesclagem.
- **Quem criou o informativo teve a conta excluída ou deixou o ministério**: o informativo permanece, pois pertence à igreja e ao escopo, não à pessoa.
- **Ministério desativado e depois reativado**: os informativos continuam arquivados até que um gestor os publique de novo.
- **Validade que vence com o informativo ainda fixado**: o informativo é arquivado e a vaga de "fixado" é liberada.
- **Líder que lidera mais de um ministério**: vê na gestão e escolhe na criação entre os ministérios que lidera, e apenas entre eles.
- **Administrador que também participa de ministérios**: vê todos os informativos, e a lista não repete itens.
- **Lista longa**: quando há muitos informativos, a lista carrega aos poucos, sem travar o celular.
- **Falha de conexão ao salvar ou publicar**: o app informa o erro em português e não deixa o informativo em estado inconsistente (por exemplo, publicado sem a data de publicação).

## Requisitos *(obrigatório)*

### Requisitos Funcionais

**Escopo, situação e permissões de gestão**

- **RF-001**: O app MUST oferecer informativos com escopo "geral" ou "de um ministério". O escopo MUST ser definido na criação e MUST NOT poder ser alterado depois.
- **RF-002**: Todo informativo MUST estar em exatamente uma das situações: "rascunho", "publicado" ou "arquivado". Todo informativo MUST nascer como rascunho.
- **RF-003**: Os administradores MUST poder criar, editar, publicar, arquivar, voltar a publicar e excluir informativos gerais e de qualquer ministério.
- **RF-004**: O líder de um ministério MUST poder criar, editar, publicar, arquivar, voltar a publicar e excluir os informativos desse ministério, inclusive os criados por administradores ou por outro líder do mesmo ministério.
- **RF-005**: Um líder MUST NOT poder criar, alterar ou excluir informativos gerais nem de ministérios que não lidera.
- **RF-006**: Um líder que lidera mais de um ministério MUST escolher, na criação, para qual deles é o informativo, e apenas entre os que lidera.
- **RF-007**: Participantes comuns e membros que não lideram nada MUST NOT poder criar, alterar, publicar, arquivar ou excluir informativos.

**Conteúdo**

- **RF-008**: Todo informativo MUST ter escopo, título e texto. Título e texto MUST ser obrigatórios, e valores vazios ou só com espaços MUST ser recusados com mensagem clara.
- **RF-009**: O texto MUST aceitar formatação simples: parágrafos, negrito, listas e links. O app MUST descartar qualquer conteúdo executável (como scripts, ações embutidas em elementos, incorporações de outras páginas e links que executem código), inclusive quando colado no texto, e MUST fazê-lo antes de guardar e também ao exibir.
- **RF-010**: Um informativo MAY ter uma imagem. Quando houver imagem, o app MUST exigir uma descrição curta dela (texto alternativo) e MUST recusar o salvamento sem ela.
- **RF-011**: O app MUST aceitar apenas arquivos de imagem de formatos comuns e MUST reduzir o tamanho da imagem antes de guardá-la. A lista MUST usar a imagem em tamanho reduzido e a leitura completa MUST usar a imagem em tamanho de leitura.
- **RF-012**: O acesso à imagem de um informativo MUST seguir as mesmas regras de leitura do informativo: quem não pode lê-lo, ou o informativo é um rascunho que a pessoa não gerencia, MUST NOT conseguir obter a imagem, nem por endereço direto.
- **RF-013**: Quem gerencia um informativo MUST poder visualizá-lo como os leitores o veriam (item da lista e leitura completa), em qualquer situação, sem alterá-lo.
- **RF-014**: Ao publicar pela primeira vez, o app MUST registrar a data e a hora da publicação. Voltar a publicar um informativo arquivado MUST manter a data da primeira publicação.
- **RF-015**: Um informativo publicado MUST poder ser editado. Quando o título, o texto ou a imagem forem alterados depois da primeira publicação, o app MUST registrar a data da edição e MUST mostrar "editado em" com a data da última edição. Mudanças apenas nas marcações, na validade ou na situação MUST NOT contar como edição de conteúdo.

**Validade, arquivamento e exclusão**

- **RF-016**: O informativo MAY ter validade (uma data). A validade informada MUST NOT ser anterior a hoje. Ao fim do dia da validade, o informativo publicado MUST passar a valer como arquivado, sem intervenção de ninguém.
- **RF-017**: Quem gerencia MUST poder arquivar manualmente um informativo publicado e MUST poder voltar a publicar um informativo arquivado. Ao voltar a publicar um informativo cuja validade já passou, o app MUST exigir nova validade ou a remoção da validade.
- **RF-018**: Excluir um informativo MUST ser uma ação definitiva, MUST exigir confirmação explícita e MUST remover também sua imagem. Quando o informativo estiver publicado, o app MUST sugerir arquivar caso o objetivo seja apenas tirá-lo da lista.
- **RF-019**: Quando um ministério for desativado, seus informativos publicados MUST passar a arquivados; seus rascunhos MUST continuar rascunhos. Enquanto o ministério estiver desativado, o app MUST recusar a publicação de informativos dele. Reativar o ministério MUST NOT republicar nada automaticamente.

**Fixado**

- **RF-020**: Quem gerencia MUST poder marcar um informativo como "fixado". Os fixados MUST aparecer no topo da lista de leitura.
- **RF-021**: O app MUST permitir no máximo três informativos publicados e fixados no escopo geral e, separadamente, no máximo três em cada ministério. O limite MUST ser verificado ao fixar um informativo publicado, ao publicar um rascunho fixado e ao voltar a publicar um arquivado fixado, e MUST valer mesmo com ações simultâneas de pessoas diferentes.
- **RF-022**: Quando o limite for atingido, o app MUST avisar com mensagem clara, indicar quais informativos estão fixados no escopo e não salvar a ação que o ultrapassaria. Informativos arquivados, em rascunho ou excluídos MUST NOT contar para o limite.

**Marcação "público"**

- **RF-023**: Somente administradores MUST poder marcar ou desmarcar "público", e somente em informativos gerais, na criação ou depois. O app MUST recusar a marcação em informativos de ministério e por pessoas que não sejam administradoras.
- **RF-024**: Ao marcar "público", o app MUST avisar que o informativo ficará visível a qualquer pessoa, sem login, quando a página pública existir, MUST recomendar não incluir dados pessoais nele e MUST registrar a marcação somente após a confirmação.
- **RF-025**: A marcação "público" MUST ser exibida apenas a quem gerencia o informativo e MUST NOT alterar quem o vê dentro do app.

**Leitura pelos membros**

- **RF-026**: Todo membro com conta ativa MUST ver, na tela "Informativos", os informativos publicados e não arquivados que lhe dizem respeito: todos os gerais e os dos ministérios de que participa ou que lidera. Os administradores MUST ver todos.
- **RF-027**: A lista MUST ser ordenada do mais recente para o mais antigo (pela data da primeira publicação), com os fixados no topo. Cada item MUST indicar se é geral ou de qual ministério e mostrar título, data de publicação, um trecho do texto sem formatação e a imagem em tamanho reduzido, se houver.
- **RF-028**: Ao tocar em um item, o membro MUST abrir o informativo completo, com título, escopo, data de publicação, "editado em" (quando houver), texto formatado e imagem com sua descrição.
- **RF-029**: A lista MUST poder ser filtrada por "Todos" (padrão), "Gerais" e por cada ministério do membro (para os administradores, cada ministério ativo).
- **RF-030**: Informativos publicados há sete dias ou menos MUST receber a indicação "Novo". A indicação MUST depender apenas da data de publicação, sem controle de quem já leu.
- **RF-031**: A tela inicial MUST mostrar até cinco informativos que o membro pode ler (os fixados primeiro e depois os mais recentes) e um acesso rápido à lista completa.
- **RF-032**: Os informativos arquivados MUST ficar em uma seção separada, "Arquivados", visível apenas a quem teria acesso a eles se estivessem publicados, com o mesmo filtro e a mesma ordenação da lista principal.
- **RF-033**: Quem deixa um ministério MUST deixar de ver os informativos dele (publicados e arquivados). Quem entra MUST passar a ver os publicados e os arquivados dele.
- **RF-034**: Pessoas com conta pendente de aprovação MUST NOT ver informativos.
- **RF-035**: Os rascunhos MUST ser vistos somente por quem os gerencia: administradores e, nos de ministério, os líderes desse ministério.

**Tela de gestão**

- **RF-036**: A tela "Gerenciar informativos" MUST listar os informativos que a pessoa pode gerenciar, inclusive rascunhos: todos, para administradores, ou os dos ministérios que lidera, para líderes. MUST mostrar escopo, situação, data e as marcações "fixado" e "público", com as ações cabíveis a cada situação: editar, publicar, arquivar, voltar a publicar e excluir.
- **RF-037**: A lista de gestão MUST poder ser filtrada por escopo (geral ou ministério) e por situação (rascunho, publicado, arquivado), com os dois filtros combináveis.
- **RF-038**: A tela "Gerenciar informativos" MUST ser oferecida apenas a quem gerencia algum informativo (administradores e líderes).

**Segurança e consistência**

- **RF-039**: Todas as regras de leitura e de gestão MUST ser garantidas no servidor, e não apenas na tela. Um membro MUST NOT conseguir ler informativo de ministério de que não faz parte, nem rascunhos, nem imagens a eles associadas, mesmo por endereço direto; ao tentar, MUST receber a mesma resposta dada a um informativo inexistente.
- **RF-040**: Nenhuma ação MUST deixar um informativo em estado inconsistente: falhas ao salvar, publicar, arquivar ou excluir MUST ser informadas em português e MUST NOT deixar, por exemplo, um informativo publicado sem data de publicação.
- **RF-041**: A exclusão da conta de quem criou ou editou um informativo MUST NOT apagar o informativo.
- **RF-042**: Datas e horários MUST ser exibidos no formato brasileiro e no fuso de São Paulo.

### Entidades Principais

- **Informativo**: publicação da igreja ou de um ministério. Atributos: escopo (geral ou ministério), título, texto formatado, imagem opcional com descrição, situação (rascunho, publicado ou arquivado), marcação "fixado", marcação "público" (apenas gerais), validade opcional, data e hora da primeira publicação, data da última edição de conteúdo, pessoa que o criou e data de criação. Relaciona-se a no máximo um ministério.
- **Ministério** (já existente): define o escopo dos informativos de ministério; quando desativado, arquiva seus informativos.
- **Participação e liderança** (já existentes): definem quem pode ler (participantes e líderes) e quem pode gerenciar (líderes) os informativos de cada ministério.
- **Pessoa** (já existente): membro com papel (administrador ou não) e situação da conta (ativa ou pendente de aprovação).

## Critérios de Sucesso *(obrigatório)*

### Resultados Mensuráveis

- **CS-001**: Um líder consegue criar e publicar um informativo com título, texto e imagem em até 3 minutos a partir da abertura da tela de criação.
- **CS-002**: Um membro abre qualquer informativo recente em até 2 toques a partir da tela inicial (1 toque no item da tela inicial; 2 pela lista completa).
- **CS-003**: Em 100% das tentativas de acesso fora das regras (membro de outro ministério, conta pendente, rascunho, líder em informativo geral ou de outro ministério, imagem de informativo inacessível, por tela ou por endereço direto), o acesso é recusado e nenhum conteúdo é revelado.
- **CS-004**: Em 100% das amostras de conteúdo executável coladas no texto, nada é executado ao visualizar, ler ou editar.
- **CS-005**: Uma foto de celular de até 10 MB é guardada com no máximo 500 KB e continua legível na leitura completa.
- **CS-006**: O limite de três fixados por escopo nunca é ultrapassado, inclusive com duas pessoas agindo ao mesmo tempo.
- **CS-007**: A lista de informativos fica utilizável em até 3 segundos em conexão móvel comum, mesmo com 200 informativos publicados.
- **CS-008**: Após publicar, arquivar ou excluir um informativo, a mudança aparece para os leitores na próxima abertura ou atualização da lista, sem ação adicional de quem gerencia.
- **CS-009**: Em um teste com líderes reais, todos conseguem publicar o primeiro informativo sem ajuda e sem consultar instruções.

## Premissas

- Esta funcionalidade depende das funcionalidades 001 (login, papéis e contas pendentes de aprovação) e 002 (ministérios, participantes, líderes e desativação de ministérios), já entregues.
- A página pública de informativos é a funcionalidade 8 do roteiro e fica fora desta; aqui a marcação "público" apenas é registrada e exibida a quem gerencia.
- Avisos fora da tela (notificações por push, e-mail ou mensagem) ao publicar um informativo não fazem parte desta funcionalidade; o membro vê os novos informativos ao abrir o app.
- "Novo" depende só da data da primeira publicação (sete dias), sem controle de "lido" ou "não lido" por pessoa.
- A validade é o último dia em que o informativo aparece como publicado: ele passa a arquivado quando termina esse dia, no fuso de São Paulo. Segue a mesma convenção dos prazos da funcionalidade 004.
- Voltar a publicar um informativo arquivado mantém a data da primeira publicação; por isso, ele reaparece na posição que essa data lhe dá e não recebe a indicação "Novo" de novo. Quem quiser que o aviso volte ao topo cria um novo informativo.
- Rascunhos não são arquivados: só informativos publicados passam a "arquivado". Rascunhos e arquivados podem ser editados.
- Fixar um rascunho é permitido; o limite de fixados só é verificado quando ele é publicado.
- Ao arquivar, expirar ou excluir um informativo fixado, a vaga de "fixado" fica livre; ao voltar a publicar, a marcação é mantida e o limite é verificado.
- Limites sugeridos para o conteúdo, a confirmar no planejamento: título de até 120 caracteres, texto de até 10.000 caracteres, uma imagem por informativo, de formatos comuns (JPEG, PNG e WebP) e de até 10 MB antes da redução.
- O trecho do texto na lista tem cerca de 160 caracteres, sem formatação.
- A tela inicial mostra até cinco informativos no total, contando os fixados.
- A lista de leitura e a lista de gestão são paginadas, com carregamento de mais itens sob demanda.
- Os administradores veem, nos filtros, todos os ministérios ativos; os demais membros, apenas os seus. Nos "Arquivados", o filtro por ministério inclui também ministérios desativados que tenham informativos arquivados que a pessoa possa ver.
- O app registra quem criou o informativo e a data, apenas para uso de quem gerencia; os leitores não veem o autor. Isso é o mínimo necessário para acompanhar a gestão e respeita o princípio de dados mínimos da constituição.
- A imagem do informativo é guardada em armazenamento com acesso controlado pelas mesmas regras do informativo, dentro dos limites do plano gratuito (princípio de custo zero); o plano deve registrar esses limites.
- Em edições simultâneas do mesmo informativo vale a última gravação.
- O texto dos informativos é de responsabilidade de quem o publica; o app não verifica o conteúdo além de descartar o que for executável.
