# Especificação da Funcionalidade: Trilhas de Estudo

**Branch da Funcionalidade**: `019-trilhas-de-estudo`

**Criada em**: 2026-12-09

**Status**: Rascunho

**Entrada**: Descrição do usuário: "Trilhas de estudo: permitir que a igreja e os ministérios organizem estudos já existentes em caminhos ordenados, chamados trilhas (por exemplo, "Primeiros passos", "Preparação para o batismo"), para que cada pessoa saiba por onde começar, o que vem depois e quanto já percorreu. A trilha é um guia sugerido, não uma obrigação: não tranca estudos, não avalia pessoas e não registra quem está em qual caminho."

## Objetivo

Permitir que a igreja e os ministérios organizem estudos já existentes em caminhos ordenados, chamados trilhas, para que cada pessoa saiba por onde começar, o que vem depois e quanto já percorreu. A trilha é um guia sugerido, não uma obrigação: não tranca estudos, não avalia pessoas e não registra quem está em qual caminho.

## Definições

- **Trilha**: conjunto ordenado de estudos, com nome e descrição curta, que pertence à igreja toda ou a um ministério.
- **Passo**: cada estudo dentro de uma trilha, na posição definida por quem gerencia. Um estudo pode aparecer em mais de uma trilha; uma trilha tem de 1 a 30 passos.
- **Escopo da trilha**: igreja (todas as pessoas com conta aprovada) ou ministério (só quem pode ler o que é daquele ministério), como nos estudos.
- **Estado da trilha**: "rascunho" (só quem gerencia vê), "publicado" (as pessoas que podem lê-la veem) ou "arquivado" (some das listas e dos totais, sem ser excluído).
- **Progresso na trilha**: quantos passos a pessoa já concluiu, usando as conclusões de estudos da funcionalidade 017 (por exemplo, 3 de 6). Não existe conclusão separada de trilha: o progresso é calculado a partir das conclusões dos estudos.
- **Passo disponível**: passo cujo estudo está publicado e a pessoa pode ler. Só os passos disponíveis aparecem e contam para ela.
- **Trilha concluída**: trilha em que todos os passos disponíveis para a pessoa estão concluídos.
- **Comece por aqui**: marca que a administração pode dar a uma trilha da igreja para que ela seja destacada na tela inicial.
- **Quem gerencia**: administradores (trilhas da igreja) e, para trilhas de ministério, os líderes desse ministério; as mesmas pessoas que gerenciam estudos do mesmo escopo.
- **Leitor**: qualquer pessoa que pode ler a trilha e os estudos dela.
- **Totais**: contagens agregadas de pessoas que concluíram uma trilha, sem identificar ninguém.

## Cenários de Usuário e Testes *(obrigatório)*

### História 1 - Quem gerencia cria e publica uma trilha (Prioridade: P1)

Na área "Estudos" há a aba "Trilhas". Quem gerencia cria uma trilha (nasce como rascunho), escolhe o escopo, escreve nome e descrição, escolhe os estudos entre os já publicados que cabem no escopo, ordena com "subir" e "descer" e remove passos. Vê a prévia exatamente como o leitor verá e publica.

**Por que esta prioridade**: sem trilhas criadas e publicadas não há nada para o leitor seguir; é o núcleo da funcionalidade.

**Teste Independente**: Com contas fictícias de administrador e de líder, criar trilhas de igreja e de ministério, montar passos, reordenar, ver a prévia, tentar publicar com problemas e publicar de verdade.

**Cenários de Aceitação**:

1. **Dado** quem gerencia, **Quando** cria uma trilha, **Então** ela nasce como rascunho, visível só para quem gerencia, e a pessoa escolhe o escopo, escreve nome e descrição.
2. **Dado** uma trilha da igreja, **Quando** se escolhem estudos, **Então** só os estudos publicados da igreja são oferecidos; numa trilha de ministério, os estudos publicados da igreja e os desse ministério.
3. **Dado** passos adicionados, **Quando** a pessoa usa "subir" e "descer" ou remove um passo, **Então** a ordem muda sem precisar arrastar, e dá para fazer tudo só com teclado.
4. **Dado** um passo, **Quando** a pessoa escreve uma observação curta opcional (por exemplo, "leia antes do encontro de sábado"), **Então** ela fica guardada com o passo e aparece ao leitor.
5. **Dado** uma trilha em rascunho, **Quando** a pessoa abre a prévia, **Então** vê a trilha exatamente como o leitor a verá, sem publicar.
6. **Dado** uma trilha sem passos, com nome vazio (ou só espaços) ou com estudo não publicado entre os passos, **Quando** tenta publicar, **Então** é recusado com mensagem que indica o problema; sem problemas, a trilha passa a "publicado".
7. **Dado** limites de 30 passos por trilha e de trilhas por escopo, **Quando** a pessoa tenta passá-los, **Então** é recusado com mensagem que diz o limite, e os limites aparecem na tela.
8. **Dado** a mesma trilha com um mesmo estudo adicionado duas vezes, **Quando** a pessoa tenta salvar, **Então** o app recusa e explica.

---

### História 2 - Quem gerencia mantém trilhas publicadas (Prioridade: P1)

Depois de publicada, a trilha pode ser editada, arquivada, reativada e excluída; mudanças simultâneas em dois aparelhos são avisadas sem perder o que foi escrito; mexer fora do próprio escopo é recusado.

**Por que esta prioridade**: trilhas vivas mudam; sem manutenção segura, o conteúdo fica desatualizado ou se perde.

**Teste Independente**: Editar trilha publicada (nome, descrição, ordem, passos), arquivar, reativar, excluir, editar em dois aparelhos ao mesmo tempo e tentar mexer fora do escopo pela tela e por acesso direto ao servidor.

**Cenários de Aceitação**:

1. **Dado** uma trilha publicada, **Quando** quem gerencia a edita, **Então** pode mudar nome, descrição, ordem e passos; antes de salvar a retirada de um passo, vê o aviso de que isso muda o progresso de quem já o concluiu.
2. **Dado** uma trilha, **Quando** quem gerencia a arquiva, **Então** ela some das listas dos leitores e dos totais, sem ser excluída; ao reativar, volta como estava.
3. **Dado** uma trilha, **Quando** quem gerencia pede para excluí-la, **Então** o app pede confirmação; confirmada, a trilha é excluída e os estudos e as conclusões continuam intactos.
4. **Dado** duas pessoas (ou dois aparelhos) editando a mesma trilha, **Quando** a segunda tenta salvar depois da primeira, **Então** o app avisa que a trilha mudou, pede para recarregar e não perde o que foi escrito.
5. **Dado** um líder de ministério, **Quando** tenta criar, editar, arquivar, excluir ou publicar uma trilha da igreja ou de outro ministério (pela tela ou por acesso direto ao servidor), **Então** é recusado.
6. **Dado** uma pessoa que não gerencia, **Quando** tenta qualquer alteração em trilhas por acesso direto ao servidor, **Então** é recusado.

---

### História 3 - O leitor segue uma trilha (Prioridade: P1)

Na aba "Trilhas", o leitor vê as trilhas que pode ler, com nome, descrição curta, número de passos e o progresso dele. Ao abrir uma trilha, vê os passos na ordem, o que já concluiu e o botão "Continuar". A ordem é só uma sugestão.

**Por que esta prioridade**: é o valor para quem estuda: saber por onde começar, o que vem depois e quanto já percorreu.

**Teste Independente**: Com uma pessoa fictícia que concluiu alguns estudos de uma trilha, conferir a lista, a trilha aberta, o "Continuar", a conclusão de passos fora de ordem e a trilha concluída.

**Cenários de Aceitação**:

1. **Dado** a aba "Trilhas", **Quando** o leitor a abre, **Então** vê as trilhas publicadas que pode ler, cada uma com nome, descrição curta, número de passos e o progresso dele ("3 de 6"), com texto e símbolo (nunca só cor).
2. **Dado** uma trilha aberta, **Quando** o leitor a vê, **Então** os passos aparecem na ordem, cada um com o título do estudo, a marca "Concluído" quando for o caso e a observação do passo, e há o botão "Continuar", que leva ao primeiro passo ainda não concluído.
3. **Dado** qualquer passo, **Quando** o leitor abre e conclui os estudos em qualquer ordem, **Então** nada é trancado e o progresso reflete as conclusões.
4. **Dado** que o leitor conclui um estudo na página do próprio estudo, **Quando** volta à trilha, **Então** a trilha mostra o resultado; a conclusão continua sendo feita só na página do estudo.
5. **Dado** que todos os passos disponíveis estão concluídos, **Quando** o leitor vê a trilha, **Então** aparece "Trilha concluída" com uma mensagem acolhedora, sem nota, sem certificado e sem ranking.
6. **Dado** um estudo que faz parte de trilhas que o leitor pode ler, **Quando** ele abre a página do estudo, **Então** vê um aviso discreto "Faz parte da trilha X (passo 3 de 6)" com o link para o próximo passo; se o estudo estiver em várias trilhas, o aviso mostra as trilhas, sem esconder o conteúdo do estudo.
7. **Dado** o leitor sem nenhuma trilha disponível, **Quando** abre a aba, **Então** a tela explica que ainda não há trilhas, em vez de ficar vazia.

---

### História 4 - A trilha acompanha as mudanças de estudos e de acesso (Prioridade: P1)

Passos cujo estudo volta a rascunho, é arquivado, excluído ou fica fora do alcance da pessoa deixam de aparecer e de contar; o progresso se ajusta sem perder nada guardado.

**Por que esta prioridade**: a trilha não pode mostrar nem contar o que a pessoa não pode ler, nem quebrar quando um estudo muda.

**Teste Independente**: Com contas fictícias, voltar a rascunho, arquivar, excluir estudos de uma trilha, tirar e devolver uma pessoa de um ministério, conferindo lista, progresso, textos e títulos mostrados.

**Cenários de Aceitação**:

1. **Dado** um passo cujo estudo voltou a rascunho, foi arquivado ou excluído, **Quando** o leitor vê a trilha, **Então** o passo some para ele e do cálculo, e o texto "N passos disponíveis" deixa isso claro.
2. **Dado** uma trilha em que todos os passos ficaram indisponíveis, **Quando** o leitor a vê, **Então** ela mostra que está sem passos disponíveis, em vez de "0 de 0".
3. **Dado** uma pessoa que perde acesso a um estudo (por exemplo, deixa o ministério), **Quando** vê a trilha, **Então** os passos desse estudo deixam de aparecer e de contar; se ela retornar, o progresso volta como estava.
4. **Dado** qualquer tela (lista, trilha aberta, aviso no estudo, totais), **Quando** o leitor a vê, **Então** nunca aparece o título de um estudo que ele não pode ler.
5. **Dado** quem gerencia, **Quando** vê uma trilha cujos passos ficaram indisponíveis (estudo em rascunho ou arquivado), **Então** vê quais passos estão indisponíveis e por quê, para poder corrigir.
6. **Dado** um estudo de uma trilha que é excluído, **Quando** isso acontece, **Então** só o passo correspondente deixa de existir; a trilha continua.

---

### História 5 - "Comece por aqui" na tela inicial (Prioridade: P2)

A administração marca uma única trilha da igreja como "Comece por aqui". Ela aparece como cartão na tela inicial de quem ainda não a concluiu, com o progresso e o botão "Continuar"; a pessoa pode dispensar o cartão.

**Por que esta prioridade**: ajuda quem chega a saber por onde começar sem precisar procurar; depende das histórias 1 e 3.

**Teste Independente**: Marcar uma trilha, ver o cartão com contas fictícias (com e sem trilha concluída), dispensar, mudar a trilha e conferir o que volta; arquivar a trilha e conferir que a marca sai.

**Cenários de Aceitação**:

1. **Dado** a administração, **Quando** marca uma trilha da igreja como "Comece por aqui", **Então** só uma trilha tem a marca de cada vez; marcar outra move a marca.
2. **Dado** uma trilha em rascunho ou arquivada, **Quando** a administração tenta marcá-la, **Então** é recusado; **Quando** uma trilha marcada é arquivada, **Então** a marca sai.
3. **Dado** a tela inicial de quem ainda não concluiu a trilha marcada, **Quando** ela é aberta, **Então** aparece o cartão com o nome da trilha, o progresso e o botão "Continuar", que leva à trilha em um toque.
4. **Dado** quem já concluiu a trilha, **Quando** abre a tela inicial, **Então** o cartão não aparece.
5. **Dado** o cartão, **Quando** a pessoa o dispensa, **Então** o app lembra isso no aparelho e o cartão não volta enquanto a trilha não mudar (conteúdo de passos, nome ou outra trilha marcada); dispensar não altera nenhum dado pessoal guardado no servidor.
6. **Dado** um líder de ministério, **Quando** tenta marcar "Comece por aqui", **Então** é recusado; só a administração marca.

---

### História 6 - A liderança vê só totais (Prioridade: P2)

Quem gerencia vê, na tela de gerenciamento, quantas pessoas concluíram a trilha e quantas podem lê-la, sem nomes, e só quando o grupo é grande o bastante.

**Por que esta prioridade**: ajuda a liderança a saber se a trilha é seguida, sem expor ninguém; depende das histórias 1 e 3.

**Teste Independente**: Com uma trilha fictícia de 24 pessoas com acesso e outra de 3, conferir o que a gestão vê e tentar obter nomes ou progresso individual por todos os caminhos.

**Cenários de Aceitação**:

1. **Dado** uma trilha com acesso para ao menos cinco pessoas, **Quando** quem gerencia abre a tela de gerenciamento, **Então** vê quantas concluíram e quantas podem lê-la (por exemplo, "7 de 24 concluíram"), sem nomes.
2. **Dado** uma trilha com menos de cinco pessoas com acesso, **Quando** quem gerencia a vê, **Então** o app não mostra o total e exibe "poucas pessoas para exibir totais".
3. **Dado** qualquer perfil de liderança ou administração, **Quando** tenta ver quem está fazendo ou concluiu uma trilha, o progresso individual de alguém ou um ranking, **Então** isso não existe nem pela tela nem por acesso direto ao servidor; a liderança também não escolhe pessoas para uma trilha.
4. **Dado** um líder de ministério, **Quando** vê totais, **Então** são apenas os das trilhas que gerencia.
5. **Dado** uma trilha arquivada, **Quando** os totais são calculados, **Então** ela não entra neles.
6. **Dado** a tela de gerenciamento, **Quando** é visitada, **Então** o total é obtido por consulta leve e é igual para todas as pessoas que podem vê-lo.

---

### História 7 - Privacidade: nada novo sobre pessoas (Prioridade: P1)

Trilhas não guardam nada novo sobre pessoas. Não existe inscrição, atribuição, "em preparação para o batismo" nem lista de participantes; o progresso é só o que já se pode derivar das conclusões de estudos, visível apenas para a própria pessoa.

**Por que esta prioridade**: estar num caminho como o do batismo é informação sensível de vida de fé; a constituição exige necessidade, transparência e controle do titular.

**Teste Independente**: Conferir o registro de dados pessoais, "Meus dados" e a cópia baixada (sem mudanças), a ausência de qualquer tabela ou coluna ligando pessoas a trilhas, a página de privacidade e o "dispensar" só no aparelho.

**Cenários de Aceitação**:

1. **Dado** a funcionalidade em operação, **Quando** se conferem os dados guardados, **Então** nenhuma tabela ou coluna liga uma pessoa a uma trilha, e o registro de dados pessoais e "Meus dados" continuam iguais; o app confirma isso por um teste automático.
2. **Dado** qualquer pessoa (inclusive liderança e administração), **Quando** tenta saber quem escolheu seguir uma trilha, **Então** não há como, por tela nem por acesso direto ao servidor.
3. **Dado** o cartão "Comece por aqui", **Quando** é dispensado, **Então** o fato fica só no aparelho, sem envio ao servidor.
4. **Dado** a página de privacidade, **Quando** lida, **Então** ganha uma frase explicando que o progresso nas trilhas é calculado a partir das conclusões já existentes, e nada além disso muda nela.
5. **Dado** o progresso calculado, **Quando** consultado, **Então** só a própria pessoa o obtém, para si.

---

### História 8 - Celular, computador, acessibilidade e desempenho (Prioridade: P2)

No celular, "Trilhas" é aba da área "Estudos", alcançável em até três toques; no computador, lista e passos convivem sem esticar as linhas; tudo funciona por teclado e leitor de tela; as consultas são leves.

**Por que esta prioridade**: qualidade de uso e acessibilidade; depende das histórias anteriores.

**Teste Independente**: Operar o fluxo no celular e no computador só com teclado e com leitor de tela, contar toques desde a tela inicial e medir a abertura da lista de trilhas e da área "Estudos".

**Cenários de Aceitação**:

1. **Dado** o celular, **Quando** a pessoa parte da tela inicial, **Então** chega à trilha em até três toques (atalho "Estudos", aba "Trilhas", a trilha); o cartão "Comece por aqui" leva à trilha em um toque.
2. **Dado** o computador, **Quando** a pessoa abre uma trilha, **Então** a lista de trilhas e os passos convivem sem esticar as linhas, com a barra de progresso e a lista de passos visíveis juntas.
3. **Dado** teclado, **Quando** a pessoa navega, **Então** tudo é operável com ordem de foco lógica; "subir" e "descer" substituem o arrastar.
4. **Dado** leitor de tela, **Quando** a pessoa percorre a trilha, **Então** a marca "Concluído" e a barra de progresso têm texto equivalente e não dependem de cor.
5. **Dado** a lista de trilhas e os progressos, **Quando** são calculados, **Então** o app usa consultas leves, sem carregar o conteúdo dos estudos.
6. **Dado** a página de um estudo e a área "Estudos", **Quando** abertas, **Então** não ficam mais de 10% mais lentas que antes da funcionalidade.

---

### Casos Limite

- Trilha publicada com um passo cujo estudo volta a rascunho: sai para os leitores; quem gerencia vê o passo marcado como indisponível; a trilha continua publicada.
- Estudo que está em várias trilhas: o aviso na página dele lista as trilhas, sem esconder o conteúdo.
- Estudo de ministério em trilha de ministério e pessoa que deixa o ministério: perde a trilha e os passos exclusivos; se voltar, tudo como estava.
- Todos os passos indisponíveis para uma pessoa: "sem passos disponíveis", nunca "0 de 0"; o cartão "Comece por aqui" não aparece para ela.
- Trilha marcada "Comece por aqui" é editada, arquivada ou excluída: arquivar ou excluir tira a marca; editar mantém a marca e faz o cartão voltar para quem o dispensou.
- Retirar um passo de trilha publicada: o aviso aparece antes de salvar; trilha que ficaria sem passos não pode continuar publicada.
- Duas pessoas que gerenciam a mesma trilha editam ao mesmo tempo: a segunda recebe o aviso de que a trilha mudou, sem perder o texto.
- Estudo excluído enquanto quem gerencia monta a trilha: ao salvar, o app explica que o estudo não está mais disponível.
- Nome só com espaços, descrição muito longa ou observação muito longa: recusados com mensagem que diz o limite.
- Pessoa sem acesso a nenhuma trilha: mensagem explicativa na aba.
- Trilha da igreja cujo estudo da igreja é transformado em estudo de ministério (se isso for possível): o passo deixa de ser válido e passa a indisponível para quem perde o acesso, sem mostrar título.
- Perda de conexão ao salvar uma trilha: falha explicada, nada guardado pela metade.
- Dispensar o cartão e depois limpar os dados do navegador: o cartão pode voltar; não há nenhum efeito no servidor.

## Requisitos *(obrigatório)*

### Requisitos Funcionais

**Criar e publicar**

- **RF-001**: Na área "Estudos" MUST existir a aba "Trilhas"; quem gerencia MUST poder criar uma trilha, que nasce como rascunho, escolhendo escopo (igreja ou ministério que gerencia), nome e descrição curta.
- **RF-002**: Quem gerencia MUST poder escolher os estudos entre os publicados que cabem no escopo: uma trilha da igreja só aceita estudos da igreja; uma trilha de ministério aceita estudos da igreja e estudos desse ministério.
- **RF-003**: Quem gerencia MUST poder ordenar os passos com "subir" e "descer" (sem exigir arrastar) e remover passos; um mesmo estudo MUST NOT aparecer duas vezes na mesma trilha, mas MAY aparecer em trilhas diferentes.
- **RF-004**: Cada passo MAY ter uma observação curta opcional, com limite de tamanho mostrado na tela.
- **RF-005**: Uma trilha MUST ter de 1 a 30 passos e cada escopo MUST ter um limite de trilhas; os limites MUST aparecer na tela e, ao passar deles, o pedido MUST ser recusado com mensagem que diz o limite.
- **RF-006**: O app MUST oferecer uma prévia que mostra a trilha exatamente como o leitor a verá, sem publicar.
- **RF-007**: Para publicar, o app MUST conferir que há ao menos um passo, que o nome está preenchido (não só espaços) e que todos os estudos incluídos estão publicados; se algo falhar, a mensagem MUST indicar o problema.

**Manter**

- **RF-008**: Depois de publicada, a trilha MUST poder ser editada (nome, descrição, ordem, passos); antes de salvar a retirada de um passo, quem gerencia MUST ver o aviso de que isso muda o progresso de quem já o concluiu.
- **RF-009**: Quem gerencia MUST poder arquivar e reativar uma trilha, e excluí-la com confirmação; excluir uma trilha MUST NOT excluir estudos nem conclusões.
- **RF-010**: Se a mesma trilha for alterada em dois aparelhos ao mesmo tempo, o app MUST avisar que ela mudou e pedir para recarregar, sem perder o que foi escrito.
- **RF-011**: Mexer em trilha fora do próprio escopo (ou sem permissão para gerenciar) MUST ser recusado pela tela e por acesso direto ao servidor, aplicado no banco e não só na interface.
- **RF-012**: Quem gerencia MUST ver, para cada passo, se o estudo está indisponível e por quê (rascunho ou arquivado); um estudo excluído simplesmente deixa de ser passo da trilha.

**Seguir**

- **RF-013**: Na aba "Trilhas", o leitor MUST ver as trilhas publicadas que pode ler, cada uma com nome, descrição curta, número de passos disponíveis e o progresso dele ("3 de 6"), com texto e símbolo (nunca só cor).
- **RF-014**: Ao abrir uma trilha, o leitor MUST ver os passos disponíveis na ordem, cada um com o título do estudo, a marca "Concluído" quando for o caso e a observação do passo, e um botão "Continuar" que leva ao primeiro passo ainda não concluído.
- **RF-015**: A ordem MUST ser apenas uma sugestão: nenhum estudo MUST ser trancado, e a pessoa MUST poder abrir e concluir qualquer passo em qualquer ordem.
- **RF-016**: Na página de um estudo que faz parte de trilhas que a pessoa pode ler, o app MUST mostrar um aviso discreto "Faz parte da trilha X (passo 3 de 6)" com link para o próximo passo; se o estudo estiver em várias trilhas, MUST mostrar as trilhas, sem esconder o conteúdo.
- **RF-017**: Quando todos os passos disponíveis estão concluídos, a trilha MUST mostrar "Trilha concluída" com mensagem acolhedora, sem nota, sem certificado e sem ranking.
- **RF-018**: O estudo MUST continuar sendo concluído como hoje, na própria página; a trilha MUST apenas mostrar o resultado, sem criar conclusão separada de trilha.
- **RF-019**: Passos cujo estudo voltou a rascunho, foi arquivado, excluído ou está fora do alcance da pessoa MUST sair da trilha para ela e do cálculo; o texto "N passos disponíveis" MUST deixar isso claro; com nenhum passo disponível, a trilha MUST mostrar que está sem passos, em vez de "0 de 0".
- **RF-020**: Ao recuperar o acesso a um estudo, o progresso MUST voltar como estava.
- **RF-021**: O app MUST NOT mostrar o título de um estudo que a pessoa não pode ler, nem dentro de uma trilha, nem em totais.

**Comece por aqui**

- **RF-022**: A administração MUST poder marcar uma única trilha da igreja como "Comece por aqui"; trilha em rascunho ou arquivada MUST NOT poder ser marcada; arquivar a trilha MUST tirar a marca; líderes de ministério MUST NOT marcar.
- **RF-023**: A trilha marcada MUST aparecer como cartão na tela inicial de quem ainda não a concluiu, com o progresso e o botão "Continuar"; o cartão MUST NOT aparecer para quem já a concluiu nem para quem não tem passos disponíveis.
- **RF-024**: A pessoa MUST poder dispensar o cartão; o app MUST lembrar isso no aparelho, e o cartão MUST NOT voltar enquanto a trilha não mudar; dispensar MUST NOT enviar nem guardar nada no servidor.

**Totais para a liderança**

- **RF-025**: Quem gerencia MUST ver, na tela de gerenciamento da trilha, quantas pessoas a concluíram e quantas podem lê-la (por exemplo, "7 de 24 concluíram"), sem nomes.
- **RF-026**: Para trilhas com menos de cinco pessoas com acesso, o app MUST NOT mostrar o total e MUST exibir "poucas pessoas para exibir totais"; trilhas arquivadas MUST NOT entrar nos totais.
- **RF-027**: A liderança MUST NOT ver quem está fazendo ou concluiu uma trilha, o progresso individual de ninguém nem qualquer ranking, e MUST NOT escolher pessoas para uma trilha; líderes de ministério MUST ver totais só das trilhas que gerenciam.
- **RF-028**: Os totais MUST ser obtidos por consulta leve e MUST ser iguais para todas as pessoas que podem vê-los.

**Privacidade**

- **RF-029**: Trilhas MUST NOT guardar nada novo sobre pessoas: não existe inscrição, atribuição, "em preparação para o batismo" nem lista de participantes; o progresso MUST ser derivado só das conclusões de estudos, obtido apenas pela própria pessoa, para si.
- **RF-030**: O registro de dados pessoais, "Meus dados" e a cópia baixada MUST permanecer sem mudança; um teste automático MUST confirmar que nada novo sobre pessoas foi criado.
- **RF-031**: A página de privacidade MUST ganhar apenas uma frase explicando que o progresso nas trilhas é calculado a partir das conclusões já existentes.

**Celular, computador e desempenho**

- **RF-032**: No celular, a pessoa MUST chegar a uma trilha em até três toques a partir da tela inicial (atalho "Estudos", aba "Trilhas", a trilha), e o cartão "Comece por aqui" MUST levar à trilha em um toque.
- **RF-033**: No computador, a lista de trilhas e os passos MUST conviver sem esticar as linhas, com a barra de progresso e a lista de passos visíveis juntas.
- **RF-034**: Tudo MUST ser operável por teclado com ordem de foco lógica; "Concluído" e a barra de progresso MUST ter texto equivalente para leitores de tela e MUST NOT depender de cor.
- **RF-035**: A lista de trilhas e os progressos MUST ser calculados por consultas leves, sem carregar o conteúdo dos estudos.
- **RF-036**: Dados reais MUST NOT entrar no repositório; testes e exemplos MUST usar apenas dados fictícios.

### Entidades Principais *(inclua se a funcionalidade envolver dados)*

- **Trilha**: nome, descrição curta, escopo (igreja ou um ministério), estado (rascunho, publicado, arquivado), marca "Comece por aqui" (só uma trilha da igreja por vez), datas. Conteúdo da igreja, não dado de pessoa.
- **Passo**: liga uma trilha a um estudo, com posição e observação curta opcional; um estudo não repete na mesma trilha.
- **Progresso na trilha**: valor derivado das conclusões de estudos da própria pessoa; não é guardado.
- **Total da trilha**: contagem agregada de pessoas que concluíram e que podem lê-la, sem identificar ninguém; só existe para trilhas com cinco ou mais pessoas com acesso.

## Critérios de Sucesso *(obrigatório)*

### Resultados Mensuráveis

- **CS-001**: Quem gerencia monta e publica uma trilha de 6 passos em menos de 5 minutos, no celular, sem arrastar nada.
- **CS-002**: A pessoa chega a uma trilha em no máximo 3 toques ou cliques a partir da tela inicial, no celular e no computador, e ao "Comece por aqui" em 1 toque.
- **CS-003**: 0 vezes o app mostra o título de um estudo que a pessoa não pode ler, em listas, trilhas abertas, avisos nos estudos e totais, em todos os cenários de mudança de acesso testados.
- **CS-004**: 100% das tentativas de alterar trilhas fora do escopo ou sem permissão (pela tela ou por acesso direto ao servidor) são recusadas.
- **CS-005**: 0 tabelas, colunas ou envios ao servidor guardam quem escolheu, está seguindo ou concluiu uma trilha; o registro de dados pessoais e "Meus dados" permanecem iguais.
- **CS-006**: Para trilhas com menos de cinco pessoas com acesso, 0 totais são exibidos; em nenhum caso a liderança consegue identificar quem concluiu.
- **CS-007**: 100% das trilhas concluídas ou sem passos aparecem com texto próprio ("Trilha concluída", "sem passos disponíveis"), e 0 vezes aparece "0 de 0".
- **CS-008**: A abertura da área "Estudos" e da página de um estudo não fica mais de 10% mais lenta que a de antes da funcionalidade.
- **CS-009**: 0 conflitos de edição simultânea perdem o texto escrito: 100% dos casos mostram o aviso e preservam o que foi digitado.
- **CS-010**: Todos os testes atuais continuam passando sem alteração.

## Premissas

- Esta funcionalidade parte do que já existe: estudos, conclusões de estudos (017), quiz, papéis, ministérios, tela inicial, "Meus dados", registro de dados pessoais e página de privacidade das funcionalidades 001 a 018.
- Trilhas são só para contas aprovadas; trilha para visitantes sem conta está fora do escopo (exigiria conteúdo público).
- O limite mínimo para exibir totais é de cinco pessoas com acesso, o mesmo da funcionalidade 017.
- O limite de trilhas por escopo (igreja, cada ministério) é definido no planejamento (valor inicial de 20) e mostrado na tela; os limites de tamanho de nome, descrição e observação também.
- "Cabe no escopo" segue a regra dos estudos: o ministério pode usar estudos da igreja e os seus; a igreja só usa os da igreja.
- Se o estudo de um passo mudar de escopo e deixar de caber, o passo deixa de ser válido para quem perde o acesso; quem gerencia vê o passo como indisponível.
- "Dispensar" o cartão é lembrado no aparelho por uma "assinatura" da trilha marcada (identificação mais a data da última alteração); mudar a trilha muda a assinatura e o cartão volta.
- Uma trilha publicada precisa manter ao menos um passo; retirar o último passo exige antes arquivá-la ou voltá-la a rascunho.
- O app ainda não é usado por pessoas reais; os testes usam apenas dados fictícios.
- Fora do escopo: inscrição ou atribuição de pessoas a trilhas, lista de participantes, certificados, notas, rankings, metas, lembretes, trilhas para visitantes, relatórios nominais e passos que não sejam estudos.
