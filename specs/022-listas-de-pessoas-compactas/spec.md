# Especificação da Funcionalidade: Listas de Pessoas Compactas e Fáceis de Gerenciar

**Branch da Funcionalidade**: `022-listas-de-pessoas-compactas`

**Criada em**: 2026-12-10

**Status**: Rascunho

**Entrada**: Descrição do usuário: "Listas de pessoas compactas e fáceis de gerenciar: fazer com que as telas que mostram pessoas continuem fáceis de ler e de usar quando a lista cresce, trocando pilhas de cartões por apresentações compactas (tabela no computador, linha compacta com folha de ações no celular), com busca, filtro e 'Mostrar mais', sem mudar quem pode ver ou fazer o quê." A descrição completa está em `docs/design/texto-specify-022-listas-de-pessoas.md`.

## Objetivo

Hoje cada pessoa ocupa um cartão (ou uma linha dentro de um cartão). Num ministério com muita gente, como o Louvor, o cartão do ministério em "Meus ministérios" fica enorme e a seção "Participantes" da página do ministério vira uma pilha de cartões, cada um com vários botões dentro. Esta funcionalidade troca essas listas por apresentações compactas, com busca e filtro, para que as telas continuem fáceis de ler e de usar quando a lista cresce, no computador e no celular. Nenhuma permissão, dado mostrado a cada papel, endereço de tela ou ação existente muda. Vale para todas as telas do app com o mesmo problema: a própria funcionalidade as identifica e aplica a elas as apresentações definidas aqui.

## Definições

- **Lista de pessoas**: qualquer tela ou bloco que mostra várias pessoas (participantes de um ministério, usuários do app, pessoas aguardando aprovação, pedidos de entrada, quem respondeu a uma consulta de disponibilidade, integrantes do Louvor).
- **Cartão-resumo**: cartão de um ministério que mostra só um resumo das pessoas (quantidade e líderes), sem listar todas.
- **Tabela de pessoas**: apresentação em colunas (nome, papel, contato, ações), usada em tela larga.
- **Lista compacta**: apresentação de uma linha por pessoa (nome e etiqueta de papel) com um botão "Ações", usada no celular.
- **Folha de ações**: painel que abre de baixo no celular, no mesmo padrão do menu da pessoa e do filtro por ministério, com as ações possíveis sobre uma pessoa.
- **Tela pequena, média e larga**: as mesmas faixas das funcionalidades 012 e 021 (abaixo de 640 px, de 640 a 1023 px e a partir de 1024 px). A tabela de pessoas vale na tela larga; a lista compacta, nas demais.
- **Guia visual**: `docs/design/guia-visual.md`, fonte de verdade do visual, que continua valendo.

## Telas abrangidas (inventário)

A funcionalidade começa identificando as telas e os blocos que mostram várias pessoas. O inventário abaixo é o ponto de partida, conferido no código em 2026-12-10; o plano o confirma e completa, e **todas** as linhas são alteradas dentro desta funcionalidade.

| Tela / bloco | Quem vê | O que se faz com cada pessoa | Como cresce hoje | Apresentação nova |
|---|---|---|---|---|
| Meus ministérios (cartão de cada ministério) | Todos os logados | Só ler quem faz parte | Um nome por linha dentro do cartão: cresce sem limite | Cartão-resumo (quantidade e líderes); a lista completa passa para a página do ministério |
| Participantes do ministério | Administrador, líder e participantes do ministério (o banco decide) | Promover, rebaixar, remover, WhatsApp (só a quem decide) | Um cartão por pessoa, com botões | Tabela de pessoas (larga) e lista compacta com folha de ações (celular), busca, filtro "Todos"/"Líderes", "Mostrar mais" |
| Usuários | Administrador | Alterar papel, remover acesso, reaprovar, restaurar, WhatsApp, ver sexo e telefone | Um cartão por pessoa em três grupos (aprovados, recusados, acesso removido) | Tabela de pessoas e lista compacta com folha de ações, busca e "Mostrar mais" em cada grupo |
| Aprovações: cadastros pendentes | Administrador | Aprovar ou recusar | Um cartão por pessoa | Cartão (decisão no centro, fila curta), com busca e "Mostrar mais" quando a fila crescer |
| Aprovações e página do ministério: pedidos de entrada | Administrador; líder dos seus ministérios | Aceitar ou recusar | Um cartão por pedido | Cartão, com busca e "Mostrar mais" quando a fila crescer |
| Disponibilidade: respostas por pessoa (tabela de respostas e "Preencher ou corrigir respostas") | Líder e administrador | Ler respostas; preencher ou corrigir por outra pessoa | Uma coluna/linha e um formulário por pessoa | Busca e "Mostrar mais" nas pessoas; o preenchimento por pessoa passa a abrir sob demanda em vez de empilhar um formulário por pessoa |
| Louvor: sexo dos participantes (cadastros de apoio) | Líder e administrador | Só ler | Uma linha por pessoa dentro de um cartão | Tabela de pessoas e lista compacta, busca e "Mostrar mais" |
| Funções e aptidões (um formulário por participante) | Líder e administrador | Marcar e salvar aptidões | Um cartão com formulário por pessoa | Lista compacta/tabela com busca e "Mostrar mais"; o formulário da pessoa abre sob demanda |
| Página do ministério: "Buscar pessoa por nome" (adicionar participante) | Líder e administrador | Adicionar | Lista de resultados da busca | Mantém a busca atual; resultados no mesmo padrão compacto |

## Cenários de Usuário e Testes *(obrigatório)*

### História 1 - Participantes do ministério em tabela e lista compacta (Prioridade: P1)

O líder (ou o administrador) abre a página de um ministério grande e vê os participantes numa tabela legível, com busca e filtro, em vez de uma pilha de cartões; no celular, vê uma linha por pessoa e abre as ações num painel.

**Por que esta prioridade**: é a tela onde o problema é mais visível e onde há mais ações por pessoa.

**Teste Independente**: Com um ministério de 60 pessoas, abrir a página como líder, como participante e como administrador, em 1280 px, 1920 px e 360 px, e conferir apresentação, busca, filtro, "Mostrar mais" e ações.

**Cenários de Aceitação**:

1. **Dado** um líder em tela larga, **Quando** abre a página do ministério, **Então** vê a tabela com colunas nome, papel, contato (só quem já vê o contato hoje) e ações (promover ou rebaixar, remover, WhatsApp), cabeçalho fixo e rolagem só dentro da tabela quando for longa.
2. **Dado** um líder no celular, **Quando** abre a página, **Então** vê uma linha por pessoa com nome e etiqueta de papel e um botão "Ações"; ao tocar, abre a folha de ações com as mesmas ações de hoje, e escolher uma ação leva no máximo dois toques.
3. **Dado** a ação "Remover", **Quando** é escolhida (em tabela ou folha), **Então** continua pedindo a confirmação de hoje antes de remover.
4. **Dado** o título da seção, **Quando** a lista é exibida, **Então** mostra a contagem de pessoas.
5. **Dado** a busca por nome e o filtro "Todos"/"Líderes", **Quando** usados, **Então** a lista mostra só as pessoas correspondentes, sem acentos ou maiúsculas fazerem diferença, e diz quando ninguém corresponde.
6. **Dado** uma lista com mais pessoas do que cabem de início, **Quando** é exibida, **Então** mostra as primeiras e um botão "Mostrar mais" que acrescenta mais pessoas; a busca e o filtro consideram **todas** as pessoas, não só as já exibidas.
7. **Dado** quem apenas participa (sem gestão), **Quando** abre a página, **Então** vê a lista (busca, filtro, "Mostrar mais") sem ações de gestão e sem contato, como hoje.

---

### História 2 - Meus ministérios com cartão-resumo (Prioridade: P1)

A pessoa vê seus ministérios em cartões de tamanho fixo que resumem quem faz parte, sem que o Louvor ocupe a tela inteira.

**Por que esta prioridade**: resolve o cartão "enorme" e é a primeira tela que quem participa abre.

**Teste Independente**: Abrir "Meus ministérios" com um ministério de 60 pessoas e outro de 3, e comparar o tamanho dos cartões.

**Cenários de Aceitação**:

1. **Dado** um ministério com qualquer número de pessoas, **Quando** o cartão aparece, **Então** mostra nome, descrição, a etiqueta de papel de quem vê, a quantidade de pessoas e os nomes dos líderes (com "e mais N" quando houver muitos), sem listar todos os integrantes.
2. **Dado** ministérios com 3 e com 60 pessoas, **Quando** lado a lado, **Então** os cartões têm a mesma altura de conteúdo de pessoas (o resumo não cresce com a lista).
3. **Dado** o cartão, **Quando** é tocado, **Então** leva à página do ministério (mesmo endereço e o mesmo nome acessível "Abrir …"), onde está a lista completa, que quem participa continua podendo ver.
4. **Dado** um ministério sem líder visível ou com um só, **Quando** o cartão aparece, **Então** o resumo fala corretamente (sem texto quebrado).

---

### História 3 - Usuários e aprovações no padrão certo (Prioridade: P2)

O administrador gerencia usuários numa tabela (ou lista compacta com folha de ações) com busca e "Mostrar mais"; decide pedidos e cadastros pendentes em cartões, com busca e "Mostrar mais" quando a fila crescer.

**Por que esta prioridade**: são as outras telas com várias ações por pessoa ou com fila que pode crescer.

**Teste Independente**: Com 80 usuários e 25 pendências, abrir "Usuários" e "Pedidos e aprovações" como administrador e como líder, e executar uma decisão em cada tela.

**Cenários de Aceitação**:

1. **Dado** o administrador em "Usuários", **Quando** abre a tela em tela larga, **Então** cada grupo (aprovados, recusados, acesso removido) é uma tabela com nome, email, papel, sexo e telefone/WhatsApp quando aprovado, e ações (alterar papel, remover acesso, reaprovar, restaurar acesso), com contagem no título do grupo.
2. **Dado** o celular, **Quando** abre "Usuários", **Então** vê linhas compactas com nome e etiqueta de papel e o botão "Ações" que abre a folha com as mesmas ações.
3. **Dado** "Cadastros pendentes" e "Pedidos de entrada", **Quando** a fila tem poucas pessoas, **Então** continuam em cartões com os botões "Aprovar"/"Recusar" e "Aceitar"/"Recusar" visíveis; **Quando** a fila passa do limite inicial, **Então** mostra as primeiras com "Mostrar mais" e há busca por nome.
4. **Dado** qualquer decisão (aprovar, recusar, aceitar), **Quando** é tomada, **Então** o resultado, as mensagens e os efeitos (inclusive "Aceitar também ativa a conta") são os de hoje.

---

### História 4 - Demais listas de pessoas (Prioridade: P2)

As respostas de disponibilidade por pessoa, o sexo dos participantes do Louvor e as aptidões por pessoa deixam de empilhar cartões ou formulários e ganham busca e "Mostrar mais".

**Por que esta prioridade**: completa a cobertura pedida ("todas as telas com o mesmo problema").

**Teste Independente**: Com um ministério de 60 pessoas, abrir cada uma dessas telas como líder e confirmar que a tela não cresce sem limite e que cada ação de hoje continua possível.

**Cenários de Aceitação**:

1. **Dado** a consulta de disponibilidade, **Quando** o líder abre as respostas, **Então** a lista de pessoas tem busca e "Mostrar mais", e o preenchimento ou a correção de uma resposta por outra pessoa continua possível, abrindo só para a pessoa escolhida.
2. **Dado** "Sexo dos participantes" nos cadastros de apoio do Louvor, **Quando** abre, **Então** aparece em tabela (larga) ou lista compacta (celular), com busca e "Mostrar mais", sem ação nova.
3. **Dado** "Funções e aptidões", **Quando** abre, **Então** cada pessoa é uma linha, o formulário de aptidões abre sob demanda para a pessoa escolhida, e salvar funciona como hoje.
4. **Dado** qualquer tela do inventário encontrada além das listadas, **Quando** tem o mesmo comportamento, **Então** recebe a apresentação que combina com o que se faz nela e entra no registro do inventário.

---

### História 5 - Uso por teclado, leitor de tela e celular (Prioridade: P2)

Qualquer pessoa percorre as listas por teclado ou leitor de tela, e quem usa celular nunca precisa rolar de lado.

**Por que esta prioridade**: acessibilidade e uso no celular são requisitos do app inteiro.

**Teste Independente**: Percorrer cada lista só com o teclado; abrir cada lista em 360 px conferindo ausência de rolagem horizontal; testar com leitor de tela os nomes dos botões.

**Cenários de Aceitação**:

1. **Dado** uma lista, **Quando** percorrida por teclado, **Então** o foco passa pela busca, pelo filtro, pelas linhas e pelas ações, sempre visível.
2. **Dado** a folha de ações aberta, **Quando** a pessoa aperta Esc, **Então** ela fecha e o foco volta ao botão "Ações" que a abriu.
3. **Dado** o celular (360 px), **Quando** qualquer lista de pessoas é aberta, **Então** não há rolagem horizontal da página nem da lista, e toda ação de uma pessoa fica a no máximo dois toques.
4. **Dado** o computador (1280 px e 1920 px), **Quando** a tabela é exibida, **Então** usa a largura disponível sem faixas vazias e todo o texto é legível.
5. **Dado** os botões e links que já existem, **Quando** lidos por leitor de tela, **Então** mantêm os mesmos nomes acessíveis de hoje (por exemplo "Promover Maria a líder", "Remover Maria", "Aprovar Maria"); busca, filtro, "Ações" e "Mostrar mais" têm nome acessível próprio e que identifica a pessoa ou a lista.

---

### Casos de Borda

- Ministério sem participantes: continua a mensagem de hoje ("Ninguém participa deste ministério ainda."), sem tabela vazia.
- Busca sem resultado: mensagem clara e opção de limpar a busca; o filtro "Líderes" sem nenhum líder diz o mesmo.
- Nomes muito longos ou sem sobrenome: quebram dentro da linha sem estourar a largura, no celular e na tabela.
- Telefone ou WhatsApp ausente: a coluna/ação simplesmente não aparece para aquela pessoa, como hoje.
- Ação concluída ou com erro (promover, remover, aprovar): a lista reflete o novo estado e a mensagem de erro de hoje aparece junto da lista.
- A folha de ações aberta e a lista atualizada por outra ação: a folha fecha ou se atualiza sem agir sobre a pessoa errada.
- Pessoa vista como participante comum não recebe, em nenhuma apresentação, ações de gestão nem contato.
- Rotação do aparelho ou mudança de largura com a folha aberta: a apresentação se adapta sem perder a pessoa escolhida.
- Muitos ministérios em "Meus ministérios": os cartões continuam em grade, sem aumentar de tamanho.
- Sem JavaScript ativo ou antes de carregar: a lista de pessoas ainda mostra nomes e papéis.

## Requisitos *(obrigatório)*

### Requisitos Funcionais

**Cobertura**
- **RF-001**: O sistema DEVE manter, em `specs/022-listas-de-pessoas-compactas/`, o registro das telas e blocos que mostram várias pessoas (tela, quantas pessoas cabem hoje, o que se faz com cada pessoa, quem vê, apresentação nova), partindo do inventário desta especificação e completando-o com qualquer outra tela com o mesmo comportamento.
- **RF-002**: Toda tela do inventário DEVE receber a apresentação que combina com o que se faz nela, dentro desta funcionalidade.

**Meus ministérios**
- **RF-003**: O cartão de cada ministério DEVE mostrar nome, descrição, a etiqueta de papel de quem vê, a quantidade de pessoas e os nomes dos líderes (com "e mais N" quando houver muitos), sem listar todos os integrantes.
- **RF-004**: O tamanho do cartão NÃO DEVE variar com o número de integrantes.
- **RF-005**: O cartão inteiro DEVE continuar levando à página do ministério, com o mesmo endereço e o mesmo nome acessível "Abrir …".
- **RF-006**: Quem participa DEVE continuar vendo quem são os colegas, agora na página do ministério.

**Participantes do ministério**
- **RF-007**: Em tela larga, os participantes DEVEM aparecer em tabela com nome, papel, contato (para quem já vê o contato hoje) e ações (promover a líder, rebaixar a participante, remover e abrir o WhatsApp), com cabeçalho fixo e rolagem só dentro da tabela quando longa.
- **RF-008**: Nas demais telas, cada pessoa DEVE ser uma linha compacta com nome e etiqueta de papel e um botão "Ações" que abre a folha de ações com as mesmas ações de hoje.
- **RF-009**: "Remover" DEVE continuar pedindo confirmação, na tabela e na folha de ações.
- **RF-010**: A lista DEVE ter busca por nome, filtro "Todos" e "Líderes" e a contagem de pessoas no título da seção.
- **RF-011**: Listas longas DEVEM mostrar as primeiras pessoas e um botão "Mostrar mais"; a busca e o filtro DEVEM valer para todas as pessoas, não só as exibidas.
- **RF-012**: Quem só participa DEVE ver a lista sem ações de gestão, como hoje.

**Outras listas**
- **RF-013**: Telas com várias ações por pessoa (Usuários) DEVEM usar tabela (larga) e linha compacta com folha de ações; telas em que cada pessoa tem um formulário (Funções e aptidões, preencher respostas de disponibilidade) DEVEM usar linhas compactas que abrem o formulário sob demanda; telas em que a decisão é o centro e a fila é curta (cadastros pendentes, pedidos de entrada) DEVEM usar cartão, com busca e "Mostrar mais" quando a fila puder crescer; listas só de leitura (sexo dos participantes do Louvor, respostas de disponibilidade) DEVEM usar tabela ou linha compacta, com busca e "Mostrar mais".
- **RF-014**: As ações e os textos de cada tela DEVEM continuar os mesmos.

**Folha de ações e interação**
- **RF-015**: A folha de ações DEVE abrir de baixo no celular, no mesmo padrão do menu da pessoa e do filtro por ministério, listar as ações possíveis sobre aquela pessoa, fechar com Esc, com toque fora e com o botão de fechar, e devolver o foco ao botão que a abriu.
- **RF-016**: A navegação por teclado DEVE percorrer a busca, o filtro, as linhas e as ações, com o foco visível.
- **RF-017**: Todas as ações de uma pessoa DEVEM ficar a no máximo dois toques no celular (abrir "Ações" e escolher).

**Regras que não mudam**
- **RF-018**: Ninguém DEVE passar a ver ou a fazer o que não via ou fazia antes: permissões, dados mostrados a cada papel (inclusive sexo, telefone e WhatsApp) e endereços das telas ficam iguais.
- **RF-019**: Os nomes acessíveis dos botões e links existentes DEVEM continuar os mesmos; busca, filtro, "Ações" e "Mostrar mais" DEVEM ter nome acessível próprio.
- **RF-020**: Nenhuma tabela, função ou migração do banco DEVE mudar; a busca e o "Mostrar mais" DEVEM trabalhar sobre as consultas que já existem, e qualquer consulta nova só pode devolver o que o banco já entrega ao mesmo papel.

**Celular e computador**
- **RF-021**: No celular, nenhuma lista de pessoas DEVE exigir rolagem horizontal.
- **RF-022**: No computador, as tabelas DEVEM usar a largura disponível sem faixas vazias e ficar legíveis em 1280 px e em 1920 px.
- **RF-023**: As listas DEVEM seguir o guia visual (somente tokens, contraste AA, estados sempre com texto ou ícone além da cor).

### Entidades-Chave

- **Pessoa na lista**: nome, papel (líder, participante; administrador, membro nas telas de usuários), situação da conta quando relevante, contato (telefone e WhatsApp, só para quem já vê) e as ações possíveis para quem está vendo. Nada novo é guardado.
- **Estado da lista**: termo de busca, filtro ativo e quantidade exibida, que valem apenas na tela, enquanto ela está aberta.

## Critérios de Sucesso *(obrigatório)*

### Resultados Mensuráveis

- **SC-001**: O cartão de "Meus ministérios" de um ministério com 60 pessoas tem a mesma altura que o de um ministério com 3 pessoas (diferença de zero linhas de pessoas).
- **SC-002**: Em um ministério com 60 pessoas, a seção "Participantes" ocupa, na tela inicial do celular, no máximo a altura de 20 linhas compactas mais os controles, em vez de 60 cartões (redução de pelo menos 70% da altura inicial da seção).
- **SC-003**: Um líder encontra uma pessoa de um ministério de 60 pessoas pela busca em até 10 segundos e executa uma ação sobre ela em até 2 toques no celular.
- **SC-004**: Nenhuma lista de pessoas tem rolagem horizontal da página em 360 px, e nenhuma tabela tem faixa vazia ou texto cortado em 1280 px e em 1920 px.
- **SC-005**: 100% das ações e dos textos de hoje continuam disponíveis para o mesmo papel, e 0 ações ou dados novos aparecem para qualquer papel (conferido por teste de acesso por papel nas telas do inventário).
- **SC-006**: 100% dos botões e links existentes mantêm o nome acessível, e 100% dos controles novos têm nome acessível.
- **SC-007**: Todas as listas do inventário são percorridas só com o teclado, com o foco sempre visível, e a folha de ações fecha com Esc devolvendo o foco ao botão que a abriu.
- **SC-008**: A conferência de contraste e o teste de ausência de cores antigas da funcionalidade 021 continuam passando nas telas alteradas.

## Premissas

- Os valores iniciais são: 20 pessoas exibidas antes de "Mostrar mais" nas listas com tabela ou linha compacta (acrescentando 20 a cada toque) e 10 nas filas em cartão; o plano pode ajustar esses números sem mudar o comportamento.
- A busca por nome ignora acentos e maiúsculas e filtra no próprio aparelho, a partir da lista que a consulta já devolve; não há consulta nova para a lista inteira.
- O filtro "Líderes" vale para a lista de participantes de um ministério; nas outras listas, o filtro só existe quando o papel ou a situação é um critério natural (por exemplo, papel em "Usuários"), e a busca por nome vale em todas.
- O estado da busca, do filtro e de "Mostrar mais" não é guardado nem vai para o endereço; ao recarregar, a lista volta ao início.
- A folha de ações reaproveita o padrão visual do menu da pessoa e do filtro por ministério (funcionalidade 021) e o mesmo comportamento de foco e Esc.
- No computador, as ações da tabela aparecem em linha (botões ou menu da linha); o plano escolhe a forma que mantém todos os nomes acessíveis de hoje.
- Esta funcionalidade herda o guia visual, os padrões de tela e as faixas de largura das funcionalidades 012 e 021, sem alterá-los.
- Dependem apenas das consultas que já existem (participantes, contatos, pedidos, usuários, respostas de disponibilidade, apoio do Louvor).
