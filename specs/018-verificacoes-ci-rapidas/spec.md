# Especificação da Funcionalidade: Verificações Automáticas Mais Rápidas (CI e testes ponta a ponta)

**Branch da Funcionalidade**: `018-verificacoes-ci-rapidas`

**Criada em**: 2026-12-09

**Status**: Rascunho

**Entrada**: Descrição do usuário: "Reduzir o tempo que cada PR espera pelas verificações automáticas do GitHub, sem enfraquecer nenhuma proteção. Hoje a CI leva de 12 a 16 minutos, dos quais 8 a 12 são só dos testes ponta a ponta (cerca de 505 testes, rodando um depois do outro). A meta é que um PR comum fique verde em cerca de metade do tempo, e que o tempo pare de crescer a cada funcionalidade nova. Esta funcionalidade não muda nada que a pessoa usuária vê no app: só a forma de verificar."

## Objetivo

Reduzir o tempo que cada PR espera pelas verificações automáticas do GitHub, **sem enfraquecer nenhuma proteção**. Hoje a CI leva de 12 a 16 minutos, dos quais 8 a 12 são só dos testes ponta a ponta (cerca de 505 testes, rodando um depois do outro). A meta é que um PR comum fique verde em cerca de **metade do tempo**, e que o tempo **pare de crescer a cada funcionalidade nova**. Esta funcionalidade não muda nada que a pessoa usuária vê no app: só a forma de verificar.

## Definições

- **Verificações rápidas**: lint, tipos, testes unitários, testes de banco (pgTAP) e testes de integração. Rodam sempre.
- **Testes ponta a ponta (e2e)**: os testes que abrem o app no navegador.
- **Teste de fumaça**: um conjunto pequeno de e2e (login, tela inicial, uma escala, um estudo) que roda em todo PR para pegar quebras grosseiras.
- **Área tocada**: a parte do app (escalas, Louvor, estudos, quiz, informativos, avisos, perfil, navegação, página pública etc.) cujos arquivos foram alterados no PR.
- **Mapa de áreas**: a lista, mantida no repositório, que diz quais pastas de código e de banco pertencem a cada área e quais e2e protegem cada uma.
- **Suíte completa**: todos os testes, sem exceção.
- **Fragmento (shard)**: uma fatia da suíte e2e que roda em um job próprio, com seu próprio banco local.
- **Quem desenvolve**: a pessoa que abre o PR (hoje, o mantenedor do projeto).

## Cenários de Usuário e Testes *(obrigatório)*

### História 1 - Um PR comum fica verde em metade do tempo (Prioridade: P1)

Quem desenvolve abre um PR para `develop` que mexe só em uma área (por exemplo, a tela de estudos). A CI roda as verificações rápidas, o teste de fumaça e só os e2e da área tocada, em paralelo, e o PR fica verde em cerca de metade do tempo de hoje. O PR mostra, de forma legível, quais áreas foram detectadas e por que cada grupo de testes rodou ou não.

**Por que esta prioridade**: é o ganho central; é o que o mantenedor sente a cada PR.

**Teste Independente**: Abrir PRs de teste que tocam uma área, duas áreas e nenhuma área reconhecida, e conferir quais grupos de testes rodaram, o resumo exibido no PR e o tempo total.

**Cenários de Aceitação**:

1. **Dado** um PR para `develop` que altera só arquivos de uma área, **Quando** a CI roda, **Então** rodam as verificações rápidas, o teste de fumaça e os e2e dessa área (celular e, onde houver, computador), e mais nada de e2e.
2. **Dado** o mesmo PR, **Quando** a CI termina, **Então** o PR mostra um resumo legível com as áreas detectadas, os grupos de testes que rodaram e o motivo de cada grupo ter rodado ou não.
3. **Dado** um PR que altera arquivos de duas áreas, **Quando** a CI roda, **Então** rodam os e2e das duas áreas, sem repetir testes em comum.
4. **Dado** um PR só de documentação (sem código, banco nem configuração), **Quando** a CI roda, **Então** rodam as verificações rápidas e o teste de fumaça, e nenhum e2e de área.
5. **Dado** um PR comum de uma área, **Quando** a CI termina, **Então** o tempo total até o resultado verde é de cerca de metade do tempo medido antes desta funcionalidade.

---

### História 2 - A proteção nunca diminui (Prioridade: P1)

Quando a mudança pode afetar o app inteiro, ou quando o código vai para `main`, ou quando o código acaba de entrar no `develop`, a CI roda **tudo**. Na dúvida, roda mais, nunca menos.

**Por que esta prioridade**: sem isso, o ganho de tempo seria pago com risco de regressão; a promessa é "sem enfraquecer nenhuma proteção".

**Teste Independente**: Abrir PRs de teste que alteram uma migração, o `package.json`, a configuração do Playwright, um componente compartilhado, a navegação, a autenticação e um arquivo novo fora do mapa, e conferir que todos rodam a suíte completa; conferir também PR para `main` e push para `develop`.

**Cenários de Aceitação**:

1. **Dado** um PR para `main`, **Quando** a CI roda, **Então** roda a suíte completa.
2. **Dado** um push para `develop` ou para `main` (inclusive logo após um merge), **Quando** a CI roda, **Então** roda a suíte completa.
3. **Dado** um PR para `develop` que altera migrações do banco, `package.json` ou dependências, configuração do Playwright, do Next ou da CI, componentes ou layouts compartilhados, navegação, autenticação ou permissões, **Quando** a CI roda, **Então** roda a suíte completa.
4. **Dado** um PR com um arquivo alterado ou novo que o mapa de áreas não reconhece, **Quando** a CI roda, **Então** roda a suíte completa; arquivo fora do mapa nunca reduz o que roda.
5. **Dado** qualquer PR, **Quando** a CI roda, **Então** os testes de banco (pgTAP) e de integração, que protegem o acesso aos dados, rodam inteiros.
6. **Dado** um PR que toca escalas, permissões e login, ou quiz, **Quando** a CI roda, **Então** os testes obrigatórios da constituição dessa área rodam.
7. **Dado** um PR para `develop` em que quem desenvolve acha necessário rodar tudo, **Quando** aplica um rótulo explícito, **Então** a CI roda a suíte completa e o resumo diz que foi por pedido.
8. **Dado** qualquer um dos fragmentos ou das verificações rápidas falhando, **Quando** a CI termina, **Então** o resultado final é vermelho e o merge fica bloqueado, como hoje.

---

### História 3 - Os testes ponta a ponta rodam em paralelo e de forma equilibrada (Prioridade: P1)

A suíte e2e é dividida em 3 ou 4 fragmentos, cada um em seu próprio job, com seu próprio banco local e seu próprio build, rodando ao mesmo tempo. A divisão leva em conta a duração dos testes, para que os fragmentos terminem quase juntos. Testes que dependiam da ordem ou de dados deixados por outros arquivos são corrigidos.

**Por que esta prioridade**: sozinhos, o paralelismo e o equilíbrio cortam a maior parte dos 8 a 12 minutos dos e2e.

**Teste Independente**: Rodar a suíte completa em fragmentos e comparar com a execução em um fragmento só; rodar cada arquivo de teste isolado e em ordem embaralhada para provar que não há dependência de ordem.

**Cenários de Aceitação**:

1. **Dado** a suíte completa, **Quando** a CI roda, **Então** os e2e são divididos em 3 ou 4 fragmentos que rodam ao mesmo tempo, cada um com seu Supabase local.
2. **Dado** os fragmentos, **Quando** terminam, **Então** a diferença de duração entre o mais lento e o mais rápido é pequena (a divisão equilibra por tempo, não por quantidade de testes).
3. **Dado** um arquivo de teste e2e qualquer, **Quando** roda sozinho ou em outro fragmento ou em outra ordem, **Então** passa; nenhum teste depende de dados deixados por outro arquivo.
4. **Dado** uma falha em um fragmento, **Quando** a pessoa abre o resultado, **Então** vê o fragmento, o nome do teste e o rastreio, sem baixar nada além do necessário.
5. **Dado** um teste novo que ainda não tem tempo medido, **Quando** a CI divide a suíte, **Então** ele é colocado em algum fragmento (nunca fica de fora), e a divisão se ajusta quando os tempos forem atualizados.

---

### História 4 - Etapas repetidas e downloads são evitados (Prioridade: P2)

O navegador dos testes e o cache de build do app são guardados entre execuções; o build é feito uma vez e reaproveitado pelos fragmentos quando isso é mais rápido; execuções antigas da mesma branch são canceladas quando chega um commit novo; e o push logo após o merge não repete o que já passou sobre o mesmo código, quando isso é seguro.

**Por que esta prioridade**: reduz minutos em cada execução e evita gastar minutos gratuitos à toa, mas o ganho é menor que o do paralelismo.

**Teste Independente**: Rodar a CI duas vezes seguidas sobre o mesmo código e conferir que a segunda reaproveita o que pôde; empurrar dois commits seguidos na mesma branch e conferir que a execução do primeiro é cancelada.

**Cenários de Aceitação**:

1. **Dado** uma execução anterior com as mesmas versões, **Quando** a CI roda de novo, **Então** o navegador dos testes e o cache de build do app são reaproveitados; quando a versão muda, o cache é refeito.
2. **Dado** um commit novo na mesma branch ou PR, **Quando** ele chega, **Então** a execução anterior ainda em andamento é cancelada.
3. **Dado** um push para `develop` sobre o mesmo código que acabou de passar no PR (merge sem mudança de conteúdo), **Quando** isso puder ser confirmado com segurança, **Então** o trabalho já aprovado não é refeito; quando não puder ser confirmado, roda tudo.
4. **Dado** que um passo de cache **não** compensa (por exemplo, a restauração demora mais que o download), **Quando** o plano é registrado, **Então** o motivo para não usá-lo fica escrito.

---

### História 5 - Os testes ficam mais baratos e menos instáveis (Prioridade: P2)

A CI mede o tempo de cada teste e lista os 20 mais lentos. Os testes passam a criar dados e fazer login por atalho, mantendo um teste por fluxo que realmente passa pela tela de login. Esperas fixas viram esperas por condição. Testes e2e que só conferem respostas da API ou regras do banco passam para integração ou pgTAP. Testes instáveis ficam visíveis em vez de escondidos pela repetição automática.

**Por que esta prioridade**: reduz o custo de cada teste e é o que impede o tempo de voltar a crescer; mas exige mexer em muitos arquivos e vem depois da estrutura de paralelismo.

**Teste Independente**: Rodar a suíte, ler a lista dos 20 mais lentos e a lista de testes que só passaram na repetição; conferir a tabela de correspondência de cada teste movido; contar as esperas fixas restantes.

**Cenários de Aceitação**:

1. **Dado** uma execução da suíte e2e, **Quando** termina, **Então** a CI publica o tempo de cada teste e a lista dos 20 mais lentos.
2. **Dado** um teste e2e que só confere resposta de API ou regra do banco, **Quando** é movido para integração ou pgTAP, **Então** o risco que ele cobria continua coberto, e o PR mostra a correspondência entre o teste antigo e o novo.
3. **Dado** que nenhum teste pode ser apagado sem cobertura equivalente, **Quando** o PR é revisado, **Então** cada teste removido aparece na tabela com o teste que cobre o mesmo risco.
4. **Dado** os testes e2e, **Quando** precisam de uma pessoa fictícia logada e de dados, **Então** usam sessão salva e dados criados direto no banco ou pela API, e só um teste por fluxo passa pela tela de login ou de cadastro.
5. **Dado** o código dos testes, **Quando** é conferido, **Então** não restam esperas por tempo fixo (`waitForTimeout`) onde cabe uma espera por condição.
6. **Dado** um teste que falha e passa na repetição automática, **Quando** a execução termina, **Então** ele aparece listado como instável no resumo da execução, e é corrigido ou isolado em seguida; a repetição automática continua ligada.

---

### História 6 - O tempo é acompanhado e não volta a crescer (Prioridade: P3)

Cada execução registra o tempo total e o de cada etapa. Um relatório simples no repositório compara o tempo antes e depois desta funcionalidade, com a meta explícita. A regra para manter o tempo sob controle fica documentada, e o guia de tarefas manda registrar a área nova no mapa.

**Por que esta prioridade**: sem acompanhamento e regra escrita, o ganho se perde funcionalidade a funcionalidade.

**Teste Independente**: Ler o relatório de tempos e conferir "antes", "depois" e meta; seguir a regra documentada ao simular uma funcionalidade nova e conferir que a área nova entra no mapa.

**Cenários de Aceitação**:

1. **Dado** uma execução da CI, **Quando** termina, **Então** o tempo total e o de cada etapa ficam visíveis no resumo da execução.
2. **Dado** o relatório no repositório, **Quando** é aberto, **Então** mostra o tempo antes e depois desta funcionalidade e a meta (PR comum em torno de metade do tempo anterior), dizendo se foi atingida.
3. **Dado** uma funcionalidade nova que acrescenta muitos testes, **Quando** quem desenvolve consulta a documentação, **Então** encontra o que fazer: indicar a área no mapa e preferir teste de banco ou de integração antes de e2e.
4. **Dado** que quem cria uma funcionalidade nova segue o guia de tarefas, **Quando** chega ao fim, **Então** o guia o lembra de registrar a nova área no mapa, e uma verificação avisa se algum arquivo de e2e não está em nenhuma área.

---

### Casos de Borda

- PR que altera só arquivos de uma área, mas que usa um componente compartilhado já alterado em outro PR ainda aberto: vale a regra de arquivos alterados neste PR; a suíte completa no `develop` pega o que escapar.
- PR com muitos commits ou renomeação de arquivos: renomear conta como alterar os dois caminhos (o antigo e o novo).
- Arquivo de e2e novo que ainda não está no mapa: a CI avisa e roda a suíte completa, nunca ignora o arquivo.
- Mapa de áreas com erro (área sem teste, caminho inexistente): a verificação do mapa falha o PR em vez de reduzir testes em silêncio.
- Um fragmento sem nenhum teste para rodar (por exemplo, poucas áreas tocadas): não falha, apenas termina sem testes.
- A divisão por tempo não tem a duração de um teste novo: o teste entra em um fragmento mesmo assim.
- Falha de infraestrutura em um fragmento (por exemplo, o download das imagens do Supabase): a tentativa é repetida uma vez; se persistir, o resultado é vermelho, nunca verde por omissão.
- PR aberto de `develop` para `main` após vários merges: roda a suíte completa, independentemente de áreas.
- Dois pushes quase simultâneos em `develop`: o mais antigo pode ser cancelado, mas o último sempre roda a suíte completa.
- Mudança só em `docs/` ou em `specs/`: não roda e2e de área, mas roda as verificações rápidas e o teste de fumaça.
- Repositório um dia ficar privado: os minutos gratuitos diminuem e a execução em paralelo pode estourar o limite; o que fazer está registrado no plano.

## Requisitos *(obrigatório)*

### Requisitos Funcionais

**Seleção dos testes por área**

- **RF-001**: Em PR para `develop`, a CI MUST rodar as verificações rápidas, o teste de fumaça e os e2e das áreas tocadas (celular e, onde houver, computador).
- **RF-002**: Em PR para `main` e em push para `develop` e `main`, a CI MUST rodar a suíte completa.
- **RF-003**: Mudanças que afetam tudo MUST rodar a suíte completa mesmo em PR para `develop`: migrações do banco, `package.json` e dependências, configuração do Playwright, do Next e da CI, componentes e layouts compartilhados, navegação, autenticação e permissões.
- **RF-004**: O mapa de áreas MUST viver no repositório e dizer, para cada área, quais pastas de código e de banco pertencem a ela e quais e2e a protegem.
- **RF-005**: Se um arquivo alterado não for reconhecido pelo mapa, a CI MUST rodar a suíte completa; arquivo novo fora do mapa MUST NOT reduzir o que roda.
- **RF-006**: O PR MUST mostrar, de forma legível, as áreas detectadas e o motivo de cada grupo de testes ter rodado ou não.
- **RF-007**: MUST existir um jeito explícito, simples e visível no PR (por exemplo, um rótulo) de forçar a suíte completa em um PR para `develop`.
- **RF-008**: Os testes obrigatórios da constituição (escalas, permissões e login, quiz) MUST rodar sempre que a área é tocada; os testes de banco (pgTAP) e de integração que protegem o acesso MUST rodar sempre, inteiros.
- **RF-009**: Uma verificação automática MUST falhar se um arquivo de teste e2e não pertencer a nenhuma área do mapa, ou se o mapa apontar caminho que não existe.

**Execução em paralelo**

- **RF-010**: A suíte e2e MUST ser dividida em 3 ou 4 fragmentos, cada um em um job próprio, com seu Supabase local e seu build, rodando ao mesmo tempo.
- **RF-011**: Nenhum teste e2e MAY depender da ordem de execução, nem de dados deixados por outros arquivos; testes que dependem MUST ser corrigidos.
- **RF-012**: A divisão em fragmentos MUST equilibrar a duração (por tempo medido dos testes, não por quantidade); o equilíbrio MUST poder ser refeito a partir de novas medições.
- **RF-013**: O resultado final da CI MUST ser verde apenas se todas as verificações rápidas e todos os fragmentos passarem; falha em qualquer um MUST bloquear o merge, como hoje.
- **RF-014**: O relatório de falhas MUST indicar o fragmento e o teste, com rastreio, sem exigir baixar nada além do necessário.

**Cache e etapas repetidas**

- **RF-015**: O navegador dos testes e o cache de build do app MUST ser guardados entre execuções, com chave que muda quando a versão muda.
- **RF-016**: O build do app MUST ser feito uma vez e reaproveitado pelos fragmentos, se isso for mais rápido que construir em cada um; o plano MUST registrar a medição que justifica a escolha.
- **RF-017**: A instalação de dependências e as imagens do Supabase MUST seguir as melhores opções de cache disponíveis; o plano MUST registrar o que não compensa e por quê.
- **RF-018**: Execuções antigas da mesma branch MUST ser canceladas quando chega um commit novo; a execução de `develop` e `main` mais recente MUST sempre completar.
- **RF-019**: O push logo após o merge MUST NOT repetir trabalho já aprovado sobre o mesmo código, quando isso for confirmado com segurança; sem confirmação segura, MUST rodar tudo.

**Testes mais baratos**

- **RF-020**: A CI MUST gerar o tempo de cada teste e listar os 20 mais lentos.
- **RF-021**: Testes e2e que só conferem resposta de API ou regra do banco MUST ser movidos para integração ou pgTAP; nenhum teste MAY ser apagado sem que outro cubra o mesmo risco, e o PR MUST mostrar a correspondência.
- **RF-022**: Os testes e2e MUST criar dados e fazer login por atalho (sessão salva e dados criados direto no banco ou pela API), mantendo um teste por fluxo que realmente passe pela tela de login ou de cadastro.
- **RF-023**: Esperas fixas (`waitForTimeout`) MUST ser trocadas por esperas por condição.
- **RF-024**: A repetição automática MUST continuar, e MUST ser registrada: todo teste que falha e passa na repetição MUST aparecer listado como instável no resumo da execução; cada instável MUST ser corrigido ou isolado.

**Acompanhamento do tempo**

- **RF-025**: Cada execução MUST registrar o tempo total e o tempo de cada etapa.
- **RF-026**: Um relatório simples no repositório MUST comparar o tempo antes e depois desta funcionalidade, com a meta explícita.
- **RF-027**: A regra de manter o tempo sob controle MUST estar documentada: o que fazer quando uma funcionalidade nova acrescenta muitos testes (indicar a área no mapa; preferir teste de banco ou de integração antes de e2e).

**Documentação**

- **RF-028**: O guia de estrutura (`docs/estrutura.md`), o `CONTRIBUTING.md` e o checklist de PR MUST explicar o mapa de áreas, quando roda a suíte completa e como forçá-la.
- **RF-029**: Um ADR curto MUST registrar a decisão: PR com testes por área, suíte completa no `develop` e no `main`.
- **RF-030**: O guia de tarefas das funcionalidades novas MUST instruir a registrar a nova área no mapa.

**Custo e limites**

- **RF-031**: A funcionalidade MUST NOT introduzir serviço pago nem dependência de custo; a execução em paralelo MUST usar apenas os minutos gratuitos do GitHub, e o plano MUST confirmar esse limite e o que muda se o repositório um dia ficar privado.
- **RF-032**: A funcionalidade MUST NOT introduzir segredo novo no repositório; valores de teste continuam sendo gerados na hora.
- **RF-033**: A funcionalidade MUST NOT alterar nada do que a pessoa usuária vê ou faz no app.

### Entidades Principais

- **Área**: parte do app (escalas, Louvor, estudos etc.) com seus caminhos de código, de banco e seus e2e.
- **Mapa de áreas**: a lista única, versionada, de áreas e seus caminhos e testes; é a fonte de verdade para decidir o que roda.
- **Fragmento**: fatia da suíte e2e, com duração estimada e testes atribuídos.
- **Medição de tempos**: duração de cada teste e de cada etapa, usada para equilibrar fragmentos e acompanhar a meta.
- **Teste instável**: teste que falhou e passou na repetição automática.

## Critérios de Sucesso *(obrigatório)*

### Resultados Mensuráveis

- **CS-001**: Um PR comum para `develop` (uma área tocada) fica verde em **no máximo cerca de metade** do tempo medido antes (hoje 12 a 16 minutos; meta de 6 a 8 minutos).
- **CS-002**: A suíte completa (PR para `main` e push) termina em **no máximo 60%** do tempo de hoje, mesmo rodando todos os testes.
- **CS-003**: A diferença de duração entre o fragmento mais lento e o mais rápido é de **no máximo 20%** da duração do mais lento.
- **CS-004**: **Zero** testes ou proteções a menos: o total de riscos cobertos não diminui, e todo teste removido ou movido tem correspondência registrada.
- **CS-005**: Em 100% dos PRs, o resumo mostra as áreas detectadas e o motivo de cada grupo de testes; em 100% dos casos de arquivo não reconhecido ou mudança que afeta tudo, roda a suíte completa.
- **CS-006**: Os 20 testes mais lentos e os testes instáveis são listados em 100% das execuções da suíte e2e, e o número de testes instáveis conhecidos chega a **zero** ao fim da funcionalidade (corrigidos ou isolados com registro).
- **CS-007**: Nenhuma espera fixa por tempo (`waitForTimeout`) sobra onde cabe uma espera por condição.
- **CS-008**: Custo adicional de **R$ 0**, nenhum segredo novo no repositório, e o uso dos minutos gratuitos do GitHub por execução completa fica abaixo do limite mensal estimado para o ritmo atual de PRs (conta registrada no plano).
- **CS-009**: Depois de uma série de execuções, a duração de um PR comum **não cresce** conforme novas funcionalidades entram, desde que sigam a regra documentada (verificado ao comparar o relatório de tempos nas próximas funcionalidades).

## Premissas

- O repositório é público e usa o GitHub Actions gratuito; minutos de execução em repositório público não têm custo, mas têm limite de jobs simultâneos.
- A proteção de branch hoje depende do resultado final da CI; esta funcionalidade mantém um único resultado final obrigatório, para não exigir mudar as regras do GitHub.
- O mantenedor é a única pessoa que abre PRs; os rótulos e o resumo no PR são pensados para uma pessoa com boa base em TI, mas sem rotina de desenvolvimento.
- O "antes" é medido nas últimas execuções da CI no `develop` (já registradas pelo GitHub); o "depois" é medido nas execuções desta funcionalidade e nas seguintes.
- Os e2e de computador (`*.computador.spec.ts`) são poucos e seguem a mesma regra por área.
- O teste de fumaça usa testes que já existem (login, tela inicial, uma escala, um estudo), sem criar testes novos para isso, salvo se faltar cobertura.
- O app em produção e as migrações (workflow `migracoes.yml`) não mudam; apenas o workflow de CI muda.
