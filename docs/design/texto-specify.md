Funcionalidade: Nova identidade visual e usabilidade das telas.

OBJETIVO

Dar ao app uma aparência acolhedora, com a cara da Igreja Metodista no Butantã, e tornar o uso mais intuitivo, sobretudo no celular e para pessoas mais velhas. Hoje o visual é pesado (muitas bordas e caixas), a tela inicial não deixa claro por onde começar, as abas de seção escondem opções que só aparecem ao arrastar para o lado, e o botão de criar conteúdo não tem destaque. Esta funcionalidade aplica um mesmo visual e as mesmas regras de usabilidade a todas as telas, começando pela base compartilhada (cores, fontes, botões, campos, navegação e padrões de tela), de modo que as telas que usam esses padrões herdem o novo visual sem ser reescritas. Nenhuma regra de negócio, permissão, endereço de tela ou texto de conteúdo muda.

DEFINIÇÕES

- **Guia visual**: o documento `docs/design/guia-visual.md`, fonte de verdade do visual e da usabilidade. Define cores, tipografia, medidas, componentes, padrões de tela, o mapa de todas as telas do app, as mudanças de comportamento e a ordem de aplicação.
- **Telas de referência**: os arquivos em `docs/design/telas/` (HTML com os valores exatos) e suas imagens em `docs/design/previas/`. Cobrem 26 telas e estados.
- **Base visual**: cores, fontes, raios, sombras, ícones e logo definidos no guia.
- **Controle segmentado**: seletor de largura igual, com todas as opções visíveis, que substitui as abas que rolam para o lado.
- **Barra fixa de ação**: faixa colada na parte de baixo da tela com a ação principal, usada em formulários, leitura e quiz.
- **Estado vazio e estado de erro**: tela ou bloco que explica a situação (sem escalas, sem conexão, cadastro em análise) e oferece o próximo passo.
- **Telas desenhadas**: as que têm tela de referência. **Telas sem desenho**: as que reaproveitam um padrão do guia (mapa no capítulo 5 do guia).

BASE VISUAL

A pessoa vê, em qualquer tela, as mesmas cores, fontes e formas definidas no guia: fundo creme, cartões brancos com contorno fino, verde-azulado escuro nas ações e no item atual, títulos em Montserrat e texto em Figtree. O verde-azulado claro da logo aparece só em decoração e fundos grandes, nunca em texto ou botão. O logo da igreja aparece na navegação do computador, no Início e na tela de entrar. Todo texto e todo contorno de controle cumprem o contraste do nível AA, e nenhum estado depende só da cor.

NAVEGAÇÃO E CABEÇALHO

- No celular, a barra inferior com os cinco destinos mostra a tela atual com uma pílula destacada, texto em negrito e leitura para leitor de tela; no computador, a coluna lateral faz o mesmo.
- O cabeçalho mostra o título da tela à esquerda e o sino de avisos e as iniciais da pessoa à direita. Telas internas trazem o botão Voltar com o nome da tela anterior.
- O menu da pessoa abre de baixo no celular, mostrando nome e função, os itens permitidos ao papel com contador de pendências, e "Sair" separado no fim.
- Nas telas de leitura, formulário, resposta de disponibilidade e quiz, a barra inferior dá lugar a uma barra fixa de ação.

ABAS, BOTÃO DE CRIAR E LISTAS

- As abas de Escalas, Estudos, Ministérios e Avisos viram controle segmentado de até três opções, sem rolagem lateral, com contador de pendência em cada opção e rótulo curto no celular que mantém o nome completo para leitor de tela.
- "Arquivados" de Informativos e de Estudos deixa de ser aba e vira o link "Ver … arquivados" no fim da lista, levando à mesma tela de hoje.
- Quem pode criar informativo ou estudo vê o botão "Novo informativo" ou "Novo estudo": flutuante e com texto no canto inferior direito no celular, e botão comum ao lado do título no computador. Quem não pode criar não o vê.
- Listas de informativos, estudos e ministérios usam cartões com etiqueta, título, prévia e data; uma coluna no celular e mais colunas nas telas maiores.

TELA INICIAL

- O cartão de destaque mostra a próxima escala da pessoa com "Confirmar presença" e "Pedir troca" no próprio cartão, usando as mesmas respostas e pedidos já existentes.
- Abaixo, a lista "Precisa de você" com as escalas sem resposta, os pedidos de troca e as consultas de disponibilidade abertas, cada uma com contador e levando à tela correspondente; depois, o estudo em andamento e o informativo mais recente.
- Quem ainda não participa de nenhum ministério vê um cartão de boas-vindas que leva à lista de ministérios, o aviso "Tudo em dia" quando não há pendências e a trilha "Comece por aqui" quando houver.

ENTRAR E CRIAR CONTA

- Entrar traz a faixa com o logo e o horário do culto, "Continuar com Google" em primeiro lugar, depois email e senha, "Esqueci a minha senha", "Criar conta" e "Ver informativos públicos". A senha tem o botão "Mostrar". Os erros aparecem acima do formulário e junto ao campo, com ícone e texto.
- Criar conta é dividido em dois passos com barra de progresso e botão Voltar: acesso (Google, nome, email, senha) e depois "Sobre você" (sexo, telefone, ministérios de interesse e confirmação de idade). Os campos, as validações e o que é gravado não mudam; o que a pessoa digitou no primeiro passo não se perde ao voltar. Quem entra pelo Google continua sem o primeiro passo.

FORMULÁRIOS E RESPOSTAS

- Campos com rótulo sempre visível, dica e erro ligados ao campo; escolhas (sexo, ministérios, alternativas do quiz) como opções grandes marcadas com cor, círculo ou quadrado e texto.
- Responder consulta de disponibilidade mostra, para cada data, três botões grandes (Disponível, Indisponível, Sem resposta) com ícone e texto, e um botão fixo "Salvar minhas respostas".
- Nova escala, nova consulta e demais formulários de gestão usam os mesmos campos e a barra fixa com "Cancelar" e a ação principal.

LEITURA E QUIZ

- Estudos, informativos, trilhas e termos usam leitura com texto de 17 px, destaques em cartão colorido e a ação principal na barra fixa ("Marcar como concluído", "Fazer o quiz").
- O quiz mostra "Pergunta X de Y" com barra de progresso e alternativas grandes; o resultado mostra "Você acertou X de Y" e, por pergunta, "Acertou" ou "Errou" com ícone e texto, a resposta correta e a explicação.

TELAS DE GESTÃO E RELATÓRIOS

- Pedidos e aprovações mostra um cartão por pessoa com "Aceitar" ou "Aprovar" e "Recusar" no próprio cartão e contador em cada seção.
- Relatórios (computador) traz os filtros e as ações "Baixar planilha" e "Imprimir" no alto, cartões com números e barras de porcentagem, e tabela com cabeçalho, caption e situação em etiqueta. A página de impressão continua sóbria, preto no branco.
- Tabelas de trabalho (Louvor, Usuários, Relatórios) mantêm a rolagem própria e o cabeçalho fixo atuais com o novo visual.

ESTADOS

- Telas sem conteúdo (sem escalas, sem informativos, sem pendências) explicam o motivo e oferecem o próximo passo.
- Sem conexão ou falha ao carregar aparece em cor de atenção (nunca vermelho), com "Tentar de novo".
- "Aguardando aprovação", cadastro recusado e acesso removido usam o mesmo bloco centralizado.
- Avisos usam ícones desenhados (sem emoji); não lido tem ponto e título em negrito; mantêm "Marcar todos como lidos" e "Carregar mais".

IDENTIDADE E INSTALAÇÃO

A cor da barra do navegador e os ícones do app instalado passam a seguir a nova identidade e a logo da igreja. As fontes são servidas pelo próprio app, sem chamada externa durante o uso e sem custo.

TELAS SEM DESENHO

As telas do capítulo 5 do guia que não têm referência própria (editores de estudo e de quiz, gestão de estudos, trilhas e informativos, Louvor, Usuários, funções e aptidões, Meus dados, termos, recuperar senha) seguem o padrão indicado no guia e devem ser conferidas uma a uma depois de aplicada a base e os padrões de tela.
