# Especificação da Funcionalidade: Estudos

**Branch da Funcionalidade**: `010-estudos-texto-video-fotos`

**Criada em**: 2026-12-04

**Status**: Implementada

**Entrada**: Descrição do usuário: "Estudos: permitir que a igreja e os ministérios publiquem estudos para os membros lerem, assistirem e consultarem no celular, combinando texto, vídeos e fotos em um só lugar. Os estudos são conteúdo de formação e ficam disponíveis apenas para quem tem conta aprovada."

## Objetivo

Permitir que a igreja e os ministérios publiquem estudos que os membros leem, assistem e consultam no celular, combinando texto, vídeos e fotos em um só lugar. Os estudos são conteúdo de formação e ficam disponíveis apenas para quem tem conta aprovada: nada de um estudo aparece a visitantes, nem na página pública.

## Definições

- **Estudo**: uma publicação com título, resumo e um conteúdo composto por blocos, com uma imagem de capa opcional.
- **Bloco**: uma parte do conteúdo de um estudo. Há três tipos: **texto**, **vídeo** e **fotos**. Um estudo pode ter vários blocos, de tipos misturados, em uma ordem definida por quem o criou.
- **Escopo**: "geral" (da igreja) ou "de um ministério", como nos informativos. O escopo é definido na criação e não muda depois; para mudar, cria-se outro estudo.
- **Estado**: "rascunho" (só quem gerencia o vê), "publicado" (os leitores o veem) ou "arquivado" (sai da lista principal, mas continua consultável por quem pode lê-lo).
- **Leitor**: qualquer pessoa logada com conta aprovada.
- **Quem gerencia um estudo**: os administradores (todos os estudos) e, nos estudos de um ministério, os líderes desse ministério.
- **Quem pode ler um estudo publicado ou arquivado**: os administradores (todos) e os demais leitores, apenas nos estudos gerais e nos dos ministérios de que participam ou que lideram. Rascunhos só são vistos por quem gerencia o escopo do estudo.

## Cenários de Usuário e Testes *(obrigatório)*

### História 1 - Leitor encontra e lê um estudo de texto (Prioridade: P1)

O leitor abre a área "Estudos" a partir da tela inicial, vê os estudos que pode ler, filtra ou busca e abre um deles para ler. Os cenários desta história usam estudos só com blocos de texto; vídeos e fotos têm histórias próprias.

**Por que esta prioridade**: é o valor principal da funcionalidade: o conteúdo de formação passa a estar sempre à mão no celular, e só para quem tem conta aprovada.

**Teste Independente**: Pode ser testada com estudos de texto já publicados (criados diretamente para o teste) e leitores de perfis diferentes navegando pela lista e pela leitura, sem usar nenhuma tela de gestão.

**Cenários de Aceitação**:

1. **Dado** que estou logado com conta aprovada, **Quando** olho a tela inicial, **Então** vejo um atalho "Estudos"; **Quando** toco nele, **Então** abre a lista de estudos (um toque), e a partir da lista abro qualquer estudo com mais um toque.
2. **Dado** que sou participante do ministério A e não participo do ministério B, **Quando** abro "Estudos", **Então** vejo os estudos gerais publicados e os do ministério A, e não vejo nenhum do ministério B nem rascunhos de qualquer escopo.
3. **Dado** a lista de estudos, **Quando** a observo, **Então** os estudos aparecem do mais recente para o mais antigo (pela data de publicação), cada um com capa (se houver), título, resumo, escopo (geral ou nome do ministério) e data de publicação.
4. **Dado** um estudo publicado há sete dias ou menos, **Quando** vejo a lista, **Então** ele traz a indicação "Novo"; **Quando** passam mais de sete dias, **Então** a indicação some.
5. **Dado** que participo de dois ministérios, **Quando** uso o filtro, **Então** posso escolher "Todos" (padrão), "Da igreja" ou um dos meus ministérios, e a lista mostra apenas o escolhido.
6. **Dado** a lista de estudos, **Quando** digito parte do título na busca, **Então** a lista mostra só os estudos cujo título contém o que digitei, sem diferenciar maiúsculas de minúsculas nem acentos; a busca pode ser combinada com o filtro de escopo.
7. **Dado** que há mais de dez estudos que posso ler, **Quando** abro a lista, **Então** vejo os dez mais recentes e um botão para carregar mais, que traz os dez seguintes a cada toque, até acabar.
8. **Dado** que não há estudos que eu possa ler (ou nenhum atende à busca), **Quando** abro a lista, **Então** vejo uma mensagem amigável, e não uma tela vazia ou quebrada.
9. **Dado** a lista de estudos, **Quando** toco em um item, **Então** abre a página completa com título, escopo, data de publicação, "editado em" com a data (se o conteúdo foi alterado depois de publicado) e os blocos na ordem definida por quem criou.
10. **Dado** um bloco de texto, **Quando** o leio, **Então** vejo títulos, negrito, itálico, listas e links com a formatação escolhida; ao tocar em um link, o endereço abre sem tirar a pessoa do app de forma inesperada (em nova aba ou janela).
11. **Dado** que sou administrador, **Quando** abro "Estudos", **Então** vejo todos os estudos publicados e não arquivados, gerais e de todos os ministérios, e o filtro oferece cada ministério ativo.
12. **Dado** que não estou logado, **Quando** tento abrir a lista de estudos ou o endereço de um estudo, **Então** sou direcionado para a tela de entrada e nenhum conteúdo é mostrado; e **Quando** abro a página pública da igreja, **Então** nenhum estudo aparece nela.
13. **Dado** que minha conta ainda está pendente de aprovação (ou foi recusada), **Quando** tento acessar estudos, **Então** não vejo nenhum.
14. **Dado** que sou participante do ministério A, **Quando** abro por endereço direto um estudo do ministério B, um rascunho ou um estudo que não existe, **Então** vejo exatamente a mesma mensagem de "estudo não disponível", sem nenhuma indicação de que ele exista.
15. **Dado** um estudo excluído enquanto eu o lia, **Quando** tento abri-lo de novo ou atualizar, **Então** vejo a mensagem de "estudo não disponível".

---

### História 2 - Quem gerencia cria, edita, pré-visualiza e publica um estudo (Prioridade: P1)

Quem gerencia cria um estudo (nasce como rascunho), escolhe o escopo, escreve título e resumo, monta o conteúdo com blocos de texto, reordena e remove blocos, vê uma prévia de como os leitores verão o estudo e publica. Depois de publicado, pode editá-lo. Os blocos de texto vêm primeiro; vídeos e fotos são acrescentados nas Histórias 4 e 5.

**Por que esta prioridade**: sem criar e publicar não há o que ler.

**Teste Independente**: Pode ser testada por um administrador (ou líder) que cria um estudo com dois blocos de texto, reordena, visualiza a prévia, publica e depois o edita, conferindo em seguida, com uma conta de leitor, que ele aparece na lista e na leitura.

**Cenários de Aceitação**:

1. **Dado** que lidero apenas o ministério X, **Quando** crio um estudo, **Então** o escopo já vem definido como o ministério X e não posso escolher outro; **Dado** que lidero X e Y, **Então** escolho entre os dois; **Dado** que sou administrador, **Então** escolho entre "geral" e qualquer ministério ativo.
2. **Dado** que estou criando um estudo, **Quando** deixo o título ou o resumo em branco (ou só com espaços), **Então** o app recusa com mensagem clara indicando o campo.
3. **Dado** que estou na tela de criação, **Quando** olho a tela, **Então** vejo um lembrete curto para evitar dados pessoais de membros (nomes, telefones, situações de saúde ou família) nos textos.
4. **Dado** um estudo salvo, **Quando** consulto seu estado, **Então** ele está como "rascunho" e só quem gerencia seu escopo o vê.
5. **Dado** que estou montando o conteúdo, **Quando** adiciono blocos de texto, **Então** posso adicionar quantos precisar (até o limite do estudo), e cada bloco de texto aceita títulos, negrito, itálico, listas e links.
6. **Dado** que há vários blocos, **Quando** uso os botões "subir" e "descer" de um bloco, **Então** ele troca de posição com o vizinho, sem exigir arrastar; o primeiro bloco não oferece "subir" e o último não oferece "descer".
7. **Dado** um bloco, **Quando** peço para removê-lo, **Então** o app pede confirmação e, ao confirmar, o bloco some do conteúdo.
8. **Dado** um bloco de texto vazio (ou só com espaços), **Quando** tento salvar o estudo, **Então** o app recusa e indica qual bloco precisa de conteúdo ou de remoção.
9. **Dado** que colo no texto conteúdo executável (como um script), **Quando** salvo, visualizo ou um leitor lê, **Então** o conteúdo executável é descartado e nada é executado em nenhum momento.
10. **Dado** um estudo em rascunho (ou em qualquer estado), **Quando** peço a prévia, **Então** vejo o estudo como os leitores o veriam (item da lista e página completa) sem publicá-lo e sem alterá-lo.
11. **Dado** um rascunho, **Quando** o publico, **Então** o app registra a data e a hora da publicação e os leitores que podem lê-lo passam a vê-lo.
12. **Dado** um estudo publicado, **Quando** edito título, resumo, capa ou blocos (inclusive a ordem) e salvo, **Então** os leitores veem o conteúdo novo e o app passa a mostrar "editado em" com a data dessa edição.
13. **Dado** um rascunho que ainda nunca foi publicado, **Quando** o edito, **Então** não aparece "editado em" depois que for publicado pela primeira vez.
14. **Dado** que o salvamento falha (por exemplo, por falha de conexão), **Quando** o app mostra o erro, **Então** tudo o que escrevi e os blocos já montados continuam na tela, a mensagem explica o que fazer (como tentar de novo) e o estudo guardado não fica em estado inconsistente (por exemplo, publicado sem data de publicação).
15. **Dado** que fiz alterações ainda não salvas, **Quando** tento sair da tela, **Então** o app avisa que as alterações serão perdidas e pede confirmação.
16. **Dado** um estudo já criado, **Quando** abro a edição, **Então** não existe opção para mudar o escopo.

---

### História 3 - Gerenciar estudos: publicar, despublicar, arquivar, desarquivar e excluir (Prioridade: P1)

Na tela "Gerenciar estudos", administradores veem todos os estudos (inclusive rascunhos) e líderes veem os dos ministérios que lideram. Dali, cada estudo pode ser editado, publicado, voltado a rascunho, arquivado, desarquivado ou excluído, seguindo a mesma lógica dos informativos.

**Por que esta prioridade**: é o painel de controle da liderança; sem ele rascunhos e arquivados ficam inacessíveis, e um estudo publicado por engano não tem como ser retirado.

**Teste Independente**: Pode ser testada com estudos em todos os estados, conferindo a lista, os filtros e cada ação com contas de administrador e de líder.

**Cenários de Aceitação**:

1. **Dado** que sou administrador, **Quando** abro "Gerenciar estudos", **Então** vejo todos os estudos, gerais e de todos os ministérios, em qualquer estado.
2. **Dado** que sou líder de X e Y, **Quando** abro "Gerenciar estudos", **Então** vejo apenas os estudos de X e Y, em qualquer estado, e nenhum geral nem de outros ministérios.
3. **Dado** a lista de gestão, **Quando** observo um item, **Então** vejo título, escopo, estado, data e as ações cabíveis ao estado.
4. **Dado** a lista de gestão, **Quando** filtro por escopo (geral ou um ministério) e por estado (rascunho, publicado, arquivado), **Então** vejo apenas os que atendem aos filtros; os dois filtros podem ser combinados.
5. **Dado** um estudo "rascunho", **Quando** vejo suas ações, **Então** posso editar, publicar e excluir; se "publicado", editar, voltar a rascunho, arquivar e excluir; se "arquivado", editar, desarquivar e excluir.
6. **Dado** um estudo publicado, **Quando** o volto a rascunho, **Então** ele some da lista dos leitores e passa a ser visto só por quem gerencia.
7. **Dado** um estudo publicado, **Quando** o arquivo, **Então** ele sai da lista principal dos leitores e passa a aparecer na seção "Arquivados".
8. **Dado** um estudo arquivado, **Quando** o desarquivo, **Então** ele volta a "publicado" e à lista principal dos leitores, mantendo a data da primeira publicação.
9. **Dado** que peço para excluir um estudo, **Quando** o app pede confirmação deixando claro que a exclusão não pode ser desfeita, **Então** só excluo depois de confirmar; se cancelo, nada muda.
10. **Dado** que peço para excluir um estudo publicado, **Quando** o app pede confirmação, **Então** ele também sugere arquivar, caso o objetivo seja apenas tirá-lo da lista.
11. **Dado** um estudo excluído, **Quando** consulto a lista ou o endereço dele, **Então** ele não existe mais, nem suas fotos e capa; e **Quando** tento abrir o endereço de uma foto dele, **Então** a foto também não existe.
12. **Dado** que sou líder de X, **Quando** edito, publico, arquivo ou excluo um estudo de X criado por um administrador ou por outro líder de X, **Então** a ação é permitida.
13. **Dado** que sou líder de X, **Quando** tento criar, editar, publicar, arquivar ou excluir um estudo geral ou de outro ministério, por tela ou por acesso direto, **Então** o app barra a ação.
14. **Dado** que sou participante comum ou membro que não lidera nada, **Quando** procuro a tela "Gerenciar estudos", **Então** ela não é oferecida e, por endereço direto, o acesso é barrado.
15. **Dado** uma lista de gestão longa, **Quando** a abro, **Então** ela carrega aos poucos, com a opção de carregar mais, sem travar o celular.

---

### História 4 - Vídeos do YouTube dentro de um estudo (Prioridade: P2)

Quem gerencia acrescenta a um estudo um bloco de vídeo informando o link do YouTube. O leitor vê o título do vídeo com uma imagem de pré-visualização e só carrega o vídeo ao tocar para assistir.

**Por que esta prioridade**: enriquece o estudo, mas um estudo só de texto já entrega valor (Histórias 1 a 3).

**Teste Independente**: Pode ser testada criando um estudo com um bloco de vídeo (com links válidos, inválidos e de outros sites) e conferindo a prévia, a leitura por um leitor e o comportamento ao tocar.

**Cenários de Aceitação**:

1. **Dado** que estou criando um bloco de vídeo, **Quando** informo um link válido do YouTube (endereço completo, encurtado de compartilhamento ou de vídeo curto), **Então** o app aceita, mostra a pré-visualização do vídeo antes de salvar e me deixa informar o título do vídeo.
2. **Dado** que informo um link de outro endereço (outro site, ou texto que não é um link), **Quando** tento adicionar, **Então** o app recusa com mensagem clara dizendo que só links do YouTube são aceitos.
3. **Dado** que informo um link do YouTube que não leva a um vídeo (por exemplo, a página inicial ou de um canal), **Quando** tento adicionar, **Então** o app recusa com mensagem clara.
4. **Dado** um bloco de vídeo sem título, **Quando** tento salvar, **Então** o app recusa e indica o campo.
5. **Dado** um estudo com vídeo, **Quando** um leitor o abre, **Então** o bloco mostra o título do vídeo e uma imagem de pré-visualização ocupando a largura da tela, com um botão grande de "assistir", e o vídeo ainda não foi carregado.
6. **Dado** que o leitor toca para assistir, **Quando** o vídeo é carregado, **Então** ele passa a ser exibido ali mesmo, na largura da tela, pelo modo de incorporação que reduz o rastreamento, e a tela avisa de forma curta que o vídeo é exibido pelo YouTube.
7. **Dado** que ainda não toquei para assistir, **Quando** leio o estudo, **Então** nenhuma conexão com o YouTube é feita por causa dos vídeos daquele estudo.
8. **Dado** um vídeo que foi removido ou ficou indisponível no YouTube, **Quando** o leitor toca para assistir, **Então** o bloco mostra uma mensagem clara de que o vídeo não está disponível e um link para tentar abri-lo no YouTube, e o restante do estudo continua funcionando normalmente.
9. **Dado** um estudo com vários blocos de vídeo, **Quando** o leitor assiste a um, **Então** os outros continuam sem ser carregados até que ele toque neles.
10. **Dado** um bloco de vídeo, **Quando** quem gerencia troca o link, **Então** a pré-visualização é atualizada antes de salvar; e **Quando** remove o bloco, **Então** nada do vídeo permanece no estudo (o app nunca guarda o arquivo do vídeo).

---

### História 5 - Fotos e capa dentro de um estudo (Prioridade: P2)

Quem gerencia acrescenta a um estudo blocos de fotos (uma ou mais fotos por bloco, cada uma com descrição para leitores de tela e legenda opcional) e, opcionalmente, uma imagem de capa. O leitor vê as fotos no estudo e pode ampliá-las.

**Por que esta prioridade**: enriquece o estudo, mas um estudo só de texto já entrega valor (Histórias 1 a 3).

**Teste Independente**: Pode ser testada anexando fotos de tipos e tamanhos diferentes a um estudo, conferindo as recusas, a redução de tamanho e a leitura com ampliação por um leitor.

**Cenários de Aceitação**:

1. **Dado** que estou criando um bloco de fotos, **Quando** adiciono uma foto, **Então** o app exige uma descrição curta dela (texto alternativo) e me deixa, se quiser, escrever uma legenda.
2. **Dado** uma foto sem descrição, **Quando** tento salvar, **Então** o app recusa e explica que a descrição serve a quem usa leitor de tela.
3. **Dado** que tento anexar um arquivo que não é uma imagem de formato comum, **Quando** envio, **Então** o app recusa com mensagem clara, sem perder o que já escrevi.
4. **Dado** que anexo uma foto grande de celular, **Quando** salvo, **Então** o app reduz o tamanho da foto antes de guardá-la, e ela continua legível na leitura e ampliada.
5. **Dado** que a tela de criação mostra os limites, **Quando** tento passar do número máximo de fotos do estudo ou do tamanho máximo por foto, **Então** o app recusa com mensagem clara dizendo o limite e o que fazer.
6. **Dado** um bloco com várias fotos, **Quando** quem gerencia usa "subir" e "descer" nas fotos do bloco ou remove uma foto, **Então** a ordem muda ou a foto some do bloco e do armazenamento, sem exigir arrastar.
7. **Dado** que anexo uma capa, **Quando** salvo, **Então** a capa exige a mesma descrição curta, segue as mesmas regras de formato e tamanho e passa a aparecer na lista e no topo do estudo; ao trocar ou remover a capa, a antiga deixa de existir.
8. **Dado** um estudo com fotos, **Quando** um leitor o abre, **Então** o texto aparece primeiro e as fotos são carregadas depois, sem atrasar a leitura do texto.
9. **Dado** um bloco de fotos, **Quando** o leitor o observa, **Então** cada foto é mostrada com sua legenda (se houver) e é anunciada por leitores de tela com sua descrição.
10. **Dado** uma foto no estudo, **Quando** o leitor toca nela, **Então** ela abre ampliada, com opção de fechar e de passar para a próxima (e voltar para a anterior) entre as fotos do estudo, e ao fechar o leitor volta exatamente ao ponto em que estava.
11. **Dado** que a foto está ampliada, **Quando** o leitor usa o teclado, **Então** pode navegar entre as fotos e fechar sem usar o toque ou o mouse.
12. **Dado** um leitor que não pode ler o estudo (outro ministério, rascunho ou visitante), **Quando** tenta abrir o endereço direto de uma foto ou capa dele, **Então** o acesso é recusado, com a mesma resposta dada a uma foto inexistente.

---

### História 6 - Arquivados e mudanças de participação nos ministérios (Prioridade: P2)

Os estudos arquivados ficam em uma seção separada da própria área. O que cada pessoa vê acompanha as mudanças de participação nos ministérios e a desativação de ministérios.

**Por que esta prioridade**: mantém o histórico consultável e as regras de acesso coerentes ao longo do tempo.

**Teste Independente**: Pode ser testada arquivando estudos, movendo pessoas entre ministérios e desativando um ministério.

**Cenários de Aceitação**:

1. **Dado** estudos arquivados, **Quando** abro a seção "Arquivados" dentro de "Estudos", **Então** vejo apenas os que eu veria se estivessem publicados, do mais recente para o mais antigo (pela data de publicação), e posso abri-los normalmente.
2. **Dado** a seção "Arquivados", **Quando** uso o filtro e a busca, **Então** valem as mesmas opções e a mesma paginação da lista principal.
3. **Dado** que participo do ministério A, **Quando** deixo A, **Então** deixo de ver todos os estudos dele, publicados e arquivados.
4. **Dado** que entro no ministério A, **Quando** abro "Estudos", **Então** passo a ver os publicados de A na lista principal e os arquivados de A na seção "Arquivados".
5. **Dado** um ministério com estudos publicados, **Quando** ele é desativado, **Então** os estudos publicados passam a arquivados, e os rascunhos continuam rascunhos.
6. **Dado** um ministério desativado, **Quando** alguém tenta publicar ou desarquivar estudos dele, **Então** o app recusa e explica que o ministério está desativado.
7. **Dado** um ministério reativado, **Quando** quem gerencia desarquiva um de seus estudos, **Então** a ação é permitida; nada é republicado automaticamente.
8. **Dado** uma pessoa que deixa de liderar o ministério X, **Quando** tenta gerenciar estudos de X, **Então** o app barra a ação; se ainda participa de X, continua lendo os publicados e arquivados dele.

---

### Casos Limite

- **Título, resumo ou texto só com espaços ou só com formatação vazia**: tratados como vazios e recusados.
- **Textos muito longos**: o app recusa título, resumo ou texto acima dos limites e informa o tamanho máximo permitido.
- **Estudo sem nenhum bloco**: não pode ser publicado; o app explica que é preciso ao menos um bloco. Um rascunho sem blocos pode ser salvo.
- **Muitos blocos**: o app recusa passar do número máximo de blocos do estudo e informa o limite.
- **Link inválido ou perigoso no texto** (por exemplo, endereço que executa código): é descartado; somente endereços comuns da web e de e-mail permanecem como links.
- **Texto colado de editor externo** (por exemplo, Word): mantém apenas a formatação aceita (títulos, negrito, itálico, listas e links); o resto é descartado.
- **Link do YouTube com parâmetros extras** (como tempo de início ou lista de reprodução): o app reconhece o vídeo e ignora o que não for necessário para identificá-lo.
- **Vídeo removido do YouTube depois da publicação**: o estudo continua abrindo; só o bloco do vídeo mostra a mensagem de indisponibilidade e o link.
- **Foto ilegível, corrompida ou muito grande**: o app recusa com mensagem clara, sem perder o que a pessoa já escreveu nem as outras fotos já escolhidas.
- **Foto trocada ou removida de um estudo**: a foto antiga deixa de existir no armazenamento; nada fica órfão.
- **Estudo excluído com fotos, capa ou vídeos**: fotos e capa são removidas junto; dos vídeos não há o que remover, pois nunca foram guardados.
- **Estudo arquivado enquanto alguém o lê**: a leitura em curso continua; ao atualizar a lista, ele deixa de aparecer na lista principal.
- **Estudo voltado a rascunho enquanto alguém o lê**: ao tentar abrir de novo ou atualizar, o leitor vê a mensagem de "estudo não disponível".
- **Duas pessoas editando o mesmo estudo**: vale a última gravação; não há bloqueio nem mesclagem.
- **Quem criou o estudo teve a conta excluída ou deixou o ministério**: o estudo permanece, pois pertence à igreja e ao escopo, não à pessoa.
- **Líder que lidera mais de um ministério**: vê na gestão e escolhe na criação entre os ministérios que lidera, e apenas entre eles.
- **Administrador que também participa de ministérios**: vê todos os estudos, e a lista não repete itens.
- **Leitor sem conexão ao abrir um estudo ou carregar mais itens**: o app informa o erro em português e permite tentar de novo, sem perder o ponto em que estava.
- **Falha de conexão ao salvar, publicar, arquivar ou excluir**: o app informa o erro em português e não deixa o estudo em estado inconsistente.
- **Foto ampliada em tela pequena ou girada**: a foto cabe inteira na tela e os botões de fechar e navegar continuam ao alcance.

## Requisitos *(obrigatório)*

### Requisitos Funcionais

**Escopo, estado e permissões de gestão**

- **RF-001**: O app MUST oferecer estudos com escopo "geral" ou "de um ministério". O escopo MUST ser definido na criação e MUST NOT poder ser alterado depois.
- **RF-002**: Todo estudo MUST estar em exatamente um dos estados "rascunho", "publicado" ou "arquivado". Todo estudo MUST nascer como rascunho.
- **RF-003**: Os administradores MUST poder criar, editar, publicar, voltar a rascunho, arquivar, desarquivar e excluir estudos gerais e de qualquer ministério.
- **RF-004**: O líder de um ministério MUST poder criar, editar, publicar, voltar a rascunho, arquivar, desarquivar e excluir os estudos desse ministério, inclusive os criados por administradores ou por outro líder do mesmo ministério.
- **RF-005**: Um líder MUST NOT poder criar, alterar ou excluir estudos gerais nem de ministérios que não lidera.
- **RF-006**: Um líder que lidera mais de um ministério MUST escolher, na criação, para qual deles é o estudo, e apenas entre os que lidera.
- **RF-007**: Participantes comuns e membros que não lideram nada MUST NOT poder criar, alterar, publicar, arquivar ou excluir estudos.

**Quem pode ver**

- **RF-008**: Os estudos gerais publicados MUST poder ser lidos por qualquer pessoa logada com conta aprovada. Os estudos de um ministério publicados MUST poder ser lidos apenas por participantes e líderes desse ministério e por administradores.
- **RF-009**: Os rascunhos MUST ser vistos somente por quem gerencia o escopo do estudo: administradores e, nos de ministério, os líderes desse ministério.
- **RF-010**: Quem não está logado MUST NOT ver nenhum estudo, nem por endereço direto, e MUST ser direcionado para a tela de entrada. Pessoas com conta pendente de aprovação ou recusada MUST NOT ver estudos. Estudos MUST NOT aparecer na página pública.
- **RF-011**: Ao abrir o endereço de um estudo que não pode ler (outro ministério, rascunho, sem permissão ou inexistente), a pessoa MUST ver a mesma mensagem de "estudo não disponível", sem nenhuma indicação de que o estudo exista.
- **RF-012**: As fotos e a capa de um estudo MUST seguir as mesmas regras de leitura do estudo: quem não pode lê-lo MUST NOT conseguir obter suas imagens, nem por endereço direto, e a resposta MUST ser a mesma dada a uma imagem inexistente.
- **RF-013**: Todas as regras de leitura e de gestão MUST ser garantidas no servidor, e não apenas na tela.

**Lista, filtro, busca e arquivados**

- **RF-014**: O app MUST oferecer uma área "Estudos", com atalho na tela inicial, acessível em até três toques a partir dela.
- **RF-015**: A lista MUST mostrar os estudos publicados e não arquivados que a pessoa pode ler, do mais recente para o mais antigo (pela data da primeira publicação). Cada item MUST mostrar a capa (se houver), o título, o resumo, o escopo (geral ou nome do ministério) e a data de publicação.
- **RF-016**: Estudos publicados há sete dias ou menos MUST receber a indicação "Novo". A indicação MUST depender apenas da data de publicação, sem controle de quem já leu.
- **RF-017**: A lista MUST poder ser filtrada por "Todos" (padrão), "Da igreja" e por cada ministério da pessoa (para os administradores, cada ministério ativo), e MUST poder ser buscada por parte do título, sem diferenciar maiúsculas de minúsculas nem acentos. Filtro e busca MUST poder ser combinados.
- **RF-018**: A lista MUST ser paginada: mostrar os dez estudos mais recentes e permitir carregar mais, dez a cada vez.
- **RF-019**: Os estudos arquivados MUST ficar em uma seção "Arquivados" dentro da área "Estudos", visível apenas a quem teria acesso a eles se estivessem publicados, com o mesmo filtro, a mesma busca, a mesma ordenação e a mesma paginação da lista principal.
- **RF-020**: Quem deixa um ministério MUST deixar de ver os estudos dele (publicados e arquivados). Quem entra MUST passar a ver os publicados e os arquivados dele.

**Leitura de um estudo**

- **RF-021**: Ao tocar em um estudo, o app MUST abrir a página completa com título, escopo, data de publicação, "editado em" com a data da última edição de conteúdo (quando houver) e os blocos na ordem definida por quem criou o estudo.
- **RF-022**: O bloco de texto MUST aceitar formatação simples: títulos, negrito, itálico, listas e links. O app MUST descartar qualquer conteúdo executável (como scripts, ações embutidas em elementos, incorporações de outras páginas e links que executem código), inclusive quando colado no texto, e MUST fazê-lo antes de guardar e também ao exibir. Os links MUST abrir sem tirar a pessoa do app de forma inesperada.
- **RF-023**: O bloco de vídeo MUST mostrar o título do vídeo e uma imagem de pré-visualização, e MUST carregar o vídeo somente quando a pessoa tocar para assistir. Enquanto ela não tocar, a leitura do estudo MUST NOT fazer nenhuma conexão com o YouTube nem com outro serviço externo por causa dos vídeos.
- **RF-024**: Se o vídeo foi removido ou ficou indisponível na plataforma de origem, o bloco MUST mostrar uma mensagem clara e um link para tentar abri-lo, sem quebrar o restante da página.
- **RF-025**: O bloco de fotos MUST mostrar uma ou mais fotos, cada uma com sua descrição para leitores de tela e legenda opcional. Ao tocar em uma foto, o app MUST abri-la ampliada, com opção de fechar e de passar para a próxima (e voltar para a anterior) entre as fotos do estudo, também pelo teclado.
- **RF-026**: A página do estudo MUST funcionar bem em celular: vídeos ocupando a largura da tela e fotos que cabem sem rolagem lateral. A página MUST mostrar o texto primeiro e carregar vídeos e fotos depois, sem atrasar a leitura do texto.

**Criar e editar**

- **RF-027**: Todo estudo MUST ter escopo, título, resumo e ao menos um bloco para poder ser publicado. Título e resumo MUST ser obrigatórios, e valores vazios ou só com espaços MUST ser recusados com mensagem clara que indique o campo. Um rascunho MAY ser salvo sem blocos.
- **RF-028**: O conteúdo MUST ser montado adicionando blocos de texto, vídeo ou fotos. Cada bloco MUST poder ser reordenado com botões de subir e descer (sem exigir arrastar) e removido, e a remoção MUST pedir confirmação.
- **RF-029**: Um estudo MAY ter uma imagem de capa. A capa MUST seguir as mesmas regras de descrição, formato e tamanho das fotos.
- **RF-030**: No bloco de vídeo, a pessoa MUST informar o link do YouTube e o título do vídeo. O app MUST validar o link, MUST recusar links de outros endereços e links do YouTube que não levem a um vídeo, com mensagem clara, e MUST mostrar a pré-visualização antes de salvar. O app MUST NOT guardar arquivos de vídeo.
- **RF-031**: Toda foto (inclusive a capa) MUST ter descrição curta (texto alternativo); o app MUST recusar o salvamento sem ela e explicar que a descrição serve a quem usa leitor de tela. A legenda MUST ser opcional.
- **RF-032**: O app MUST aceitar apenas arquivos de imagem de formatos comuns, recusando outros tipos com mensagem clara, e MUST reduzir o tamanho da foto antes de guardá-la, mantendo-a legível. MUST haver um limite de fotos por estudo e de tamanho por foto, explicado na tela de criação e na mensagem de recusa.
- **RF-033**: Quem gerencia MUST poder ver uma prévia de como os leitores verão o estudo (item da lista e página completa), em qualquer estado, antes de publicar e sem alterá-lo.
- **RF-034**: Ao publicar pela primeira vez, o app MUST registrar a data e a hora da publicação. Despublicar (voltar a rascunho), arquivar e desarquivar MUST manter a data da primeira publicação.
- **RF-035**: Um estudo publicado MUST poder ser editado. Quando título, resumo, capa ou blocos (inclusive a ordem) forem alterados depois da primeira publicação, o app MUST atualizar o conteúdo para os leitores, registrar a data da edição e mostrar "editado em" com a data da última edição. Mudanças apenas de estado MUST NOT contar como edição de conteúdo.
- **RF-036**: A tela de criação MUST lembrar, de forma curta, que os textos devem evitar dados pessoais de membros.
- **RF-037**: Se o salvamento falhar, o que a pessoa escreveu, os blocos já montados e as fotos já escolhidas MUST permanecer na tela, e a mensagem MUST explicar o que fazer. Um estudo MUST ser salvo por inteiro ou não ser salvo: falhas MUST NOT deixar blocos, fotos ou estado pela metade.
- **RF-038**: O app MUST avisar a pessoa que tenta sair da tela de criação ou edição com alterações não salvas.

**Estados e exclusão**

- **RF-039**: Quem gerencia MUST poder publicar um rascunho, voltar um estudo publicado a rascunho, arquivar um publicado e desarquivar um arquivado, segundo as ações permitidas em cada estado: rascunho (editar, publicar, excluir), publicado (editar, voltar a rascunho, arquivar, excluir), arquivado (editar, desarquivar, excluir).
- **RF-040**: Excluir um estudo MUST ser uma ação definitiva, MUST exigir confirmação explícita deixando claro que não pode ser desfeita e MUST remover também suas fotos e capa. Quando o estudo estiver publicado, o app MUST sugerir arquivar caso o objetivo seja apenas tirá-lo da lista.
- **RF-041**: Quando um ministério for desativado, seus estudos publicados MUST passar a arquivados; seus rascunhos MUST continuar rascunhos. Enquanto o ministério estiver desativado, o app MUST recusar a publicação e o desarquivamento de estudos dele. Reativar o ministério MUST NOT republicar nada automaticamente.

**Tela de gestão**

- **RF-042**: A tela "Gerenciar estudos" MUST listar os estudos que a pessoa pode gerenciar, inclusive rascunhos: todos, para administradores, ou os dos ministérios que lidera, para líderes. MUST mostrar título, escopo, estado, data e as ações cabíveis ao estado, e MUST permitir filtrar por escopo e por estado, de forma combinável, com carregamento aos poucos quando a lista for longa.
- **RF-043**: A tela "Gerenciar estudos" MUST ser oferecida apenas a quem gerencia algum estudo (administradores e líderes). Cada pessoa MUST ver e alterar apenas o que lhe cabe.

**Privacidade**

- **RF-044**: O app MUST NOT registrar quem leu ou assistiu a cada estudo e MUST NOT coletar dados além dos que já existem no app.
- **RF-045**: O vídeo MUST ser carregado do YouTube somente quando a pessoa tocar para assistir, usando o modo de incorporação que reduz o rastreamento, e a tela MUST avisar, de forma curta, que o vídeo é exibido pelo YouTube.
- **RF-046**: A exclusão da conta de quem criou ou editou um estudo MUST NOT apagar o estudo.

**Uso no celular e acessibilidade**

- **RF-047**: A lista, a leitura, a criação e a gestão MUST ser projetadas primeiro para celular, com botões grandes, contraste adequado e os mesmos requisitos de acessibilidade do restante do app (incluindo uso por leitor de tela e por teclado). Datas e horários MUST ser exibidos no formato brasileiro e no fuso de São Paulo.

### Entidades Principais

- **Estudo**: publicação da igreja ou de um ministério. Atributos: escopo (geral ou ministério), título, resumo, capa opcional com descrição, estado (rascunho, publicado ou arquivado), data e hora da primeira publicação, data da última edição de conteúdo, pessoa que o criou e data de criação. Relaciona-se a no máximo um ministério e a uma sequência ordenada de blocos.
- **Bloco**: parte do conteúdo de um estudo, com posição na ordem e um dos três tipos:
  - **Texto**: conteúdo formatado (títulos, negrito, itálico, listas e links).
  - **Vídeo**: endereço do vídeo no YouTube, título do vídeo e imagem de pré-visualização (o vídeo em si nunca é guardado).
  - **Fotos**: sequência ordenada de fotos.
- **Foto**: imagem com descrição obrigatória (texto alternativo), legenda opcional e posição no bloco. A capa segue as mesmas regras.
- **Ministério** (já existente): define o escopo dos estudos de ministério; quando desativado, arquiva seus estudos publicados.
- **Participação e liderança** (já existentes): definem quem pode ler (participantes e líderes) e quem pode gerenciar (líderes) os estudos de cada ministério.
- **Pessoa** (já existente): membro com papel (administrador ou não) e situação da conta (aprovada, pendente ou recusada).

## Critérios de Sucesso *(obrigatório)*

### Resultados Mensuráveis

- **CS-001**: Um líder consegue criar e publicar um estudo com título, resumo, um bloco de texto, um vídeo e três fotos em até 10 minutos a partir da abertura da tela de criação.
- **CS-002**: Um leitor abre qualquer estudo recente em até 2 toques a partir da tela inicial (atalho "Estudos" e depois o estudo).
- **CS-003**: Em 100% das tentativas de acesso fora das regras (visitante, conta pendente ou recusada, leitor de outro ministério, rascunho, imagem de estudo inacessível, por tela ou por endereço direto), o acesso é recusado, nenhum conteúdo é revelado e a resposta é idêntica à de um estudo inexistente.
- **CS-004**: Em 100% das amostras de conteúdo executável coladas nos textos, nada é executado ao visualizar, ler ou editar.
- **CS-005**: Em 100% das tentativas de salvar uma foto sem descrição, o app recusa; e uma foto de celular de até 10 MB é guardada com no máximo 500 KB e continua legível na leitura e ampliada.
- **CS-006**: Ao ler um estudo com 3 vídeos, nenhuma conexão com o YouTube acontece até o leitor tocar em "assistir"; depois do toque, apenas o vídeo escolhido é carregado.
- **CS-007**: Em conexão móvel comum, o texto de um estudo com 20 fotos e 3 vídeos fica legível em até 3 segundos, e a lista de estudos fica utilizável em até 3 segundos mesmo com 200 estudos publicados.
- **CS-008**: Em 100% das falhas simuladas de salvamento, nada do que a pessoa escreveu ou montou se perde na tela, e nenhum estudo fica gravado pela metade.
- **CS-009**: Após publicar, despublicar, arquivar, desarquivar ou excluir um estudo, a mudança aparece para os leitores na próxima abertura ou atualização da lista, sem ação adicional de quem gerencia.
- **CS-010**: Nenhuma informação sobre quem leu ou assistiu a um estudo é guardada em lugar algum do app, e o app não passa a guardar nenhum dado novo sobre os leitores.
- **CS-011**: Em um teste com líderes reais em celular, todos conseguem publicar o primeiro estudo sem ajuda e sem consultar instruções.

## Premissas

- Esta funcionalidade depende das funcionalidades 001 (login, papéis e contas pendentes de aprovação), 002 (ministérios, participantes, líderes e desativação de ministérios) e 007 (informativos, cuja lógica de escopo, estados e permissões de gestão os estudos repetem), já entregues.
- Estudos são só para quem tem conta aprovada: não há versão pública e a página pública de informativos não os mostra. Também não há, nesta funcionalidade, marcação "fixado", validade com arquivamento automático nem marcação "público" (recursos dos informativos que os estudos não usam).
- "Mesma lógica dos informativos" significa: o escopo não muda depois de criado; rascunhos não são arquivados (só estudos publicados passam a arquivados, inclusive ao desativar um ministério); desarquivar de ministério desativado é recusado; reativar o ministério não republica nada; excluir é definitivo e pede confirmação; em edições simultâneas vale a última gravação.
- Despublicar (voltar a rascunho) é a única ação nova em relação aos informativos. Ao voltar a rascunho, o estudo some para os leitores e mantém a data da primeira publicação; ao publicar de novo, mantém essa mesma data e não recebe um novo "Novo". Quem quiser que o estudo volte ao topo da lista cria outro estudo.
- "Novo" depende só da data da primeira publicação (sete dias), sem controle de "lido" ou "não lido" por pessoa.
- Os líderes do ministério também leem seus estudos, pois participam dele ou o lideram. Para filtros e leitura, os administradores veem todos os ministérios ativos; os demais leitores, apenas os seus. Nos "Arquivados", o filtro por ministério inclui também ministérios desativados que tenham estudos arquivados que a pessoa possa ver.
- O atalho na tela inicial leva à lista; esta funcionalidade não acrescenta resumo de estudos à tela inicial.
- Um estudo é salvo por inteiro (título, resumo, capa e blocos de uma vez); não há salvamento automático de rascunhos parciais, e por isso a tela avisa antes de sair com alterações não salvas.
- Vídeos: aceitam-se links do YouTube de formatos comuns (endereço completo, encurtado de compartilhamento e de vídeo curto). O título do vídeo é escrito por quem gerencia (obrigatório, curto), pois também serve de nome acessível do bloco. Outras plataformas de vídeo não são aceitas.
- Para que ler um estudo não gere conexão com o YouTube antes do toque, a imagem de pré-visualização do vídeo é obtida pelo app no momento em que o vídeo é adicionado e guardada junto ao estudo, com as mesmas regras de acesso das fotos. Se a imagem não puder ser obtida, o bloco mostra uma pré-visualização neutra com o título e o botão de assistir. A indisponibilidade de um vídeo é percebida no momento em que a pessoa toca para assistir, não antes. A decisão de guardar essa imagem no app, e não carregá-la direto do YouTube, merece conferência no planejamento.
- Limites confirmados no plano: título de até 120 caracteres; resumo de até 300 caracteres; cada bloco de texto de até 10.000 caracteres; até 30 blocos por estudo; título do vídeo de até 100 caracteres; legenda de até 150 caracteres; até 20 fotos por estudo (contando a capa); formatos JPEG, PNG e WebP, de até 10 MB antes da redução.
- As fotos e a capa são guardadas em armazenamento com acesso controlado pelas mesmas regras do estudo, dentro dos limites do plano gratuito (princípio de custo zero). Como cada foto reduzida ocupa até cerca de 500 KB, o plano deve registrar o limite gratuito de armazenamento, quantos estudos cabem nele e o que acontece ao ultrapassá-lo, e ajustar os limites acima se for preciso.
- O app registra quem criou o estudo e a data, apenas para uso de quem gerencia; os leitores não veem o autor. Isso já é praxe nos informativos e é o mínimo necessário para acompanhar a gestão, respeitando o princípio de dados mínimos da constituição.
- O texto dos estudos é de responsabilidade de quem o publica; o app não verifica o conteúdo além de descartar o que for executável e lembrar que se evitem dados pessoais de membros.
- Avisos fora da tela (notificações por push, e-mail ou mensagem) ao publicar um estudo não fazem parte desta funcionalidade; o membro vê os novos estudos ao abrir o app. Quiz e comentários nos estudos também não fazem parte dela.
