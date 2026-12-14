# Especificação da Funcionalidade: Nova Identidade Visual e Usabilidade das Telas

**Branch da Funcionalidade**: `021-nova-identidade-visual`

**Criada em**: 2026-12-09

**Status**: Rascunho

**Entrada**: Descrição do usuário: "Nova identidade visual e usabilidade das telas: dar ao app uma aparência acolhedora, com a cara da Igreja Metodista no Butantã, e tornar o uso mais intuitivo, sobretudo no celular e para pessoas mais velhas, aplicando o mesmo visual e as mesmas regras de usabilidade a todas as telas, sem mudar regras de negócio, permissões, endereços nem textos de conteúdo." A descrição completa está em `docs/design/texto-specify.md`.

## Objetivo

Dar ao app uma aparência acolhedora, com a cara da Igreja Metodista no Butantã, e tornar o uso mais intuitivo, sobretudo no celular e para pessoas mais velhas. Hoje o visual é pesado (muitas bordas e caixas), a tela inicial não deixa claro por onde começar, as abas de seção escondem opções que só aparecem ao arrastar para o lado, e o botão de criar conteúdo não tem destaque. Esta funcionalidade aplica um mesmo visual e as mesmas regras de usabilidade a todas as telas, começando pela base compartilhada (cores, fontes, botões, campos, navegação e padrões de tela), de modo que as telas que usam esses padrões herdem o novo visual sem ser reescritas. Nenhuma regra de negócio, permissão, endereço de tela ou texto de conteúdo muda.

## Definições

- **Guia visual**: o documento `docs/design/guia-visual.md`, fonte de verdade do visual e da usabilidade. Define cores, tipografia, medidas, componentes, padrões de tela, o mapa de todas as telas do app, as mudanças de comportamento e a ordem de aplicação.
- **Telas de referência**: os arquivos em `docs/design/telas/` (com os valores exatos) e suas imagens em `docs/design/previas/`. Cobrem 26 telas e estados.
- **Base visual**: cores, fontes, raios, sombras, ícones e logo definidos no guia.
- **Controle segmentado**: seletor de largura igual, com todas as opções visíveis, que substitui as abas que rolam para o lado.
- **Barra fixa de ação**: faixa colada na parte de baixo da tela com a ação principal, usada em formulários, leitura e quiz.
- **Estado vazio e estado de erro**: tela ou bloco que explica a situação (sem escalas, sem conexão, cadastro em análise) e oferece o próximo passo.
- **Telas desenhadas**: as que têm tela de referência. **Telas sem desenho**: as que reaproveitam um padrão do guia (mapa no capítulo 5 do guia).
- **Cartão de destaque**: o bloco de maior peso visual de uma tela, em cor de marca, que reúne a ação mais importante daquele momento (por exemplo, a próxima escala).
- **Tela pequena, média e larga**: as mesmas faixas da funcionalidade 012 (abaixo de 640 px, de 640 a 1023 px e a partir de 1024 px).
- **Tarefa de referência**: uma ação comum usada para medir se o caminho é curto e claro.

## Cenários de Usuário e Testes *(obrigatório)*

### História 1 - Base visual e identidade da igreja em qualquer tela (Prioridade: P1)

Em qualquer tela do app, a pessoa vê as mesmas cores, fontes e formas: fundo creme, cartões brancos de contorno fino, verde-azulado escuro nas ações e no item atual, títulos e texto com as fontes do guia, e o logo da igreja nos pontos definidos.

**Por que esta prioridade**: é a camada de que todas as outras dependem; sem ela, cada tela ficaria com um visual próprio.

**Teste Independente**: Pode ser testada abrindo, em largura de celular e de computador, as telas principais de cada área e conferindo cores, fontes, formas, logo e contraste contra o guia.

**Cenários de Aceitação**:

1. **Dado** qualquer tela do app (logada, pública ou de situação da conta), **Quando** é aberta, **Então** usa o fundo, os cartões, as cores de ação, os títulos e o texto definidos no guia, sem restos do visual anterior (azul escuro, bordas grossas, caixas cinza).
2. **Dado** qualquer texto ou contorno de controle, **Quando** é medido, **Então** cumpre o contraste do nível AA (4,5:1 para texto, 3:1 para texto grande e para o contorno de campos, opções e botões secundários).
3. **Dado** a cor clara da logo (decoração), **Quando** aparece, **Então** é usada só em fundos e destaques grandes, nunca em texto, botão ou ícone que carregue informação.
4. **Dado** qualquer estado (atual, pendente, confirmado, erro, não lido), **Quando** é mostrado, **Então** vem acompanhado de texto, ícone ou forma, e não só de cor.
5. **Dado** a tela de entrar, o Início do celular e a navegação do computador, **Quando** são abertos, **Então** mostram o logo da igreja no quadrado branco definido no guia.
6. **Dado** qualquer ícone do app, **Quando** é exibido, **Então** é desenhado (não é emoji) e, se não tiver função própria, é ignorado por leitores de tela; botão só com ícone tem nome acessível.

---

### História 2 - Navegação, cabeçalho e menu da pessoa (Prioridade: P1)

A pessoa percorre o app pela barra inferior (celular) ou pela coluna lateral (computador) com a tela atual claramente destacada; o cabeçalho diz onde ela está e como voltar; o menu da pessoa abre de baixo no celular com seus itens e "Sair" separado.

**Por que esta prioridade**: é o esqueleto presente em todas as telas logadas.

**Teste Independente**: Pode ser testada com contas de teste de cada papel, em largura de celular e de computador, navegando entre áreas, entrando numa tela interna e abrindo o menu.

**Cenários de Aceitação**:

1. **Dado** qualquer tela logada em tela pequena ou média, **Quando** a barra inferior é exibida, **Então** mostra os cinco destinos de sempre, com a atual destacada por pílula, rótulo em negrito e leitura "atual" para leitor de tela, e os rótulos inteiros em 360 px.
2. **Dado** qualquer tela logada em tela larga, **Quando** a coluna lateral é exibida, **Então** mostra o logo, o nome da igreja, os mesmos cinco destinos e a atual destacada do mesmo modo.
3. **Dado** uma tela interna, **Quando** é aberta, **Então** o cabeçalho traz o botão Voltar com o nome da tela anterior (o mapa de rotas existente continua sendo a fonte), de pelo menos 44 px de altura.
4. **Dado** o botão com as iniciais da pessoa, **Quando** é acionado, **Então** abre o menu em folha de baixo no celular, com nome, função, os itens permitidos ao papel (como hoje), contador de pendências onde houver e "Sair" separado no fim; fecha por toque fora, tecla Esc e escolha de item, devolvendo o foco ao botão quando fecha sem escolher destino.
5. **Dado** uma tela de leitura, formulário, resposta de disponibilidade ou quiz, **Quando** é aberta no celular, **Então** a barra inferior é substituída pela barra fixa de ação da tela, sem empilhar duas barras; no computador a coluna lateral continua à vista.
6. **Dado** o sino de avisos, **Quando** há avisos novos, **Então** mostra o contador com texto equivalente para leitor de tela.

---

### História 3 - Seções sem rolagem lateral e botão de criar com destaque (Prioridade: P1)

Nas áreas com várias seções, todas as opções ficam visíveis ao mesmo tempo; o conteúdo arquivado vira um link no fim da lista; e quem pode criar informativo ou estudo encontra um botão claro, longe das iniciais da pessoa.

**Por que esta prioridade**: resolve duas queixas diretas do dia a dia (opções escondidas e botão de criar sem destaque).

**Teste Independente**: Pode ser testada com contas de membro, líder e administrador em Escalas, Estudos, Ministérios, Avisos e Informativos, em celular e computador.

**Cenários de Aceitação**:

1. **Dado** Escalas, Estudos, Ministérios ou Avisos em qualquer largura, **Quando** são abertos, **Então** as seções aparecem em controle segmentado de largura igual (no máximo três opções), sem rolagem lateral, com a atual destacada por texto e forma, e o contador de pendência em cada opção que o tiver.
2. **Dado** o controle segmentado no celular, **Quando** o rótulo visível é curto (por exemplo, "Minhas"), **Então** o nome acessível continua o completo (por exemplo, "Minhas escalas").
3. **Dado** Informativos ou Estudos, **Quando** a lista é exibida, **Então** "Arquivados" não é mais uma aba: há o link "Ver … arquivados" ao fim da lista, que leva à mesma tela e ao mesmo endereço de antes.
4. **Dado** quem hoje pode criar informativo ou estudo, **Quando** abre a lista correspondente no celular, **Então** vê o botão flutuante com ícone e texto ("Novo informativo", "Novo estudo") no canto inferior direito, acima da barra de navegação e sem cobrir o conteúdo final da lista.
5. **Dado** a mesma pessoa no computador, **Quando** abre a mesma lista, **Então** o botão aparece como botão comum à direita, na linha do título, e o botão flutuante não aparece.
6. **Dado** quem hoje não pode criar, **Quando** abre as mesmas listas, **Então** não vê o botão (nenhuma permissão muda).
7. **Dado** endereços antigos ou salvos de qualquer aba ou da lista de arquivados, **Quando** são abertos, **Então** chegam à mesma tela de antes com a área correta destacada.

---

### História 4 - Tela inicial que diz por onde começar (Prioridade: P1)

O Início mostra, em ordem, o que a pessoa precisa fazer agora: a próxima escala com as ações no próprio cartão, o que espera resposta, o estudo em andamento e o informativo mais recente.

**Por que esta prioridade**: o "não sei por onde começar" é a queixa principal e o Início é a primeira tela de toda sessão.

**Teste Independente**: Pode ser testada com contas de teste com e sem escalas, com e sem pendências e sem ministério, em celular e computador.

**Cenários de Aceitação**:

1. **Dado** uma pessoa com escala futura, **Quando** abre o Início, **Então** o cartão de destaque mostra a data, o ministério, a função e o horário da próxima escala, com "Confirmar presença" e "Pedir troca" no próprio cartão.
2. **Dado** o cartão da próxima escala, **Quando** a pessoa confirma, **Então** a resposta é registrada pela mesma ação de hoje e o cartão passa a mostrar "Confirmada" no lugar dos botões; "Pedir troca" leva à tela da escala, onde cada vaga da pessoa já tem o pedido de troca de hoje (escolher quem assume a vaga), sem regra nova.
3. **Dado** uma pessoa com pendências, **Quando** abre o Início, **Então** a lista "Precisa de você" mostra, com contador e link para a tela correspondente, as escalas sem resposta, os pedidos de troca para decidir e as consultas de disponibilidade abertas, e só o que existir.
4. **Dado** uma pessoa sem pendências, **Quando** abre o Início, **Então** vê "Tudo em dia" no lugar da lista.
5. **Dado** uma pessoa que ainda não participa de nenhum ministério, **Quando** abre o Início, **Então** o cartão de destaque dá boas-vindas e leva à lista de ministérios (e, se participa de ministério mas não tem escala próxima, o cartão diz "Você não tem escala próxima" e leva a Escalas), e a trilha "Comece por aqui" aparece quando houver.
6. **Dado** o Início no computador, **Quando** é aberto, **Então** o cartão de destaque e a lista "Precisa de você" ficam lado a lado e os cartões de estudo e informativos formam uma fileira abaixo, sem faixas vazias nas laterais.
7. **Dado** a tarefa de referência "confirmar a próxima escala", **Quando** é feita a partir do Início, **Então** exige no máximo um toque ou clique.

---

### História 5 - Entrar e criar conta (Prioridade: P2)

A tela de entrar é acolhedora e simples, com o Google em primeiro lugar; criar conta é dividido em dois passos curtos.

**Por que esta prioridade**: é a porta de entrada de quem chega; o cadastro longo é um ponto de desistência, mas as pessoas já cadastradas dependem pouco dele.

**Teste Independente**: Pode ser testada sem estar logado, com cadastro novo, com erros de validação e com entrada pelo Google (simulada no ambiente de teste).

**Cenários de Aceitação**:

1. **Dado** a tela de entrar, **Quando** é aberta, **Então** mostra a faixa com o logo e o horário do culto, "Continuar com Google" em primeiro lugar, o separador "ou use o seu email", os campos de email e senha, "Esqueci a minha senha", "Criar conta" e "Ver informativos públicos".
2. **Dado** o campo de senha (entrar e criar conta), **Quando** a pessoa aciona "Mostrar", **Então** a senha fica visível e o mesmo botão a oculta de novo.
3. **Dado** uma tentativa de entrar com erro (Google ou email e senha), **Quando** a tela volta, **Então** a mensagem aparece acima do formulário e, quando for de um campo, junto dele, com ícone, texto e borda de erro, ligada ao campo para leitores de tela; o email digitado é mantido.
4. **Dado** criar conta, **Quando** é aberta, **Então** o primeiro passo reúne Google, nome, email e senha, com a dica da senha, e mostra "Passo 1 de 2" com barra de progresso.
5. **Dado** o primeiro passo preenchido, **Quando** a pessoa continua, **Então** vê o passo "Sobre você" (sexo, telefone, ministérios de interesse e confirmação de idade), com botão Voltar, e pode voltar sem perder o que digitou.
6. **Dado** o cadastro em dois passos, **Quando** a pessoa conclui o segundo, **Então** o cadastro é enviado de uma só vez, com os mesmos campos, validações e dados gravados de hoje, e nada é guardado no aparelho nem no servidor antes desse envio; a senha nunca é guardada fora do formulário.
7. **Dado** um erro de validação apontado no envio final, **Quando** a tela volta, **Então** a pessoa é levada ao passo onde está o campo com erro, com a mensagem junto dele.
8. **Dado** quem entra pelo Google, **Quando** completa o cadastro, **Então** não passa pelo primeiro passo e segue o fluxo de completar cadastro de hoje.

---

### História 6 - Formulários e respostas fáceis de preencher (Prioridade: P2)

Os formulários usam campos grandes com rótulo visível, escolhas em opções grandes marcadas com cor, forma e texto, e uma barra fixa com a ação principal.

**Por que esta prioridade**: é onde líderes e membros passam mais tempo ativo (escalas, disponibilidade, gestão).

**Teste Independente**: Pode ser testada preenchendo a resposta de uma consulta de disponibilidade, criando uma escala e errando de propósito um campo, em celular e computador.

**Cenários de Aceitação**:

1. **Dado** qualquer campo de formulário, **Quando** é exibido, **Então** tem rótulo sempre visível acima, altura mínima de 52 px, dica abaixo quando houver, e foco visível.
2. **Dado** um campo com erro, **Quando** a tela volta, **Então** mostra borda de erro, ícone e mensagem junto ao campo, ligados por associação acessível.
3. **Dado** escolhas de uma ou várias opções (sexo, ministérios, alternativas), **Quando** são exibidas, **Então** cada opção é um alvo inteiro de pelo menos 52 px; a marcada se distingue por cor, círculo ou quadrado preenchido e texto em negrito.
4. **Dado** responder uma consulta de disponibilidade, **Quando** a tela é aberta, **Então** cada data tem três botões grandes (Disponível, Indisponível, Sem resposta) com ícone e texto, e a barra fixa traz "Salvar minhas respostas" ocupando toda a largura.
5. **Dado** nova escala (e demais formulários de gestão), **Quando** a tela é aberta, **Então** mostra os campos do formulário atual (nome do evento, data, horário, observação) e a barra fixa com "Cancelar" e a ação principal.
6. **Dado** a barra fixa de ação, **Quando** o teclado do aparelho abre, **Então** a ação continua alcançável e nenhum campo fica escondido atrás dela.
7. **Dado** o envio de um formulário, **Quando** está em andamento, **Então** o botão fica indisponível e mostra "Aguarde..." como hoje.

---

### História 7 - Leitura e quiz confortáveis (Prioridade: P2)

Estudos, informativos, trilhas e termos têm texto grande e confortável, destaque para o ponto de reflexão e a ação principal sempre à vista; o quiz mostra uma pergunta por vez, com progresso, e um resultado claro.

**Por que esta prioridade**: ler e estudar é o uso de mais tempo contínuo; precisa ser confortável também para quem enxerga pior.

**Teste Independente**: Pode ser testada abrindo um estudo com quiz, respondendo e vendo o resultado, em celular e computador, também com fonte maior no aparelho.

**Cenários de Aceitação**:

1. **Dado** um estudo, informativo ou trilha, **Quando** é aberto, **Então** mostra Voltar, rótulo da série, título, meta (tipo e tempo), texto de leitura em 17 px com espaçamento confortável e a barra fixa com a ação principal ("Marcar como concluído", "Fazer o quiz" quando houver).
2. **Dado** a leitura no computador, **Quando** é aberta, **Então** mantém largura de linha confortável e usa a coluna lateral já existente, sem esticar o texto na largura toda.
3. **Dado** um quiz em andamento, **Quando** a pessoa responde, **Então** vê "Pergunta X de Y" com barra de progresso, o enunciado grande, as alternativas como opções grandes e "Anterior" e "Próxima" na barra fixa; o rascunho local de respostas continua funcionando como hoje.
4. **Dado** um quiz enviado, **Quando** o resultado aparece, **Então** o cartão de destaque mostra "Você acertou X de Y" e cada pergunta mostra "Acertou" ou "Errou" com ícone e texto, o que a pessoa marcou, a resposta correta quando errou e a explicação quando houver; "Refazer o quiz" e "Voltar ao estudo" ficam na barra fixa.
5. **Dado** a regra de privacidade do quiz (resumo só com pelo menos 3 respostas), **Quando** qualquer tela do quiz é exibida, **Então** nada do que a pessoa vê passa a identificar outra pessoa.

---

### História 8 - Gestão, relatórios e tabelas (Prioridade: P2)

Quem decide e quem lidera encontra pedidos e aprovações com a decisão no próprio cartão; relatórios e tabelas aproveitam a tela larga.

**Por que esta prioridade**: é o uso de líderes e administradores, menos numerosos, mas com mais tempo no computador.

**Teste Independente**: Pode ser testada com contas de líder e administrador, no celular e no computador.

**Cenários de Aceitação**:

1. **Dado** Pedidos e aprovações, **Quando** é aberto, **Então** cada pessoa tem um cartão com nome, contexto e as ações "Aceitar" ou "Aprovar" e "Recusar" no próprio cartão, e cada seção mostra a quantidade pendente.
2. **Dado** a tela de Relatórios no computador, **Quando** é aberta, **Então** mostra os filtros e as ações "Baixar planilha" e "Imprimir" no alto, cartões com números e barras de porcentagem e a tabela de escalas que precisam de atenção, com cabeçalho de colunas, legenda para leitor de tela e a situação em etiqueta com texto.
3. **Dado** a página de impressão dos relatórios, **Quando** é aberta, **Então** continua sóbria, em preto sobre branco, sem o visual de tela.
4. **Dado** qualquer tabela de trabalho (Louvor, Usuários, Relatórios), **Quando** é exibida, **Então** mantém a rolagem própria e o cabeçalho fixo de hoje, com o novo visual, e no celular nenhuma tabela força rolagem horizontal da página.
5. **Dado** a central de um ministério, **Quando** é aberta, **Então** mostra título, descrição, a etiqueta do papel da pessoa e as opções agrupadas por finalidade, com contadores onde houver pendência, e cada opção só aparece a quem hoje a vê.

---

### História 9 - Estados vazios, erros e avisos (Prioridade: P2)

Quando não há conteúdo, quando algo falha ou quando a conta aguarda aprovação, a tela explica o que está acontecendo e oferece o próximo passo; os avisos ficam fáceis de distinguir entre lidos e não lidos.

**Por que esta prioridade**: são os momentos em que quem está inseguro mais precisa de orientação.

**Teste Independente**: Pode ser testada com contas sem escalas, sem informativos, sem pendências, com a conexão desligada e com uma conta aguardando aprovação.

**Cenários de Aceitação**:

1. **Dado** uma lista sem itens (sem escalas, sem informativos, sem pendências), **Quando** é exibida, **Então** mostra ícone, título, uma frase que explica o motivo e, havendo caminho, um botão para o próximo passo.
2. **Dado** uma falha ao carregar ou falta de conexão, **Quando** a tela é exibida, **Então** aparece em cor de atenção (nunca vermelho), com a explicação e o botão "Tentar de novo".
3. **Dado** a conta aguardando aprovação, com cadastro recusado ou com acesso removido, **Quando** a tela é aberta, **Então** usa o mesmo bloco centralizado, com os textos de hoje e só "Sair" como ação, quando for o caso.
4. **Dado** a lista de avisos, **Quando** é aberta, **Então** mostra "Todos" e "Não lidos" em controle segmentado, "Marcar todos como lidos", "Carregar mais", ícone desenhado por área e, nos não lidos, ponto e título em negrito (nunca só o ponto).
5. **Dado** Minha conta, **Quando** é aberta, **Então** mostra o cartão com nome e email, a frase de que o email é o login e não pode ser alterado, e os blocos de preferências de avisos e de meus dados, com os textos de hoje.
6. **Dado** o menu da pessoa e a página de mensagens, **Quando** exibem erro ou informação, **Então** a faixa leva ícone, texto e cor da situação, com anúncio por leitor de tela (alerta para erro, status para o resto).

---

### História 10 - Telas sem desenho herdam o visual (Prioridade: P2)

As telas que não têm desenho próprio (editores, gestão, Louvor, Usuários, Meus dados, termos, recuperar senha) aparecem com o mesmo visual por usarem os mesmos componentes e padrões.

**Por que esta prioridade**: sem isso, o app ficaria com duas aparências; o mapa do guia diz qual padrão cada tela segue.

**Teste Independente**: Pode ser testada percorrendo a lista de telas do capítulo 5 do guia e comparando cada uma com a tela de referência do padrão indicado.

**Cenários de Aceitação**:

1. **Dado** cada tela do mapa do guia, **Quando** é aberta em celular e computador, **Então** segue o padrão indicado, sem componente do visual anterior e sem largura de contêiner própria fora dos padrões.
2. **Dado** os editores de estudo e de quiz, a gestão de estudos, trilhas e informativos, o Louvor, funções e aptidões, Usuários, Meus dados, termos e recuperar senha, **Quando** são abertos, **Então** usam os campos, botões, cartões, listas, tabelas e barras do guia, e nenhuma funcionalidade deles muda.
3. **Dado** a página pública de informativos, **Quando** é aberta por visitante, **Então** usa a lista de cartões e a identidade da igreja, sem exigir login nem mostrar o que hoje não mostra.

---

### História 11 - Identidade ao instalar o app (Prioridade: P3)

Quem instala o app no celular vê o logo e as cores da igreja no ícone e na barra do navegador.

**Por que esta prioridade**: completa a identidade, mas não bloqueia o uso das telas.

**Teste Independente**: Pode ser testada instalando o app num aparelho de teste e conferindo o ícone, o nome e a cor da barra.

**Cenários de Aceitação**:

1. **Dado** o app instalado, **Quando** aparece na tela do aparelho, **Então** o ícone usa o logo da igreja nas cores da nova identidade, com o mesmo nome de hoje.
2. **Dado** o app aberto, **Quando** a barra do navegador ou do sistema é exibida, **Então** usa a cor de marca definida no guia.
3. **Dado** as fontes do app, **Quando** uma tela é aberta, **Então** são servidas pelo próprio app, sem depender de serviço externo durante o uso e sem custo.

---

### História 12 - Verificação e registro (Prioridade: P2)

A mudança é conferida tela a tela e a decisão fica registrada para quem vier depois.

**Por que esta prioridade**: repaginar sem conferir contraste, larguras e testes é o caminho mais curto para quebrar o que já funciona.

**Teste Independente**: Pode ser testada rodando a suíte de testes, as verificações automáticas de largura e navegação e a conferência manual de uma lista de telas em 360 px e 1280 px.

**Cenários de Aceitação**:

1. **Dado** a suíte de testes completa, **Quando** é executada, **Então** passa inteira, e os testes que dependiam do visual anterior ou das abas foram atualizados para o novo comportamento, mantendo o que cada um garante.
2. **Dado** cada tela desenhada e cada tela sem desenho, **Quando** é conferida em 360 px e em 1280 px (e 1920 px em leitura e tabela), **Então** não há rolagem horizontal da página, e o zoom de 200% não corta nada.
3. **Dado** a decisão de identidade, fontes e instalação, **Quando** a funcionalidade é fechada, **Então** existe um registro de decisão em `docs/decisions/` e o guia do projeto (`docs/estrutura.md` e `docs/navegacao-e-padroes.md`) aponta para o guia visual.
4. **Dado** os nomes acessíveis de botões, links e campos, **Quando** os testes de ponta a ponta são executados, **Então** continuam encontrando os elementos pelo mesmo nome e papel.

---

### Casos Limite

- **Fonte maior ou zoom de 200%**: nada pode ser cortado nem sobreposto; a barra inferior, o controle segmentado e os cartões quebram em linhas sem esconder texto.
- **Texto longo**: título de informativo com muitas linhas, nome de pessoa muito longo e e-mail longo quebram em linhas dentro do cartão, sem estourar a largura.
- **Contadores grandes**: acima de 99 pendências, o contador mostra "99+" com texto equivalente para leitor de tela.
- **Papéis**: membro, líder e administrador veem exatamente o que veem hoje; o botão de criar, os itens do menu e as ações de decisão só aparecem a quem já podia usar.
- **Escala já respondida**: o cartão da próxima escala no Início mostra a situação atual no lugar dos botões; escala recusada oferece "Mudar recusa", como a tela de escalas de hoje.
- **Participa de ministério, sem escala próxima**: o cartão de destaque do Início diz que não há escala próxima e leva a Escalas; as boas-vindas ficam só para quem não participa de nenhum ministério.
- **Mais de uma escala no mesmo dia**: o cartão de destaque mostra a primeira em ordem de data e horário; as demais aparecem em Escalas.
- **Cadastro em dois passos**: recarregar a página, voltar do navegador ou perder a conexão no meio do cadastro não pode gravar nada a meio caminho; a pessoa recomeça do primeiro passo.
- **Conexão lenta**: o logo e as fontes não bloqueiam o uso; enquanto não chegam, o texto aparece com a fonte padrão do aparelho, sem salto brusco de layout.
- **Tablet (640 a 1023 px)**: segue o celular com grades de 2 colunas, como hoje.
- **Leitores de tela e teclado**: a ordem de leitura e de foco acompanha a ordem visual; a barra fixa de ação e o botão flutuante são alcançáveis por teclado e não prendem o foco.
- **Tema**: o app continua só com tema claro; o modo escuro do aparelho não altera as telas. *(Superado pela funcionalidade 028: a pessoa pode escolher Escuro ou Automático em Conta; o padrão segue Claro. Ver ADR 0038.)*
- **Impressão**: a página de impressão não herda o visual de tela.

## Requisitos *(obrigatório)*

### Requisitos Funcionais

**Base visual e identidade**

- **RF-001**: O app MUST usar em todas as telas a base visual definida no guia (cores, fontes, raios, sombras, ícones e logo), e MUST NOT manter elementos do visual anterior em nenhuma tela.
- **RF-002**: Todo texto MUST cumprir contraste de pelo menos 4,5:1 (3:1 para texto grande), e todo contorno de campo, opção ou botão secundário MUST cumprir 3:1. A cor clara da logo MUST ser usada só em decoração, nunca em texto, botão ou ícone informativo.
- **RF-003**: Nenhum estado (atual, pendente, confirmado, erro, não lido, marcado) MUST depender só de cor: MUST haver texto, ícone ou forma.
- **RF-004**: Os ícones MUST ser desenhados, sem emoji em nenhuma tela. Ícones decorativos MUST ser ignorados por leitores de tela, e botões só com ícone MUST ter nome acessível.
- **RF-005**: O logo MUST aparecer na navegação do computador, no cabeçalho do Início do celular e na tela de entrar, no quadrado branco definido no guia.

**Navegação, cabeçalho e menu**

- **RF-006**: A barra inferior (tela pequena e média) e a coluna lateral (tela larga) MUST mostrar os mesmos cinco destinos de hoje, na mesma ordem, e MUST destacar a tela atual por forma e texto, com anúncio de "atual" para leitores de tela; os destinos e a ordem MUST continuar vindo da definição única de navegação.
- **RF-007**: Telas internas MUST ter o botão Voltar com o nome da tela anterior, a partir do mapa de rotas existente.
- **RF-008**: O menu da pessoa MUST abrir em folha de baixo no celular, com nome, função, itens do papel e "Sair" separado, e MUST manter o comportamento de teclado, fechamento e foco de hoje.
- **RF-009**: Em telas de leitura, formulário, resposta de disponibilidade e quiz, a barra inferior MUST dar lugar à barra fixa de ação no celular; a ação principal MUST ficar sempre à vista e alcançável com o teclado do aparelho aberto.

**Seções e botão de criar**

- **RF-010**: As seções de Escalas, Estudos, Ministérios e Avisos MUST aparecer em controle segmentado de largura igual, com no máximo três opções e sem rolagem lateral; opções além de três MUST ir para um link no fim da lista.
- **RF-011**: O rótulo visível do controle segmentado MAY ser curto no celular, mas o nome acessível MUST continuar o completo.
- **RF-012**: "Arquivados" de Informativos e de Estudos MUST ser um link "Ver … arquivados" ao fim da lista, levando às mesmas telas e aos mesmos endereços de hoje. Nenhum endereço MUST deixar de funcionar.
- **RF-013**: O botão de criar informativo e o de criar estudo MUST aparecer só a quem hoje pode criar. No celular MUST ser flutuante com ícone e texto, acima da barra inferior e sem cobrir o fim da lista; no computador MUST ser um botão comum à direita, na linha do título.

**Tela inicial**

- **RF-014**: O Início MUST mostrar, em ordem: saudação, cartão de destaque da próxima escala, lista "Precisa de você", estudo em andamento e informativo mais recente.
- **RF-015**: O cartão da próxima escala MUST trazer "Confirmar presença" e "Pedir troca" usando as mesmas ações, regras e permissões de hoje, MUST mostrar a situação atual quando a pessoa já respondeu e MUST NOT criar regra nova.
- **RF-016**: A lista "Precisa de você" MUST mostrar só o que existir, com contador e link para a tela correspondente; sem pendências MUST mostrar "Tudo em dia".
- **RF-017**: Quem não participa de nenhum ministério MUST ver o cartão de boas-vindas que leva à lista de ministérios; a trilha "Comece por aqui" MUST continuar aparecendo nas condições de hoje.
- **RF-018**: No computador, o Início MUST reorganizar o conteúdo em colunas, sem a coluna de celular centralizada com faixas vazias.

**Entrar e criar conta**

- **RF-019**: A tela de entrar MUST trazer a faixa com o logo e o horário do culto, "Continuar com Google" em primeiro lugar, email e senha, "Esqueci a minha senha", "Criar conta" e "Ver informativos públicos", e os erros MUST aparecer com ícone, texto e borda de erro, ligados ao campo quando forem de um campo.
- **RF-020**: Os campos de senha de entrar e de criar conta MUST ter o botão "Mostrar"/"Ocultar".
- **RF-021**: Criar conta MUST ser dividido em dois passos (acesso; depois sobre você) com barra de progresso, "Passo X de 2" e Voltar, preservando os mesmos campos, validações e dados gravados de hoje.
- **RF-022**: Os dados do cadastro em andamento MUST ficar apenas na própria tela enquanto a pessoa avança e volta; nada MUST ser gravado no aparelho nem no servidor antes do envio final, e a senha MUST NOT ser guardada fora do formulário.
- **RF-023**: Um erro de validação do envio final MUST levar a pessoa ao passo onde está o campo, com a mensagem junto dele. Quem entra pelo Google MUST seguir sem o primeiro passo.

**Formulários, opções e respostas**

- **RF-024**: Todo campo de formulário MUST ter rótulo sempre visível, altura mínima de 52 px, dica e erro ligados ao campo e foco visível.
- **RF-025**: Escolhas de uma ou várias opções MUST ser alvos inteiros de pelo menos 52 px, com a opção marcada distinguível por cor, forma e texto.
- **RF-026**: A resposta de consulta de disponibilidade MUST mostrar, por data, os três botões Disponível, Indisponível e Sem resposta com ícone e texto, e a barra fixa com "Salvar minhas respostas".
- **RF-027**: Formulários de gestão (nova escala, nova consulta e semelhantes) MUST usar os mesmos campos de hoje e a barra fixa com "Cancelar" e a ação principal.
- **RF-028**: O envio MUST continuar desativando o botão e mostrando "Aguarde..." enquanto está em andamento.

**Leitura e quiz**

- **RF-029**: A leitura de estudo, informativo, trilha e termos MUST usar texto de 17 px, destaque em cartão para o ponto de reflexão quando houver e a ação principal na barra fixa, mantendo a largura de linha confortável no computador.
- **RF-030**: O quiz MUST mostrar "Pergunta X de Y" com progresso e alternativas como opções grandes, e o resultado MUST mostrar o total de acertos e, por pergunta, "Acertou" ou "Errou" com ícone e texto, a resposta correta e a explicação quando houver. O rascunho local e a regra de privacidade do quiz MUST NOT mudar.

**Gestão, relatórios e tabelas**

- **RF-031**: Pedidos e aprovações MUST mostrar um cartão por pessoa com as ações de decisão no próprio cartão e a quantidade pendente em cada seção.
- **RF-032**: Relatórios MUST apresentar, no computador, filtros e ações no alto, números em cartões com barra de porcentagem e tabela com cabeçalho e legenda; a impressão MUST continuar em preto sobre branco, sem o visual de tela.
- **RF-033**: Tabelas de trabalho MUST manter a rolagem própria e o cabeçalho fixo de hoje com o novo visual; no celular nenhuma tabela MUST forçar rolagem horizontal da página.
- **RF-034**: A central de um ministério MUST agrupar suas opções por finalidade com contadores onde houver pendência, mostrando cada opção só a quem hoje a vê.

**Estados e avisos**

- **RF-035**: Listas vazias MUST explicar o motivo e oferecer o próximo passo; falhas de carregamento e falta de conexão MUST aparecer em cor de atenção, com "Tentar de novo".
- **RF-036**: As telas de aguardando aprovação, cadastro recusado e acesso removido MUST usar o mesmo bloco centralizado, mantendo os textos de hoje.
- **RF-037**: A lista de avisos MUST oferecer "Todos" e "Não lidos", "Marcar todos como lidos", "Carregar mais" e ícone desenhado por área, e MUST distinguir o não lido por ponto e título em negrito.
- **RF-038**: Mensagens de erro, atenção e informação MUST trazer ícone, texto e cor da situação, anunciadas como alerta (erro) ou status (demais).

**Telas sem desenho e identidade**

- **RF-039**: Toda tela do mapa do guia que não tem desenho próprio MUST seguir o padrão indicado no guia, usando os mesmos componentes e padrões, sem larguras de contêiner próprias e sem componentes do visual anterior.
- **RF-040**: A cor da barra do navegador e os ícones do app instalado MUST seguir a nova identidade, e as fontes MUST ser servidas pelo próprio app, sem serviço externo durante o uso e sem custo.

**Preservação e verificação**

- **RF-041**: Nenhuma regra de negócio, permissão, endereço de tela, texto de conteúdo, dado gravado ou migração do banco MUST mudar. Quem pode ver ou fazer cada coisa MUST continuar sendo decidido pelo banco.
- **RF-042**: Os nomes acessíveis de botões, links e campos MUST ser preservados (inclusive quando o rótulo visível encurta ou muda para linguagem mais próxima, como "Não posso" para a recusa de uma escala), para que os testes e os leitores de tela continuem funcionando.
- **RF-043**: Toda tela MUST funcionar em 360 px e em 1280 px (e em 1920 px nas de leitura e de tabela) sem rolagem horizontal da página e com zoom de 200% sem corte, e o comportamento responsivo MUST ser só por CSS, sem trocar componentes por JavaScript conforme a largura.
- **RF-044**: A decisão de identidade, fontes e instalação MUST ser registrada em `docs/decisions/`, e `docs/estrutura.md` e `docs/navegacao-e-padroes.md` MUST apontar para o guia visual.

### Entidades Principais

Esta funcionalidade não cria nem altera dados. Os elementos de que ela trata são visuais e de interface:

- **Base visual**: conjunto de cores, fontes, raios, sombras, ícones e logo, definido uma única vez e usado por todas as telas.
- **Componente**: peça reutilizável de interface (botão, campo, opção, controle segmentado, cartão, lista, etiqueta, contador, barra, mensagem, estado vazio, folha de baixo), definida no guia.
- **Padrão de tela**: modelo reutilizável de tela (lista de cartões, formulário, leitura, central, tabela de trabalho, passo a passo), que os componentes compõem.
- **Tela de referência**: desenho em `docs/design/telas/` que mostra, com valores exatos, como uma tela deve ficar.

## Critérios de Sucesso *(obrigatório)*

### Resultados Mensuráveis

- **CS-001**: 100% das telas do mapa do guia usam a nova base visual e nenhuma mantém elementos do visual anterior (conferido tela a tela, em celular e computador).
- **CS-002**: 100% dos textos e contornos de controle das telas desenhadas cumprem o contraste definido (4,5:1 para texto e 3:1 para texto grande e contornos), conferido por medição.
- **CS-003**: Nenhuma tela do app exige rolagem horizontal da página em 360 px e em 1280 px, e nenhuma seção tem opções escondidas para o lado.
- **CS-004**: A tarefa de referência "confirmar a próxima escala" a partir do Início exige no máximo 1 toque ou clique, e as tarefas de referência "criar um informativo" e "responder uma consulta de disponibilidade" exigem no máximo 3 toques ou cliques a partir do Início, em qualquer tamanho de tela.
- **CS-005**: Numa conferência com contas de teste de membro, líder e administrador, 100% do que cada papel via e podia fazer antes continua igual (nenhuma permissão muda).
- **CS-006**: A suíte de testes completa passa, e os testes de navegação, de larguras e de acesso continuam garantindo o que garantiam antes.
- **CS-007**: Numa conferência com pelo menos 5 pessoas do público do app, incluindo 2 com mais de 60 anos, pelo menos 4 conseguem, sem ajuda, achar a próxima escala e confirmá-la e achar um informativo recente na primeira tentativa.
- **CS-008**: Todo botão, link e campo mantém o mesmo nome acessível de antes, medido pelos testes de ponta a ponta existentes.
- **CS-009**: O app instalado mostra o logo e a cor da nova identidade, e nenhuma fonte ou imagem do visual é pedida a serviço externo durante o uso.

## Premissas

- A direção visual, as telas de referência e o guia foram decididos em conjunto com o mantenedor e estão em `docs/design/`; este documento descreve o que muda para quem usa, e os detalhes de medida, cor e componente estão no guia.
- O público é majoritariamente de celular e inclui muitas pessoas mais velhas; o computador é usado sobretudo por líderes e pela secretaria. O app continua só com tema claro.
- As telas de referência são exemplos com dados fictícios; os textos e dados reais continuam sendo os do app. Mensagens como "Senha incorreta" nas telas de referência são ilustrativas.
- O botão visível "Não posso" é só um texto mais próximo para a ação de recusar uma escala; a ação, o motivo opcional e o nome acessível "Recusar" não mudam.
- "Pedir troca" no cartão da próxima escala leva à tela da escala, onde o pedido de troca que já existe é feito por vaga (escolher quem assume a vaga); a confirmação responde na hora pela ação existente, no próprio cartão.
- O cadastro em dois passos é só apresentação: o envio é um só, com as validações de hoje, e erros do envio final levam ao passo do campo. O primeiro passo não grava nada antes do fim.
- A tela de impressão dos relatórios e os arquivos de planilha e de cópia de dados não mudam.
- As fontes e o logo são gratuitos e servidos pelo próprio app (princípio de custo zero); os ícones do app instalado serão refeitos a partir do logo fornecido pela igreja.
- As telas sem desenho (editores, gestão, Louvor, Usuários, Meus dados, termos, recuperar senha) herdam o visual dos componentes e padrões, e eventuais ajustes finos delas fazem parte desta funcionalidade, sem novas funcionalidades.
- A conferência de usabilidade com pessoas (CS-007) pode ser feita em pequena escala, com contas de teste, antes de a funcionalidade ir para produção.
