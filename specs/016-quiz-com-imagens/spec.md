# Especificação da Funcionalidade: Quiz com Imagens nas Perguntas

**Branch da Funcionalidade**: `016-quiz-com-imagens`

**Criada em**: 2026-12-08

**Status**: Rascunho

**Entrada**: Descrição do usuário: "Quiz com imagens nas perguntas: permitir que quem gerencia um quiz acrescente uma imagem à pergunta e, quando fizer sentido, imagens nas alternativas, para que o leitor responda olhando para a imagem no celular ou no computador, sem mudar nada do que o quiz já é: uma ferramenta de estudo, não uma prova."

## Objetivo

Permitir que quem gerencia um quiz acrescente uma imagem à pergunta (um mapa, um quadro, um versículo ilustrado, uma foto de um objeto) e, quando fizer sentido, imagens nas alternativas, para que o leitor responda olhando para a imagem no celular ou no computador. O quiz continua sendo uma ferramenta de estudo, não uma prova: tudo o que já vale hoje (refazer quantas vezes quiser, gabarito fechado, sem comparar pessoas) continua valendo.

## Definições

- **Imagem da pergunta**: imagem opcional exibida junto ao enunciado. Cada pergunta tem no máximo uma.
- **Imagem da alternativa**: imagem opcional em uma alternativa. Cada alternativa tem no máximo uma, e a alternativa continua tendo texto (a imagem acompanha o texto, não o substitui).
- **Descrição da imagem**: texto curto obrigatório que descreve a imagem para quem usa leitor de tela. Sem descrição, a imagem não é aceita.
- **Quem gerencia** e **leitor**: os mesmos do quiz atual. O acesso às imagens é o mesmo acesso ao estudo e ao quiz.
- **Gabarito**: a indicação de qual alternativa é a correta; fica fechado até a pessoa enviar a tentativa.

## Cenários de Usuário e Testes *(obrigatório)*

### História 1 - Quem gerencia acrescenta imagens à pergunta e às alternativas (Prioridade: P1)

Na edição de uma pergunta de um quiz em rascunho, quem gerencia usa "Adicionar imagem" no enunciado e em cada alternativa, vê uma miniatura, escreve a descrição e salva. Pode trocar ou remover a imagem depois.

**Por que esta prioridade**: sem isso não há imagens; é o núcleo da funcionalidade.

**Teste Independente**: Com um quiz fictício em rascunho, acrescentar imagem ao enunciado e a uma alternativa, trocar uma e remover outra, e conferir o que fica salvo e o que deixa de existir.

**Cenários de Aceitação**:

1. **Dado** uma pergunta de quiz em rascunho, **Quando** quem gerencia a edita, **Então** vê o botão "Adicionar imagem" no enunciado e em cada alternativa.
2. **Dado** que escolheu uma imagem, **Quando** ela é lida, **Então** o app mostra uma miniatura e exige a descrição antes de salvar.
3. **Dado** uma descrição vazia ou só com espaços, **Quando** tenta salvar, **Então** o app recusa e explica que a descrição serve a quem usa leitor de tela.
4. **Dado** um arquivo de outro tipo, ilegível ou corrompido, **Quando** é escolhido, **Então** o app o recusa com mensagem clara e o que a pessoa já escreveu é mantido.
5. **Dado** uma imagem aceita, **Quando** é guardada, **Então** o app reduz o tamanho dela antes, do mesmo jeito que faz com as fotos dos estudos, e ela continua legível quando ampliada.
6. **Dado** uma pergunta que já tem imagem, **Quando** quem gerencia a troca ou remove, **Então** a imagem antiga deixa de existir no armazenamento e nada fica órfão.
7. **Dado** a edição, **Quando** quem gerencia a vê, **Então** os limites estão visíveis: tamanho máximo por imagem, número máximo de imagens por quiz, no máximo uma imagem por pergunta e uma por alternativa.
8. **Dado** que a pessoa passa de um limite, **Quando** tenta salvar, **Então** o app recusa com mensagem que diz o limite e o que fazer.
9. **Dado** que a imagem mostra pessoas, **Quando** é enviada, **Então** a tela de envio já avisou que fotos de pessoas, principalmente de crianças, só devem ser enviadas com autorização.
10. **Dado** que o salvamento de uma imagem falha, **Quando** a falha acontece, **Então** o que a pessoa já escreveu é mantido, o quiz continua no estado em que estava e a mensagem explica o que fazer.

---

### História 2 - O leitor responde olhando para as imagens (Prioridade: P1)

O leitor abre a pergunta e vê o enunciado e as alternativas primeiro; a imagem chega logo depois, em espaço já reservado. Responde tocando na alternativa inteira, mesmo quando ela tem imagem, e pode ampliar a imagem sem perder o que já marcou.

**Por que esta prioridade**: é o valor para quem estuda; imagem que atrapalha a resposta seria pior que nenhuma.

**Teste Independente**: Com um quiz fictício publicado com imagens na pergunta e nas alternativas, responder no celular e no computador, com a rede lenta e com uma imagem indisponível.

**Cenários de Aceitação**:

1. **Dado** uma pergunta com imagem, **Quando** o leitor a abre, **Então** a imagem aparece junto ao enunciado, ocupando a largura disponível, sem cortar o conteúdo e sem estourar a tela; no computador, em tamanho confortável de leitura, sem esticar.
2. **Dado** que a imagem ainda está chegando, **Quando** o leitor vê a pergunta, **Então** o enunciado e as alternativas já estão na tela e podem ser respondidos, e o espaço da imagem está reservado, sem a tela "pular" quando ela chega.
3. **Dado** uma imagem que não carrega, **Quando** o leitor vê a pergunta, **Então** vê a descrição dela no lugar, consegue responder assim mesmo e tem a opção de tentar carregar de novo.
4. **Dado** a imagem da pergunta, **Quando** o leitor toca ou clica nela, **Então** ela abre ampliada, com opção de fechar; ao fechar, ele volta exatamente à pergunta em que estava, com a alternativa que já tinha escolhido.
5. **Dado** o uso só com teclado, **Quando** o leitor navega, **Então** consegue abrir a imagem, fechá-la e voltar à pergunta, com o foco sempre visível e em ordem lógica.
6. **Dado** uma alternativa com imagem, **Quando** o leitor toca em qualquer parte da alternativa, **Então** ela é marcada, com área de toque grande.
7. **Dado** a imagem de uma alternativa, **Quando** o leitor aciona a ampliação, **Então** a imagem abre ampliada sem marcar nem desmarcar a alternativa.
8. **Dado** um leitor de tela, **Quando** o leitor percorre a pergunta, **Então** a descrição de cada imagem é anunciada junto ao enunciado ou à alternativa correspondente.
9. **Dado** o quiz enviado, **Quando** o leitor vê o resultado, **Então** a correção de cada pergunta mostra as imagens da pergunta e das alternativas, com a correta indicada por texto e símbolo, nunca só por cor.
10. **Dado** um quiz com imagens, **Quando** o leitor responde, **Então** a pontuação, a explicação, as tentativas e a possibilidade de refazer continuam iguais às de hoje.

---

### História 3 - As imagens não revelam o gabarito e seguem o acesso do estudo (Prioridade: P1)

Só quem pode ler o estudo e o quiz publicado vê as imagens; quem não pode recebe a mesma resposta dada a uma imagem inexistente. Nada nas imagens (armazenamento, nomes de arquivo, respostas do servidor) indica qual alternativa é a correta antes do envio.

**Por que esta prioridade**: um vazamento do gabarito, ou de imagens de rascunho ou de outro ministério, quebra a regra central do quiz.

**Teste Independente**: Com contas fictícias (administrador, líder, participante do ministério, participante de outro ministério, pendente, visitante), tentar abrir o endereço direto de cada imagem em cada estado do quiz e do estudo, e comparar tudo o que o servidor devolve entre alternativa correta e incorretas.

**Cenários de Aceitação**:

1. **Dado** um quiz publicado, **Quando** quem pode ler o estudo abre o endereço de uma imagem, **Então** a imagem é entregue.
2. **Dado** outro ministério, rascunho, pessoa pendente ou visitante, **Quando** tentam abrir o endereço direto da imagem, **Então** recebem a mesma resposta dada a uma imagem inexistente.
3. **Dado** um quiz em rascunho, **Quando** alguém abre o endereço direto de suas imagens, **Então** só quem gerencia as vê.
4. **Dado** as imagens das alternativas, **Quando** comparadas por nome, endereço, tamanho dos arquivos, cabeçalhos e respostas do servidor, **Então** nada distingue a correta das demais antes do envio da tentativa.
5. **Dado** que o quiz volta a rascunho, **Quando** o leitor tenta abrir as imagens, **Então** elas deixam de ser acessíveis, como as perguntas; o mesmo vale se o estudo volta a rascunho ou é arquivado.
6. **Dado** que uma pergunta, o quiz ou o estudo é excluído, **Quando** a exclusão termina, **Então** as imagens correspondentes saem do armazenamento e o endereço delas deixa de existir.
7. **Dado** uma pessoa que perde o acesso ao estudo (por exemplo, deixa o ministério) enquanto responde, **Quando** a perda acontece, **Então** as imagens deixam de ser entregues e o envio segue as regras atuais do quiz.

---

### História 4 - Prévia, publicação e quiz publicado protegido (Prioridade: P2)

A prévia mostra as imagens exatamente como o leitor as verá, sem contar tentativa. Para publicar, o app confere as descrições; depois de publicado, as imagens não mudam sem voltar o quiz a rascunho.

**Por que esta prioridade**: garante que o que se publica é o que se viu e que nenhuma imagem muda por baixo de quem estuda.

**Teste Independente**: Visualizar a prévia de um quiz com imagens e conferir que nenhuma tentativa foi registrada; tentar publicar com descrição faltando; tentar alterar imagem de um quiz publicado pela tela e por acesso direto ao servidor.

**Cenários de Aceitação**:

1. **Dado** um quiz em rascunho com imagens, **Quando** quem gerencia abre a prévia, **Então** vê as imagens exatamente como o leitor as verá e nenhuma tentativa é registrada.
2. **Dado** uma imagem sem descrição, **Quando** quem gerencia tenta publicar, **Então** o app recusa a publicação indicando a pergunta e o campo.
3. **Dado** um quiz publicado, **Quando** alguém tenta acrescentar, trocar, remover ou mudar a descrição de uma imagem, pela tela ou por acesso direto ao servidor, **Então** é recusado e a mensagem diz para voltar o quiz a rascunho antes.
4. **Dado** um quiz publicado que volta a rascunho e é editado, **Quando** ele é editado, **Então** valem as mesmas mensagens atuais sobre pontuações antigas (continuam como "X de Y" do momento em que foram feitas).

---

### História 5 - Quizzes que já existem seguem iguais (Prioridade: P1)

Nenhum quiz existente muda: nenhuma pergunta antiga exige imagem ou descrição, e perguntas com imagem entram nos limites atuais de perguntas e alternativas.

**Por que esta prioridade**: protege o que já funciona e foi publicado.

**Teste Independente**: Rodar os testes atuais do quiz sem alteração e abrir um quiz anterior à funcionalidade.

**Cenários de Aceitação**:

1. **Dado** um quiz criado antes desta funcionalidade, **Quando** é aberto, respondido ou editado, **Então** funciona exatamente como hoje, sem imagens e sem exigir descrição.
2. **Dado** um quiz com o máximo de perguntas ou alternativas, **Quando** se tenta passar disso com imagens, **Então** os limites atuais continuam valendo, e as imagens têm limites próprios.

---

### História 6 - Celular, computador, desempenho e privacidade (Prioridade: P2)

A tela de edição mostra miniaturas pequenas; o leitor carrega apenas as imagens da pergunta na tela e da seguinte; o app não guarda nada novo sobre quem responde.

**Por que esta prioridade**: mantém o app leve e a privacidade intacta, mas depende das histórias anteriores.

**Teste Independente**: Medir a abertura de uma pergunta com e sem imagem e listar o que é carregado a cada pergunta; conferir o registro de dados pessoais e "Meus dados" antes e depois.

**Cenários de Aceitação**:

1. **Dado** o celular, **Quando** o leitor vê a pergunta, **Então** a imagem ocupa a largura da tela; no computador, pergunta e imagem convivem na mesma tela sem rolagem desnecessária.
2. **Dado** a tela de edição, **Quando** a lista de perguntas é aberta, **Então** mostra apenas miniaturas pequenas.
3. **Dado** o leitor em uma pergunta, **Quando** a tela abre, **Então** só as imagens daquela pergunta e da seguinte são carregadas, e a abertura da pergunta não fica perceptivelmente mais lenta.
4. **Dado** todo o fluxo, **Quando** operado só com teclado no computador, **Então** tudo é alcançável, com ordem de foco lógica e foco sempre visível.
5. **Dado** a funcionalidade pronta, **Quando** o registro de dados pessoais e "Meus dados" são conferidos, **Então** nada mudou e o app confirma que nada novo sobre pessoas foi criado; as tentativas continuam exatamente como são hoje.

---

### Casos Limite

- Imagem enviada com a mesma pergunta aberta em duas telas ao mesmo tempo: a última gravação vale e nenhuma imagem fica órfã.
- Pessoa escolhe a imagem e fecha a tela antes de salvar: nada é gravado.
- Arquivo muito grande, com extensão trocada, ou imagem com dimensões absurdas: recusado com mensagem clara.
- Pergunta excluída que tinha imagem na pergunta e em alternativas: todas saem do armazenamento.
- Alternativa removida da pergunta (dentro do mínimo de 2): a imagem dela sai junto.
- Quiz voltado a rascunho com leitor no meio da resposta: as imagens deixam de ser entregues; o leitor vê a descrição no lugar e o envio segue as regras atuais.
- Duas alternativas com a mesma imagem: aceito; cada uma conta no limite de imagens do quiz.
- Perda de conexão ao enviar imagem: falha explicada, nada gravado pela metade.

## Requisitos *(obrigatório)*

### Requisitos Funcionais

**Edição (quem gerencia)**

- **RF-001**: Na edição de uma pergunta de quiz em rascunho, o app MUST oferecer "Adicionar imagem" no enunciado e em cada alternativa; cada pergunta MUST ter no máximo uma imagem e cada alternativa no máximo uma, e a alternativa MUST continuar tendo texto.
- **RF-002**: Ao escolher a imagem, o app MUST mostrar uma miniatura e exigir a descrição antes de salvar; descrição vazia ou só com espaços MUST ser recusada com explicação de que serve a quem usa leitor de tela.
- **RF-003**: O app MUST aceitar apenas imagens de formatos comuns e MUST recusar, com mensagem clara e sem perder o que já foi escrito, arquivo de outro tipo, ilegível ou corrompido.
- **RF-004**: O app MUST reduzir o tamanho da imagem antes de guardá-la, do mesmo jeito que faz com as fotos dos estudos, mantendo-a legível quando ampliada.
- **RF-005**: A tela MUST mostrar os limites: tamanho máximo por imagem, número máximo de imagens por quiz e o máximo de uma imagem por pergunta e uma por alternativa; passar do limite MUST ser recusado com mensagem que diz o limite e o que fazer.
- **RF-006**: Quem gerencia MUST poder trocar ou remover uma imagem; a imagem antiga MUST deixar de existir no armazenamento, sem deixar arquivo órfão.
- **RF-007**: A prévia do quiz MUST mostrar as imagens exatamente como o leitor as verá, sem contar tentativa.
- **RF-008**: Em quiz publicado, o app MUST recusar acrescentar, trocar, remover ou mudar a descrição de imagens, assim como já recusa alterar perguntas, dizendo que é preciso voltá-lo a rascunho; isso MUST valer também por acesso direto ao servidor.
- **RF-009**: Para publicar, o app MUST conferir que toda imagem tem descrição e MUST recusar a publicação indicando a pergunta e o campo.
- **RF-010**: Se o salvamento de uma imagem falhar, o app MUST manter o que a pessoa já escreveu, manter o quiz no estado em que estava e explicar o que fazer.
- **RF-011**: A tela de envio MUST avisar que fotos de pessoas, principalmente de crianças, só devem ser enviadas com autorização.
- **RF-012**: A tela de edição MUST mostrar miniaturas pequenas das imagens.

**Leitura (leitor)**

- **RF-013**: A imagem da pergunta MUST aparecer junto ao enunciado, ocupando a largura disponível, sem cortar o conteúdo e sem estourar a tela; no computador, em tamanho confortável de leitura, sem esticar.
- **RF-014**: O enunciado e as alternativas MUST aparecer antes das imagens, e a pergunta MUST poder ser respondida mesmo com a imagem ainda chegando; o espaço da imagem MUST ficar reservado enquanto carrega, sem deslocar o restante da tela.
- **RF-015**: Se uma imagem não carregar, o app MUST mostrar a descrição dela no lugar, permitir responder à pergunta e oferecer tentar carregar de novo.
- **RF-016**: Tocar ou clicar na imagem da pergunta MUST abri-la ampliada, com opção de fechar; ao fechar, o leitor MUST voltar exatamente à pergunta em que estava, com a alternativa já escolhida. Tudo MUST ser possível pelo teclado.
- **RF-017**: Alternativas com imagem MUST continuar sendo escolhidas tocando na alternativa inteira, com área de toque grande; ampliar a imagem da alternativa MUST ser uma ação separada, que não marca nem desmarca a alternativa.
- **RF-018**: Leitores de tela MUST anunciar a descrição de cada imagem junto ao enunciado ou à alternativa.
- **RF-019**: Depois do envio, o resultado e a correção de cada pergunta MUST mostrar as imagens da pergunta e das alternativas, com a correta indicada por texto e símbolo, nunca só por cor.
- **RF-020**: As imagens MUST NOT alterar a pontuação, a explicação, as tentativas nem a possibilidade de refazer o quiz.
- **RF-021**: O app MUST carregar as imagens sob demanda, apenas as da pergunta na tela e da seguinte, sem aumentar de forma perceptível o tempo de abertura da pergunta.

**Acesso e segurança**

- **RF-022**: As imagens MUST seguir as regras de acesso do estudo e do quiz: só quem pode ler o estudo e o quiz publicado as vê; as de rascunho só quem gerencia as vê. Quem não pode MUST receber, ao abrir o endereço direto, a mesma resposta dada a uma imagem inexistente.
- **RF-023**: As imagens MUST NOT revelar o gabarito: armazenamento, nomes de arquivo, endereços e respostas do servidor MUST NOT indicar qual alternativa é a correta antes do envio da tentativa.
- **RF-024**: Quando o quiz volta a rascunho, ou o estudo volta a rascunho ou é arquivado, as imagens MUST deixar de ser acessíveis aos leitores.
- **RF-025**: Excluir uma pergunta, o quiz ou o estudo MUST excluir também as imagens correspondentes do armazenamento, e o endereço delas MUST deixar de existir.
- **RF-026**: Se a pessoa perde o acesso ao estudo enquanto responde, as imagens MUST deixar de ser entregues e o envio MUST seguir as regras atuais do quiz.
- **RF-027**: As regras de acesso, de edição e de limites MUST ser aplicadas no servidor e no banco, e não somente na interface.

**Continuidade e privacidade**

- **RF-028**: Quizzes existentes MUST continuar funcionando exatamente como hoje; nenhuma pergunta antiga MUST exigir imagem ou descrição.
- **RF-029**: Perguntas com imagem MUST entrar nos limites atuais de perguntas e alternativas; as imagens MUST ter limites próprios.
- **RF-030**: A funcionalidade MUST NOT guardar nada novo sobre quem responde; as tentativas MUST continuar exatamente como são hoje.
- **RF-031**: O registro de dados pessoais e "Meus dados" MUST permanecer sem mudança, e uma verificação MUST confirmar que nenhum dado novo sobre pessoas foi criado.
- **RF-032**: Imagens reais MUST NOT entrar no repositório; testes e exemplos MUST usar apenas imagens fictícias.
- **RF-033**: Tudo MUST ser operável por teclado no computador, com ordem de foco lógica e foco sempre visível, e atender aos mesmos requisitos de acessibilidade do restante do app.

### Entidades Principais *(inclua se a funcionalidade envolver dados)*

- **Imagem da pergunta**: arquivo reduzido, com descrição obrigatória, ligado a uma pergunta; uma por pergunta no máximo.
- **Imagem da alternativa**: arquivo reduzido, com descrição obrigatória, ligado a uma alternativa; uma por alternativa no máximo. Não pode indicar, por nome, local ou tamanho, se a alternativa é a correta.
- **Descrição da imagem**: texto curto, obrigatório, lido por leitores de tela e exibido quando a imagem não carrega.

## Critérios de Sucesso *(obrigatório)*

### Resultados Mensuráveis

- **CS-001**: Quem gerencia acrescenta uma imagem com descrição a uma pergunta em menos de 1 minuto, em teste com pessoas fictícias.
- **CS-002**: 100% das tentativas de abrir imagens de rascunho, de outro ministério, de estudo arquivado ou por visitante recebem a mesma resposta dada a uma imagem inexistente.
- **CS-003**: 0 diferenças observáveis (nome, endereço, tamanho, cabeçalhos, resposta) entre imagem de alternativa correta e incorreta antes do envio.
- **CS-004**: Em rede lenta, o enunciado e as alternativas ficam utilizáveis sem esperar as imagens, e a tela não se desloca quando a imagem chega.
- **CS-005**: 100% das imagens têm descrição em todo quiz publicado.
- **CS-006**: Depois de excluir ou trocar imagens, 0 arquivos órfãos restam no armazenamento.
- **CS-007**: Todos os testes atuais do quiz continuam passando sem alteração; quizzes anteriores não mudam.
- **CS-008**: Em qualquer pergunta, ampliar e fechar a imagem preserva a resposta marcada em 100% dos casos, no toque e no teclado.
- **CS-009**: A abertura de uma pergunta com imagens não passa de 10% a mais que a de uma pergunta sem imagem, em rede móvel comum.

## Premissas

- Estudo arquivado: as imagens do quiz seguem a mesma regra das perguntas dele (continuam visíveis a quem já lê o quiz publicado), e o quiz continua respondível, como hoje.
- Os limites iniciais são: 10 MB por arquivo escolhido (antes da redução; é o mesmo teto das fotos dos estudos), 30 imagens por quiz, uma por pergunta e uma por alternativa; esses números podem ser ajustados no planejamento sem mudar a funcionalidade. O alvo depois da redução segue o das fotos dos estudos.
- "Formatos comuns" são os mesmos já aceitos nas fotos dos estudos.
- As imagens seguem o mesmo caminho de armazenamento e redução que as fotos dos estudos, com regras de acesso próprias do quiz para não revelar o gabarito; o desenho técnico fica para o planejamento.
- Trocar uma imagem de lugar (por exemplo, de uma alternativa para outra) é feito removendo e acrescentando de novo.
- A descrição tem tamanho curto (cerca de 150 caracteres), na linha dos demais textos do quiz.
- Esta funcionalidade parte do que já existe: quiz, estudos, imagens dos estudos, papéis, ministérios, "Minha conta", registro de dados pessoais e página de privacidade das funcionalidades 001 a 015.
- O app ainda não é usado por pessoas reais; os testes usam apenas dados e imagens fictícios.
- Fora do escopo: vídeo ou áudio nas perguntas, imagem na explicação, edição da imagem dentro do app (recorte, rotação), banco de imagens reaproveitáveis entre quizzes e reconhecimento automático do conteúdo das imagens.
