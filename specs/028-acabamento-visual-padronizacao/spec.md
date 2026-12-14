# Especificação da Funcionalidade: Acabamento visual e padronização das telas

**Branch da Funcionalidade**: `028-acabamento-visual-padronizacao`

**Criada em**: 2026-12-14

**Status**: Rascunho

**Entrada**: Descrição do usuário: "Acabamento visual e padronização das telas: deixar o app mais limpo, simétrico e coerente no celular e no computador, com os mesmos padrões de filtro, largura, navegação de mês, ações de pessoas e relatórios, e ganhar um modo escuro escolhido pela própria pessoa."

## Objetivo

Depois das últimas reorganizações, cada tela ainda resolve a mesma coisa de um jeito: filtros ora são botões, ora lista; as abas de umas áreas ocupam a largura toda e as de outras ficam encolhidas à esquerda; a navegação de mês muda de lugar; o botão do WhatsApp vira texto comprido numa tabela; o nome da pessoa se repete em rótulos. Esta funcionalidade aplica **um padrão só** a cada um desses elementos, no celular e no computador, e acrescenta um **modo escuro** escolhido pela pessoa. Nenhuma regra de acesso muda; nenhum dado novo é guardado no servidor.

## Definições

- **Filtro de dados**: controle que muda o que uma lista mostra (por ministério, situação, conclusão, "Líderes", "Não lidas"). Não é aba de navegação nem escolha de formulário.
- **Aba**: controle que leva a outra tela da mesma área (áreas, abas do ministério, visões do Resultado do mês).
- **Alternador de visão**: controle que troca a forma de ver os mesmos dados (Lista/Mês, Próximas/Passadas, Por data/Tabela). Não é filtro.
- **Lista de seleção**: controle que mostra só a opção atual e abre as demais ao ser tocado (dropdown).
- **Envelope**: o quadro padrão que contém uma tabela dos relatórios: título dentro, cabeçalho igual, números à direita.
- **Folha de ações da pessoa**: painel aberto por "Ações" ao tocar numa pessoa (Equipe e Usuários).
- **Tema**: aparência clara ou escura do app.

## Cenários de Usuário e Testes *(obrigatório)*

### História 1 - Todo filtro de dados é uma lista de seleção

Nas telas de Agenda, Avisos, Estudos, gestão de avisos e de estudos (escopo e situação), Conclusão dos estudos, Equipe, Usuários e Notificações, cada filtro de dados passa a ser uma lista de seleção, qualquer que seja o número de opções. A lista mostra a opção atual. Onde a escolha já valia pelo endereço da tela, continua valendo (o link com o filtro aplicado abre a tela já filtrada). Abas, alternadores de visão e escolhas de formulário (sexo, escopo do evento, notificações, quiz, caixas de marcação) não mudam.

**Teste Independente**: Em cada tela citada, aplicar um filtro, recarregar e abrir o link; conferir que a opção atual aparece e que abas, alternadores e formulários continuam como eram.

**Cenários de Aceitação**:

1. **Dado** a Agenda, **Quando** a pessoa abre o filtro, **Então** vê uma lista com a opção atual destacada e escolhe outra; a lista da tela muda.
2. **Dado** um filtro com apenas duas opções (por exemplo "Líderes"), **Quando** a tela abre, **Então** também é uma lista de seleção, não botões lado a lado.
3. **Dado** um filtro aplicado que já constava no endereço, **Quando** a pessoa recarrega ou compartilha o link, **Então** a tela abre com a mesma opção escolhida.
4. **Dado** os alternadores Lista/Mês, Próximas/Passadas e Por data/Tabela, **Quando** a tela abre, **Então** continuam como estão.
5. **Dado** um formulário com escolhas (sexo, escopo do evento, preferências de notificação, respostas do quiz, caixas de marcação), **Quando** abre, **Então** nada nele muda.

---

### História 2 - Agenda e abas ocupam a largura da área no computador

No computador, na Agenda, as abas, o filtro e o alternador Lista/Mês ocupam a largura da área, como já ocorre no ministério de Louvor, e o calendário continua abaixo, na largura inteira. As abas de todas as áreas (Escalas, Ministérios, Igreja, Estudos) também ocupam a largura da área, iguais às abas do ministério. Qualquer outra tela com uma faixa estreita de controles à esquerda sobre conteúdo largo segue o mesmo padrão.

**Teste Independente**: Abrir a Agenda e cada área no computador e medir que a faixa de controles tem a mesma largura do conteúdo; repetir no celular.

**Cenários de Aceitação**:

1. **Dado** a Agenda no computador, **Quando** abre, **Então** abas, filtro e alternador ocupam a largura da área e o calendário segue abaixo, também na largura inteira.
2. **Dado** cada área (Escalas, Ministérios, Igreja, Estudos), **Quando** abre no computador, **Então** as abas têm a largura da área.
3. **Dado** uma tela com faixa de controles estreita sobre conteúdo largo, **Quando** é revisada, **Então** passa a seguir o mesmo padrão.
4. **Dado** o celular, **Quando** as mesmas telas abrem, **Então** continuam funcionando sem rolagem horizontal.

---

### História 3 - Navegação de mês igual em todo lugar

No computador, o mês anterior, o nome do mês e o próximo mês ficam na mesma linha, e o "Hoje" aparece junto quando o mês exibido não é o atual. No celular, o nome do mês fica numa linha e, abaixo, os dois botões (e o "Hoje", quando houver). Vale para a Agenda e para o Resultado do mês do ministério. No Resultado do mês, o campo de mês continua como atalho para saltar para um mês distante.

**Teste Independente**: Navegar pelos meses na Agenda e no Resultado do mês, no computador e no celular, no mês atual e fora dele.

**Cenários de Aceitação**:

1. **Dado** o computador, **Quando** a Agenda mostra o mês atual, **Então** a linha tem "anterior", o nome do mês e "próximo", sem "Hoje".
2. **Dado** um mês que não é o atual, **Quando** a Agenda mostra, **Então** o "Hoje" aparece junto da navegação.
3. **Dado** o celular, **Quando** a Agenda abre, **Então** o nome do mês fica numa linha e os botões abaixo.
4. **Dado** o Resultado do mês, **Quando** a pessoa usa o campo de mês, **Então** salta para um mês distante, como antes.

---

### História 4 - Contato por WhatsApp discreto nas tabelas

Nas tabelas do computador (Equipe e Usuários), o botão "Abrir conversa no WhatsApp" vira só um ícone discreto do WhatsApp ao lado do telefone. O ícone só aparece quando há número. O alvo de toque continua confortável e o nome acessível continua completo, com o nome da pessoa. No celular e nos painéis da pessoa, onde há espaço, o botão com texto continua.

**Teste Independente**: Abrir Equipe e Usuários no computador com pessoas com e sem telefone; abrir o painel e o celular.

**Cenários de Aceitação**:

1. **Dado** uma pessoa com telefone na tabela do computador, **Quando** a linha aparece, **Então** o telefone vem seguido de um ícone do WhatsApp; tocar abre a conversa.
2. **Dado** uma pessoa sem telefone, **Quando** a linha aparece, **Então** não há ícone.
3. **Dado** o ícone, **Quando** um leitor de tela o lê, **Então** anuncia "Abrir conversa no WhatsApp com <nome da pessoa>".
4. **Dado** o celular ou o painel da pessoa, **Quando** abrem, **Então** o botão com texto continua.

---

### História 5 - Gerenciar funções com título e lápis

Em "Gerenciar funções", cada função mostra o nome uma única vez, como título, com um ícone de lápis ao lado. Ao tocar no lápis, abre o campo de edição já com o foco, e o botão "Salvar nome". Salvar com sucesso fecha a edição; um erro (por exemplo, nome repetido) mantém a edição aberta com a mensagem. Vale no celular e no computador. "Desativar" e "Reativar" não mudam.

**Teste Independente**: Renomear uma função com sucesso, tentar um nome repetido, desativar e reativar.

**Cenários de Aceitação**:

1. **Dado** a lista de funções, **Quando** abre, **Então** cada função mostra o nome uma só vez, com o lápis ao lado.
2. **Dado** o lápis tocado, **Quando** a edição abre, **Então** o campo já tem o foco e o botão "Salvar nome" aparece.
3. **Dado** um nome válido, **Quando** a pessoa salva, **Então** a edição fecha e o novo nome aparece como título.
4. **Dado** um nome repetido, **Quando** a pessoa salva, **Então** a edição continua aberta e a mensagem de erro aparece.
5. **Dado** uma função ativa ou inativa, **Quando** a pessoa usa "Desativar" ou "Reativar", **Então** funciona como antes.

---

### História 6 - Folha de ações da pessoa centralizada e em sanfona

A folha de ações abre centralizada, com margens iguais em qualquer largura de tela (hoje, em larguras intermediárias, vira uma barra colada embaixo). O conteúdo segue o mesmo recuo do título e do botão de fechar. Os submenus se comportam como sanfona: ao abrir um, o que estava aberto se fecha. "Aptidões" continua aberta ao entrar.

**Teste Independente**: Abrir a folha em larguras de celular, tablet e computador; abrir os submenus em sequência.

**Cenários de Aceitação**:

1. **Dado** qualquer largura de tela, **Quando** a folha abre, **Então** fica centralizada, com margens iguais dos quatro lados.
2. **Dado** a folha aberta, **Quando** se compara o recuo do conteúdo com o do título e do botão de fechar, **Então** é o mesmo.
3. **Dado** a folha recém-aberta, **Quando** aparece, **Então** "Aptidões" está aberta.
4. **Dado** um submenu aberto, **Quando** a pessoa abre outro, **Então** o primeiro se fecha.

---

### História 7 - Usuários com linha enxuta e painel limpo

Na tela de Usuários (administrador), a linha da tabela mostra nome, e-mail, papel, telefone (com o ícone do WhatsApp) e um botão "Ações". Alterar papel e remover ou restaurar acesso ficam no painel aberto por "Ações", como já é na Equipe, no computador e no celular. No painel, o nome da pessoa aparece só no título; os rótulos não o repetem, e "Remover acesso" e "Restaurar acesso" não ficam com a frase cortada. Leitores de tela continuam ouvindo o nome completo.

**Teste Independente**: Como administrador, alterar um papel e remover e restaurar um acesso pelo painel; conferir os rótulos e o que o leitor de tela anuncia.

**Cenários de Aceitação**:

1. **Dado** a tabela de Usuários, **Quando** abre, **Então** cada linha mostra nome, e-mail, papel, telefone com o ícone e "Ações", sem controles de papel ou de acesso na linha.
2. **Dado** o painel de uma pessoa, **Quando** abre, **Então** alterar papel e remover ou restaurar acesso estão ali, no computador e no celular.
3. **Dado** o painel, **Quando** a pessoa lê os rótulos, **Então** o nome aparece só no título e as frases "Remover acesso" e "Restaurar acesso" aparecem inteiras.
4. **Dado** um leitor de tela, **Quando** foca num controle do painel, **Então** o nome completo da pessoa continua sendo anunciado.

---

### História 8 - Um só "Gerenciar" em Estudos

Um único botão "Gerenciar" substitui "Gerenciar" e "Gerenciar trilhas". A tela de gestão ganha no topo um seletor Estudos | Trilhas, também presente na gestão de trilhas. Os endereços e os títulos atuais continuam. O quiz continua sendo gerido dentro de cada estudo.

**Teste Independente**: Como administrador, abrir Estudos, tocar em "Gerenciar" e alternar entre Estudos e Trilhas.

**Cenários de Aceitação**:

1. **Dado** a tela de Estudos, **Quando** quem gere a abre, **Então** vê um único botão "Gerenciar".
2. **Dado** a gestão de estudos, **Quando** abre, **Então** o seletor Estudos | Trilhas está no topo, com "Estudos" marcado.
3. **Dado** a gestão de trilhas, **Quando** abre, **Então** o mesmo seletor aparece, com "Trilhas" marcado.
4. **Dado** os endereços e títulos atuais das duas telas, **Quando** abertos, **Então** continuam os mesmos.

---

### História 9 - Textos mais diretos

A frase "o app continua funcionando por inteiro/pelo navegador" e a variante "no computador você já usa o app pelo navegador" saem da tela de instalar, do convite no Início e da tela do computador; ficam só o que a pessoa ganha ao instalar e como fazer. O texto antes de ativar as notificações no aparelho passa a ser: "Vamos mostrar uma notificação curta na tela quando algo acontecer com você, como uma escala nova ou um pedido de troca. Ela diz só o assunto; os detalhes ficam no app. Para desligar, use "Remover"." Ele continua prometendo só o assunto, sem nomes nem títulos.

**Teste Independente**: Abrir a tela de instalar, o convite no Início, a tela do computador e a ativação de notificações no aparelho.

**Cenários de Aceitação**:

1. **Dado** a tela de instalar, o convite no Início e a tela do computador, **Quando** abrem, **Então** nenhuma contém a frase sobre o app continuar funcionando por inteiro ou pelo navegador, nem a variante do computador.
2. **Dado** esses mesmos lugares, **Quando** abrem, **Então** seguem mostrando o que a pessoa ganha ao instalar e como fazer.
3. **Dado** a ativação de notificações no aparelho, **Quando** o texto aparece, **Então** é exatamente o novo texto.
4. **Dado** uma notificação do aparelho, **Quando** chega, **Então** continua dizendo só o assunto, sem nomes nem títulos.

---

### História 10 - Ícones dos tipos de evento e revisão dos símbolos de texto

Os símbolos geométricos de Culto, Reunião, Estudo, Evento especial e Outro dão lugar a ícones desenhados no traço do app: cruz, pessoas, livro, estrela e calendário. Aparecem na lista, no mês, no detalhe e na gestão. No formulário, o tipo continua só com o nome. Os demais símbolos de texto (★, ✓, ⓘ, ■/◇) em trilhas, regras, reações, presença e visão geral passam pela mesma revisão. O campo `simbolo` do quiz, que não é usado em tela, é removido.

**Teste Independente**: Ver cada tipo de evento na lista, no mês, no detalhe, na gestão e no formulário; procurar os símbolos de texto nas telas citadas.

**Cenários de Aceitação**:

1. **Dado** um evento de cada tipo, **Quando** aparece na lista, no mês, no detalhe e na gestão, **Então** mostra o ícone correspondente (cruz, pessoas, livro, estrela, calendário) no lugar do símbolo geométrico.
2. **Dado** o formulário de evento, **Quando** a pessoa escolhe o tipo, **Então** vê só o nome do tipo, sem ícone.
3. **Dado** trilhas, regras, reações, presença e visão geral, **Quando** abrem, **Então** os símbolos de texto foram substituídos por ícones no mesmo traço ou mantidos de forma justificada, e nenhum depende só do símbolo para ser entendido.
4. **Dado** o quiz, **Quando** se examina seus dados, **Então** não existe o campo `simbolo`, e nenhuma tela muda por isso.

---

### História 11 - Relatórios organizados no computador

No computador, os relatórios têm no topo **uma faixa única de cartões-resumo**, com número fixo de colunas por largura de tela, sem cartões órfãos nem buracos; a explicação de "como foi calculado" fica recolhida em cada cartão. Todas as tabelas ficam no mesmo envelope, com título dentro, cabeçalho igual, primeira coluna e larguras alinhadas e números à direita; o Equilíbrio das escalas usa o mesmo envelope. Nas telas largas, Pendências e Disponibilidade ficam lado a lado. Filtros e botões de baixar e imprimir ficam na mesma linha. O cartão de instalação do app (administrador) vai para o fim. O Resultado do mês segue o mesmo padrão: abas com a largura da área, visões em envelopes iguais e coluna "Observações" escondida quando vazia. O celular e a impressão não mudam.

**Teste Independente**: Abrir os relatórios e o Resultado do mês em várias larguras de computador; comparar com o celular e com a impressão.

**Cenários de Aceitação**:

1. **Dado** os relatórios no computador, **Quando** abrem em qualquer largura, **Então** os cartões-resumo ocupam uma única faixa, com o mesmo número de colunas por largura, sem cartão sozinho numa linha nem espaço vazio.
2. **Dado** um cartão-resumo, **Quando** a pessoa quer saber como foi calculado, **Então** a explicação está recolhida e abre ao toque.
3. **Dado** qualquer tabela dos relatórios (incluindo Equilíbrio das escalas), **Quando** aparece, **Então** está num envelope com título dentro, cabeçalho igual, primeira coluna alinhada e números à direita.
4. **Dado** uma tela larga, **Quando** Pendências e Disponibilidade aparecem, **Então** ficam lado a lado.
5. **Dado** a tela de relatórios, **Quando** abre, **Então** filtros e botões de baixar e imprimir estão na mesma linha, e o cartão de instalação do app (para o administrador) aparece por último.
6. **Dado** o Resultado do mês, **Quando** abre, **Então** as abas têm a largura da área, as visões usam envelopes iguais, e a coluna "Observações" só aparece se houver alguma observação.
7. **Dado** o celular ou a impressão, **Quando** os relatórios são vistos, **Então** continuam exatamente como antes.

---

### História 12 - Modo escuro escolhido pela pessoa

Em Conta, a pessoa escolhe entre **Claro**, **Escuro** e **Automático** (segue o aparelho). O padrão é Claro. A escolha fica guardada no aparelho e vale desde o primeiro quadro da tela, sem piscar. No escuro, todo texto e controle mantém o mesmo contraste mínimo do tema claro. Botões, cartões de destaque, entrada, logo, botão do Google, molduras de foto e campos nativos de data e seleção ficam legíveis. Fotos de estudos, avisos e quiz aparecem numa moldura que não deixa um retângulo branco gritante. Impressão, cópia dos dados pessoais, ícone do app instalado e e-mails continuam como são.

**Teste Independente**: Trocar entre as três opções em Conta, recarregar, abrir telas com fotos, campos de data e seleção, entrada e logo; imprimir; baixar a cópia dos dados.

**Cenários de Aceitação**:

1. **Dado** uma pessoa que nunca escolheu, **Quando** abre o app, **Então** o tema é Claro, mesmo que o aparelho esteja no modo escuro.
2. **Dado** Conta, **Quando** a pessoa escolhe Escuro, **Então** o app inteiro muda na hora e continua assim ao recarregar, sem mostrar antes o tema claro.
3. **Dado** a opção Automático, **Quando** o aparelho muda entre claro e escuro, **Então** o app o acompanha.
4. **Dado** o tema escuro, **Quando** se mede o contraste de textos e controles, **Então** cada par atende ao mesmo mínimo exigido no tema claro.
5. **Dado** o tema escuro, **Quando** aparecem botões, cartões de destaque, entrada, logo, botão do Google, molduras de foto e campos nativos de data e seleção, **Então** todos estão legíveis e utilizáveis.
6. **Dado** uma foto de estudo, aviso ou quiz com fundo claro, **Quando** aparece no tema escuro, **Então** fica numa moldura que evita o retângulo branco gritante.
7. **Dado** a impressão, a cópia dos dados pessoais, o ícone do app instalado e os e-mails, **Quando** são gerados, **Então** continuam como eram, qualquer que seja o tema.
8. **Dado** a escolha de tema, **Quando** a pessoa usa outro aparelho, **Então** ele tem a sua própria escolha (a escolha não é da conta).

---

### Casos de Borda

- Filtro com opção escolhida que deixou de existir (link antigo): a lista volta à opção padrão, sem erro.
- Filtro com muitas opções (ministérios): a lista rola e continua operável por teclado e leitor de tela.
- Mês com poucos ou nenhum evento: a navegação de mês continua igual.
- Pessoa com telefone inválido ou sem número: sem ícone do WhatsApp.
- Pessoa com nome muito longo: o título do painel e o nome acessível não cortam a informação essencial.
- Função com nome muito longo: o título quebra linha sem esconder o lápis.
- Folha de ações em tela muito baixa (celular deitado): rola por dentro, mantendo as margens.
- Quem imprime estando no tema escuro: a impressão sai como no tema claro.
- Navegadores sem suporte a seguir o aparelho: "Automático" se comporta como Claro.
- Primeiro carregamento com tema Escuro guardado: nenhum quadro claro aparece antes.
- Fotos com fundo transparente ou claríssimo no tema escuro: ficam dentro da moldura.
- Relatório com cartões em número que não divide as colunas: a faixa se reorganiza para não deixar cartão órfão.
- Quem tem a tela aberta durante a mudança vê o novo padrão no próximo carregamento.

## Requisitos *(obrigatório)*

### Requisitos Funcionais

- **RF-001**: Todo filtro de dados das telas de Agenda, Avisos, Estudos, gestão de avisos e de estudos (escopo e situação), Conclusão dos estudos, Equipe, Usuários e Notificações deve ser uma lista de seleção, qualquer que seja o número de opções.
- **RF-002**: A lista de seleção deve mostrar a opção atual, e a escolha deve continuar valendo pelo endereço da tela onde já valia.
- **RF-003**: Abas, alternadores de visão (Lista/Mês, Próximas/Passadas, Por data/Tabela) e escolhas de formulário (sexo, escopo do evento, notificações, quiz, caixas de marcação) não devem mudar.
- **RF-004**: Na Agenda, no computador, abas, filtro e alternador Lista/Mês devem ocupar a largura da área, com o calendário abaixo na largura inteira.
- **RF-005**: As abas de todas as áreas (Escalas, Ministérios, Igreja, Estudos) devem ocupar a largura da área, igual às abas do ministério.
- **RF-006**: Qualquer outra tela com faixa de controles estreita à esquerda sobre conteúdo largo deve seguir o mesmo padrão.
- **RF-007**: No computador, a navegação de mês deve ter "anterior", nome do mês e "próximo" na mesma linha, com "Hoje" junto quando o mês exibido não é o atual; no celular, o nome do mês numa linha e os botões (e "Hoje") abaixo.
- **RF-008**: A navegação de mês deve valer na Agenda e no Resultado do mês do ministério; no Resultado do mês, o campo de mês continua como atalho para meses distantes.
- **RF-009**: Nas tabelas do computador (Equipe e Usuários), o contato por WhatsApp deve ser só um ícone discreto ao lado do telefone, exibido apenas quando há número, com alvo de toque confortável e nome acessível completo com o nome da pessoa.
- **RF-010**: No celular e nos painéis da pessoa, o botão do WhatsApp com texto deve continuar.
- **RF-011**: Em "Gerenciar funções", cada função deve mostrar o nome uma única vez, como título, com um ícone de lápis ao lado.
- **RF-012**: O lápis deve abrir o campo de edição com o foco e o botão "Salvar nome"; salvar com sucesso fecha a edição; erro mantém a edição aberta com a mensagem. "Desativar" e "Reativar" não mudam. Vale no celular e no computador.
- **RF-013**: A folha de ações da pessoa deve abrir centralizada, com margens iguais em qualquer largura de tela, e o conteúdo deve seguir o mesmo recuo do título e do botão de fechar.
- **RF-014**: Os submenus da folha de ações devem agir como sanfona (abrir um fecha o outro), com "Aptidões" aberta ao entrar.
- **RF-015**: Na tela de Usuários, a linha da tabela deve mostrar nome, e-mail, papel, telefone (com ícone do WhatsApp) e "Ações"; alterar papel e remover ou restaurar acesso ficam no painel de "Ações", no computador e no celular.
- **RF-016**: No painel de Usuários, o nome da pessoa deve aparecer só no título; os rótulos não o repetem, "Remover acesso" e "Restaurar acesso" não ficam com a frase cortada, e leitores de tela continuam ouvindo o nome completo.
- **RF-017**: Estudos deve ter um único botão "Gerenciar" no lugar de "Gerenciar" e "Gerenciar trilhas".
- **RF-018**: A gestão de estudos e a gestão de trilhas devem ter no topo um seletor Estudos | Trilhas; endereços e títulos atuais continuam; o quiz continua sendo gerido dentro de cada estudo.
- **RF-019**: A frase "o app continua funcionando por inteiro/pelo navegador" e a variante "no computador você já usa o app pelo navegador" devem sair da tela de instalar, do convite no Início e da tela do computador, mantendo o que a pessoa ganha ao instalar e como fazer.
- **RF-020**: O texto antes de ativar as notificações no aparelho deve ser exatamente: "Vamos mostrar uma notificação curta na tela quando algo acontecer com você, como uma escala nova ou um pedido de troca. Ela diz só o assunto; os detalhes ficam no app. Para desligar, use "Remover"." e continuar prometendo só o assunto, sem nomes nem títulos.
- **RF-021**: Os símbolos geométricos dos tipos de evento Culto, Reunião, Estudo, Evento especial e Outro devem ser substituídos por ícones no traço do app (cruz, pessoas, livro, estrela, calendário) na lista, no mês, no detalhe e na gestão; o formulário mostra só o nome do tipo.
- **RF-022**: Os demais símbolos de texto (★, ✓, ⓘ, ■/◇) em trilhas, regras, reações, presença e visão geral devem ser revistos pelo mesmo critério, sem que nenhuma informação dependa só do símbolo.
- **RF-023**: O campo `simbolo` do quiz, que não é usado em tela, deve ser removido.
- **RF-024**: Os relatórios no computador devem ter, no topo, uma faixa única de cartões-resumo com número fixo de colunas por largura de tela, sem cartões órfãos nem buracos, com a explicação de "como foi calculado" recolhida em cada cartão.
- **RF-025**: Todas as tabelas dos relatórios devem usar o mesmo envelope (título dentro, cabeçalho igual, primeira coluna e larguras alinhadas, números à direita), incluindo o Equilíbrio das escalas.
- **RF-026**: Nas telas largas, Pendências e Disponibilidade devem ficar lado a lado.
- **RF-027**: Filtros e botões de baixar e imprimir devem ficar na mesma linha; o cartão de instalação do app (administrador) vai para o fim.
- **RF-028**: O Resultado do mês deve seguir o mesmo padrão: abas com a largura da área, visões em envelopes iguais e coluna "Observações" escondida quando vazia.
- **RF-029**: O celular e a impressão dos relatórios não devem mudar.
- **RF-030**: Em Conta, a pessoa deve poder escolher entre Claro, Escuro e Automático; o padrão é Claro; a escolha fica guardada no aparelho e vale desde o primeiro quadro da tela, sem piscar.
- **RF-031**: No tema escuro, todo texto e controle deve manter o mesmo contraste mínimo do tema claro, e botões, cartões de destaque, entrada, logo, botão do Google, molduras de foto e campos nativos de data e seleção devem ficar legíveis.
- **RF-032**: Fotos de estudos, avisos e quiz devem aparecer, no tema escuro, numa moldura que não deixe um retângulo branco gritante.
- **RF-033**: Impressão, cópia dos dados pessoais, ícone do app instalado e e-mails não devem mudar com o tema.
- **RF-034**: Nenhuma regra de acesso muda e nenhum dado novo é guardado no servidor; a escolha de tema fica só no aparelho.
- **RF-035**: A documentação viva (guia visual, mapa de telas e textos de referência) deve refletir os padrões novos.

### Entidades-Chave

- **Preferência de tema**: Claro, Escuro ou Automático, guardada só no aparelho; não pertence à conta e não entra na cópia dos dados pessoais.
- **Tipo de evento**: Culto, Reunião, Estudo, Evento especial e Outro; cada um passa a ter um ícone próprio. Sem campos novos nos dados.
- Demais mudanças são só de apresentação; nenhuma entidade de dados é criada. O campo `simbolo` do quiz deixa de existir.

## Critérios de Sucesso *(obrigatório)*

### Resultados Mensuráveis

- **SC-001**: Em 100% das telas listadas na História 1, todo filtro de dados é uma lista de seleção, e nenhum alternador de visão, aba ou escolha de formulário foi trocado.
- **SC-002**: No computador, em qualquer largura a partir de 1024 px, abas e controles de cada área têm a mesma largura do conteúdo abaixo, com diferença de no máximo 1 px.
- **SC-003**: A navegação de mês tem a mesma forma na Agenda e no Resultado do mês: uma linha no computador, duas no celular, nos meses atual e não atual.
- **SC-004**: Nas tabelas de Equipe e Usuários do computador, nenhuma linha mostra um botão de WhatsApp com texto; todas as pessoas com telefone têm o ícone com nome acessível completo, e as sem telefone não têm.
- **SC-005**: Renomear uma função leva no máximo 3 toques (lápis, digitar, salvar) e o nome aparece uma única vez na linha.
- **SC-006**: A folha de ações tem margens iguais (diferença de no máximo 1 px entre os lados) em larguras de 320 a 1920 px.
- **SC-007**: Em nenhum painel de Usuários ou Equipe o nome da pessoa se repete visualmente além do título, e nenhuma frase de ação aparece cortada em 320 px.
- **SC-008**: Chegar à gestão de trilhas a partir de Estudos leva no máximo 2 toques e nunca exige voltar.
- **SC-009**: Nenhum texto da interface contém as frases removidas, e o texto de ativação das notificações é idêntico ao definido.
- **SC-010**: Nenhuma tela mostra os símbolos geométricos antigos dos tipos de evento; todos os tipos têm ícone na lista, no mês, no detalhe e na gestão.
- **SC-011**: Nos relatórios, em larguras de 1024, 1280, 1440 e 1920 px, a faixa de cartões não tem cartão órfão nem buraco, e todas as tabelas compartilham envelope, cabeçalho e alinhamento numérico.
- **SC-012**: A impressão e o celular dos relatórios saem idênticos ao de antes da mudança.
- **SC-013**: No tema escuro, 100% dos pares texto/fundo e dos controles atendem ao mínimo de contraste do tema claro (4,5:1 para texto e 3:1 para controles).
- **SC-014**: Com o tema Escuro guardado, em 100% dos carregamentos nenhum quadro claro aparece antes do escuro.
- **SC-015**: Em 100% das telas com foto (estudos, avisos, quiz), nenhuma foto de fundo claro aparece sem moldura no tema escuro.
- **SC-016**: Impressão, cópia dos dados, ícone instalado e e-mails são idênticos nos três temas.
- **SC-017**: A suíte de testes (unitários, integração, banco e e2e, em celular e computador) passa inteira; os testes de acesso continuam inteiros e sem alteração de comportamento.

## Premissas

- É um acabamento: só muda apresentação, organização e textos. Nenhuma regra de acesso, tabela de dados nova ou notificação nova é criada; o único dado removido é o campo `simbolo` do quiz, sem uso em tela.
- A escolha de tema fica só no aparelho (não vai para a conta nem para a cópia dos dados pessoais), porque o pedido diz "guardada no aparelho"; por isso não há mudança na privacidade.
- O padrão do tema é Claro, mesmo que o aparelho esteja no escuro, até a pessoa escolher "Automático".
- "Contraste mínimo do tema claro" significa os mesmos mínimos de acessibilidade já adotados (4,5:1 texto e 3:1 controles e símbolos).
- O ícone do app instalado, a impressão, os e-mails e a cópia dos dados pessoais ficam fora do tema por decisão do pedido.
- A lista de telas de cada seção segue o pedido; telas com faixa de controles estreita que o pedido não nomeou são identificadas na revisão do plano e tratadas no mesmo padrão.
- Os símbolos de texto de trilhas, regras, reações, presença e visão geral são revistos caso a caso; onde o símbolo for texto semântico (por exemplo ✓ em lista de marcados), vira ícone no mesmo traço ou é mantido com justificativa registrada.
- A gestão de avisos e a de estudos já têm filtros de escopo e situação por endereço; a lista de seleção só troca o controle.
