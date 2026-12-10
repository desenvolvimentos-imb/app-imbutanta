Funcionalidade: Listas de pessoas compactas e fáceis de gerenciar.

OBJETIVO

Fazer com que telas que mostram pessoas continuem fáceis de ler e de usar quando a lista cresce. Hoje cada pessoa ocupa um cartão (ou uma linha dentro de um cartão): num ministério com muita gente, como o Louvor, o cartão do ministério em "Meus ministérios" fica enorme, e a seção "Participantes" da página do ministério vira uma pilha de cartões, cada um com vários botões dentro. A funcionalidade troca essas listas por apresentações compactas, com busca e filtro, sem mudar quem pode ver ou fazer o quê. Vale para todas as telas do app que tenham o mesmo problema: a própria funcionalidade identifica essas telas e aplica a elas as apresentações definidas abaixo, para computador e celular.

DEFINIÇÕES

- **Lista de pessoas**: qualquer tela ou bloco que mostra várias pessoas (participantes de um ministério, usuários do app, pessoas aguardando aprovação, pedidos de entrada, quem respondeu a uma consulta de disponibilidade, integrantes do Louvor).
- **Cartão-resumo**: cartão de um ministério que mostra só um resumo das pessoas (quantidade e líderes), sem listar todas.
- **Tabela de pessoas**: apresentação em colunas (nome, papel, contato, ações), usada em tela larga.
- **Lista compacta**: apresentação de uma linha por pessoa (nome e etiqueta de papel) com um botão "Ações", usada no celular.
- **Folha de ações**: painel que abre de baixo no celular, no mesmo padrão do menu da pessoa e do filtro por ministério, com as ações possíveis sobre uma pessoa.
- **Guia visual**: `docs/design/guia-visual.md`, fonte de verdade do visual, que continua valendo.

TELAS ABRANGIDAS

- A funcionalidade começa identificando todas as telas e blocos do app que mostram várias pessoas, e registra a lista (tela, quantas pessoas cabem hoje, o que se faz com cada pessoa, quem vê a tela e qual apresentação nova se aplica). Todas elas são alteradas dentro desta funcionalidade; não há etapa de aprovação do mantenedor.
- Os pontos de partida são: Meus ministérios, Participantes do ministério, Usuários, Aprovações (pessoas aguardando e pedidos de entrada), respostas de disponibilidade por pessoa e integrantes do Louvor; qualquer outra tela com o mesmo comportamento que for encontrada também entra.

MEUS MINISTÉRIOS

- O cartão de cada ministério deixa de listar todos os integrantes e passa a mostrar um resumo: quantidade de pessoas e os nomes dos líderes (com "e mais N" quando houver muitos), mantendo nome, descrição e a etiqueta de papel de quem está vendo.
- O cartão inteiro continua levando à página do ministério, onde está a lista completa; quem participa continua podendo ver quem são os colegas, agora nessa página.
- Com muitos ministérios ou muitas pessoas, o tamanho do cartão não muda.

PARTICIPANTES DO MINISTÉRIO

- No computador, a lista vira uma tabela com nome, papel, contato (para quem já vê o contato hoje) e ações (promover a líder, rebaixar a participante, remover e abrir o WhatsApp), com cabeçalho fixo e rolagem só dentro da tabela quando for longa.
- No celular, cada pessoa é uma linha compacta com o nome e a etiqueta de papel, e um botão "Ações" que abre a folha de ações com as mesmas ações de hoje; remover continua pedindo confirmação.
- Há busca por nome, filtro "Todos" e "Líderes", e a contagem de pessoas no título da seção.
- Listas longas mostram as primeiras pessoas e um botão "Mostrar mais".
- Quem só participa vê a lista sem ações de gestão, como hoje.

OUTRAS LISTAS DE PESSOAS

- Cada tela identificada recebe a apresentação que combina com o que se faz nela: tabela e linha compacta quando há várias ações por pessoa; cartão quando a decisão é o centro da tela e a fila é curta (por exemplo, aprovar ou recusar um pedido), com busca e "Mostrar mais" quando a fila puder crescer.
- As ações e os textos de cada tela continuam os mesmos.

REGRAS QUE NÃO MUDAM

- Ninguém passa a ver ou a fazer o que não via ou fazia antes: as permissões, os dados mostrados a cada papel (inclusive telefone e WhatsApp) e os endereços das telas ficam iguais.
- Os nomes acessíveis dos botões e links existentes continuam os mesmos; botões e campos novos (busca, filtro, "Ações", "Mostrar mais") têm nome acessível próprio.
- Nenhuma tabela, função ou migração do banco muda; a busca e o "Mostrar mais" trabalham sobre as consultas que já existem, e qualquer consulta nova só pode devolver o que o banco já entrega ao mesmo papel.

CELULAR E COMPUTADOR

- No celular, nenhuma lista de pessoas exige rolagem horizontal; todas as ações de uma pessoa ficam a no máximo dois toques (abrir "Ações" e escolher).
- No computador, as tabelas usam a largura disponível sem faixas vazias e ficam legíveis em 1280 px e em 1920 px.
- A navegação por teclado percorre a busca, o filtro, as linhas e as ações, com o foco visível, e a folha de ações fecha com Esc devolvendo o foco ao botão que a abriu.

DADOS DE TESTE

- Os testes usam só pessoas fictícias ("Pessoa NN", contas `@teste.local`), incluindo um ministério com pelo menos 50 pessoas para provar que a tela continua do mesmo tamanho e usável.
