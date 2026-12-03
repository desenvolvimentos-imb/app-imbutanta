# Especificação da Funcionalidade: Página Pública de Informativos

**Branch da Funcionalidade**: `008-pagina-publica-informativos`

**Criada em**: 2026-12-03

**Status**: Implementada

**Entrada**: Descrição do usuário: "Página pública de informativos: qualquer pessoa, sem criar conta nem fazer login, lê os informativos gerais que a igreja marcou como 'públicos', e esses informativos podem ser compartilhados por link (por exemplo, em grupos de mensagem). A página pública mostra somente o que foi publicado e marcado como público, e nada além disso."

## Objetivo

Permitir que qualquer pessoa, sem criar conta nem fazer login, leia os informativos gerais que a igreja marcou como "públicos", e que esses informativos possam ser compartilhados por link, por exemplo em grupos de mensagem. A página pública mostra somente o que foi publicado e marcado como público, e nada além disso.

Esta funcionalidade é a continuação da 007 (informativos): a marcação "público", que lá era apenas registrada, passa a ter efeito.

## Definições

- **Informativo público**: informativo geral que está publicado, marcado como "público" e dentro da validade (não arquivado).
- **Visitante**: qualquer pessoa que acessa a página pública, com ou sem conta no app.
- **Link público**: endereço permanente de um informativo público, que pode ser compartilhado.
- **Página pública**: a página "Informativos" acessível sem login, que lista os informativos públicos. Não se confunde com a tela "Informativos" de dentro do app, que é só para membros.
- **Administrador**: quem pode marcar um informativo geral como "público" (regra da funcionalidade 007) e, agora, copiar o link público.

## Cenários de Usuário e Testes *(obrigatório)*

### História 1 - Visitante lê a lista de informativos públicos (Prioridade: P1)

Qualquer pessoa abre a página pública "Informativos" no celular, sem login, e vê os informativos públicos, do mais recente para o mais antigo, com os fixados no topo. Se houver mais de dez, carrega mais sob demanda.

**Por que esta prioridade**: é o valor principal da funcionalidade: a igreja passa a ter uma vitrine aberta a quem ainda não é membro, sem exigir cadastro.

**Teste Independente**: Pode ser testada com informativos públicos criados diretamente para o teste, abrindo a página em um navegador sem nenhuma sessão iniciada.

**Cenários de Aceitação**:

1. **Dado** que existem informativos públicos, **Quando** abro a página pública sem estar logado, **Então** vejo a lista deles, sem que o app peça login ou cadastro.
2. **Dado** que há informativos públicos fixados e não fixados, **Quando** abro a lista, **Então** os fixados aparecem no topo e, dentro de cada grupo, o mais recentemente publicado vem primeiro.
3. **Dado** um item da lista, **Quando** o observo, **Então** vejo o título, a data de publicação, um trecho do texto sem formatação e, se houver, a imagem em tamanho reduzido.
4. **Dado** um item da lista, **Quando** observo o que é exibido, **Então** não vejo quem o criou, nenhum ministério, nenhuma marcação interna (como "público" ou a situação) e nenhum dado de membros.
5. **Dado** que há mais de dez informativos públicos, **Quando** abro a página, **Então** vejo os dez primeiros na ordem descrita e uma ação "Carregar mais" que traz os dez seguintes, sem repetir nem pular itens.
6. **Dado** que não há nenhum informativo público, **Quando** abro a página, **Então** vejo uma mensagem amigável dizendo que não há informativos no momento, em vez de uma tela vazia ou quebrada.
7. **Dado** a página pública, **Quando** olho o topo, **Então** vejo o nome da igreja e um botão "Entrar" para os membros.
8. **Dado** que estou em um celular com conexão móvel comum, **Quando** abro a página, **Então** o texto aparece rapidamente e as imagens são carregadas sob demanda, sem travar a leitura.

---

### História 2 - Visitante abre o informativo completo e o link público (Prioridade: P1)

Ao tocar em um item da lista, ou ao abrir um link recebido, o visitante lê o informativo completo. Se o informativo não estiver público (nunca foi, ou deixou de ser), vê sempre a mesma mensagem amigável, sem pistas sobre sua existência.

**Por que esta prioridade**: o compartilhamento por link é o principal uso pretendido; sem a leitura completa e a proteção dos não públicos, a página não cumpre o objetivo nem a promessa de privacidade.

**Teste Independente**: Pode ser testada abrindo, sem login, o link de um informativo público e os de informativos em cada situação não pública.

**Cenários de Aceitação**:

1. **Dado** a lista pública, **Quando** toco em um item, **Então** abre o informativo completo com título, data de publicação, texto com a formatação original (parágrafos, negrito, listas e links) e, se houver, a imagem em tamanho de leitura com sua descrição disponível para leitores de tela.
2. **Dado** um informativo público que foi editado depois de publicado, **Quando** o abro, **Então** vejo "editado em" com a data da última edição de conteúdo; **Dado** que nunca foi editado, **Então** a indicação não aparece.
3. **Dado** o informativo completo, **Quando** o observo, **Então** não vejo autor, ministério nem qualquer dado de membros.
4. **Dado** o link público de um informativo público, **Quando** qualquer pessoa o abre, com ou sem conta, **Então** vê o informativo completo, e o endereço é o mesmo enquanto o informativo existir.
5. **Dado** um link de rascunho, de informativo de ministério, de geral não marcado como "público", de arquivado, de vencido ou de excluído, **Quando** o abro, **Então** vejo a mesma mensagem amigável "informativo não disponível", e uma opção para ver os informativos públicos.
6. **Dado** um link de um informativo que nunca existiu (endereço inventado ou digitado errado), **Quando** o abro, **Então** vejo a mesma mensagem, de modo que não é possível distinguir "não existe" de "existe, mas não é público".
7. **Dado** que o texto tem links, **Quando** toco em um deles, **Então** o endereço abre sem tirar o visitante da página de forma inesperada (em nova aba ou janela).
8. **Dado** que a imagem falha ao carregar, **Quando** leio o informativo, **Então** o texto continua legível e a descrição da imagem continua disponível.
9. **Dado** que a conexão falha ao abrir a lista ou um informativo, **Quando** isso acontece, **Então** vejo uma mensagem em português e uma ação para tentar de novo, sem erro técnico.

---

### História 3 - Administrador publica como público e copia o link (Prioridade: P1)

O administrador marca um informativo geral como "público", confirma o aviso de que ele ficará visível na internet a qualquer pessoa e, na tela "Gerenciar informativos", usa "Copiar link público" para compartilhá-lo.

**Por que esta prioridade**: sem a marcação consciente e o link, não há o que compartilhar; o aviso protege a igreja de expor algo sem querer.

**Teste Independente**: Pode ser testada com uma conta de administrador marcando informativos e copiando links, e conferindo em um navegador sem login o que aparece.

**Cenários de Aceitação**:

1. **Dado** que sou administrador e marco "público" em um informativo geral (na criação ou na edição), **Quando** peço para salvar, **Então** o aviso diz que o informativo fica visível na internet, a qualquer pessoa, assim que for publicado, e continua recomendando não incluir dados pessoais; a marcação só é registrada depois que eu confirmo.
2. **Dado** um informativo geral **já publicado**, **Quando** o marco como "público" e confirmo, **Então** o aviso deixa claro que ele passa a aparecer na página pública, e ele passa a aparecer lá em até cinco minutos.
3. **Dado** um informativo geral em **rascunho** marcado como "público", **Quando** o consulto na página pública, **Então** ele não aparece; **Quando** o publico, **Então** passa a aparecer em até cinco minutos.
4. **Dado** a tela "Gerenciar informativos", **Quando** observo um informativo público que está publicado, **Então** vejo a ação "Copiar link público"; ao usá-la, o link vai para a área de transferência e o app confirma ("Link copiado").
5. **Dado** que o dispositivo não permite copiar automaticamente, **Quando** uso "Copiar link público", **Então** o app mostra o link em um campo para que eu o copie à mão.
6. **Dado** um informativo em rascunho, arquivado, vencido, de ministério ou não marcado como "público", **Quando** vejo suas ações, **Então** "Copiar link público" não é oferecida.
7. **Dado** que sou líder ou membro sem papel de administrador, **Quando** vejo a tela de gestão, **Então** "Copiar link público" não é oferecida (só administradores marcam "público").
8. **Dado** um link copiado, **Quando** o informativo é editado (título, texto ou imagem), **Então** o mesmo link continua válido e mostra o conteúdo atualizado.
9. **Dado** um informativo que deixou de ser público e voltou a ser (por exemplo, desmarcado e marcado de novo, ou arquivado e publicado de novo), **Quando** abro o link antigo, **Então** ele volta a funcionar, pois o endereço é permanente.

---

### História 4 - Informativo que deixa de ser público some da página e do link (Prioridade: P1)

Quando a igreja retira um informativo da vitrine pública, ele deixa de ser visto por qualquer pessoa, rapidamente, na lista, no link e na imagem.

**Por que esta prioridade**: é a garantia de controle da igreja sobre o que está aberto na internet; uma retirada que demora ou falha é um risco de privacidade.

**Teste Independente**: Pode ser testada deixando de ser público um informativo de cada forma possível e conferindo, sem login, a lista, o link e a imagem.

**Cenários de Aceitação**:

1. **Dado** um informativo público, **Quando** o administrador remove a marcação "público", **Então** em até cinco minutos ele sai da página pública, seu link passa a mostrar "informativo não disponível" e sua imagem deixa de poder ser aberta sem login.
2. **Dado** um informativo público, **Quando** ele é arquivado, **Então** o mesmo ocorre em até cinco minutos.
3. **Dado** um informativo público com validade, **Quando** termina o dia da validade, **Então** o mesmo ocorre em até cinco minutos depois da virada para arquivado.
4. **Dado** um informativo público, **Quando** é excluído, **Então** o mesmo ocorre em até cinco minutos, e a imagem deixa de existir.
5. **Dado** um informativo público, **Quando** ele deixa de estar publicado por qualquer outro motivo (por exemplo, volta a rascunho), **Então** o mesmo ocorre em até cinco minutos.
6. **Dado** que um visitante está lendo um informativo e ele deixa de ser público, **Quando** o visitante atualiza a página ou abre o link de novo (após o prazo), **Então** vê "informativo não disponível".
7. **Dado** que um visitante já carregou a primeira página da lista, **Quando** pede "Carregar mais" e a lista mudou, **Então** vê apenas informativos públicos válidos, sem erro e sem exibir os que deixaram de ser públicos.

---

### História 5 - Prévia do link em aplicativos de mensagem (Prioridade: P2)

Ao colar um link público em um aplicativo de mensagem, aparece uma prévia com o título, um trecho do texto e a imagem do informativo, quando houver.

**Por que esta prioridade**: torna o compartilhamento atraente e reconhecível, mas o link já funciona sem a prévia.

**Teste Independente**: Pode ser testada colando links públicos e não públicos em aplicativos de mensagem (ou em verificadores de prévia) e conferindo o que é mostrado.

**Cenários de Aceitação**:

1. **Dado** o link de um informativo público com imagem, **Quando** o colo em um aplicativo de mensagem, **Então** a prévia mostra o título, um trecho do texto sem formatação e a imagem do informativo.
2. **Dado** um informativo público sem imagem, **Quando** colo o link, **Então** a prévia mostra título e trecho, sem imagem quebrada.
3. **Dado** o link de um informativo que não está público, **Quando** o colo em um aplicativo de mensagem, **Então** a prévia é genérica (nome da igreja e aviso de indisponível) e não revela título, trecho ou imagem.
4. **Dado** a prévia de qualquer link, **Quando** a observo, **Então** ela contém somente conteúdo público: nunca autor, ministério ou dados de membros.
5. **Dado** a página que lista os informativos públicos, **Quando** colo o endereço dela, **Então** a prévia identifica a igreja e a página de informativos.

---

### História 6 - Entradas e saídas entre a página pública e o app (Prioridade: P2)

Os membros chegam à página pública pela tela de entrada e voltam ao app por ela; quem já está logado continua a ver a página como visitante.

**Por que esta prioridade**: conecta os dois mundos, mas a página funciona sozinha sem isso.

**Teste Independente**: Pode ser testada partindo da tela de entrada, da página pública sem sessão e da página pública com sessão ativa.

**Cenários de Aceitação**:

1. **Dado** a tela de entrada do app, **Quando** a observo, **Então** há um link "Ver informativos públicos" que leva à página pública.
2. **Dado** a página pública, **Quando** toco no botão "Entrar", **Então** vou para a tela de entrada do app.
3. **Dado** que já estou logado, **Quando** abro a página pública (por link ou pelo endereço), **Então** a vejo exatamente como um visitante, sem conteúdo extra e sem informativos de ministérios, e tenho um atalho "Ir para o app" em vez do botão "Entrar".
4. **Dado** que minha conta está pendente de aprovação ou foi recusada ou removida, **Quando** abro a página pública, **Então** vejo-a normalmente como visitante.
5. **Dado** que sou administrador logado e abro o link de um informativo não público, **Quando** a página carrega, **Então** vejo a mesma mensagem de "informativo não disponível" que um visitante (a página pública não revela nada por causa do papel de quem acessa).

---

### Casos Limite

- **Endereço do informativo com identificador mal formado ou inventado**: mostra a mesma mensagem de "informativo não disponível", sem erro técnico.
- **Informativo público que vence (validade) no dia**: continua visível até o fim do dia da validade, no fuso de São Paulo, e depois some em até cinco minutos.
- **Informativo público desmarcado e marcado de novo**: o mesmo link volta a funcionar.
- **Informativo público com imagem que deixa de ser público**: a imagem deixa de poder ser aberta sem login em até cinco minutos, mesmo por quem souber o endereço dela.
- **Informativos públicos já existentes quando a funcionalidade for liberada**: os que já estavam publicados e marcados como "público" passam a aparecer na página assim que ela existir, como a 007 já avisava ao marcá-los; convém que o administrador os revise antes de liberar.
- **Informativo público que contém dados pessoais por descuido**: o texto é de responsabilidade de quem publica; a mesma retirada rápida (até cinco minutos) serve de remédio.
- **Texto com conteúdo executável colado**: nada é executado na página pública, em nenhum momento.
- **Muitos acessos de uma vez** (um link publicado em vários grupos de mensagem): a página continua disponível sem pedir nada ao visitante.
- **Aplicativo de mensagem que guardou a prévia antiga**: a prévia já gerada por aplicativos de terceiros pode continuar visível a quem a recebeu; o app garante apenas que a prévia nova não revela conteúdo não público.
- **Visitante em conexão lenta**: o texto aparece antes das imagens, que carregam sob demanda.
- **Lista pública que tem apenas informativos fixados**: todos aparecem, em ordem, dentro da paginação normal.
- **Mais de um informativo público com a mesma data**: a ordem entre eles é estável, sem repetir nem pular itens ao carregar mais.

## Requisitos *(obrigatório)*

### Requisitos Funcionais

**Página pública e lista**

- **RF-001**: O app MUST oferecer uma página pública "Informativos", acessível sem login, em um endereço curto, estável e fácil de divulgar, distinto da tela "Informativos" de dentro do app.
- **RF-002**: A página MUST listar os informativos públicos do mais recente para o mais antigo (pela data da primeira publicação), com os fixados no topo.
- **RF-003**: Cada item da lista MUST mostrar o título, a data de publicação, um trecho do texto sem formatação (cerca de 160 caracteres) e, se houver, a imagem em tamanho reduzido. Ao tocar no item, MUST abrir o informativo completo.
- **RF-004**: A lista MUST ser paginada: mostra os dez mais recentes (respeitando a ordem do RF-002) e MUST permitir carregar mais, sem repetir nem pular itens.
- **RF-005**: Quando não houver informativos públicos, a página MUST mostrar uma mensagem amigável, e não uma tela vazia ou com erro.
- **RF-006**: O topo da página MUST mostrar o nome da igreja e um botão "Entrar" que leva à tela de entrada do app.

**Informativo completo e link público**

- **RF-007**: O informativo completo MUST mostrar título, data de publicação, texto com a formatação original (parágrafos, negrito, listas e links) e, se houver, a imagem em tamanho de leitura com sua descrição disponível para leitores de tela. MUST mostrar "editado em" com a data da última edição de conteúdo apenas quando houver edição.
- **RF-008**: Todo informativo público MUST ter um link público permanente: o mesmo endereço enquanto o informativo existir, sem mudar quando o conteúdo for editado, e voltando a funcionar se o informativo deixar de ser público e voltar a ser.
- **RF-009**: A página pública MUST NOT mostrar quem criou o informativo, o ministério, a situação, a marcação "público", a validade, nem qualquer dado de membros. A pessoa logada MUST ver a página exatamente como um visitante.
- **RF-010**: Os links dentro do texto MUST abrir sem tirar o visitante da página de forma inesperada (em nova aba ou janela).

**O que aparece e o que nunca aparece**

- **RF-011**: A página pública, o link público e a imagem MUST dar acesso apenas a informativos públicos: gerais, publicados, marcados como "público" e dentro da validade.
- **RF-012**: Nunca MUST aparecer, em nenhum lugar acessível sem login: rascunho, informativo de ministério, informativo geral não marcado como "público", informativo arquivado ou fora da validade, e informativo excluído.
- **RF-013**: Quando alguém abre o link de um informativo que não está público (porque nunca foi, deixou de ser, foi excluído ou nunca existiu), a página MUST mostrar a mesma mensagem amigável de "informativo não disponível", com a mesma aparência e resposta em todos os casos, sem indicar se o informativo existe ou não.
- **RF-014**: As imagens de informativos que não estão públicos MUST continuar protegidas e MUST NOT poder ser abertas sem login, nem por quem souber o endereço da imagem. A imagem de um informativo público MUST poder ser vista sem login, apenas enquanto ele for público.
- **RF-015**: Quando um informativo deixa de ser público (marcação removida, arquivado, vencido, excluído ou voltando a rascunho), ele MUST deixar de aparecer na lista, no link e na imagem em no máximo cinco minutos.
- **RF-016**: Ao marcar como "público" um informativo geral que já está publicado, o app MUST pedir confirmação deixando claro que ele passará a aparecer na página pública, e ele MUST passar a aparecer em até cinco minutos. Um informativo marcado como "público" ainda em rascunho MUST aparecer somente depois de publicado.
- **RF-017**: Edições de conteúdo (título, texto, imagem) de um informativo público MUST aparecer na página e no link em até cinco minutos.

**Compartilhamento**

- **RF-018**: Na tela "Gerenciar informativos", os administradores MUST ter a ação "Copiar link público" nos informativos públicos que estão publicados. Ao usá-la, o app MUST copiar o link e confirmar; se o dispositivo não permitir a cópia automática, MUST mostrar o link para cópia manual. A ação MUST NOT ser oferecida em rascunhos, arquivados, vencidos, informativos de ministério ou não marcados como "público", nem a quem não é administrador.
- **RF-019**: Ao colar o link de um informativo público em um aplicativo de mensagem, a prévia MUST mostrar o título, um trecho do texto sem formatação e a imagem do informativo, quando houver. A prévia MUST conter apenas conteúdo público.
- **RF-020**: Para um link que não esteja público, a prévia MUST ser genérica e MUST NOT revelar título, trecho, imagem nem se o informativo existe.
- **RF-021**: O aviso exibido ao marcar um informativo como "público" MUST passar a dizer que ele fica visível na internet, a qualquer pessoa, assim que for publicado, e MUST continuar recomendando não incluir dados pessoais. O app MUST registrar a marcação somente após a confirmação.

**Entradas e saídas**

- **RF-022**: A tela de entrada do app MUST ter um link "Ver informativos públicos" que leva à página pública.
- **RF-023**: Quem já está logado e abre a página pública MUST continuar a vê-la como visitante e MUST ter um atalho "Ir para o app" no lugar do botão "Entrar".

**Privacidade e segurança**

- **RF-024**: A página pública MUST NOT pedir cadastro, MUST NOT coletar dados dos visitantes e MUST NOT usar rastreamento nem cookies de acompanhamento. O app MUST NOT registrar quem leu cada informativo nem contar acessos por pessoa.
- **RF-025**: O texto dos informativos MUST ser exibido de forma segura: nenhum conteúdo executável (scripts, ações embutidas em elementos, incorporações de outras páginas, links que executem código) MUST ser interpretado na página pública, mesmo que tenha sido gravado antes.
- **RF-026**: O acesso sem login MUST ser o mais restrito possível: MUST se limitar a ler informativos públicos e, deles, somente o que a página pública exibe (RF-003, RF-007 e RF-019). O acesso sem login MUST NOT abrir leitura geral dos dados já existentes (informativos, ministérios, pessoas, escalas, disponibilidade), nem por consulta direta, e MUST NOT permitir qualquer alteração.
- **RF-027**: Visitantes MUST NOT conseguir ler, por nenhum meio (tela, endereço direto da página ou da imagem, ou consulta direta ao servidor), rascunho, informativo de ministério, informativo geral não público, arquivado ou vencido, nem a imagem de um informativo não público.
- **RF-028**: Falhas (conexão, indisponibilidade) MUST ser informadas em português, de forma amigável, com a opção de tentar de novo, e MUST NOT expor erros técnicos nem detalhes internos.

**Uso no celular e acessibilidade**

- **RF-029**: A página pública MUST ser pensada primeiro para celular, carregar rápido em conexão móvel comum e atender aos mesmos requisitos de acessibilidade do restante do app (contraste, tamanho de texto, navegação por teclado e leitor de tela, estrutura de títulos e descrição das imagens).
- **RF-030**: Datas MUST ser exibidas no formato brasileiro e no fuso de São Paulo.

### Entidades Principais

- **Informativo público**: visão pública de um informativo geral que está publicado, marcado como "público" e dentro da validade. Atributos expostos: título, texto formatado, imagem com descrição, data da primeira publicação e data da última edição de conteúdo; a posição "fixado" influencia só a ordem. Não expõe autor, ministério, situação, validade nem a marcação "público".
- **Link público**: endereço permanente de um informativo público. Identifica um único informativo e continua o mesmo ao longo da vida dele.
- **Visitante**: quem acessa a página sem login; não é registrado nem identificado.
- **Informativo** (já existente, funcionalidade 007): fonte dos dados; a marcação "público", a situação, a validade e a fixação já existem e definem o que é público.
- **Igreja**: seu nome aparece no topo da página pública e na prévia dos links.

## Critérios de Sucesso *(obrigatório)*

### Resultados Mensuráveis

- **CS-001**: Quem recebe um link público abre o informativo completo com 1 toque, sem login, e quem chega à página pública abre qualquer informativo em até 2 toques.
- **CS-002**: A lista pública fica utilizável em até 3 segundos em conexão móvel comum, mesmo com 200 informativos públicos.
- **CS-003**: Em 100% das tentativas de acesso fora das regras, sem login (rascunho, informativo de ministério, geral não público, arquivado, vencido, excluído, inexistente, e imagem de informativo não público, por tela ou por endereço direto), o acesso é recusado e nenhum conteúdo é revelado.
- **CS-004**: Em 100% dos casos de informativo que deixa de ser público (marcação removida, arquivado, vencido, excluído, voltando a rascunho), ele some da lista, do link e da imagem em até 5 minutos.
- **CS-005**: Um administrador copia o link público de um informativo em até 2 toques a partir da tela "Gerenciar informativos".
- **CS-006**: Em pelo menos o principal aplicativo de mensagem usado pela igreja, a prévia de um link público mostra título, trecho e imagem (quando houver), e a de um link não público não mostra nenhum deles.
- **CS-007**: Em 100% das visitas, a página não grava dados de acompanhamento do visitante nem os envia a terceiros.
- **CS-008**: Em 100% das amostras de conteúdo executável gravadas em informativos públicos, nada é executado ao ler a lista ou o informativo.
- **CS-009**: Nenhuma consulta feita sem login consegue obter dado além do que a página pública exibe de informativos públicos; os dados já existentes (pessoas, ministérios, escalas, disponibilidade, informativos não públicos) continuam inacessíveis.
- **CS-010**: A página pública não tem falhas críticas de acessibilidade (WCAG AA) nas verificações de contraste, teclado e leitor de tela.
- **CS-011**: Em um teste com pessoas de fora da igreja, todas conseguem abrir um link recebido e ler o informativo sem ajuda e sem cadastro.

## Premissas

- Esta funcionalidade depende das funcionalidades 001 (login e papéis) e 007 (informativos), já entregues; a marcação "público", a fixação, a validade e a situação vêm da 007.
- O nome da igreja exibido no topo é "Igreja Metodista no Butantã". O endereço exato da página pública e dos links é definido no planejamento, respeitando o RF-001 e a permanência do RF-008.
- "Cinco minutos" é o tempo máximo para qualquer mudança (tornar público, deixar de ser público, editar) aparecer na página pública, no link e na imagem. Não é exigida atualização instantânea.
- As edições de conteúdo e a mudança de "fixado" também aparecem na página em até cinco minutos.
- A data exibida é a da primeira publicação (a mesma da lista de dentro do app); voltar a publicar um arquivado mantém essa data (regra da 007).
- A 007 não oferece voltar um informativo publicado a rascunho; a regra "voltando a rascunho" vale caso isso passe a existir.
- Só informativos gerais podem ser públicos (regra da 007); logo, a página pública nunca mostra informativos de ministério.
- O trecho do texto tem cerca de 160 caracteres, sem formatação, como na 007.
- A página pública não mostra a indicação "Novo" nem a posição "fixado" como rótulo; o fixado só define a ordem.
- As prévias já geradas por aplicativos de mensagem de terceiros e as cópias guardadas fora do controle do app (por exemplo, capturas de tela) não podem ser recolhidas; o app garante apenas o que ele próprio serve.
- Informativos públicos já publicados quando a funcionalidade for liberada passam a aparecer na página; a 007 já avisava os administradores disso ao marcar "público". Recomenda-se que o administrador os revise antes de liberar (a tela de gestão já exibe a marcação "público").
- Não fazem parte desta funcionalidade: busca ou filtros na página pública, comentários, curtidas, inscrição ou notificações, contagem de acessos, informativos de ministério na página pública e idiomas além do português do Brasil.
- Custo zero: a página aberta ao público deve operar dentro dos limites do plano gratuito, e o plano deve registrar esses limites e o que acontece ao ultrapassá-los (princípio VI da constituição); a imagem de informativos públicos, servida sem login, conta nesse limite.
- Dados mínimos (princípio V): a página não coleta nenhum dado do visitante; o acesso sem login é restrito pelo servidor, e não apenas pela tela.
- O texto dos informativos é de responsabilidade de quem os publica; o app não verifica o conteúdo além de descartar o que for executável.
