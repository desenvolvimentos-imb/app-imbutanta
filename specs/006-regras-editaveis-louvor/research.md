# Pesquisa e Decisões: Regras Editáveis do Ministério de Louvor

Nenhum item ficou "a esclarecer" no Contexto Técnico: a stack e as convenções vêm da 001–005. Esta
pesquisa registra as decisões de desenho novas, e **o que a leitura do código da 005 revelou** (as
três primeiras decisões nascem disso). Formato: Decisão, Justificativa, Alternativas.

## O que o código da 005 já tem e o que falta

| Já existe | O que falta para esta funcionalidade |
|-----------|--------------------------------------|
| Tabela `regras_ministerio` (tipo, classificação, parâmetros, ordem, ativa) e as 12 regras padrão do Louvor | Versões (vigente, em edição, histórico) e observação da regra |
| `lerRegra` (Zod) valida os parâmetros de cada tipo; `descreverRegra` gera o texto em português | Um catálogo que também descreva **formulário, limites, "afrouxar", essencial e prompt** |
| Motor puro (`gerar`, `verificar`, `relatorio`, `conferencia`) que recebe `dados.regras` | O motor **ignora** o campo `classificacao` (só o rótulo da tela o usa) e entende **uma** regra por chave (por exemplo, um único limite por função, o do Vocal 3) |
| `salvar_geracao` atômica, com versão do retrato das escalas | Registrar a versão das regras usada |
| Funções SQL só para gestor, sem política de leitura direta | Funções de edição, publicação, histórico, restauração |

<a id="decisao-1"></a>
## Decisão 1: Versões em `versoes_regras`; vigente = maior número publicado

- **Decisão**: nova tabela `versoes_regras` (por ministério): uma linha por versão. Versão **publicada**
  tem `numero` (1, 2, 3...), `publicada_em`, `publicada_por` e `nota`. A **versão em edição** é a linha
  **sem número** (no máximo uma por ministério, garantida por índice parcial) e guarda `base_numero`
  (a vigente no momento em que a edição nasceu). A **vigente** é a publicada de **maior número**, sem
  ponteiro nem coluna "vigente" para manter sincronizada. As regras ficam em `regras_ministerio`, que
  ganha `versao_id`, `observacao`, `essencial` e `revisao`; a unicidade do código passa a valer
  **por versão**. As regras atuais de cada Louvor viram a **versão 1**, por migração.
- **Justificativa**: publicar vira "dar número a uma linha" em uma transação, e restaurar vira "copiar
  as regras de uma versão para uma linha nova", sem partes móveis. Sem ponteiro, não existe estado
  inconsistente do tipo "o ponteiro aponta para uma versão que não é a mais recente". A tabela atual
  é **evoluída** (e não substituída) para que as funções da 005 continuem lendo "regras ativas" com
  uma pequena mudança de filtro.
- **Alternativas**: (a) coluna `vigente boolean` ou ponteiro no ministério: duas escritas a manter
  coerentes e um estado impossível a mais para testar; rejeitada. (b) guardar cada versão como **um
  único JSON** do conjunto: simples de copiar, mas perde as restrições do banco por regra (código
  único, FK) e dificulta a edição concorrente por regra; rejeitada. (c) tabela nova de regras e
  apagar `regras_ministerio`: mais migração de dados e funções reescritas do que o necessário;
  rejeitada.

<a id="decisao-2"></a>
## Decisão 2: Catálogo único de tipos no app; validação do conteúdo no app (risco aceito)

- **Decisão**: um arquivo, `src/lib/louvor/tipos-regra.ts`, descreve cada **chave de regra** (tipo
  e variante ou escopo, por exemplo "limite de participações por função"): rótulo e explicação em
  português, campos (nome, rótulo, ajuda, tipo, limites, opções), esquema Zod, classificações
  permitidas, se é **essencial** e por quê, se admite **mais de uma regra**, como **descrever** a regra
  em texto, como **comparar** dois valores e dizer se um é mais **frouxo** (afrouxar), e um exemplo
  para o prompt. Dele saem: o formulário, a validação, o texto da regra, as diferenças legíveis, o
  aviso de consequência e o prompt. O `regras.ts` da 005 (esquemas e `descreverRegra`) é absorvido ou
  reaproveitado pelo catálogo, sem duplicar.
- **Justificativa**: RF-013 exige que o texto corresponda sempre ao que o programa executa. A única
  forma de garantir isso é haver **um** lugar onde o tipo é definido. É também o ponto onde um tipo
  novo (desenvolvimento) é acrescentado no futuro.
- **Risco aceito**: o banco recebe o conteúdo em JSON e confere só o formato geral (tipo e
  classificação válidos, objeto). Quem chamasse a função SQL **diretamente**, sendo líder do Louvor,
  poderia gravar parâmetros inválidos e publicá-los. Consequência contida: o motor **recusa regra mal
  formada** com erro claro (`ErroRegra`, já existente) e o líder restaura a versão anterior; ninguém
  além do próprio líder é afetado e nenhum dado de pessoa é exposto. Para reduzir a janela, a
  publicação recebe a `revisao` da versão que o app validou e o banco recusa se mudou (Decisão 6).
- **Alternativas**: (a) repetir as validações em PL/pgSQL: segunda fonte da verdade e custo dobrado
  por tipo; rejeitada (a 005 já decidiu o mesmo para o gerador). (b) validar por esquema JSON no
  banco gerado do Zod: dependência e complexidade novas; rejeitada por YAGNI.

<a id="decisao-3"></a>
## Decisão 3: A classificação passa a valer só nos limites de participações

- **Decisão** (escolha do mantenedor em 2026-12-01, opção "só onde faz sentido"): o motor passa a ler
  a classificação das regras de **limite de participações** (por pessoa e por função):
  - **obrigatória** = **teto rígido**: o gerador nunca o ultrapassa (a vaga fica em aberto e a
    limitação é registrada) e a conferência trata a ultrapassagem como violação;
  - **preferência** = busca o limite, mas pode ultrapassá-lo nas condições do parâmetro
    `pode_ultrapassar_para` (vaga principal, Áudio mínimo), com a participação acima do limite
    justificada no relatório (comportamento atual do limite mensal).
  Os demais tipos têm **classificação fixa**, mostrada na tela com a explicação (por exemplo, "a
  composição vocal é sempre obrigatória: sem ela a geração não sabe o que nunca violar"). O catálogo
  guarda as classificações permitidas por tipo.
- **Matriz inicial**:

  | Chave da regra | Classificações permitidas | Padrão | Essencial |
  |----------------|---------------------------|--------|-----------|
  | `elegibilidade` | obrigatória | obrigatória | sim |
  | `composicao_sexo` | obrigatória | obrigatória | sim |
  | `excecao_acumulo` ("uma função por culto") | obrigatória | obrigatória | sim |
  | `dependencia_pessoas` | obrigatória | obrigatória | sim |
  | `prioridade_preenchimento/ordem_de_conflito` | obrigatória | obrigatória | sim |
  | `limite_participacoes/funcao` (ex.: Vocal 3) | obrigatória ou preferência | obrigatória | não |
  | `limite_participacoes/pessoa` (limite mensal) | obrigatória ou preferência | preferência | não |
  | `prioridade_preenchimento/equilibrio`, `/audio`, `/instrumento_antes_audio`, `/dependente_no_audio` | preferência | preferência | não |
  | `afinidade_familiar` | preferência | preferência | não |

- **Essenciais**: as quatro obrigatórias que o motor **exige** (`interpretarRegras` já recusa gerar sem
  elas) e a ordem de conflito. Podem ter parâmetros ajustados dentro do catálogo (por exemplo,
  composição 2 + 1 → 1 + 2; máximo de vagas por culto 1 → 2), mas **não** ser desativadas. As demais
  podem ser desativadas (o motor já trata a ausência como "não buscar" ou "sem limite").
- **Justificativa**: é onde o conceito faz sentido sem reescrever o gerador (741 linhas) e o
  verificador. A mudança é pequena e localizada: o limite rígido reaproveita o filtro de candidatos
  que o limite máximo da restrição do mês já usa ([motor-regras.md](contracts/motor-regras.md)).
- **Consequência para a spec**: RF-006 e RF-012 e os cenários de classificação passam a valer "nos
  tipos em que a classificação pode ser trocada"; a tela explica por que os demais são fixos
  (ajuste feito na spec junto deste plano).
- **Alternativas**: (a) todos os tipos com as duas classificações: exige modelar "composição vocal
  como preferência" (custo na otimização), reescrever grande parte do gerador e arriscar o
  determinismo e a propriedade "nunca viola obrigatória"; rejeitada. (b) classificação só como
  rótulo: contradiz RF-013 e engana o líder; rejeitada.

<a id="decisao-4"></a>
## Decisão 4: Limite por função vira lista; é o único tipo que admite regra nova

- **Decisão**: o motor (`ParametrosMotor.vocal3`, um único limite por função, ligado ao Vocal 3) passa
  a `limitesPorFuncao`, uma **lista**. Cada item tem função, máximo por mês, vagas que a pessoa com
  essa função não ocupa, se a vaga da função é **opcional** (vaga vazia não é limitação) e a
  classificação. O comportamento atual do Vocal 3 é exatamente o item padrão `vocal3_complementar`
  (`vaga_opcional: true`). Os parâmetros novos têm valor **padrão que reproduz a 005**, para que as
  regras já gravadas continuem válidas sem reescrever dados. Os textos do relatório e da conferência
  deixam de citar "Vocal 3" fixo e passam a citar a função da regra.
- **Por que**: com as 12 regras padrão, **todas** as chaves do catálogo estão ocupadas e o motor só
  usa **a primeira** regra de cada chave; sem generalizar algum tipo, "criar regra nova" (História 2)
  nunca seria possível. O limite por função é o caso que a spec cita e o mais útil ("a função Y só
  pode ser exercida N vezes por mês"). Todos os outros tipos continuam com **uma** regra por
  ministério e a tela recusa a segunda com a explicação "edite a existente".
- **Efeitos colaterais tratados**: (1) o código da violação deixa de ser fixo
  (`vocal3_complementar`) e passa a ser o **código da regra**; (2) a restrição `check` de
  `excecoes_do_lider.regra` (só dois códigos) é substituída por conferência na função
  `registrar_excecao_lider` (o código precisa ser de uma regra **obrigatória** de limite por função
  ou "uma função por culto" da versão vigente); (3) `REGRAS_ACEITAVEIS` da conferência e
  `REGRAS_COM_AVISO` do aviso de edição passam a ser calculados a partir das regras, não de uma lista
  fixa.
- **Teste de equivalência** (rede de segurança): antes de alterar o motor, grava-se a saída dele para
  as 300 situações do teste de propriedade e para os cenários existentes; depois da mudança, com as
  regras padrão, a saída tem de ser **idêntica**.
- **Alternativas**: (a) generalizar também composição, áudio, acúmulo: custo muito maior sem pedido
  da spec; rejeitada (registrada como evolução futura, junto de tipos novos). (b) não permitir regra
  nova: contradiz a História 2 e a definição de "criar"; rejeitada.

<a id="decisao-5"></a>
## Decisão 5: O teste de regras é o próprio motor rodando duas vezes, em memória

- **Decisão**: a ação do servidor lê **uma vez** o retrato do mês (a mesma função `ler_dados_louvor`
  da geração), lê as regras da versão em edição (`ler_regras_edicao`), valida o pedido com
  `validarPedido`, e roda `gerar` duas vezes, trocando só `dados.regras`. O resultado de cada uma vira
  limitações e relatório (`relatorio.ts`); `comparar-resultados.ts` destaca vagas que passaram a ser
  preenchidas ou a ficar em aberto e pessoas cuja participação mudou. **Nenhuma** função de escrita é
  chamada: não há escalas, nem `geracoes_escala`, nem limitações, nem exceções.
- **Dados do teste**: os mesmos para as duas execuções: cadastros de apoio, restrições do mês já
  registradas e escalas existentes do mês; **sem** lista de ministros (o motor sugere de forma
  equilibrada, igual nos dois lados). O resultado vive só na resposta da tela e se perde ao sair.
- **Justificativa**: o motor é puro e determinístico (ADR 0009), então "testar" é naturalmente
  "rodar em memória", com a garantia de que o teste mostra exatamente o que a geração faria.
- **Alternativas**: gravar o teste em tabela temporária (escrita sem necessidade, e arriscaria
  confundir com a geração real); rejeitada.

<a id="decisao-6"></a>
## Decisão 6: Publicação e restauração atômicas, com trava do ministério e duas revisões

- **Decisão**:
  - Toda função de escrita sobre versões **trava a linha do ministério** (`for update`), como o
    `salvar_geracao` da 005, e portanto duas publicações simultâneas se enfileiram.
  - `publicar_edicao` recebe a `revisao` da versão em edição que o app validou. Se mudou desde então,
    recusa (`versao_editada`): o app valida de novo. Se a vigente atual tem número diferente de
    `base_numero`, devolve `base_mudou` **sem publicar** e só publica quando o app confirma
    (`p_confirmar_base_mudada`) depois de o líder ver as diferenças. A numeração é `max(numero) + 1`
    do ministério, sob a trava, e o índice único `(ministerio_id, numero)` é a última barreira.
  - `salvar_regra_edicao` recebe a `revisao` da **regra** que a tela mostrava; se mudou, recusa
    (`regra_alterada`) e a tela pede para recarregar (RF-016). Cada escrita incrementa a revisão da
    regra e a da versão.
  - `restaurar_versao` e `substituir_edicao` (importação) criam ou **substituem** a versão em edição
    e só substituem uma edição existente com `p_confirmar_substituir`.
- **Justificativa**: reaproveita o padrão de trava e de "versão do retrato" que a 005 já testou. Duas
  revisões porque a spec pede aviso por **regra** (RF-016) e a publicação precisa saber se o que foi
  validado é o que será publicado (RF-011).
- **"Base mudou" não mescla**: o app mostra as diferenças entre a edição e a vigente atual e pede
  confirmação; publicar então **substitui** a vigente pelo conteúdo da edição (a premissa da spec).
- **Alternativas**: bloqueio otimista só por número da versão (recarregar por qualquer alteração
  alheia); rejeitada por atrapalhar mais do que protege. Mesclagem automática: complexa e fora do
  escopo.

<a id="decisao-7"></a>
## Decisão 7: A geração registra a versão das regras e é recusada se elas mudarem no meio

- **Decisão**: `ler_dados_louvor` devolve também `versao_regras` (id, número, data) e as regras
  **da vigente**. `salvar_geracao` ganha `p_versao_regras`; sob a trava, se a vigente já não for essa,
  recusa com `regras_desatualizadas` ("As regras mudaram enquanto você gerava. Gere de novo."). Quando
  grava, `geracoes_escala.versao_regras_id` guarda a versão. `ler_ultima_geracao` devolve número e
  data. A conferência e o relatório mostram a vigente.
- **Justificativa**: sem isso, uma publicação durante a geração faria o banco registrar a versão
  **nova** para escalas feitas com a **antiga**. O padrão é o do `p_versao` (retrato das escalas).
- **Implantação**: `salvar_geracao` muda de assinatura (um parâmetro obrigatório a mais), então a
  versão antiga da função é removida na migração e o app novo passa a chamar a nova. Entre a
  aplicação da migração (merge) e o deploy do app há uma janela curta em que a geração falharia com
  mensagem de erro, sem dados parciais; aceitável para um ministério e documentada no ADR 0011.
- **Alternativas**: gravar "a vigente de agora" (mente sobre a origem); parâmetro opcional (permite
  voltar ao comportamento sem conferência); ambas rejeitadas.

<a id="decisao-8"></a>
## Decisão 8: Arquivo de regras: JSON estrito, validado pelo catálogo, sem dados de pessoas

- **Decisão**: formato descrito em [arquivo-regras.md](contracts/arquivo-regras.md): objeto com
  `formato` (identificador fixo), `versao_formato` (inteiro, hoje 1) e `regras` (lista). Cada regra
  tem `codigo`, `tipo`, `classificacao`, `parametros`, `ordem`, `ativa` e `observacao`. **Esquemas
  estritos** (campo desconhecido é recusado), parâmetros validados pelo catálogo, funções conferidas
  com as funções ativas do ministério, códigos únicos, tamanho máximo (100 KB) e no máximo 60 regras.
- **Dados de pessoas**: (1) o formato não tem campo para pessoa e campos extras são recusados;
  (2) os parâmetros só aceitam números, opções fixas e **nomes de funções existentes**; (3) o único
  texto livre é a `observacao` (até 500 caracteres), conferida contra os nomes dos participantes do
  ministério: palavra inteira com 4 ou mais letras, sem acento nem caixa, que coincida com **uma
  palavra de nome de participante** (e que não seja nome de função) é recusada, na tela e na
  importação. Limite conhecido: a conferência reduz o risco, mas não detecta apelidos nem nomes que
  não estejam cadastrados.
- **Entrada pelo navegador**: o líder cola o texto ou escolhe um arquivo; o **navegador lê** o
  arquivo e o coloca na caixa de texto. O servidor recebe só texto. Sem Storage, sem upload, sem
  limite novo a monitorar.
- **Alternativas**: aceitar campos extras e ignorá-los (a IA poderia inserir dados de pessoas sem o
  líder notar); upload para o Storage (serviço e limite novos sem necessidade). Ambas rejeitadas.

<a id="decisao-9"></a>
## Decisão 9: O prompt é gerado do catálogo

- **Decisão**: `prompt-ia.ts` monta o texto em português a partir de (a) um modelo fixo de contexto e
  instruções, (b) a lista de tipos do catálogo, com parâmetros, valores permitidos e um exemplo de
  cada, e (c) o arquivo de regras. Termina com um espaço marcado
  (`>>> ESCREVA AQUI O QUE VOCÊ QUER MUDAR <<<`). Só entram no prompt chaves de regra do catálogo,
  então ele **nunca** descreve um tipo que o app não executa.
- **Aviso**: a tela de exportação avisa, antes do botão, que o texto será levado a uma IA externa e que
  não se deve acrescentar nomes de pessoas.
- **Alternativas**: texto escrito à mão e versionado no repositório (desatualiza quando o catálogo
  muda); rejeitada.

<a id="decisao-10"></a>
## Decisão 10: Diferenças em texto legível, geradas por campo do catálogo

- **Decisão**: `diferencas.ts` compara dois conjuntos (por código) e devolve, por regra, a situação
  (**criada**, **alterada**, **desativada**, **ativada**, **inalterada**) e uma lista de mudanças em
  texto, como "limite preferido de participações por pessoa no mês: de 2 para 3" e "classificação:
  de preferência para obrigatória". Os rótulos e a formatação de cada valor vêm dos campos do catálogo.
  A mesma função serve ao histórico (versão × anterior), à publicação com base mudada (edição ×
  vigente atual) e à importação (arquivo × edição ou vigente). Regra ausente no outro lado aparece como
  **desativada**, nunca some.
- **Aviso de consequência**: quando a mudança desativa ou afrouxa uma regra obrigatória, a lista traz
  também a explicação em linguagem simples definida no catálogo (por exemplo, "a geração poderá
  escalar a mesma pessoa em duas vagas no mesmo culto").
- **Alternativas**: mostrar JSON cru (contra a spec); comparação só no banco (sem como gerar o texto
  em pt-BR a partir do catálogo). Rejeitadas.

<a id="decisao-11"></a>
## Decisão 11: Códigos de regra novos gerados pelo app; nunca reutilizados

- **Decisão**: o código de uma regra criada pela tela é gerado pelo servidor a partir da chave do tipo
  mais um número (`limite_funcao_1`, `limite_funcao_2`...), **único entre todas as versões do
  ministério** (não reaproveita nem o de uma regra desativada ou de versão antiga). No arquivo
  importado, uma regra nova precisa trazer um código no formato `^[a-z][a-z0-9_]{1,59}$` ainda não
  usado **em nenhuma versão**; trocar o tipo de uma regra existente mantendo o código é recusado.
- **Justificativa**: o código é o que liga uma regra à sua versão anterior (diferenças e histórico) e
  o que as limitações e exceções do líder citam; reaproveitá-lo misturaria histórias diferentes.

<a id="decisao-12"></a>
## Decisão 12: Migração dos dados da 005 e relação com `ministerio_tem_geracao`

- **Decisão**: uma migração (nova; a de regras padrão da 005 **não** é editada) cria `versoes_regras`,
  copia as regras existentes de cada ministério para a **versão 1** (publicada, `publicada_por` nulo,
  nota "Regras iniciais"), acrescenta as colunas, troca a unicidade do código para por versão e marca
  as cinco regras essenciais. Em seguida, **substitui** as funções que liam "regras ativas do
  ministério" (`listar_regras`, `ministerio_tem_geracao`, `exigir_ministerio_com_regras`,
  `ler_dados_louvor`, `semear_regras_louvor` e o gatilho) para lerem só a **vigente**. A função de
  semeadura passa a criar a versão 1 completa quando um ministério Louvor nasce ou é reativado.
- **Garantias**: idempotente; nenhum dado de pessoa; ministério sem regras continua sem geração
  (`geracao_sem_regras`). O teste de integração `louvor-regras-padrao` passa a conferir que a
  constante `REGRAS_PADRAO_LOUVOR` é igual à **versão 1** do banco.
- **Alternativas**: editar a migração da 005 (proibido pela constituição 1.3.0); deixar duas fontes
  (`regras_ministerio` antiga e a nova) em paralelo (rejeitada: divergência certa).

<a id="decisao-13"></a>
## Decisão 13: Telas

- **Decisão**: a tela **Regras do Louvor** (`/louvor/regras`) continua sendo o ponto de entrada e passa
  a mostrar a vigente e a edição; as ações levam a telas próprias, uma por tarefa (editar, nova,
  testar, publicar, histórico, exportar, importar), cada uma pequena e com um único objetivo, o que
  funciona bem no celular. Detalhes em [rotas.md](contracts/rotas.md).
- **Alternativas**: uma tela única com abas e diálogos (mais difícil de tornar acessível e de testar);
  rejeitada.

## Sobre "ordem" e "reordenar prioridades"

A spec fala em reordenar a lista de prioridades em caso de conflito. No modelo atual isso é o parâmetro
`ordem` da regra essencial `ordem_de_conflito` (lista de termos, com "regras obrigatórias" sempre em
primeiro), editado por botões "subir/descer" no formulário dessa regra. Já o campo `ordem` de cada
regra (posição na lista) só define a **ordem de exibição**; não há tela para reordenar essa lista (o
arquivo de regras traz o campo e a importação pode alterá-lo). Regras novas entram no fim.
