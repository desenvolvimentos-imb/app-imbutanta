# Especificação da Funcionalidade: Resposta Visual Imediata ao Toque (Carregamento das Telas)

**Branch da Funcionalidade**: `023-resposta-visual-imediata`

**Criada em**: 2026-12-10

**Status**: Rascunho

**Entrada**: Descrição do usuário: "Resposta visual imediata ao toque (carregamento das telas): fazer o app mostrar, na hora, que o toque foi recebido e que a tela está carregando, com esqueleto da tela, marca no item tocado e barra fina de progresso, sem mudar nenhuma regra, rota ou dado do app."

## Objetivo

Hoje a pessoa toca, nada muda por cerca de um segundo e depois tudo troca de uma vez. Isso passa duas impressões erradas: que o toque não foi computado e que o app é mais lento do que é. Esta funcionalidade acrescenta sinais discretos de carregamento (esqueleto da tela, marca no item tocado e barra fina de progresso) que conversam com o layout e a identidade visual atuais. Nenhuma regra, rota, permissão ou dado do app muda; muda só o que aparece enquanto a tela é carregada.

## Definições

- **Navegação**: a troca de uma tela por outra a partir de um toque ou clique em link, aba, item de menu, cartão, botão do sino de avisos ou resultado de busca.
- **Esqueleto da tela**: a casca da tela de destino (título, abas, cartões e linhas em tom neutro, com o mesmo formato do conteúdo real) mostrada enquanto o conteúdo verdadeiro não chega.
- **Marca de carregando**: sinal no próprio item tocado (aba, item de menu, cartão ou botão) indicando que o toque foi recebido e a tela está a caminho.
- **Barra de progresso**: faixa fina no topo da tela, na cor de ação do app, que só aparece quando a navegação demora.
- **Ação de gravação**: botão que grava algo (enviar um formulário, concluir um estudo, responder a uma escala, publicar, arquivar) e mostra o resultado depois.
- **Atraso de percepção**: o tempo entre o toque e o primeiro sinal visível de que o app respondeu.
- **Guia visual**: `docs/design/guia-visual.md`, fonte de verdade do visual, que continua valendo.

## Cenários de Usuário e Testes *(obrigatório)*

### História 1 - Marca de carregando no item tocado (Prioridade: P1)

Quem toca na barra inferior, no menu lateral, numa aba, no menu da pessoa, no sino de avisos ou num cartão que é link vê, na hora, o item "pressionado" e com um indicador pequeno e animado, e sabe que o toque foi recebido.

**Por que esta prioridade**: é o sinal mais barato e o que resolve a impressão de "toque não computado" em todas as telas.

**Teste Independente**: Com a rede lenta simulada, tocar em cada tipo de item de navegação, no celular e no computador, e medir o tempo até a marca aparecer.

**Cenários de Aceitação**:

1. **Dado** um item de navegação (barra inferior, menu lateral, aba, item do menu da pessoa, sino), **Quando** a pessoa toca, **Então** em até 100 ms o item fica visualmente pressionado e ganha o indicador, sem mudar o tamanho nem a posição dos outros itens.
2. **Dado** um cartão que é link (escala, estudo, trilha, ministério, aviso), **Quando** a pessoa toca, **Então** ele mostra o mesmo estado pressionado e a marca de carregando.
3. **Dado** uma navegação em andamento, **Quando** a pessoa toca em outro item, **Então** a marca passa ao novo item e a navegação anterior é abandonada sem erro.
4. **Dado** a tela de destino aparecendo, ou a navegação falhando, **Quando** isso acontece, **Então** a marca some.
5. **Dado** o item da tela em que a pessoa já está, **Quando** toca nele de novo, **Então** não aparece marca de carregando.

---

### História 2 - Esqueleto da tela de destino (Prioridade: P1)

Ao abrir uma área, a pessoa vê imediatamente a casca da tela (cabeçalho, navegação e título fixos; conteúdo em formas neutras) e, quando o conteúdo chega, nada pula de lugar.

**Por que esta prioridade**: elimina o "branco" e a troca brusca de uma vez, que é a maior causa da impressão de lentidão.

**Teste Independente**: Com a rede lenta simulada, abrir cada área principal e conferir o esqueleto, a estabilidade do layout na troca e o comportamento sem animação.

**Cenários de Aceitação**:

1. **Dado** cada área principal (início, escalas e minhas escalas, pedidos de troca, disponibilidade, ministérios e detalhes, estudos com lista, estudo, trilhas e quiz, informativos, avisos, aprovações, usuários, relatórios, conta e perfil), **Quando** é aberta, **Então** mostra um esqueleto próprio junto com a troca de tela.
2. **Dado** o esqueleto, **Quando** exibido, **Então** cabeçalho, navegação e título da área não mudam; só o conteúdo é substituído por formas neutras.
3. **Dado** o conteúdo real chegando, **Quando** substitui o esqueleto, **Então** nada "pula" de lugar para os lados e o cabeçalho e a navegação não se movem.
4. **Dado** o tipo de tela, **Quando** o esqueleto é exibido, **Então** usa lista de cartões para listas, linhas para tabelas e listas de pessoas, bloco de leitura para estudos e informativos, campos para formulários e cartões de número para relatórios.
5. **Dado** o esqueleto, **Quando** exibido, **Então** não mostra nomes, números nem textos inventados, só formas neutras.
6. **Dado** o esqueleto, **Quando** exibido, **Então** "respira" de forma suave; com "reduzir movimento" no aparelho, fica parado.
7. **Dado** uma falha de carregamento, **Quando** ocorre, **Então** o esqueleto dá lugar à tela de erro do app, com "Tentar de novo", e a navegação principal continua funcionando.
8. **Dado** uma tela que carrega quase na hora, **Quando** aberta, **Então** não mostra um esqueleto que apenas pisque.

---

### História 3 - Barra de progresso no topo (Prioridade: P2)

Quando a navegação demora, uma faixa fina no topo avança de forma discreta e some ao terminar.

**Por que esta prioridade**: reforça o sinal em conexões lentas, mas o esqueleto e a marca já resolvem o essencial.

**Teste Independente**: Com atrasos simulados de 50 ms, 300 ms e 3 s, navegar e observar se a barra aparece, completa e some.

**Cenários de Aceitação**:

1. **Dado** uma navegação que passa de cerca de 150 ms, **Quando** continua em andamento, **Então** a faixa fina aparece no topo, na cor de ação do app, avançando de forma contínua e discreta.
2. **Dado** uma navegação rápida (abaixo de 150 ms), **Quando** acontece, **Então** a barra não aparece.
3. **Dado** a tela de destino aparecendo, ou a navegação falhando ou sendo abandonada, **Quando** isso acontece, **Então** a barra completa e some.
4. **Dado** "reduzir movimento", **Quando** a barra aparece, **Então** é uma faixa fixa, sem avanço animado.
5. **Dado** a barra visível, **Quando** exibida, **Então** não cobre o cabeçalho nem a navegação e não muda o tamanho de nada.

---

### História 4 - Botões de gravação respondem na hora (Prioridade: P1)

Ao tocar num botão que envia ou grava, a pessoa vê na hora o estado "enviando", não consegue tocar de novo por engano e vê depois o resultado ou o erro.

**Por que esta prioridade**: gravações duplicadas e a dúvida "enviou?" são o pior efeito da falta de resposta visual.

**Teste Independente**: Com rede lenta, acionar cada tipo de botão de gravação, tocar duas vezes e provocar uma falha.

**Cenários de Aceitação**:

1. **Dado** qualquer botão que envia ou grava, **Quando** tocado, **Então** em até 100 ms mostra um indicador de "enviando" ao lado do texto, desativa novos toques e mantém a largura para a tela não mexer.
2. **Dado** o texto do botão, **Quando** está enviando, **Então** diz o que acontece ("Enviando...", "Salvando...", "Publicando...") em vez de "Aguarde..." genérico, quando o texto original permite.
3. **Dado** uma ação sem troca de tela (concluir um estudo, responder uma escala, marcar um aviso como lido, ativar o canal de avisos), **Quando** acionada, **Então** mostra "enviando", depois o resultado ("Concluído", "Confirmado") ou o erro com opção de tentar de novo, e nunca o resultado final antes de gravar.
4. **Dado** uma falha na gravação, **Quando** ocorre, **Então** o botão volta ao normal, o que a pessoa escreveu é mantido e a mensagem explica o que fazer.
5. **Dado** um segundo toque durante o envio, **Quando** acontece, **Então** é ignorado e não gera duas gravações.
6. **Dado** um botão de ação destrutiva ou de confirmação, **Quando** acionado, **Então** segue o mesmo comportamento, com o texto de confirmação já existente.

---

### História 5 - Acessibilidade e movimento reduzido (Prioridade: P2)

Quem usa leitor de tela, teclado ou "reduzir movimento" é avisado do carregamento sem ruído e sem perder o foco.

**Por que esta prioridade**: o público inclui muitas pessoas mais velhas e é obrigação da constituição (WCAG AA).

**Teste Independente**: Navegar com leitor de tela e só com teclado, com e sem "reduzir movimento", conferindo avisos, foco e contraste.

**Cenários de Aceitação**:

1. **Dado** um leitor de tela, **Quando** uma navegação começa e termina, **Então** é avisado de que está carregando e de que carregou, uma vez por navegação, sem repetir a cada mudança nem interromper a leitura em andamento.
2. **Dado** o esqueleto e a barra, **Quando** exibidos, **Então** não recebem foco, não são lidos como conteúdo e não prendem o teclado; o foco vai para o título da nova tela quando ela aparece, como hoje.
3. **Dado** qualquer sinal de carregamento, **Quando** exibido, **Então** não depende só de cor ou de movimento: há texto escondido para leitores de tela e mudança de forma ou de intensidade visível.
4. **Dado** o esqueleto e os indicadores, **Quando** exibidos, **Então** respeitam o contraste mínimo do guia visual, com movimento lento e discreto, sem piscar.
5. **Dado** "reduzir movimento", **Quando** ativo, **Então** todos os sinais novos ficam sem animação.

---

### História 6 - Medir antes e depois (Prioridade: P3)

O mantenedor sabe se a espera vem do servidor ou só da falta de resposta visual, e o resultado fica registrado.

**Por que esta prioridade**: orienta decisões futuras de desempenho, mas não muda o que a pessoa vê.

**Teste Independente**: Rodar a medição nas telas principais antes e depois e conferir o registro.

**Cenários de Aceitação**:

1. **Dado** as telas principais, **Quando** medidas antes e depois, **Então** o tempo real de cada uma e o atraso de percepção (toque até o primeiro sinal) ficam registrados com a conclusão: espera do servidor ou falta de resposta visual.

---

### Casos de Borda

- Toque duplo rápido num link: uma só navegação, sem erro.
- Navegação que falha (sem rede, erro do servidor): marca, barra e esqueleto saem e a tela de erro com "Tentar de novo" aparece; a navegação principal continua funcionando.
- Voltar pelo botão do aparelho ou do navegador: os sinais também aparecem e somem corretamente.
- Link para fora do app, para a mesma tela ou para âncora na mesma página: não mostra marca nem barra.
- Abrir link em nova aba, ou com tecla modificadora: não mostra marca.
- Tela que carrega quase na hora: nada de esqueleto que pisca; se aparecer, fica um mínimo breve.
- Conexão muito lenta: esqueleto e barra permanecem pelo tempo necessário, sem fechar sozinhos e sem repetir "carregando" em loop.
- Gravação que falha com formulário preenchido: nada do que a pessoa escreveu se perde.
- Botão cujo texto original não permite o verbo ("Aguarde..." genérico): mantém um texto neutro claro, sem inventar ação.
- Sem JavaScript ativo ou antes de carregar: o conteúdo continua acessível como hoje; os sinais são apenas reforço.
- Zoom de texto grande e telas pequenas: o indicador não corta o texto do item nem muda a área de toque (mínimo de 44 px).

## Requisitos *(obrigatório)*

### Requisitos Funcionais

**Marca de carregando**
- **RF-001**: Ao tocar num item de navegação (barra inferior, menu lateral, abas de seção, item do menu da pessoa, sino de avisos), o sistema DEVE mostrar a marca de carregando em até 100 ms: item pressionado e indicador pequeno e animado, sem mudar o tamanho nem a posição dos outros itens.
- **RF-002**: Cartões que são links (escalas, estudos, trilhas, ministérios, avisos) DEVEM ter o mesmo estado pressionado imediato e a marca de carregando.
- **RF-003**: Ao tocar em outro item antes de a primeira tela carregar, a marca DEVE passar ao novo item e a navegação anterior DEVE ser abandonada sem erro.
- **RF-004**: A marca DEVE sumir quando a tela de destino aparece ou quando a navegação falha.
- **RF-005**: Itens já ativos NÃO DEVEM ganhar marca ao serem tocados de novo.

**Esqueleto da tela**
- **RF-006**: Cada área principal DEVE ter um esqueleto próprio, exibido ao ser aberta: início, escalas e minhas escalas, pedidos de troca, disponibilidade, ministérios e seus detalhes, estudos (lista, estudo, trilhas e quiz), informativos, avisos, aprovações, usuários, relatórios, conta e perfil.
- **RF-007**: O esqueleto DEVE aparecer junto com a troca de tela e manter fixos o cabeçalho, a navegação e o título da área; só o conteúdo é substituído por formas neutras.
- **RF-008**: O esqueleto DEVE usar os padrões de tela da identidade visual (largura, espaçamentos, cartões, listas e abas), de modo que o conteúdo real não faça nada pular para os lados (a altura final depende de quantos itens a tela tem).
- **RF-009**: O formato DEVE acompanhar o tipo de tela: lista de cartões, linhas (tabelas e listas de pessoas), bloco de leitura (estudos e informativos), campos (formulários) e cartões de número (relatórios).
- **RF-010**: O esqueleto NÃO DEVE mostrar nomes, números nem textos inventados.
- **RF-011**: O esqueleto DEVE "respirar" de forma suave e ficar parado com "reduzir movimento".
- **RF-012**: Em falha de carregamento, o esqueleto DEVE dar lugar à tela de erro do app, com "Tentar de novo", mantendo a navegação principal funcionando.
- **RF-013**: Telas que carregam quase na hora NÃO DEVEM mostrar esqueleto que apenas pisque; se o esqueleto aparecer, DEVE ficar um mínimo breve.

**Barra de progresso**
- **RF-014**: Uma faixa fina no topo DEVE indicar navegação em andamento, na cor de ação do app, com avanço contínuo e discreto.
- **RF-015**: A barra DEVE aparecer só se a navegação passar de cerca de 150 ms.
- **RF-016**: A barra DEVE completar e sumir quando a tela de destino aparece, e sumir também em falha ou abandono.
- **RF-017**: Com "reduzir movimento", a barra DEVE ser uma faixa fixa, sem avanço animado.
- **RF-018**: A barra NÃO DEVE cobrir o cabeçalho nem a navegação, nem mudar o tamanho de nada.

**Botões e ações de gravação**
- **RF-019**: Todo botão que envia ou grava DEVE mostrar, em até 100 ms do toque, um indicador de "enviando" ao lado do texto, desativar novos toques e manter a largura.
- **RF-020**: O texto do botão DEVE dizer o que acontece ("Enviando...", "Salvando...", "Publicando...") em vez de "Aguarde..." genérico, quando o texto original permite.
- **RF-021**: Ações sem troca de tela (concluir um estudo, responder uma escala, marcar um aviso como lido, ativar o canal de avisos) DEVEM mostrar "enviando", depois o resultado ("Concluído", "Confirmado") ou o erro com "Tentar de novo", e NÃO DEVEM mostrar o resultado final antes de gravar.
- **RF-022**: Em falha, o botão DEVE voltar ao normal, o que a pessoa escreveu DEVE ser mantido e a mensagem DEVE explicar o que fazer.
- **RF-023**: Um segundo toque durante o envio DEVE ser ignorado e NÃO DEVE gerar duas gravações.
- **RF-024**: Botões de ações destrutivas e de confirmação DEVEM seguir o mesmo comportamento, com o texto de confirmação já existente.

**Acessibilidade**
- **RF-025**: Leitores de tela DEVEM ser avisados de que a tela está carregando e de que carregou, uma vez por navegação, sem repetir a cada mudança nem interromper a leitura em andamento.
- **RF-026**: O esqueleto e a barra NÃO DEVEM receber foco, ser lidos como conteúdo nem prender o teclado; o foco DEVE ir para o título da nova tela, como hoje.
- **RF-027**: Nenhum sinal DEVE depender só de cor ou de movimento: DEVE haver texto escondido para leitores de tela e mudança de forma ou de intensidade visível.
- **RF-028**: O contraste do esqueleto e dos indicadores DEVE respeitar o mínimo do guia visual, com movimento lento e discreto, sem piscar.
- **RF-029**: O ajuste "reduzir movimento" DEVE ser respeitado por todos os sinais novos.

**Desempenho e regras que não mudam**
- **RF-030**: Os sinais NÃO DEVEM aumentar de forma perceptível o peso das páginas nem o tempo de abertura (sem biblioteca de animação, só estilos e poucas linhas de código).
- **RF-031**: O atraso de percepção DEVE ficar em até 100 ms em qualquer toque de navegação ou de gravação, medido no celular e no computador.
- **RF-032**: O sistema DEVE medir o tempo real das telas principais antes e depois e registrar o resultado e a conclusão (espera do servidor ou falta de resposta visual).
- **RF-033**: Nenhuma consulta nova ao banco DEVE ser criada, e nenhuma tabela, função ou migração do banco DEVE mudar.
- **RF-034**: Nenhuma regra, rota, permissão, dado mostrado a cada papel ou texto de tela DEVE mudar, exceto o texto dos botões enquanto enviam.
- **RF-035**: Os nomes acessíveis dos botões e links existentes DEVEM continuar os mesmos.

**Celular e computador**
- **RF-036**: No celular, a marca DEVE ficar na barra inferior e nas abas, com a área de toque inalterada (mínimo de 44 px), e o esqueleto DEVE ocupar a largura da tela como o conteúdo real.
- **RF-037**: No computador, a marca DEVE aparecer no menu lateral e nos cartões, o esqueleto DEVE respeitar a largura de leitura e a lateral, e o foco do teclado DEVE continuar visível.
- **RF-038**: Em conexões lentas, o esqueleto e a barra DEVEM permanecer pelo tempo necessário, sem fechar sozinhos e sem repetir "carregando" em loop.

### Entidades-Chave

Nenhuma entidade de dados nova: nada é guardado. O "estado de carregamento" (qual item foi tocado, se há navegação em andamento, se uma gravação está enviando) vale só na tela, enquanto ela está aberta.

## Critérios de Sucesso *(obrigatório)*

### Resultados Mensuráveis

- **SC-001**: Em 100% dos toques de navegação e de gravação testados, no celular e no computador, o primeiro sinal visível aparece em até 100 ms.
- **SC-002**: Em rede lenta simulada, 100% das áreas principais listadas mostram um esqueleto próprio, e, na troca do esqueleto pelo conteúdo, o cabeçalho, a navegação e o título da área não se movem e o conteúdo mantém a mesma largura e as mesmas margens (a altura final depende de quantos itens a tela tem).
- **SC-003**: Em navegações que terminam em menos de 150 ms, 0 barras de progresso aparecem; em navegações acima de 150 ms, a barra aparece em 100% dos casos e some ao fim.
- **SC-004**: Em 100% das gravações testadas, um segundo toque durante o envio não gera segunda gravação, e em 100% das falhas o que a pessoa escreveu é mantido.
- **SC-005**: Com "reduzir movimento" ligado, 0 animações nos sinais novos; em todos os casos, nenhum sinal depende só de cor ou de movimento.
- **SC-006**: A conferência de contraste e o teste de ausência de cores antigas da funcionalidade 021 continuam passando, e o esqueleto, a marca e a barra passam no contraste mínimo do guia visual.
- **SC-007**: O leitor de tela recebe exatamente um aviso de "carregando" e um de "carregou" por navegação, e o foco continua indo para o título da nova tela.
- **SC-008**: O peso das páginas e o tempo de abertura medidos antes e depois não pioram de forma perceptível (variação dentro de 5% do tamanho inicial de código das telas), e 0 consultas novas ao banco são acrescentadas.
- **SC-009**: Existe um registro, com medidas antes e depois das telas principais, dizendo se a espera vem do servidor ou da falta de resposta visual.
- **SC-010**: Todas as telas de navegação e de gravação continuam utilizáveis só com o teclado, com o foco visível.

## Premissas

- Os tempos de referência são 100 ms para o primeiro sinal, cerca de 150 ms para a barra aparecer e um mínimo breve (da ordem de 300 ms) para o esqueleto se manter quando aparecer; o plano pode ajustar esses números sem mudar o comportamento.
- O app já tem tela de erro com "Tentar de novo", foco no título da nova tela, menu da pessoa, sino de avisos, abas e cartões padronizados pela identidade visual (funcionalidades 012, 015 e 021), que continuam como estão.
- Os estados de carregamento (marca, barra, esqueleto, "enviando") vivem só na tela e não são guardados em lugar nenhum.
- Os esqueletos reaproveitam os padrões de tela e os tokens do guia visual; nenhuma cor, fonte ou componente de base novo é criado além do necessário para o esqueleto, a marca e a barra.
- Ações que já mostram "enviando" mantêm seu texto de resultado atual, ajustado ao verbo da ação quando o texto original permite.
- Telas públicas fora da área logada (entrar, cadastrar, informativos públicos) recebem os mesmos sinais de botão de gravação; os esqueletos de área valem para a área logada e para a página pública de informativos.
- A medição "antes e depois" usa os instrumentos de `scripts/auditoria/` e dados de teste fictícios, sem dados reais de pessoas.
- Não há mudança de banco, de permissões nem de dados pessoais; portanto o registro de dados pessoais e a página de privacidade não mudam.
