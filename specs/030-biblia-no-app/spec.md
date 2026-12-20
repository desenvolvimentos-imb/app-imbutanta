# Especificação da Funcionalidade: Bíblia no app

> **Ajuste (Arthur, 2026-12-20): pop-up e trecho citado.** Tocar numa referência abre a **janela (pop-up)** na própria página (`LinkReferencia` → `JanelaReferencia`), com troca de versão quando houver mais de uma e o botão "Abrir na Bíblia"; a navegação ao leitor só acontece por esse botão (ou clique com Ctrl/Cmd, que usa o `href`). A janela e o leitor mostram **só o trecho citado**: versículo único, intervalo (`versiculo` + `ate` na URL) ou capítulo inteiro (sem destaque). O leitor destaca o trecho e rola até o primeiro versículo (`RolarParaTrecho`).

> **ESCOPO ATUALIZADO (Arthur, 2026-12-19; [ADR 0043](../../docs/decisions/0043-biblia-blivre-entrega-nvi-ntlh-extensoes.md)).** A versão de entrega da 030 é a **BLIVRE TR** (release oficial `2018.2.0`, commit `a386942`, asset `bliv-tr_vpl.zip`, SHA-256 `af8d9876919c4ca67195b8d8adcb9998a63f25ea4509750574ab6a7eedb9e2f1`, licença **CC BY 3.0 BR**, crédito obrigatório na leitura e na janela de consulta e nos documentos). **NVI e NTLH são extensões futuras**, condicionadas à permissão escrita dos titulares (gate G-NVI-NTLH, só para elas); **Almeida 1911 fica fora**. Onde este documento ainda diz que NVI/NTLH são as versões de entrega (ADR 0042), vale este aviso; a decisão de leitura T070 (autenticado, capítulo por capítulo no servidor, sem pacote nem cache públicos) **não muda**.

> **DECISÃO DE ESCOPO (Arthur, 2026-12-19; [ADR 0042](../../docs/decisions/0042-biblia-nvi-ntlh-escopo.md)).** As versões de entrega passam a ser **NVI** e **NTLH**, para **uso interno, sem fins lucrativos**; a **BLIVRE** é só **versão futura** e a **Almeida 1911** segue fora. Fonte técnica: release [`damarals/biblias` v1.0.0](https://github.com/damarals/biblias/releases/tag/v1.0.0) (publicada em 2026-06-12, commit `154a2fd`), assets `NVI.json` (SHA-256 `cdb6561abaf060002334b4b2ab00bbd8a1f448cfc25ee167490bc0cc3e879628`) e `NTLH.json` (SHA-256 `189f042fb52e41a5b92e6428defb1aae0a33a14571c0e9c0cf1085096af18b34`), formato JSON. **Isto é a autorização de Arthur do escopo do projeto, separada da licença dos titulares.** NVI © Biblica e NTLH © SBB; o README upstream diz que traduções fora do domínio público pertencem às editoras e a MIT cobre só o software. A Biblica exige **licença escrita** para app com texto integral ou mais de 500 versículos ([permissões](https://www.biblica.com/permissions/), [uso geral](https://www.biblica.com/general-use-guidelines/); Express Licensing só por parceiros e condições próprias); a SBB ([NTLH](https://www.sbb.org.br/biblia/NTLH/2CO.3), [traduções](https://www.sbb.org.br/traducoes-da-biblia)) detém o copyright da NTLH. **O release público NÃO prova autorização para importar nem hospedar.** **Gate G-NVI-NTLH: nenhum texto de NVI/NTLH é baixado, importado ou publicado sem a licença escrita de Biblica (NVI) e de SBB (NTLH) comprovada; quem obtém é Arthur, pela igreja.** O repositório de código é **público**: nenhum texto ou asset real entra no Git; testes usam só fixtures originais fictícias; o arquivo real, se um dia autorizado, fica em `dados-locais/` (ignorado). Onde este documento ainda diz "BLIVRE" como versão de entrega, valem NVI e NTLH (texto histórico mantido). O corpus passa a ser planejado **no Supabase** (tabela `biblia_versiculos`, fechada e vazia) em vez de arquivos estáticos; a leitura pública/offline fica em aberto (ver [validacao.md](validacao.md)).

> **Decisão de leitura (Arthur, 2026-12-19; fecha T070), de menor exposição:** (1) versão padrão **NVI** (a primeira listada); (2) o texto só chega a **pessoa autenticada**, por **leitura de capítulo no servidor** (uma função/rota que devolve um capítulo por vez, sem listagem em massa); (3) `biblia_versiculos` **permanece sem SELECT direto** para `anon` e `authenticated`; (4) **sem pacote estático público e sem cache público** do texto; (5) **anônimo não acessa texto**, coerente com o uso interno: em páginas públicas a referência aparece como texto comum e a leitura convida a entrar. **Consequências** (revisar T044–T047): sem pacote público não há download de versão para leitura offline sem login nem janela para visitante; o offline, se mantido, só pode guardar capítulos já lidos por pessoa autenticada, em armazenamento privado do aparelho e limpo na saída da conta (a definir em T044). **Formato de origem confirmado** no código do upstream (commit `154a2fd`, `src/exporters/json.py`, verificado por Arthur): lista de livros `{abbrev, chapters: [[texto por versículo]], name}`, que é o formato aceito por `scripts/biblia/importar-corpus.ts`. A execução real segue **bloqueada** só pelo gate de licença escrita de Biblica e SBB.


**Branch da Funcionalidade**: `030-biblia-no-app`

**Criada em**: 2026-12-18

**Status**: Rascunho (escopo aprovado; base legal decidida: consentimento específico com aceite prévio; entrega condicionada à licença, abaixo)

## Aprovação do escopo

- **Origem**: Arthur (mantenedor) autorizou explicitamente, em conversa de trabalho no Conductor em 2026-12-19, o briefing completo da funcionalidade, nas dez histórias, FR-001 a FR-032 e SC-001 a SC-008 deste documento.
- **Base legal**: decidida por Arthur em 2026-12-19 (consentimento específico com aviso e aceite antes do primeiro uso); ver "Decisão: base legal dos dados sensíveis".
- **Licenças**: NVI (Biblica) e NTLH (SBB) só entram com licença escrita dos titulares (ADR 0042); BLIVRE é futura e a Almeida 1911 segue fora. Nenhum texto real entra antes disso.

**Entrada**: Descrição do usuário: "Bíblia no app: leitura completa e consulta de referências bíblicas em qualquer tela. Quem lê avisos, estudos e a agenda encontra referências (ex.: 'Jo 3.16') e precisa sair do app para consultá-las, e o app não oferece a leitura da Bíblia."

## Objetivo

(a) Ter uma **Bíblia completa no app**, como os apps comuns de Bíblia. (b) Transformar **toda referência bíblica** do app em link que abre o texto numa **janela temporária**, sem a pessoa sair da tela. Quem escreve conteúdo ganha um botão para incluir referências sem errar a grafia.

## Definições

- **Versão**: uma tradução da Bíblia. As **versões de entrega são NVI e NTLH** (ADR 0042), bloqueadas até a licença escrita dos titulares; a **BLIVRE** (Bíblia Livre, 2018, CC BY) é só versão futura. A **Almeida 1911 fica fora da importação por falta de prova de direitos** (decisão de Arthur, 2026-12-19) e não é requisito de entrega desta funcionalidade.
- **Janela de referência**: janela temporária com o texto da referência, aberta sem sair da tela.
- **Leitura completa**: a tela de leitura da Bíblia, por versão, livro e capítulo.
- **Visitante**: pessoa sem login, nas páginas públicas.
- **Quem escreve**: quem usa campos de texto para criar conteúdo (avisos, estudos, eventos etc.).

## Cenários de Usuário e Testes *(obrigatório)*

### História 1 - Ler a Bíblia e voltar de onde parou

Uma pessoa logada toca no ícone da Bíblia no cabeçalho, escolhe versão, livro e capítulo e lê o texto completo. Ao reabrir, a leitura volta ao último ponto, inclusive em outro aparelho.

**Por que esta história**: é a Bíblia completa no app, o primeiro objetivo da funcionalidade.

**Teste Independente**: Abrir a Bíblia, ler um capítulo, fechar e reabrir em outro aparelho e ver o mesmo capítulo.

**Cenários de Aceitação**:

1. **Dado** uma pessoa logada em qualquer tela, **Quando** olha o cabeçalho, **Então** vê um ícone fixo da Bíblia, e tocar nele abre a leitura.
2. **Dado** a leitura aberta, **Quando** escolhe uma versão publicada (NVI ou NTLH, após o gate G-NVI-NTLH), livro e capítulo, **Então** lê o texto completo do capítulo, com os versículos numerados.
3. **Dado** que a pessoa leu até certo capítulo, **Quando** reabre a Bíblia, no mesmo ou em outro aparelho, **Então** a leitura volta a esse ponto.
4. **Dado** uma pessoa que nunca leu, **Quando** abre a Bíblia, **Então** vê a versão padrão do app (NVI, provisória) no início da leitura.
5. **Dado** a tela de leitura, **Quando** ela é exibida, **Então** mostra a atribuição exigida pela licença da versão (créditos exigidos pelo titular da versão).

---

### História 2 - Consultar uma referência sem sair da tela

Toda referência bíblica detectada num texto do app aparece sublinhada como link. Ao tocar, abre a janela de referência com o texto na versão padrão da pessoa, com botão para trocar de versão e botão "Abrir na Bíblia".

**Por que esta história**: resolve o problema principal, sair do app para consultar um versículo.

**Teste Independente**: Escrever "Jo 3.16" num aviso, tocar no link e ver só o versículo 16 na janela.

**Cenários de Aceitação**:

1. **Dado** o texto "Jo 3.16", **Quando** a pessoa toca no link, **Então** a janela mostra só o versículo 16.
2. **Dado** "Jo 3.16-18", **Quando** o link é tocado, **Então** a janela mostra os versículos 16, 17 e 18, em ordem, separados e numerados.
3. **Dado** "Rm 8.1-4; 12.1", **Quando** o link é tocado, **Então** a janela mostra os dois trechos, separados de forma clara.
4. **Dado** "Jo 3.16; Mt 5.3" (livros diferentes), **Quando** o texto é exibido, **Então** há dois links independentes, cada um seguindo as regras acima.
5. **Dado** a janela aberta, **Quando** a pessoa troca de versão, **Então** o texto muda para a outra versão sem fechar a janela.
6. **Dado** a janela aberta, **Quando** toca em "Abrir na Bíblia", **Então** vai ao capítulo na leitura completa.
7. **Dado** a janela aberta, **Quando** ela é exibida, **Então** mostra a atribuição exigida pela licença da versão.

---

### História 3 - Detecção automática de referências

O app reconhece referências em todos os textos exibidos (avisos, estudos, agenda e demais), com nomes completos e abreviações, e aceita alguns erros de grafia.

**Por que esta história**: sem detecção, o link dependeria de cada autor.

**Teste Independente**: Exibir textos com variações ("João 3:16", "Jo 3.16", "Is 53"; "Jo 99:1") e conferir o que vira link.

**Cenários de Aceitação**:

1. **Dado** nome completo ou abreviação, com ponto ou dois-pontos entre capítulo e versículo, **Quando** o texto é exibido, **Então** a referência vira link.
2. **Dado** uma referência inexistente (ex.: "Jo 99:1"), **Quando** o texto é exibido, **Então** ela não vira link e nenhuma mensagem de erro aparece.
3. **Dado** uma abreviação curta e ambígua ("Is", "Am", "Mc"), **Quando** aparece sem capítulo, **Então** não vira link; com capítulo ("Is 53"), vira.
4. **Dado** um link indevido, **Quando** quem escreve o desfaz, **Então** a referência volta a ser texto comum.

---

### História 4 - Incluir referência ao escrever

Em todo campo de texto onde alguém escreve, um botão "incluir referência" abre um pequeno menu navegável (livro, capítulo, versículos) e insere a referência no texto. A referência inserida pelo botão é sempre um link garantido.

**Por que esta história**: evita erro de grafia e ensina o formato.

**Teste Independente**: Em um campo de texto, usar o botão, escolher "João 3, versículos 16 a 18" e ver o link no conteúdo salvo.

**Cenários de Aceitação**:

1. **Dado** qualquer campo de texto de escrita do app, **Quando** a pessoa o vê, **Então** há um botão "incluir referência".
2. **Dado** o menu aberto, **Quando** escolhe livro, capítulo e versículos, **Então** a referência é inserida no texto na posição do cursor.
3. **Dado** uma referência inserida pelo botão, **Quando** o texto é exibido, **Então** ela é sempre um link, mesmo que a detecção automática não a reconhecesse.
4. **Dado** um link indevido (detecção automática), **Quando** quem escreve o desfaz, **Então** o desfazer vale na exibição do conteúdo, para todos.

---

### História 5 - Marcar versículos

Na leitura completa, tocar num versículo o marca com uma cor; tocar de novo desmarca. A marcação aparece em outros aparelhos da mesma pessoa e funciona sem internet.

**Por que esta história**: dá à pessoa o que os apps comuns de Bíblia oferecem para estudo pessoal.

**Teste Independente**: Marcar um versículo, abrir em outro aparelho e vê-lo marcado; repetir offline.

**Cenários de Aceitação**:

1. **Dado** um versículo na leitura, **Quando** a pessoa o toca, **Então** ele fica marcado com uma única cor; tocar de novo desmarca.
2. **Dado** uma marcação feita, **Quando** a pessoa abre outro aparelho, **Então** a marcação aparece.
3. **Dado** o aparelho sem internet, **Quando** a pessoa marca um versículo, **Então** a marcação fica no aparelho e sincroniza ao voltar a conexão.
4. **Dado** o mesmo versículo marcado e desmarcado em aparelhos diferentes, **Quando** sincronizam, **Então** vale a ação mais recente.
5. **Dado** um visitante, **Quando** toca num versículo para marcar, **Então** vê o convite para entrar e nada é marcado.

---

### História 6 - Ler sem internet

Depois da primeira carga, o texto das versões funciona sem internet, na leitura e na janela de referência.

> **Reconciliado com T070/ADR 0043 (T073):** não há download de versão inteira nem pacote ou cache público. O offline é **privado**: só capítulos **já lidos por pessoa autenticada**, em armazenamento do aparelho, limpo na saída da conta. Ainda **não implementado** (T044/T045).

**Por que esta história**: igreja e reuniões têm sinal ruim; a Bíblia precisa estar sempre à mão.

**Teste Independente**: Abrir a leitura com internet, desligar a conexão e ler outro capítulo e abrir uma referência.

**Cenários de Aceitação**:

1. **Dado** o texto de uma versão já carregado, **Quando** o aparelho fica sem internet, **Então** a leitura e a janela de referência continuam funcionando.
2. **Dado** a primeira abertura sem internet, **Quando** a pessoa abre a Bíblia, **Então** vê aviso claro de que o texto ainda não foi baixado.
3. **Dado** uma versão ainda não baixada, **Quando** a pessoa a escolhe, **Então** vê aviso e a opção de baixar.

---

### História 7 - Visitante consulta sem marcar

Nas páginas públicas (ex.: avisos públicos), o visitante vê os links de referência, abre a janela e troca de versão, mas não marca versículos. A escolha de versão vale só no aparelho.

> **Reconciliado com T070/ADR 0043 (T073):** o visitante **não** acessa texto nem janela. Em páginas públicas a referência aparece como **texto comum, sem link**; a leitura exige login. Os cenários desta história que supõem janela ou texto para visitante **não valem** (T046 reconciliada; e2e do aviso público em T047).

**Por que esta história**: o conteúdo público tem as mesmas referências e merece o mesmo benefício, sem exigir conta.

**Teste Independente**: Abrir um aviso público sem login, tocar numa referência e trocar de versão.

**Cenários de Aceitação**:

1. **Dado** um visitante numa página pública, **Quando** toca num link de referência, **Então** a janela abre e ele troca de versão.
2. **Dado** a troca de versão do visitante, **Quando** ele reabre o app, **Então** a escolha vale só naquele aparelho e não é gravada em nenhuma conta.
3. **Dado** um visitante, **Quando** usa a janela, **Então** não há marcação de versículos nem acesso à leitura completa.

---

### História 8 - Escolher a versão padrão

A pessoa logada escolhe a versão padrão, usada na janela de referência e na leitura, e a escolha acompanha a pessoa entre aparelhos.

**Por que esta história**: quem prefere o texto tradicional não precisa trocar toda vez.

**Teste Independente**: Escolher outra versão publicada (nos testes, uma versão fictícia de fixture) como padrão e abrir uma referência em outro aparelho.

**Cenários de Aceitação**:

1. **Dado** uma pessoa que não escolheu, **Quando** abre uma referência, **Então** vê a versão padrão do app.
2. **Dado** que escolheu outra versão publicada como padrão, **Quando** abre uma referência em qualquer aparelho, **Então** vê essa versão. Com aceite ativo (FR-033); sem aceite, nada é gravado na conta.

---

### História 9 - Privacidade e "Meus dados"

Marcações e posição de leitura revelam convicção religiosa, dado sensível. São pessoais, entram em "Meus dados" e podem ser apagados.

**Por que esta história**: a LGPD exige cuidado e controle da pessoa sobre esses dados.

**Teste Independente**: Marcar um versículo, baixar "Meus dados", apagar as marcações e conferir; entrar como administrador e não ver nada.

**Cenários de Aceitação**:

1. **Dado** marcações e posição de uma pessoa, **Quando** outra pessoa (inclusive líder ou administrador) consulta o app, **Então** nenhuma tela os mostra.
2. **Dado** a cópia de "Meus dados", **Quando** é gerada, **Então** inclui marcações (versículo e versão), posição de leitura e versão padrão.
3. **Dado** a pessoa em "Meus dados", **Quando** apaga as marcações e a posição, **Então** elas deixam de existir em todos os aparelhos.
4. **Dado** o histórico de atividades (029), **Quando** a pessoa marca versículos ou muda a posição, **Então** nada disso é anotado nele.
5. **Dado** o registro de dados pessoais, **Quando** é consultado, **Então** lista marcações, posição e versão padrão como dado sensível.
6. **Dado** uma pessoa que não aceitou (ou recusou) o aviso, **Quando** usa o app, **Então** nenhuma marcação, posição ou versão padrão é gravada (nem no servidor nem no aparelho, em conta); a leitura e a consulta funcionam sem eles.

---

### História 10 - Licença e atribuição de cada versão

Cada versão só entra com licença ou domínio público confirmados na fonte oficial. Licença, fonte e data ficam registradas no repositório, e a atribuição aparece na leitura e na janela.

**Por que esta história**: é pré-condição legal para incluir qualquer texto bíblico.

**Teste Independente**: Para cada versão publicada, achar o registro de licença, fonte e data no repositório e a atribuição na tela.

**Cenários de Aceitação**:

1. **Dado** uma versão a ser incluída, **Quando** a licença ou o status de domínio público não foi confirmado na fonte oficial, **Então** o texto dela não entra no repositório nem no app.
2. **Dado** cada versão publicada, **Quando** o repositório é consultado, **Então** há licença, fonte e data registradas.
3. **Dado** a NVI ou a NTLH, **Quando** a leitura ou a janela são exibidas, **Então** mostram os créditos e o aviso de direitos exigidos pela licença do titular (Biblica/SBB).
4. **Dado** os testes automatizados, **Quando** rodam, **Então** usam apenas textos originais fictícios (fixtures), nunca texto bíblico real.

---

### Casos de Borda

- Referência inválida (ex.: "Jo 99:1"): não vira link, sem mensagem de erro.
- Sem internet na primeira abertura: aviso claro de que o texto ainda não foi baixado.
- Versão ainda não baixada: aviso e opção de baixar.
- Marcar sem login: convite para entrar.
- Sincronização falha: a marcação fica no aparelho e é reenviada; a pessoa é avisada se continuar pendente.
- Divergência de numeração entre versões (versículo que existe numa versão e não na outra): mostra o que existe e informa o que falta.
- Referência de versículos além do fim do capítulo (ex.: "Jo 3.16-60"): mostra o que existe e informa o que falta, ou não vira link se nada existir.
- Referência dentro de outra palavra ou número (ex.: "Mc2" colado em texto): só vira link se for reconhecida como referência completa.
- Texto muito longo na janela (capítulo inteiro): a janela rola e a tela atrás não se move.
- Conteúdo antigo já salvo: as referências existentes passam a virar link sem reedição.
- Tema escuro e celular: leitura e janela legíveis e usáveis com uma mão.

## Requisitos *(obrigatório)*

### Requisitos Funcionais

**Leitura**

- **FR-001**: Pessoas logadas MUST ver um ícone fixo da Bíblia no cabeçalho de todas as telas logadas, que abre a leitura completa.
- **FR-002**: A leitura MUST permitir escolher versão, livro e capítulo e exibir o texto completo com versículos numerados.
- **FR-003**: O app MUST guardar a posição de leitura por pessoa, sincronizada entre aparelhos, e retomá-la ao reabrir.
- **FR-004**: A leitura MUST exibir a atribuição exigida pela licença da versão.

**Referências**

- **FR-005**: O app MUST detectar automaticamente referências bíblicas em todos os textos exibidos e transformá-las em links.
- **FR-006**: A detecção MUST reconhecer nomes completos e abreviações, com ponto ou dois-pontos entre capítulo e versículo, e aceitar erros de grafia de um conjunto fechado e testável (caixa, acentos omitidos e aliases de grafia enumerados em [contracts/referencias-e-interface.md](contracts/referencias-e-interface.md)); fora desse conjunto, a referência não vira link.
- **FR-007**: Referências inexistentes MUST NOT virar link nem gerar mensagem de erro.
- **FR-008**: Abreviações curtas e ambíguas ("Is", "Am", "Mc") MUST virar link apenas quando acompanhadas de capítulo.
- **FR-009**: A janela de referência MUST mostrar um versículo sozinho; uma sequência em ordem, separada e numerada; vários trechos do mesmo livro separados de forma clara; e, para livros diferentes, um link próprio por referência.
- **FR-010**: A janela MUST oferecer troca de versão e o botão "Abrir na Bíblia", que leva ao capítulo na leitura completa.
- **FR-011**: A janela MUST exibir o texto na versão padrão da pessoa e mostrar a atribuição exigida pela licença.
- **FR-012**: Em todo campo de texto onde alguém escreve, o app MUST oferecer o botão "incluir referência", com menu navegável (livro, capítulo, versículos) que insere a referência no texto. "Campo de texto de escrita" é o campo de prosa listado no inventário de [contracts/referencias-e-interface.md](contracts/referencias-e-interface.md#cobertura-de-textos); campos estruturados (senha, e-mail, telefone, URL, data etc.) ficam de fora.
- **FR-013**: A referência inserida pelo botão MUST ser sempre um link garantido.
- **FR-014**: Quem escreve MUST poder desfazer um link indevido.

**Versões e licença**

- **FR-015**: O app MUST oferecer **NVI e NTLH** (versões de entrega; a BLIVRE é só futura) e MUST ter uma versão padrão para quem não escolheu (**qual das duas é a padrão: decisão de produto em aberto; provisória NVI**). **Estado atual**: NVI e NTLH estão **bloqueadas** até a comprovação de licença escrita de Biblica e SBB (gate G-NVI-NTLH, ADR 0042); nenhum texto real é baixado, importado ou publicado antes disso. A Almeida 1911 está fora; a BLIVRE é versão futura.
- **FR-016**: Nenhum texto bíblico MUST entrar no repositório ou no app sem licença ou domínio público confirmados na fonte oficial daquela versão.
- **FR-017**: O repositório MUST registrar licença, fonte e data de cada versão publicada.
- **FR-018**: A estrutura MUST aceitar outras versões no futuro sem refazer a funcionalidade, comprovado por teste que acrescenta uma versão fictícia só pelo manifesto/pacote, sem alterar código; versões protegidas por direitos autorais NÃO entram agora.
- **FR-019**: Os testes automatizados MUST usar apenas textos originais fictícios (fixtures), nunca texto bíblico real.

**Marcação, versão padrão e offline**

- **FR-020**: Pessoas logadas MUST poder marcar um versículo com uma única cor e desmarcá-lo tocando de novo, com a marcação sincronizada entre aparelhos.
- **FR-021**: A versão padrão MUST ser guardada por pessoa e sincronizada entre aparelhos.
- **FR-022**: Depois da primeira carga, o texto das versões MUST funcionar sem internet, na leitura e na janela.
- **FR-023**: Marcações feitas sem internet MUST sincronizar ao voltar a conexão; em conflito, vale a mais recente.
- **FR-024**: Sem internet na primeira abertura ou com versão não baixada, o app MUST avisar com clareza e, no segundo caso, oferecer baixar.
- **FR-025**: Se a sincronização falhar, a marcação MUST ficar no aparelho e ser reenviada; a pessoa MUST ser avisada se continuar pendente.
- **FR-026**: Quando um versículo existir numa versão e não na outra, o app MUST mostrar o que existe e informar o que falta.

**Visitantes**

- **FR-027**: Visitantes MUST poder abrir a janela de referência e trocar de versão nas páginas públicas, com a escolha valendo só no aparelho.
- **FR-028**: Visitantes MUST NOT marcar versículos; ao tentar, veem o convite para entrar.

**Privacidade**

- **FR-029**: Marcações e posição de leitura MUST ser visíveis apenas à própria pessoa, nunca a líderes ou administradores.
- **FR-030**: Marcações (versículo e versão), posição de leitura e versão padrão MUST constar no registro de dados pessoais e na cópia de "Meus dados", e a pessoa MUST poder apagá-los.
- **FR-031**: Marcações e posição de leitura MUST NOT aparecer no histórico de atividades. A exclusão e o motivo (dado religioso sensível, FR-029) MUST constar no catálogo de cobertura do histórico, com teste automatizado (Constituição III).
- **FR-032**: Nenhum dado real de pessoas MUST ir para o repositório.
- **FR-033**: Antes do primeiro uso que grave marcações, posição de leitura ou versão padrão, o app MUST exibir aviso de finalidade (uso pessoal na leitura, só visível à própria pessoa) e pedir aceite explícito, sem consentimento presumido. O aceite MUST ser pré-condição de qualquer persistência pessoal e sincronização; a recusa MUST manter leitura e janela sem persistir dados pessoais; o aviso MUST indicar como retirar o consentimento e apagar os dados em Meus dados/privacidade (Constituição V).

### Entidades-Chave

- **Versão**: tradução da Bíblia, com nome, licença, fonte e data de registro.
- **Livro, capítulo e versículo**: estrutura do texto de cada versão.
- **Referência**: livro, capítulo e versículos indicados num texto.
- **Marcação**: pessoa, versículo, versão e momento; uma por versículo.
- **Posição de leitura**: pessoa, versão, livro e capítulo.
- **Preferência de versão**: versão padrão da pessoa.

## Decisão: base legal dos dados sensíveis

Marcações, posição de leitura e versão padrão escolhida revelam convicção religiosa (LGPD, art. 5º, II). **Decisão de Arthur (2026-12-19): consentimento específico e destacado, com aviso de finalidade e aceite antes do primeiro uso.**

- O aviso de finalidade (uso pessoal na leitura, só visível à própria pessoa, como retirar o consentimento e apagar os dados em Meus dados/privacidade) aparece **antes** do aceite. Não há consentimento presumido: sem ação afirmativa da pessoa, vale "não aceitou".
- O aceite é **pré-condição de persistência pessoal**: sem ele, marcações, posição de leitura, versão padrão na conta e a sincronização entre aparelhos não gravam nada (nem no servidor nem no aparelho).
- Se a pessoa recusa, a leitura e a janela de consulta continuam, sem persistir dados pessoais.
- A pessoa pode retirar o consentimento e apagar os dados a qualquer momento em Meus dados/privacidade; retirar interrompe a persistência.

## Entrega condicionada

- **Sem aceite** (ou antes de a interface de aviso/aceite existir): entregam-se leitura, janela, detecção, inserção e visitante, sem gravar dados pessoais. Retomada de leitura (H1.3), marcação e sincronização (H5), versão padrão entre aparelhos (H8.2) e SC-005 só valem para quem aceitou. A preferência de versão só no aparelho (visitante) não é dado da conta e fica fora do aceite.
- **Licenças**: **NVI © Biblica** e **NTLH © SBB**: a autorização de Arthur é do **escopo** (uso interno, sem fins lucrativos) e **não é a licença dos titulares**; a licença escrita é gate obrigatório (ADR 0042). A BLIVRE (CC BY 3.0 BR, confirmada na fonte oficial) fica como versão futura, e entra somente se a validação do arquivo exato for aprovada. A **Almeida 1911 fica fora da importação** por falta de prova de direitos (decisão de Arthur, 2026-12-19); não é requisito de FR-015 nem promessa de entrega.
- **Medição**: SC-002, SC-004, SC-005, SC-008 e o tamanho/tempo com corpus real só são medidos depois do gate respectivo (corpus licenciado; aceite implementado para SC-005). Antes disso, valem apenas as fixtures fictícias.

## Critérios de Sucesso *(obrigatório)*

### Resultados Mensuráveis

- **SC-001**: Em 100% das telas logadas o ícone da Bíblia está no cabeçalho e abre a leitura.
- **SC-002**: Uma pessoa abre a janela de uma referência em até 2 toques e vê o texto em menos de 1 segundo após a primeira carga.
- **SC-003**: Em um conjunto de referências de teste, 100% das válidas viram link e 0% das inexistentes viram link.
- **SC-004**: Depois da primeira carga, 100% das ações de leitura e consulta funcionam sem internet.
- **SC-005**: Uma marcação feita num aparelho aparece em outro em até 1 minuto com conexão, e marcações offline sincronizam em até 1 minuto após a volta da conexão.
- **SC-006**: Nenhuma tela ou cópia de dados de outra pessoa, inclusive de administrador, revela marcações ou posição de leitura (0 vazamentos nos testes).
- **SC-007**: 100% das versões publicadas têm licença, fonte e data registradas e atribuição visível na leitura e na janela; 0 textos sem licença confirmada.
- **SC-008**: Em todo campo de texto de escrita, uma pessoa insere uma referência pelo botão em menos de 30 segundos.

## Premissas

- **Pré-condição de licença**: a licença escrita do titular é condição para incluir o texto de NVI (Biblica) e NTLH (SBB); o release público e a MIT do repositório de origem não bastam. BLIVRE (futura): CC BY 3.0 BR confirmada na release 2018.2.0 (o registro está em [contracts/conteudo-e-licencas.md](contracts/conteudo-e-licencas.md); não adotar 4.0 por declaração de espelho). Almeida 1911: domínio público **não confirmado** para a edição e o uso pretendidos; por isso está fora da importação (decisão de Arthur, 2026-12-19), sem pendência de decisão nesta feature. Nada de texto real entra antes da validação da BLIVRE; os testes usam fixtures originais fictícias.
- O tratamento exato das divergências de numeração entre versões será definido na etapa técnica.
- NVI e ACF só entrariam com autorização formal dos titulares; NTLH e BLPT têm licença restritiva. Todas ficam de fora agora.
- Fora desta funcionalidade: busca por palavra, notas, favoritos em listas, destaque em várias cores, compartilhar versículo, planos de leitura, áudio e comparação lado a lado.
- Marcações e posição usam a conta da pessoa; o histórico de atividades (029) não os registra por serem dados sensíveis.
- O texto bíblico é o mesmo para todos; só marcações, posição e versão padrão são pessoais.
- O app já tem cabeçalho nas telas logadas, páginas públicas de avisos, "Meus dados", registro de dados pessoais e campos de texto de escrita, que esta funcionalidade reaproveita.
