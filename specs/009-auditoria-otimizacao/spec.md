# Especificação da Funcionalidade: Auditoria e Otimização do Projeto

**Branch da Funcionalidade**: `009-auditoria-otimizacao`

**Criada em**: 2026-12-03

**Status**: Implementada e mergeada em `develop` (PR #22, 2026-12-04); falta a medição em produção, 9 das 10 execuções do CI e a aprovação das metas relativas (relatório, 9.6)

**Entrada**: Descrição do usuário: "Auditoria e otimização do projeto: deixar o projeto mais leve, rápido e fácil de manter, sem alterar o que ele faz para os usuários. A aplicação em produção está mais lenta, as verificações automáticas do GitHub a cada alteração estão demorando mais e o trabalho com assistentes de IA passou a exigir a leitura de muito conteúdo. Primeiro se mede (auditoria somente leitura, com linha de base), depois o mantenedor aprova os achados, só o aprovado é corrigido em passos pequenos e reversíveis, e ao final as medições são repetidas e comparadas. O repositório ganha um guia curto de estrutura."

## Objetivo

Deixar o projeto mais leve, rápido e fácil de manter, sem alterar o que ele faz para os usuários. Hoje a aplicação em produção está mais lenta, as verificações automáticas que o GitHub executa a cada alteração estão demorando mais, e trabalhar no projeto com assistentes de IA passou a exigir a leitura de muito conteúdo para entender cada parte.

Esta funcionalidade mede onde está o excesso, corrige o que compensa e registra o que foi decidido não corrigir, para que as próximas funcionalidades (estudos e quiz) nasçam sobre uma base enxuta. Ela não cria nenhuma capacidade nova para quem usa o app: o ganho esperado é velocidade, simplicidade e facilidade de leitura.

## Definições

- **Mantenedor**: a pessoa responsável pelo projeto, que aprova o que será corrigido.
- **Linha de base**: medições feitas antes de qualquer mudança, usadas para provar que algo melhorou.
- **Relatório de auditoria**: documento versionado no repositório que reúne a linha de base, os achados e as decisões sobre eles; ao final, também a comparação antes e depois.
- **Achado**: um ponto de excesso ou lentidão identificado na auditoria, com evidência (medição ou exemplo concreto), impacto e proposta.
- **Decisão**: o destino de um achado: *corrigir agora*, *adiar* ou *não corrigir*, sempre com o motivo.
- **Reaproveitamento**: trecho repetido (código, consulta, componente, teste ou documento) que pode ser unificado em um só lugar.
- **Excesso**: código, dependência, arquivo, teste ou documento que não é usado, está duplicado ou é mais complicado do que a regra que ele atende exige.
- **Peso de contexto**: quantidade de conteúdo que uma pessoa ou assistente de IA precisa ler para entender e alterar uma parte do projeto.
- **Verificações automáticas**: os passos que o GitHub executa a cada alteração enviada (lint, checagem de tipos, testes unitários, de banco, de integração e ponta a ponta) e os fluxos de aplicação de migrações.
- **Tempo de verificação**: tempo total, e por etapa, entre o envio da alteração e o resultado final.
- **Passo de correção**: uma correção aprovada, feita de forma pequena e independente, com commit próprio, de modo que possa ser desfeita sem afetar os demais.
- **Regra crítica**: regra cujo erro silencioso afeta pessoas reais; hoje, acesso e papéis, escalas e (quando existir) a pontuação do quiz.
- **Tela principal**: início, escalas, disponibilidade, Louvor, informativos, página pública e entrada.

## Cenários de Usuário e Testes *(obrigatório)*

### História 1 - Mantenedor recebe a linha de base e o relatório de auditoria (Prioridade: P1)

O mantenedor abre, no repositório, um relatório de auditoria que mostra, com números e exemplos fictícios, onde está o excesso nas cinco áreas (desempenho da aplicação, banco de dados, tamanho e repetição do código, verificações automáticas e peso de contexto), antes de qualquer correção.

**Por que esta prioridade**: sem medir, não se sabe o que compensa corrigir; sem linha de base, não há como provar que algo melhorou. É a base de todo o resto e não altera o comportamento do app.

**Teste Independente**: Pode ser testada apenas com o relatório entregue: outra pessoa repete algumas medições pelo método descrito e chega a valores compatíveis, e o app se comporta exatamente como antes da auditoria.

**Cenários de Aceitação**:

1. **Dado** o relatório, **Quando** abro a seção de desempenho da aplicação, **Então** vejo, para cada tela principal, o tempo de carregamento em conexão móvel comum, o que é carregado no primeiro acesso e a quantidade de consultas ao banco.
2. **Dado** os tempos medidos, **Quando** leio a análise, **Então** cada lentidão está classificada como "do código" ou como "característica dos planos gratuitos" (por exemplo, primeiro acesso após inatividade ou distância entre servidor e banco), com o critério usado para separar uma da outra.
3. **Dado** as áreas de banco de dados, código e peso de contexto, **Quando** as leio, **Então** cada uma traz seus achados, e cada achado traz evidência, impacto estimado, risco da mudança e decisão proposta com o motivo.
4. **Dado** a seção de verificações automáticas, **Quando** a leio, **Então** vejo, a partir do histórico recente de execuções: o tempo total e o de cada etapa, a contribuição de cada grupo de testes ao tempo, os testes repetidos entre grupos, a taxa de falhas intermitentes, as execuções que repetem trabalho sem necessidade e o consumo mensal de minutos do plano gratuito do GitHub.
5. **Dado** a mesma seção, **Quando** procuro oportunidades, **Então** vejo o que pode ser reaproveitado entre execuções, o que pode rodar em paralelo e o que só precisa rodar quando determinadas áreas mudam.
6. **Dado** a seção de peso de contexto, **Quando** a leio, **Então** vejo o que precisa ser lido para trabalhar em cada área do projeto, quais documentos de especificação e de apoio são muito longos ou repetidos entre funcionalidades e que faltava um mapa curto de onde cada coisa está.
7. **Dado** o método de medição descrito no relatório, **Quando** outra pessoa repete a medição de uma tela, **Então** obtém um valor dentro da variação registrada.
8. **Dado** a etapa de auditoria concluída, **Quando** comparo o app com o estado anterior, **Então** o comportamento visto pelo usuário é idêntico; as únicas mudanças são o relatório e, se houver, instrumentos de medição que não alteram o que o app serve.
9. **Dado** todo o conteúdo do relatório, **Quando** o examino, **Então** medições e exemplos usam apenas dados fictícios; nenhum dado real de membros aparece.

---

### História 2 - Mantenedor aprova os achados antes de qualquer correção (Prioridade: P1)

O mantenedor revisa os achados, confirma ou troca a decisão proposta para cada um e libera a execução. Só o que ele aprovar é feito.

**Por que esta prioridade**: o projeto é mantido por uma pessoa; mudanças sem aprovação poderiam gastar esforço no que não compensa ou arriscar regras que não devem mudar.

**Teste Independente**: Pode ser testada com o relatório de auditoria pronto: nenhuma correção existe no repositório até a aprovação, e depois dela só existem as correções aprovadas.

**Cenários de Aceitação**:

1. **Dado** o relatório de auditoria, **Quando** o mantenedor o revisa, **Então** cada achado mostra a decisão proposta, que ele pode confirmar ou trocar.
2. **Dado** que ainda não houve aprovação, **Quando** observo o repositório, **Então** nenhuma correção foi aplicada.
3. **Dado** um achado aprovado como "corrigir agora", **Quando** a fase de correções começa, **Então** ele vira um passo de correção com ordem definida.
4. **Dado** um achado "adiado" ou "não corrigir", **Quando** leio o relatório, **Então** ele permanece registrado com o motivo e, quando fizer sentido, a condição para ser reavaliado.
5. **Dado** que o mantenedor trocou uma decisão, **Quando** leio o relatório, **Então** vejo a decisão final e a data em que foi tomada.

---

### História 3 - Telas e banco mais rápidos sem mudar o que o usuário vê (Prioridade: P2)

Quem usa o app percebe as telas principais abrindo mais rápido, porque as consultas repetidas ou desnecessárias, os dados carregados além do que é mostrado e as consultas lentas aprovadas na auditoria foram corrigidos.

**Por que esta prioridade**: a lentidão em produção é o principal incômodo de quem usa o app, mas só deve ser tratada depois da linha de base e da aprovação.

**Teste Independente**: Pode ser testada aplicando um único passo aprovado (por exemplo, reduzir consultas repetidas de uma tela) e repetindo a medição dessa tela com o mesmo método, conferindo que as informações exibidas são as mesmas.

**Cenários de Aceitação**:

1. **Dado** um achado aprovado de consultas repetidas ou desnecessárias em uma tela, **Quando** o passo é aplicado, **Então** a tela mostra exatamente as mesmas informações e a quantidade de consultas medida é menor.
2. **Dado** um achado aprovado de tela que busca mais dados do que mostra, **Quando** o passo é aplicado, **Então** a quantidade de dados carregada diminui e o conteúdo exibido é idêntico.
3. **Dado** um achado aprovado de coluna muito consultada sem índice, **Quando** o passo é aplicado por uma nova migração, **Então** a consulta fica mais rápida, nenhuma migração já aplicada foi editada e o código anterior continua funcionando com o banco já migrado.
4. **Dado** um achado aprovado de regra de acesso por linha que torna consultas lentas, **Quando** o passo é aplicado, **Então** todos os testes de acesso existentes continuam passando e quem lê e quem altera cada informação permanece exatamente o mesmo.
5. **Dado** qualquer passo que toque nas regras de acesso, **Quando** ele abre uma situação que os testes de acesso existentes não cobrem, **Então** novos testes de acesso são acrescentados no mesmo passo.
6. **Dado** uma lentidão atribuída aos limites dos planos gratuitos, **Quando** o relatório a trata, **Então** ela não é "corrigida" no código: é descrita com as opções existentes dentro do custo zero e a decisão que cabe ao mantenedor.
7. **Dado** qualquer passo desta história, **Quando** comparo a interface antes e depois, **Então** nenhum texto, permissão ou fluxo de uso mudou.

---

### História 4 - Verificações automáticas mais rápidas com a mesma proteção (Prioridade: P2)

Cada alteração enviada ao GitHub passa a receber o resultado das verificações em menos tempo, sem que nenhuma regra crítica deixe de ser testada.

**Por que esta prioridade**: o tempo de verificação trava cada entrega e consome o plano gratuito; reduzi-lo acelera todas as próximas funcionalidades, mas não pode custar proteção.

**Teste Independente**: Pode ser testada aplicando um único passo aprovado (por exemplo, reaproveitar trabalho entre execuções) e comparando o tempo de duas execuções equivalentes, antes e depois, com o mesmo resultado (passou ou falhou).

**Cenários de Aceitação**:

1. **Dado** um achado aprovado de reaproveitamento entre execuções, **Quando** o passo é aplicado, **Então** o tempo da etapa cai nas execuções seguintes e o resultado das verificações é o mesmo.
2. **Dado** etapas que não dependem umas das outras, **Quando** passam a rodar em paralelo, **Então** o tempo total cai e todas continuam sendo exigidas para aprovar a alteração.
3. **Dado** uma etapa que passa a rodar só quando determinadas áreas mudam, **Quando** uma alteração toca essas áreas, **Então** a etapa roda; **e quando** não toca, **Então** a etapa é dispensada com o motivo visível.
4. **Dado** uma etapa que roda só quando certas áreas mudam, **Quando** a alteração está prestes a ser publicada em produção, **Então** a verificação completa roda por inteiro e é obrigatória.
5. **Dado** as regras que protegem acesso, escalas e (quando existir) quiz, **Quando** qualquer alteração é verificada, **Então** esses testes rodam por inteiro, nunca de forma parcial.
6. **Dado** qualquer alteração nas verificações automáticas, **Quando** consulto a proteção da branch, **Então** ela continua exigindo testes passando antes do merge, e a aplicação de migrações em produção continua exigindo a aprovação manual existente.
7. **Dado** uma falha intermitente cuja causa está no teste ou na preparação do ambiente de teste, **Quando** o passo de correção é aplicado, **Então** a causa é tratada sem desativar nem enfraquecer o teste; **e quando** a causa é externa (limite de serviço, rede), **Então** ela fica registrada no relatório.
8. **Dado** execuções que repetem trabalho sem necessidade, **Quando** o passo aprovado é aplicado, **Então** o mesmo trabalho não é refeito, sem que nenhuma alteração deixe de ser verificada.

---

### História 5 - Código mais enxuto e sem excessos (Prioridade: P3)

O código do projeto fica menor e mais simples de ler, porque o que não é usado foi removido, a repetição real foi unificada e os arquivos que misturavam responsabilidades foram divididos onde isso ajuda.

**Por que esta prioridade**: reduz o peso de contexto e o custo de manutenção a longo prazo, mas, ao contrário da velocidade, não é percebido por quem usa o app; por isso vem depois, e só o que o mantenedor aprovar é feito.

**Teste Independente**: Pode ser testada aplicando um único passo aprovado (por exemplo, remover uma dependência comprovadamente sem uso) e conferindo que todos os testes continuam passando e que o relatório registra a comprovação.

**Cenários de Aceitação**:

1. **Dado** um achado aprovado de dependência, arquivo ou código sem uso, **Quando** o passo é aplicado, **Então** o relatório registra a comprovação de que não era usado e todos os testes continuam passando.
2. **Dado** um achado aprovado de repetição real, **Quando** o trecho é unificado, **Então** o resultado tem menos pontos para alterar ou menos linhas, o comportamento é idêntico e não foi criada nenhuma abstração "para o futuro".
3. **Dado** um achado de arquivo que mistura responsabilidades e foi aprovado para divisão, **Quando** o passo é aplicado, **Então** uma alteração típica naquela área exige ler menos conteúdo do que antes, medido no relatório.
4. **Dado** um trecho verboso simplificado, **Quando** comparo antes e depois, **Então** os comentários que explicam a intenção e o porquê continuam presentes.
5. **Dado** um teste duplicado de outro que cobre exatamente a mesma regra, **Quando** é removido ou unificado, **Então** o relatório registra qual regra ele cobria e qual teste continua cobrindo-a.
6. **Dado** uma dependência pesada para o que entrega, **Quando** o relatório propõe trocá-la, **Então** a troca só é aprovada se o ganho medido justificar o esforço.

---

### História 6 - Mapa curto do projeto e documentação sem repetição (Prioridade: P2)

Quem chega ao projeto (uma pessoa nova ou um assistente de IA) encontra um guia curto que diz o que existe em cada pasta, onde ficam as regras de cada área e quais documentos ler para cada tipo de tarefa, em vez de ler tudo para descobrir.

**Por que esta prioridade**: o trabalho com assistentes de IA passou a exigir muita leitura; um mapa curto e a eliminação de repetições reduzem esse peso de forma imediata e com risco baixo, e beneficiam todas as próximas funcionalidades.

**Teste Independente**: Pode ser testada propondo ao menos cinco tarefas típicas (por exemplo, alterar uma regra de escala, ajustar a página pública, criar uma migração) e conferindo que, usando só o guia, a pessoa localiza onde mexer e quais documentos ler.

**Cenários de Aceitação**:

1. **Dado** o repositório, **Quando** uma pessoa nova abre o guia de estrutura, **Então** em uma leitura curta ela vê o que existe em cada pasta, onde ficam as regras de cada área e quais documentos ler para cada tipo de tarefa.
2. **Dado** uma tarefa típica, **Quando** a pessoa (ou o assistente de IA) segue o guia, **Então** lê menos conteúdo do que antes para chegar ao ponto certo, medido no relatório.
3. **Dado** documentos de especificação e de apoio com conteúdo repetido entre funcionalidades, **Quando** são consolidados, **Então** passam a apontar para uma fonte única, sem perder o histórico das decisões.
4. **Dado** os registros em `docs/decisions/`, **Quando** as mudanças de documentação são concluídas, **Então** todos eles permanecem.
5. **Dado** o README e a documentação, **Quando** alguém novo os segue do zero, **Então** consegue rodar o projeto sem ajuda.
6. **Dado** o conjunto de mudanças desta funcionalidade, **Quando** procuro a explicação do que foi feito e por quê, **Então** encontro um registro de decisão descrevendo-as.

---

### História 7 - Comparação antes e depois (Prioridade: P2)

Ao final, as mesmas medições da linha de base são repetidas e o relatório mostra, para cada área, o que melhorou, o que não melhorou e por quê, inclusive o que depende dos limites dos planos gratuitos.

**Por que esta prioridade**: sem a comparação não há prova de que o esforço compensou, nem registro do que ficou de fora para as próximas funcionalidades.

**Teste Independente**: Pode ser testada repetindo, depois das correções, o método de medição de uma tela e de uma etapa das verificações e conferindo que os valores do relatório correspondem.

**Cenários de Aceitação**:

1. **Dado** as correções aprovadas concluídas, **Quando** as medições são repetidas com o mesmo método, **Então** o relatório compara antes e depois: tempo de carregamento por tela, quantidade de consultas por tela, tempo total e por etapa das verificações automáticas, tamanho do código, quantidade de dependências e peso de contexto das áreas principais.
2. **Dado** cada uma das cinco áreas da auditoria, **Quando** leio a comparação, **Então** vejo o que melhorou, o que não melhorou e por quê.
3. **Dado** que parte da lentidão (da aplicação ou das verificações) é causada pelos limites dos planos gratuitos e não pelo código, **Quando** leio o relatório, **Então** vejo a explicação, as opções existentes dentro do custo zero e o que o mantenedor precisaria decidir.
4. **Dado** uma medição que só existe em produção, **Quando** a comparação final é feita, **Então** o relatório indica quando e como ela foi obtida.
5. **Dado** todo o conteúdo da comparação, **Quando** o examino, **Então** só há dados fictícios.

---

### Casos Limite

- **Achado cuja correção enfraqueceria uma regra de acesso ou um teste de regra crítica**: a decisão é "não corrigir", com o motivo registrado; ganho de velocidade nunca justifica enfraquecer proteção.
- **Medição que varia muito entre execuções** (rede, fila do GitHub, primeiro acesso após inatividade): as medições são repetidas várias vezes e o relatório informa o valor típico e a variação; uma diferença menor que a variação não conta como melhoria nem como piora.
- **Lentidão que vem do plano gratuito**: não vira correção de código; é registrada com as opções de custo zero e a decisão do mantenedor, e a linha de base separa primeiro acesso após inatividade de acessos seguintes.
- **Passo de correção que quebra algum teste**: o passo não prossegue e é desfeito ou refeito; nenhum teste é alterado só para fazê-lo passar, exceto a unificação de duplicados exatos, registrada no relatório.
- **Passos aprovados que dependem um do outro** (por exemplo, dividir um arquivo e unificar um trecho dentro dele): o relatório declara a ordem e a dependência; se não for possível separá-los, são tratados como um único passo, explicado.
- **Teste intermitente**: nunca é "resolvido" desativando-o; se a causa está no teste, é corrigida; se está no ambiente, é registrada.
- **Etapa condicional que deixa de detectar uma mudança relevante** (por exemplo, alteração em algo compartilhado entre áreas): a regra de acionamento é conservadora, e na dúvida a etapa roda; a verificação completa antes da produção garante que nada escape.
- **Reaproveitamento entre execuções que devolve um resultado desatualizado**: não é aceito; o reaproveitamento só vale quando o resultado seria o mesmo.
- **Alteração de banco ainda não aplicada em produção**: a medição final de produção só vale depois da aplicação pelo fluxo existente, com a aprovação manual; até lá o relatório indica a medição como pendente.
- **Medição de telas que exigem login em produção**: não é feita com contas ou dados reais; telas com login são medidas em ambiente local ou de desenvolvimento com dados fictícios, e só as telas sem login (entrada e página pública) são medidas em produção.
- **Dados reais aparecerem numa medição ou exemplo** (por exemplo, nos dados locais do Louvor): são descartados e refeitos com dados fictícios; os dados reais continuam só locais e fora do repositório.
- **Achado que parece grande mas cujo risco supera o ganho**: pode ser "adiado" ou "não corrigido", e isso é um resultado válido da auditoria.
- **Documento repetido que serve de histórico de uma decisão**: o histórico é preservado; consolida-se apontando para a fonte única em vez de apagar.
- **Funcionalidades futuras (estudos e quiz)**: o guia de estrutura e as regras das verificações devem acomodá-las sem reescrita, mas sem criar estrutura para elas antes de existirem.

## Requisitos *(obrigatório)*

### Requisitos Funcionais

**Auditoria e linha de base**

- **RF-001**: A funcionalidade MUST começar por uma etapa somente de leitura que produz um relatório de auditoria versionado no repositório, sem alterar o comportamento do app. Instrumentos de medição MUST NOT alterar o que o app serve aos usuários; se ficarem no repositório, MUST estar documentados e separados do código servido.
- **RF-002**: A linha de base MUST ser registrada antes de qualquer correção, com o método de medição descrito o bastante para ser repetido, e MUST ser obtida em várias repetições, informando o valor típico e a variação.
- **RF-003**: O relatório MUST cobrir cinco áreas: desempenho da aplicação, banco de dados, tamanho e repetição do código, verificações automáticas e peso de contexto do projeto.
- **RF-004**: Cada achado MUST registrar: evidência (medição ou exemplo concreto), impacto estimado (ganho em tempo, tamanho ou facilidade de leitura), risco da mudança e decisão (corrigir agora, adiar ou não corrigir) com o motivo. Um achado sem evidência MUST NOT receber a decisão "corrigir agora".

**Desempenho da aplicação**

- **RF-005**: Para cada tela principal, o relatório MUST registrar o tempo de carregamento em conexão móvel comum, o que é carregado no primeiro acesso e a quantidade de consultas ao banco que a tela faz.
- **RF-006**: O relatório MUST separar o que é lentidão do código do que é característica dos planos gratuitos (por exemplo, primeiro acesso após inatividade e distância entre servidor e banco), explicando como a separação foi feita, e MUST registrar o primeiro acesso após inatividade separado dos acessos seguintes.

**Banco de dados**

- **RF-007**: O relatório MUST identificar consultas repetidas ou desnecessárias, telas que buscam mais dados do que mostram, ausência de índices em colunas muito consultadas e regras de acesso por linha que tornem consultas lentas.

**Código**

- **RF-008**: O relatório MUST identificar arquivos muito grandes ou que misturam responsabilidades, funções e componentes duplicados ou quase iguais, código sem uso, dependências sem uso ou pesadas para o que entregam e trechos mais verbosos do que o necessário.

**Verificações automáticas**

- **RF-009**: O relatório MUST registrar, a partir do histórico recente de execuções, o tempo total e o de cada etapa (instalação de dependências, lint, tipos, cada grupo de testes, preparação do banco local, instalação do navegador de testes), a taxa de falhas intermitentes (que falham e passam ao reexecutar), as execuções que repetem trabalho sem necessidade e o consumo mensal de minutos do plano gratuito do GitHub.
- **RF-010**: O relatório MUST identificar o que pode ser reaproveitado entre execuções, o que pode rodar em paralelo e o que só precisa rodar quando determinadas áreas mudam.
- **RF-011**: O relatório MUST registrar quanto cada grupo de testes contribui para o tempo das verificações e se há testes repetidos entre grupos.

**Peso de contexto**

- **RF-012**: O relatório MUST registrar o que um assistente de IA ou pessoa precisa ler para trabalhar em cada área do projeto (em quantidade de conteúdo), quais documentos de especificação e de apoio são muito longos ou repetidos entre funcionalidades e a falta de um mapa curto que indique onde cada coisa está.

**Aprovação**

- **RF-013**: Os achados MUST ser apresentados ao mantenedor para aprovação antes de qualquer correção. Só o que for aprovado MUST ser executado; o que não for MUST permanecer registrado como adiado ou não corrigido, com o motivo.

**Correções**

- **RF-014**: Cada correção aprovada MUST ser feita em passos pequenos e independentes, cada um com seu próprio commit, de modo que qualquer passo possa ser desfeito sem afetar os demais.
- **RF-015**: Nenhuma regra de negócio, permissão, texto da interface ou fluxo de uso MUST mudar. O comportamento visto pelo usuário MUST permanecer igual, exceto pela melhora de velocidade.
- **RF-016**: Todos os testes automáticos existentes MUST continuar passando após cada passo. Um teste só MAY ser removido ou unificado se for duplicado de outro que cobre exatamente a mesma regra, e isso MUST ser registrado no relatório.
- **RF-017**: Nenhum teste MAY deixar de proteger uma regra crítica para tornar a verificação mais rápida. Se uma etapa passar a rodar apenas quando certas áreas mudam, a verificação completa MUST continuar obrigatória antes de qualquer publicação em produção, e as regras que protegem acesso, escalas e quiz MUST sempre rodar por inteiro.
- **RF-018**: Alterações nas verificações automáticas MUST manter o mesmo nível de proteção da branch (testes passando antes do merge) e o fluxo de aprovação das migrações em produção.
- **RF-019**: As regras de acesso (quem lê e quem altera cada informação) MUST NOT ser enfraquecidas para ganhar velocidade. Qualquer mudança que as toque MUST reaproveitar os testes de acesso existentes e MUST acrescentar novos se necessário.
- **RF-020**: Alterações no banco MUST ser feitas por novas migrações, sem editar as já aplicadas, e MUST ser compatíveis com o código anterior sempre que possível.
- **RF-021**: Os comentários que explicam a intenção e o porquê do código MUST ser mantidos; reduzir verbosidade não significa remover explicação necessária.
- **RF-022**: Dependências, arquivos e código sem uso MUST ser removidos somente com comprovação de que não são usados. Dependências pesadas MUST ser trocadas somente quando o ganho medido justificar o esforço.
- **RF-023**: Trechos repetidos MUST ser unificados apenas quando a repetição é real e a unificação deixa o código mais simples; abstração criada "para o futuro" MUST NOT ser aceita.
- **RF-024**: Arquivos que misturam responsabilidades MUST ser divididos apenas quando isso reduz o que precisa ser lido para uma alteração típica.

**Mapa e documentação do projeto**

- **RF-025**: O repositório MUST ganhar um guia curto de estrutura com o que existe em cada pasta, onde ficam as regras de cada área e quais documentos ler para cada tipo de tarefa.
- **RF-026**: Documentos de especificação e de apoio repetidos entre funcionalidades MUST ser consolidados ou passar a apontar para a fonte única, sem perder o histórico das decisões; os registros em `docs/decisions/` MUST permanecer.
- **RF-027**: O README e a documentação MUST continuar permitindo que alguém novo rode o projeto sem ajuda, e as mudanças desta funcionalidade MUST ser registradas em um registro de decisão.

**Resultados e medição**

- **RF-028**: Ao final, as mesmas medições da linha de base MUST ser repetidas com o mesmo método, e o relatório MUST comparar antes e depois: tempo de carregamento por tela, quantidade de consultas por tela, tempo total e por etapa das verificações automáticas, tamanho do código, quantidade de dependências e peso de contexto das áreas principais.
- **RF-029**: Para cada área da auditoria, o relatório MUST informar o que melhorou, o que não melhorou e por quê.
- **RF-030**: Se parte da lentidão (da aplicação ou das verificações) for causada pelos limites dos planos gratuitos e não pelo código, o relatório MUST descrevê-la com as opções existentes dentro do custo zero e o que o mantenedor precisaria decidir.
- **RF-031**: Medições e exemplos MUST usar apenas dados fictícios; nenhum dado real de membros MUST entrar no repositório.

### Entidades Principais

- **Relatório de auditoria**: documento único e versionado que reúne a linha de base, os achados com suas decisões, o registro das aprovações e, ao final, a comparação antes e depois.
- **Achado**: ponto de excesso ou lentidão, com área, evidência, impacto estimado, risco, decisão (corrigir agora, adiar, não corrigir) e motivo.
- **Medição**: valor registrado (tempo, quantidade de consultas, tamanho, número de dependências, volume de leitura) com o método usado, o ambiente e a variação; existe uma "antes" e uma "depois" para cada uma.
- **Passo de correção**: correção aprovada, feita de forma pequena e independente, ligada a um achado e com commit próprio.
- **Guia de estrutura**: documento curto que descreve as pastas, onde ficam as regras de cada área e quais documentos ler para cada tipo de tarefa.
- **Registro de decisão**: documento em `docs/decisions/` que explica o contexto, a decisão e as consequências das mudanças desta funcionalidade.

## Critérios de Sucesso *(obrigatório)*

### Resultados Mensuráveis

- **CS-001**: As sete telas principais têm tempo de carregamento, conteúdo carregado no primeiro acesso e quantidade de consultas registrados na linha de base e na comparação final (100% das telas), cada medição com seu método e sua variação.
- **CS-002**: Nenhuma tela principal fica mais lenta além da variação medida; as telas com achado aprovado melhoram em pelo menos 20% no tempo de carregamento ou na quantidade carregada no primeiro acesso, ou o relatório demonstra que o limite restante vem dos planos gratuitos.
- **CS-003**: A quantidade de consultas ao banco de cada tela principal não aumenta, e diminui em todas as telas em que o relatório apontou consultas repetidas ou desnecessárias e o achado foi aprovado.
- **CS-004**: O tempo total das verificações automáticas de uma alteração cai em pelo menos 30% em relação à linha de base, ou o relatório demonstra por que a meta não é alcançável sem enfraquecer a proteção ou sair do custo zero.
- **CS-005**: 100% dos testes automáticos existentes passam após cada passo de correção, e nenhum teste é removido ou unificado sem o registro de que cobria exatamente a mesma regra de outro; a cobertura das regras críticas (acesso, escalas) não diminui.
- **CS-006**: Em 100% das alterações verificadas depois desta funcionalidade, os testes das regras que protegem acesso e escalas rodam por inteiro, e a verificação completa é obrigatória antes de toda publicação em produção.
- **CS-007**: A taxa de falhas intermitentes das verificações não aumenta; para as causas aprovadas, nenhuma nova falha da mesma causa ocorre em pelo menos 10 execuções seguintes.
- **CS-008**: Em 100% dos passos de correção, o commit contém uma única correção, e desfazer qualquer um deles isoladamente (conferido por amostra de ao menos três passos) deixa os demais intactos e os testes passando.
- **CS-009**: Nenhuma dependência comprovadamente sem uso permanece, nenhum arquivo ou trecho sem uso removido deixa de ter comprovação, e o tamanho do código e a quantidade de dependências, medidos antes e depois, não aumentam.
- **CS-010**: Para cada área principal do projeto, o conteúdo que precisa ser lido para uma alteração típica cai em pelo menos 30% em relação à linha de base.
- **CS-011**: Com o guia de estrutura, uma pessoa nova ou um assistente de IA localiza onde mexer e quais documentos ler em 100% de cinco tarefas típicas propostas, com uma leitura do guia de até 5 minutos.
- **CS-012**: Alguém novo roda o projeto do zero seguindo só o README e a documentação, sem ajuda externa.
- **CS-013**: Nenhum texto da interface, permissão ou fluxo de uso muda: as verificações existentes de acesso e de acessibilidade passam com os mesmos resultados esperados.
- **CS-014**: 100% dos achados têm evidência, impacto, risco e decisão, e 100% das decisões "adiar" ou "não corrigir" têm o motivo registrado.
- **CS-015**: Para 100% das lentidões atribuídas aos limites dos planos gratuitos, o relatório traz as opções dentro do custo zero e a decisão que cabe ao mantenedor, de modo que ele decida sem nova investigação.
- **CS-016**: Em 100% do conteúdo do relatório, das medições e dos exemplos, não há dado real de membros.

## Premissas

- Esta funcionalidade depende das funcionalidades 001 a 008, já entregues, e das regras da constituição (principalmente os princípios II simplicidade, IV testes, V privacidade, VI custo zero e VII documentação). As funcionalidades de estudos e quiz vêm depois desta; as regras que protegem o quiz passam a valer quando ele existir.
- O mantenedor é a única pessoa que aprova os achados; a aprovação é dada por ele durante a revisão do relatório e registrada nele com a data.
- "Conexão móvel comum" é um perfil de rede móvel e de celular de desempenho médio, definido no planejamento e mantido idêntico na linha de base e na comparação final. Um perfil diferente entre as duas medições invalidaria a comparação.
- As medições são repetidas várias vezes (ao menos cinco por tela e por etapa, se o planejamento não justificar outro número) e reportadas com valor típico e variação.
- Telas que exigem login são medidas em ambiente local ou de desenvolvimento com dados fictícios, sem criar contas ou dados em produção. Em produção são medidas só as telas sem login (entrada e página pública), o suficiente para caracterizar o primeiro acesso após inatividade e a distância entre servidor e banco. Para o que só existe em produção, a medição final é feita depois da liberação e registrada como complemento ao relatório.
- "Histórico recente" de execuções são as últimas 20 execuções do fluxo principal de verificações, ou todas as disponíveis se forem menos. O relatório confirma se o limite mensal de minutos do GitHub se aplica a este repositório, que é público (ADR 0004).
- Observação preliminar, que NÃO é a linha de base: as execuções recentes das verificações levam cerca de 15 minutos e rodam duas vezes por alteração (no pull request e de novo depois do merge). A auditoria confirma ou corrige esses números.
- As metas de melhoria (20% de tempo ou volume por tela, 30% de tempo das verificações, 30% de leitura por área) são referências. Se o relatório demonstrar que alguma não é alcançável sem enfraquecer proteção, sem sair do custo zero ou sem mudar o que o usuário vê, o mantenedor aprova a justificativa no lugar da meta.
- Mudanças fora do repositório (por exemplo, configuração de planos ou contas em serviços de terceiros) são apenas descritas como opção com os seus custos e efeitos; nenhuma é aplicada sem decisão explícita do mantenedor.
- Não fazem parte desta funcionalidade: novas capacidades para os usuários, mudanças visuais ou de texto, troca de serviço de hospedagem, banco ou autenticação, e qualquer solução que exija plano pago. Estas últimas podem aparecer no relatório como opções, para decisão do mantenedor.
- Alterações de banco chegam a cada ambiente apenas pelo fluxo existente de migrações; em produção, ele continua exigindo a aprovação manual.
- O repositório é público: o relatório, as medições e os exemplos usam só dados fictícios, e os dados reais continuam apenas locais e fora do git (ADR 0010).
- A intenção de cada correção e os conceitos de teste e de medição usados são explicados de forma didática no plano e nos PRs, porque o mantenedor está aprendendo a prática (princípio IV).
