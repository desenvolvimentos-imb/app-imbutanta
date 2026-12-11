# Especificação da Funcionalidade: Guia de Instalação do App

**Branch da Funcionalidade**: `025-guia-instalacao-app`

**Criada em**: 2026-12-11

**Status**: Rascunho

**Entrada**: Descrição do usuário: "Guia de instalação do app no celular e no tablet: mostrar o passo a passo exato do aparelho e do navegador da pessoa para instalar o IM Butantã na tela inicial, confirmar quando a instalação deu certo e dar à administração totais anônimos de onde as pessoas travam. No computador nada é oferecido; o guia é um convite, nunca uma obrigação."

## Objetivo

Ajudar quem usa o IM Butantã pelo navegador do celular ou do tablet a instalá-lo como aplicativo na tela inicial, mostrando o passo a passo exato do aparelho e do navegador que a pessoa está usando, e confirmando quando a instalação deu certo. No computador nada é oferecido. O guia é um convite, nunca uma obrigação: o app continua funcionando por inteiro no navegador.

## Definições

- **Aparelho**: celular, tablet ou computador, identificado pelo app. Tablets incluem iPad e tablets Android.
- **Sistema**: Android ou iOS/iPadOS (nos tablets da Apple o navegador se apresenta como computador, e o app precisa reconhecê-los mesmo assim).
- **Navegador**: Chrome, Safari, Samsung Internet, Firefox, Edge, Opera, outro navegador, ou navegador embutido de outro aplicativo (como o do WhatsApp, Instagram ou Facebook).
- **Guia**: o passo a passo de instalação para uma combinação de sistema e navegador.
- **Instalado**: o app foi aberto pelo ícone da tela inicial, em tela cheia, sem a barra do navegador.
- **Convite**: o cartão que oferece o guia.

## Cenários de Usuário e Testes *(obrigatório)*

### História 1 - Ser convidada a instalar e ver o guia certo (Prioridade: P1)

Quem entra pelo navegador do celular ou do tablet vê, no Início, o cartão "Instale o app no seu aparelho". Ao tocar em "Ver como instalar", a tela já abre na combinação certa de sistema e navegador, com passos curtos e numerados.

**Por que esta prioridade**: é o valor central: a pessoa instala sem precisar de ajuda e sem adivinhar qual menu tocar.

**Teste Independente**: Abrir o app simulando um iPhone com Safari, um Android com Chrome e um Android com Samsung Internet; conferir o cartão no Início e o título e os passos de cada guia.

**Cenários de Aceitação**:

1. **Dado** o computador, **Quando** o app abre, **Então** nenhum convite aparece no Início.
2. **Dado** o app já aberto como instalado, **Quando** o Início carrega, **Então** nenhum convite aparece.
3. **Dado** o celular ou o tablet, ainda no navegador, e uma pessoa logada, **Quando** o Início carrega, **Então** aparece o cartão "Instale o app no seu aparelho" com o botão "Ver como instalar".
4. **Dado** um iPhone com Safari, **Quando** o guia abre, **Então** o título é "Instalar no iPhone, pelo Safari" e os passos citam o botão exato do aparelho.
5. **Dado** um Android com Chrome, **Quando** o guia abre, **Então** o título é "Instalar no Android, pelo Chrome".
6. **Dado** um iPad que se apresenta como computador, **Quando** o app abre, **Então** é reconhecido como tablet da Apple e recebe o guia do iPad.
7. **Dado** qualquer guia, **Quando** é lido, **Então** os passos são curtos e numerados, em texto grande, cada um com o nome exato do botão e um desenho simples do ícone a procurar, sempre com o nome escrito, sem capturas de tela.
8. **Dado** qualquer guia, **Quando** é lido, **Então** avisa que os nomes dos menus podem variar um pouco conforme a versão e o idioma do aparelho.

---

### História 2 - Instalar com um toque quando o navegador permite (Prioridade: P1)

No Chrome do Android e em navegadores parecidos, o guia oferece "Instalar agora", que abre a janela própria do sistema. Se a pessoa recusar, vê os passos manuais.

**Por que esta prioridade**: é o caminho mais curto e o que menos erra.

**Teste Independente**: No Chrome do Android, abrir o guia, tocar em "Instalar agora", aceitar e recusar a janela do sistema.

**Cenários de Aceitação**:

1. **Dado** um navegador que permite instalar com um toque, **Quando** o guia abre, **Então** mostra o botão "Instalar agora" acima dos passos manuais.
2. **Dado** a janela do sistema, **Quando** a pessoa recusa, **Então** o guia mostra os passos manuais.
3. **Dado** a janela do sistema, **Quando** a pessoa aceita, **Então** o guia mostra "Instalado! Procure o ícone IM Butantã na tela inicial" sem esperar a primeira abertura.
4. **Dado** um navegador que não permite instalar com um toque, **Quando** o guia abre, **Então** o botão "Instalar agora" não aparece.

---

### História 3 - Navegador embutido, iOS antigo e aparelho não reconhecido (Prioridade: P1)

Quem abriu o link dentro de outro aplicativo (por exemplo, no WhatsApp) é orientada a abrir no navegador do aparelho antes. Quem usa um iOS antigo demais é orientada a usar o Safari. Quando o app não reconhece o aparelho com segurança, a pessoa escolhe a combinação certa.

**Por que esta prioridade**: são os casos em que a instalação falha em silêncio; sem eles, o guia ajuda só quem já estava no caminho certo.

**Teste Independente**: Simular o navegador do WhatsApp e do Instagram, um iOS antigo com Chrome e um aparelho desconhecido; conferir a primeira instrução de cada um.

**Cenários de Aceitação**:

1. **Dado** um navegador embutido de outro aplicativo, **Quando** o guia abre, **Então** primeiro diz que é preciso abrir no navegador do aparelho e mostra como ("Abrir no navegador"), e só depois os passos de instalação.
2. **Dado** um iPhone ou iPad com iOS antigo demais para instalar pelo navegador em uso, **Quando** o guia abre, **Então** diz que é preciso usar o Safari.
3. **Dado** um aparelho ou navegador que o app não reconhece com segurança, **Quando** o guia abre, **Então** mostra o guia genérico e o seletor "Não é o meu aparelho?" com as opções de sistema e navegador.
4. **Dado** o seletor, **Quando** a pessoa escolhe uma combinação, **Então** o guia e o título passam a ser os dessa combinação.
5. **Dado** a lista de guias, **Quando** conferida, **Então** existe um guia para Android com Chrome, Samsung Internet, Firefox, Edge e Opera; para iPhone e iPad com Safari, Chrome, Firefox e Edge (os três últimos só nas versões do iOS que permitem instalar); e um genérico para os demais.

---

### História 4 - Confirmar que a instalação deu certo (Prioridade: P1)

Como o navegador não consegue dizer se o app foi instalado, a confirmação oficial acontece quando o app é aberto pelo ícone da tela inicial. A primeira abertura mostra "Pronto! O app está instalado neste aparelho".

**Por que esta prioridade**: sem confirmação a pessoa fica sem saber se deu certo, e o convite continuaria a aparecer.

**Teste Independente**: Abrir o app em modo instalado (tela cheia) pela primeira vez e depois de novo; abrir o guia e o Início em seguida.

**Cenários de Aceitação**:

1. **Dado** a primeira abertura como instalado em um aparelho, **Quando** o app carrega, **Então** mostra uma única vez "Pronto! O app está instalado neste aparelho".
2. **Dado** o app instalado nesse aparelho, **Quando** o convite ou o guia são vistos, **Então** mostram "Instalado neste aparelho".
3. **Dado** o botão "Já instalei", **Quando** tocado no navegador, **Então** orienta a procurar o ícone, abrir o app por ele e, se for o caso, repetir os passos, sem marcar como instalado.
4. **Dado** um aparelho novo, **Quando** o app é aberto como instalado nele, **Então** a mensagem de confirmação aparece só naquele aparelho, uma vez.

---

### História 5 - "Não apareceu?" (Prioridade: P2)

Se a pessoa seguiu os passos e o app não aparece, o guia mostra as causas mais comuns para o aparelho dela e o caminho para pedir ajuda à liderança.

**Por que esta prioridade**: resolve o que trava depois de a pessoa tentar; vale menos que o guia em si.

**Teste Independente**: Abrir o guia de um iPhone com Chrome e de um Android com Chrome e expandir "Não apareceu?".

**Cenários de Aceitação**:

1. **Dado** o guia, **Quando** a pessoa toca em "Não apareceu?", **Então** vê as causas mais comuns para o aparelho dela (navegador errado, versão antiga, espaço no aparelho, janela de instalação recusada) e como pedir ajuda à liderança.
2. **Dado** o guia de um aparelho em que uma causa não se aplica (por exemplo, janela de instalação em um navegador que não a tem), **Quando** a lista é mostrada, **Então** essa causa não aparece.

---

### História 6 - Reencontrar o guia e controlar o convite (Prioridade: P2)

O cartão pode ser dispensado e volta no máximo uma vez por mês. O guia fica sempre em "Instalar o app", no menu da pessoa, e o convite de avisos no aparelho (015) leva a ele no iPhone e no iPad.

**Por que esta prioridade**: respeita a pessoa que não quer instalar e atende quem procura o guia sozinha.

**Teste Independente**: Dispensar o cartão, avançar a data em 31 dias, escolher "Não quero instalar", abrir "Instalar o app" no computador e no celular, abrir o convite de avisos em um iPhone sem o app.

**Cenários de Aceitação**:

1. **Dado** o cartão, **Quando** a pessoa o dispensa, **Então** ele some e só volta depois de um mês.
2. **Dado** "Não quero instalar" ou instalação confirmada, **Quando** qualquer tempo passa, **Então** o cartão nunca mais volta.
3. **Dado** o menu da pessoa, **Quando** aberto em qualquer aparelho, **Então** tem "Instalar o app", que abre o guia mesmo depois de o cartão ter sido dispensado.
4. **Dado** o computador, **Quando** "Instalar o app" é aberto, **Então** mostra uma explicação curta de que o guia é para celular e tablet e não oferece instalação.
5. **Dado** o convite de avisos no aparelho em um iPhone ou iPad sem o app instalado, **Quando** é visto, **Então** leva a este guia em vez de repetir os próprios passos.

---

### História 7 - Acompanhar onde as pessoas travam (Prioridade: P3)

Administradores veem em "Relatórios" um cartão "Instalação do app" com os totais dos últimos 30 dias, sem identificar ninguém.

**Por que esta prioridade**: ajuda a melhorar o guia, mas o guia funciona sem ele.

**Teste Independente**: Gerar eventos de teste de vários sistemas e navegadores, abrir "Relatórios" como administrador e como líder, e tentar enviar eventos inválidos e em excesso.

**Cenários de Aceitação**:

1. **Dado** um administrador, **Quando** abre "Relatórios", **Então** vê o cartão "Instalação do app" com guias vistos e instalações confirmadas nos últimos 30 dias, no total e por sistema e navegador.
2. **Dado** os números, **Quando** conferidos, **Então** não há lista de quem instalou nem dado que identifique pessoa, conta ou aparelho.
3. **Dado** um evento com valor fora do previsto, **Quando** enviado, **Então** é recusado e não é contado.
4. **Dado** um mesmo aparelho enviando o mesmo evento muitas vezes, **Quando** passa do limite, **Então** o excedente não é contado.
5. **Dado** uma falha no envio dos contadores, **Quando** ocorre, **Então** o app e o guia funcionam normalmente, sem mensagem de erro à pessoa.
6. **Dado** quem não é administrador, **Quando** tenta ler os totais, **Então** não consegue.

---

### Casos de Borda

- Navegador que se apresenta como outro (modo "site para computador" no celular): se o app não reconhece com segurança, mostra o guia genérico e o seletor.
- Tablet Android com navegador de computador: tratado como tablet Android quando há sinais seguros; senão, seletor.
- Pessoa instala, mas abre sempre pelo navegador: o convite mostra "Instalado neste aparelho" só depois da primeira abertura pelo ícone.
- Pessoa desinstala o app: o aparelho continua marcado como instalado até a pessoa apagar os dados do navegador; o guia segue acessível em "Instalar o app".
- Pessoa limpa os dados do navegador: o convite volta como se fosse a primeira vez, e a confirmação pode aparecer de novo no próximo uso como instalado.
- Pessoa sem conta aprovada (visitante, pendente ou recusada): não vê o cartão no Início; a tela "Instalar o app" só existe para quem está logada.
- Navegador sem armazenamento no aparelho (modo privado): o app funciona, sem lembrar a escolha de dispensar; o convite pode reaparecer.
- Tela em paisagem ou tablet: cartão e guia ocupam a largura, sem rolagem lateral.
- Aparelho com leitor de tela: cada ícone desenhado tem o nome escrito; a ordem dos passos é lida na sequência.
- Sem internet ao enviar um contador: nada é mostrado e nada é reenviado em segundo plano.

## Requisitos *(obrigatório)*

### Requisitos Funcionais

**Identificar o aparelho**
- **RF-001**: O app DEVE identificar, ao abrir, o aparelho (celular, tablet ou computador), o sistema (Android ou iOS/iPadOS) e o navegador (Chrome, Safari, Samsung Internet, Firefox, Edge, Opera, outro ou embutido em outro aplicativo).
- **RF-002**: O app DEVE reconhecer iPad que se apresenta como computador.
- **RF-003**: Quando não reconhecer com segurança o aparelho ou o navegador, o app DEVE tratar como "não reconhecido" e mostrar o guia genérico com o seletor.
- **RF-004**: A identificação DEVE acontecer no próprio aparelho.

**O convite**
- **RF-005**: Nenhum convite DEVE aparecer no computador, nem quando o app já está aberto como instalado, nem para quem não está logada com conta aprovada.
- **RF-006**: No celular e no tablet, ainda no navegador, o Início DEVE mostrar o cartão "Instale o app no seu aparelho" com o botão "Ver como instalar".
- **RF-007**: O cartão DEVE poder ser dispensado e, depois de dispensado, DEVE voltar no máximo uma vez por mês e nunca mais depois de instalação confirmada ou de "Não quero instalar".
- **RF-008**: O menu da pessoa DEVE ter o item "Instalar o app", sempre disponível, que abre o guia em qualquer aparelho.
- **RF-009**: O convite de avisos no aparelho (015), quando o iPhone ou o iPad ainda não tem o app instalado, DEVE levar a este guia em vez de repetir os próprios passos.
- **RF-010**: No computador, "Instalar o app" DEVE mostrar uma explicação curta de que o guia é para celular e tablet e NÃO DEVE oferecer instalação.

**O guia**
- **RF-011**: O guia DEVE abrir já na combinação certa, com título do tipo "Instalar no iPhone, pelo Safari" ou "Instalar no Android, pelo Chrome".
- **RF-012**: Quando o navegador permite instalar com um toque, o guia DEVE mostrar "Instalar agora", que abre a janela do sistema; se a pessoa recusar, DEVE mostrar os passos manuais.
- **RF-013**: Os passos DEVEM ser curtos, numerados, em texto grande, com o nome exato do botão como aparece no aparelho e um desenho simples do ícone com o nome escrito; NÃO DEVE haver capturas de tela.
- **RF-014**: DEVE existir um guia para Android com Chrome, Samsung Internet, Firefox, Edge e Opera; para iPhone e iPad com Safari, Chrome, Firefox e Edge (os três últimos, só nas versões do iOS que permitem instalar); e um guia genérico.
- **RF-015**: Em navegador embutido de outro aplicativo, o guia DEVE primeiro orientar a abrir no navegador do aparelho ("Abrir no navegador") e só depois mostrar os passos.
- **RF-016**: Em iOS antigo demais para instalar pelo navegador em uso, o guia DEVE dizer que é preciso usar o Safari.
- **RF-017**: O guia genérico DEVE trazer o seletor "Não é o meu aparelho?" com as opções de sistema e navegador; a escolha DEVE trocar o guia mostrado.
- **RF-018**: O guia DEVE avisar que os nomes dos menus podem variar conforme a versão e o idioma do aparelho.

**Confirmar a instalação**
- **RF-019**: O app DEVE considerar o app instalado só quando aberto pelo ícone da tela inicial, em tela cheia; NÃO DEVE afirmar instalação a partir de uma aba do navegador, exceto quando o próprio navegador avisar que a instalação foi concluída.
- **RF-020**: Na primeira abertura como instalado em um aparelho, o app DEVE mostrar uma única vez "Pronto! O app está instalado neste aparelho", e o convite e o guia DEVEM passar a mostrar "Instalado neste aparelho".
- **RF-021**: Quando o navegador avisar que a instalação foi concluída, o guia DEVE mostrar "Instalado! Procure o ícone IM Butantã na tela inicial".
- **RF-022**: O guia DEVE ter "Já instalei", que orienta a procurar o ícone, abrir o app por ele e, se for o caso, repetir os passos, sem marcar o aparelho como instalado.
- **RF-023**: O guia DEVE ter "Não apareceu?", com as causas mais comuns que se aplicam ao aparelho (navegador errado, versão antiga, espaço no aparelho, janela de instalação recusada) e o caminho para pedir ajuda à liderança.

**Acompanhamento para a administração**
- **RF-024**: Administradores DEVEM ver em "Relatórios" o cartão "Instalação do app" com, nos últimos 30 dias, guias vistos, instalações confirmadas e quantas por sistema e navegador.
- **RF-025**: O app SÓ DEVE guardar data, sistema, navegador e tipo de evento ("guia visto", "instalação confirmada"); NÃO DEVE guardar pessoa, conta, aparelho, endereço de rede nem o texto completo do navegador, e NÃO DEVE haver lista de quem instalou.
- **RF-026**: Os eventos DEVEM aceitar só valores previstos e DEVEM ter limite por aparelho que impeça contagem inflada.
- **RF-027**: Só administradores DEVEM poder ler os totais; essa regra DEVE ser decidida no banco.
- **RF-028**: O app DEVE funcionar normalmente, sem mensagem de erro, se o envio dos contadores falhar.

**Privacidade**
- **RF-029**: A escolha de dispensar o convite e o estado "instalado" DEVEM ficar só no aparelho, sem dado pessoal no servidor e sem poder ser lidos por outra pessoa.
- **RF-030**: O registro de dados pessoais DEVE confirmar que a funcionalidade não cria dado pessoal, e a página de privacidade DEVE ganhar uma frase explicando os contadores anônimos, no mesmo PR.

**Celular, computador e identidade visual**
- **RF-031**: No celular e no tablet, o cartão e o guia DEVEM ocupar a largura da tela, com botões de pelo menos 44 pixels, em retrato e em paisagem, sem rolagem lateral.
- **RF-032**: A tela DEVE estar em português, com texto grande, bom contraste e operável por leitor de tela, e o desenho do ícone DEVE sempre vir com o nome escrito.
- **RF-033**: Tudo DEVE seguir a identidade visual (021) e o esqueleto de carregamento da 023, sem `loading.tsx` próprio.

### Entidades-Chave

- **Contador de instalação**: uma contagem por dia, sistema, navegador e tipo de evento ("guia visto", "instalação confirmada"); sem pessoa, conta, aparelho nem endereço de rede.
- **Estado no aparelho** (só no aparelho, fora do servidor): "convite dispensado em", "não quero instalar", "instalado" e "confirmação já mostrada".
- **Combinação de guia**: par de sistema e navegador (mais "embutido" e "genérico") que define o título e os passos.

## Critérios de Sucesso *(obrigatório)*

### Resultados Mensuráveis

- **SC-001**: Em 100% das combinações aceitas (e nos embutidos, no iOS antigo e no não reconhecido), o guia abre com o título e os passos certos para o aparelho simulado.
- **SC-002**: Uma pessoa chega ao guia em no máximo 2 toques a partir do Início e em no máximo 3 pelo menu, no celular e no tablet.
- **SC-003**: No computador e no app já instalado, o convite nunca aparece em 100% dos testes.
- **SC-004**: Depois de dispensado, o cartão não reaparece antes de 30 dias e nunca reaparece depois de "Não quero instalar" ou de instalação confirmada, em 100% dos testes.
- **SC-005**: A mensagem "Pronto! O app está instalado neste aparelho" aparece exatamente uma vez por aparelho.
- **SC-006**: Em 100% dos testes, os contadores recusam valores fora do previsto, não contam acima do teto diário e o aparelho envia no máximo um "guia visto" por visita e uma "instalação confirmada" por aparelho; nenhum registro contém pessoa, conta, aparelho, endereço de rede ou texto completo do navegador.
- **SC-007**: Em 100% dos testes de acesso, quem não é administrador não lê os totais.
- **SC-008**: Com o envio dos contadores falhando, 100% dos fluxos do guia continuam funcionando.
- **SC-009**: Nenhuma tela do guia tem rolagem lateral em retrato nem em paisagem, e todos os botões têm pelo menos 44 pixels.
- **SC-010**: Os testes de contraste e de identidade visual (021 e 023) continuam passando, e toda tela nova mostra esqueleto de carregamento.
- **SC-011**: A conferência do registro de dados pessoais passa sem classificar dado novo, e a página de privacidade cita os contadores anônimos.

## Premissas

- "Abrir no navegador" em navegador embutido é uma orientação em texto (menu do aplicativo e copiar o endereço); o app não força a abertura.
- O guia usa os recursos de instalação que o navegador oferece (o app já tem manifesto e ícones desde a 015 e a 021); nenhum serviço novo é contratado.
- "Versões do iOS que permitem instalar" por Chrome, Firefox e Edge no iPhone e no iPad são as que oferecem "Adicionar à Tela de Início" no menu de compartilhar; versões mais antigas recebem a orientação de usar o Safari.
- "Aberto como instalado" é detectado pelo modo de exibição em tela cheia do app; uma abertura em tela cheia por outro caminho conta como instalado.
- Dispensar o cartão volta a mostrá-lo depois de 30 dias; é um limite fixo, não configurável.
- O contador de "guia visto" conta a abertura da tela do guia (no máximo uma por visita ao guia); o de "instalação confirmada" conta a primeira abertura como instalado em cada aparelho, ou o aviso de instalação concluída do navegador, no máximo uma vez por aparelho.
- O limite por aparelho para impedir contagem inflada é medido sem guardar identificação do aparelho no servidor (por exemplo, por um limite de envios no próprio aparelho e um teto diário por combinação no servidor).
- Os totais de "Instalação do app" ficam em "Relatórios" (020), visíveis só a administradores, e não entram em planilha nem impressão.
- A conta aprovada, os papéis, o menu da pessoa, os avisos no aparelho (015), "Meus dados" e o registro de dados pessoais (014), a identidade visual (021) e o esqueleto de carregamento (023) continuam como estão e são reaproveitados.
- Dados de teste usam pessoas fictícias; nenhum dado real entra no Git.
