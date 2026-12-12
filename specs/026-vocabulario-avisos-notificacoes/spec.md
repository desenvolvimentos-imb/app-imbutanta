# Especificação da Funcionalidade: Vocabulário único: Avisos e Notificações

**Branch da Funcionalidade**: `026-vocabulario-avisos-notificacoes`

**Criada em**: 2026-12-12

**Status**: Rascunho

**Entrada**: Descrição do usuário: "Vocabulário único: Avisos e Notificações. Hoje a igreja chama de 'avisos' o que o app chama de 'informativos', e o app chama de 'avisos' o que o celular chama de 'notificações'. Alinhar tudo de uma vez, na tela e por baixo: o que a igreja publica passa a se chamar aviso, e o que o app diz à pessoa que algo aconteceu passa a se chamar notificação."

## Objetivo

Hoje o mesmo nome serve a duas coisas (aviso é o conteúdo da igreja para a pessoa, e também o item do sino) e o nome que a pessoa lê na tela é diferente do nome por baixo (endereços, tabelas, código). Como o app ainda não está em uso, esta funcionalidade alinha tudo de uma vez: o que a igreja publica passa a se chamar **aviso**, e o que o app diz à pessoa que algo aconteceu passa a se chamar **notificação**, na tela e por baixo.

## Definições

- **Aviso**: conteúdo publicado pela igreja ou por um ministério, com texto, imagem, fixado, arquivado e versão pública (hoje "informativo").
- **Notificação**: o que o app diz à pessoa que algo aconteceu. Inclui o item da lista do sino e a mensagem na tela do celular (hoje "aviso").
- **Aparelho**: não muda.
- **Mesmo nome na tela e por baixo**: endereços, tabelas, tipos, pastas, componentes, arquivos e testes usam os mesmos nomes que a pessoa lê.
- **Alerta de tela**: mensagem dentro de uma tela (por exemplo, "sair sem salvar"). Hoje alguns componentes dela têm "Aviso" no nome; deixam de ter, para não se confundir com o aviso publicado.

## Cenários de Usuário e Testes *(obrigatório)*

### História 1 - Encontrar os avisos da igreja (Prioridade: P1)

A pessoa abre o destino "Igreja" e vê as abas **Agenda** e **Avisos**. A lista, a leitura de um aviso, a gestão, os arquivados, os fixados, a seção na tela inicial e a página pública usam a palavra "Avisos" no lugar de "Informativos".

**Por que esta prioridade**: é o vocabulário que a igreja já usa; é o que a pessoa mais vê.

**Teste Independente**: Entrar com um membro, abrir "Igreja" e percorrer lista, leitura e Início; entrar com quem gerencia e percorrer gestão e arquivados; abrir a página pública sem conta.

**Cenários de Aceitação**:

1. **Dado** uma pessoa logada, **Quando** abre "Igreja", **Então** as abas são "Agenda" e "Avisos" e nenhuma tela mostra "Informativo(s)".
2. **Dado** a tela inicial com avisos publicados, **Quando** carrega, **Então** a seção se chama "Avisos".
3. **Dado** quem gerencia, **Quando** abre a gestão e os arquivados, **Então** títulos, botões, filtros e mensagens dizem "aviso".
4. **Dado** uma pessoa sem conta, **Quando** abre a página pública, **Então** ela mostra "Avisos" e funciona como antes.
5. **Dado** um aviso com imagem, **Quando** a pessoa o abre, **Então** a imagem aparece como antes.

---

### História 2 - Encontrar as notificações (Prioridade: P1)

O sino e a lista que ele abre passam a se chamar **Notificações**, com o filtro de não lidas e os estados lida e resolvida como hoje (a concordância muda com a palavra nova: "Não lidas"). A tela de preferências, a ativação do aparelho, o convite da tela inicial, o menu da conta, "Meus dados" e a página de privacidade dizem "notificações".

**Por que esta prioridade**: sem isso a palavra "aviso" continuaria com dois sentidos na tela.

**Teste Independente**: Com uma pessoa que tem notificações, abrir o sino e a lista; abrir a tela de preferências; ativar um aparelho.

**Cenários de Aceitação**:

1. **Dado** o sino com itens não lidos, **Quando** a pessoa o toca, **Então** abre "Notificações" com os mesmos itens, filtros e estados de antes ("Não lidas", "lida", "resolvida").
2. **Dado** o menu da conta, **Quando** a pessoa procura as preferências, **Então** o item diz "Notificações".
3. **Dado** a tela de preferências, **Quando** abre, **Então** o título é "Notificações", a ativação diz "Ativar notificações neste aparelho" e a categoria que era "Informativos" se chama "Avisos".
4. **Dado** o convite na tela inicial, **Quando** aparece, **Então** fala de "notificações".
5. **Dado** "Meus dados" e a página de privacidade, **Quando** abertos, **Então** usam "avisos" para o conteúdo e "notificações" para o que chega no sino e no celular.

---

### História 3 - Endereços com o mesmo nome (Prioridade: P1)

Os endereços das telas passam a ter o mesmo nome que a pessoa lê. Os antigos deixam de existir, sem redirecionamento, porque ninguém os usa ainda.

**Por que esta prioridade**: o endereço aparece na barra do navegador e nos links compartilhados; divergir da tela é o problema que se quer acabar.

**Teste Independente**: Abrir cada endereço novo e cada antigo.

**Cenários de Aceitação**:

1. **Dado** os endereços novos (`/avisos` e seus detalhes, `/avisos-publicos`, `/notificacoes` e seus detalhes, `/conta/notificacoes`), **Quando** abertos, **Então** mostram as telas descritas nas histórias 1 e 2.
2. **Dado** os endereços antigos (`/informativos`, `/informativos-publicos`, `/conta/avisos`), **Quando** abertos, **Então** a resposta é "página não encontrada", sem redirecionamento.
3. **Dado** `/avisos`, **Quando** aberto, **Então** mostra a lista de avisos da igreja (e não mais a lista do sino).
4. **Dado** o envio de notificações para o celular, **Quando** o serviço agendado chama o endereço novo, **Então** o envio funciona como antes e o endereço antigo deixa de responder.

---

### História 4 - Tudo por baixo com o mesmo nome (Prioridade: P1)

Tabelas, tipos, funções, pastas, componentes, arquivos e testes usam os mesmos nomes que a pessoa lê: o conteúdo da igreja é "aviso" e o que chega à pessoa é "notificação". Os dados já existentes continuam todos lá.

**Por que esta prioridade**: o código dizer uma coisa e a tela outra é a causa de confusão futura; é mais barato corrigir antes de o app ter uso.

**Teste Independente**: Antes e depois da troca, contar e conferir os registros; rodar a busca final por nomes antigos.

**Cenários de Aceitação**:

1. **Dado** um banco com avisos (antes informativos) e notificações (antes avisos), **Quando** a troca é aplicada, **Então** nenhum registro se perde, e cada notificação continua ligada ao mesmo aviso, escala, consulta, estudo ou evento de antes.
2. **Dado** as preferências, os aparelhos e as entregas pendentes de cada pessoa, **Quando** a troca é aplicada, **Então** continuam iguais.
3. **Dado** o projeto depois da troca, **Quando** se busca "informativo" e "aviso" com o sentido antigo, **Então** só aparecem no histórico (migrações antigas, especificações e decisões anteriores).
4. **Dado** os componentes de alerta de tela que tinham "Aviso" no nome, **Quando** a troca termina, **Então** têm outro nome e nada na pasta de componentes usa "Aviso" para outra coisa que não o aviso publicado.

---

### História 5 - Documentação com o vocabulário novo (Prioridade: P2)

Quem mantém o projeto encontra o vocabulário novo na documentação viva e uma decisão registrando o glossário e a regra "mesmo nome na tela e por baixo".

**Por que esta prioridade**: sem registro, o vocabulário volta a divergir na próxima funcionalidade.

**Teste Independente**: Ler README, estrutura, navegação, mapa de áreas da CI e modelo de PR; procurar a decisão nova.

**Cenários de Aceitação**:

1. **Dado** a documentação viva, **Quando** lida, **Então** usa "aviso" e "notificação" como definidos, sem os nomes antigos.
2. **Dado** a pasta de decisões, **Quando** aberta, **Então** há uma decisão com o glossário e a regra de mesmo nome na tela e por baixo.
3. **Dado** as especificações e decisões antigas, **Quando** lidas, **Então** continuam como estavam (histórico), com uma nota apontando o vocabulário novo onde for útil.

---

### Casos de Borda

- Um link de aviso público já compartilhado deixa de abrir (endereço antigo); aceito porque ninguém usa o app ainda.
- Notificações pendentes de envio no momento da troca continuam sendo enviadas depois dela; ao tocar nelas, abrem o destino novo.
- Notificações já criadas guardam o destino da tela; ao serem abertas depois da troca, levam à tela certa (os destinos guardados são atualizados junto).
- Uma pessoa com o app aberto durante a troca vê a tela atualizar no próximo carregamento, sem erro técnico.
- O texto das mensagens de notificação (título e corpo no celular, frases da lista) **não** muda nesta funcionalidade; fica para outra. Onde o texto ainda disser "informativo", é uma inconsistência conhecida e temporária.
- O histórico de migrações aplicadas não é reescrito: ambientes que já têm o banco ganham uma migração nova que renomeia.

## Requisitos *(obrigatório)*

### Requisitos Funcionais

- **RF-001**: A tela deve chamar de **Avisos** o conteúdo publicado pela igreja ou por ministério, em todo lugar onde hoje diz "Informativo(s)": abas, listas, leitura, gestão, arquivados, fixados, filtros, seção do Início, página pública, mensagens e rótulos de acessibilidade.
- **RF-002**: A tela deve chamar de **Notificações** o sino, a lista que ele abre, o detalhe de um item, a tela de preferências, a ativação do aparelho, o convite do Início, o item do menu da conta, "Meus dados" e a página de privacidade, em todo lugar onde hoje diz "Aviso(s)" nesse sentido.
- **RF-003**: A categoria "Informativos" das preferências deve se chamar "Avisos".
- **RF-004**: Os endereços devem ser: `/avisos` (lista, `gerenciar`, `arquivados`, detalhe e imagem), `/avisos-publicos` (lista, detalhe e imagem), `/notificacoes` (lista e detalhe), `/conta/notificacoes` e `/api/notificacoes/enviar`.
- **RF-005**: Os endereços antigos (`/informativos`, `/informativos-publicos`, `/conta/avisos`, `/api/avisos/enviar` e os que dependem deles) devem responder "não encontrado", sem redirecionamento.
- **RF-006**: O nome `/avisos` muda de significado; a troca de endereços acontece de uma vez só, sem período em que os dois significados convivam.
- **RF-007**: Tabelas, tipos, funções, gatilhos e políticas do banco devem usar o vocabulário novo: o conteúdo é "aviso" e o que chega à pessoa é "notificação" (inclui as imagens, preferências, entregas, aparelhos e configurações das notificações e os tipos e categorias delas).
- **RF-008**: O tipo de notificação "novo informativo" deve passar a "novo aviso", e a categoria "informativos" deve passar a "avisos".
- **RF-009**: A troca no banco deve ser feita por uma migração nova que renomeia; nenhum dado existente se perde, nenhuma ligação entre registros se rompe, e as migrações antigas não são reescritas. A troca das notificações vem antes, para liberar o nome "avisos".
- **RF-010**: Os destinos guardados dentro de notificações já criadas devem ser atualizados para os endereços novos.
- **RF-011**: Pastas, componentes, funções, tipos, arquivos e testes devem usar o mesmo vocabulário; os componentes de alerta de tela com "Aviso" no nome devem ser renomeados.
- **RF-012**: O comportamento não muda além dos nomes: quem recebe, quando, o que o sino mostra, as preferências e os padrões continuam iguais.
- **RF-013**: O texto das mensagens de notificação (título e corpo no celular, frases da lista) não é alterado nesta funcionalidade.
- **RF-014**: A documentação viva (README, estrutura do projeto, navegação e padrões, mapa de áreas da CI, modelo de PR) deve usar o vocabulário novo; uma decisão nova deve registrar o glossário e a regra "mesmo nome na tela e por baixo".
- **RF-015**: As especificações e decisões antigas não são reescritas.
- **RF-016**: Os registros de dados pessoais e o conteúdo de "Meus dados" devem refletir os nomes novos, sem mudar o que é guardado.
- **RF-017**: Os testes automatizados devem usar o vocabulário novo e continuar cobrindo o mesmo comportamento; os de acesso, escalas e quiz continuam inteiros.

### Entidades-Chave

- **Aviso**: conteúdo publicado (texto, imagem, fixado, arquivado, público). Mesmos atributos e regras de hoje.
- **Notificação**: o que chega à pessoa (item do sino e mensagem no celular), ligada a um aviso, escala, consulta, estudo, evento, pedido de troca ou de entrada. Mesmos atributos e regras de hoje.
- **Preferência, aparelho, entrega e configuração de notificações**: mesmas regras de hoje, com o nome novo.

## Critérios de Sucesso *(obrigatório)*

### Resultados Mensuráveis

- **SC-001**: Nenhuma tela do app mostra "informativo" nem usa "aviso" para o item do sino, exceto o texto das mensagens de notificação, que fica para outra funcionalidade (verificado percorrendo as telas em celular e computador).
- **SC-002**: Uma busca no projeto por "informativo" e por "aviso" no sentido antigo encontra apenas histórico (migrações antigas, especificações e decisões anteriores) e o texto das mensagens de notificação, que fica para outra funcionalidade.
- **SC-003**: Depois da troca, o número de avisos, notificações, preferências, aparelhos e entregas é igual ao de antes, e cada notificação continua ligada ao mesmo registro de origem.
- **SC-004**: Os endereços antigos respondem "não encontrado" e os novos mostram a tela correta, sem erro.
- **SC-005**: A suíte de testes (unitários, integração, banco e e2e) passa inteira com o vocabulário novo.
- **SC-006**: Quem lê a documentação viva encontra apenas "aviso" e "notificação" nos sentidos definidos.

## Premissas

- O app ainda não está em uso por pessoas: não há links compartilhados a preservar nem necessidade de redirecionamento.
- Existem ambientes (local, desenvolvimento) com o banco já migrado; por isso a troca é uma migração nova, não uma edição das antigas.
- O texto das mensagens de notificação será revisado em outra funcionalidade.
- Os destinos guardados dentro das notificações são endereços internos e podem ser atualizados em massa na migração.
- Os componentes de alerta de tela passam a se chamar "Alerta…" (nome de código, não visível à pessoa).
