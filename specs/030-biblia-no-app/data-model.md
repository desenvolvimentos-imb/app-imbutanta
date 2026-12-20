# Modelo de dados — Bíblia no app

> **DECISÃO DE ESCOPO (Arthur, 2026-12-19; [ADR 0042](../../docs/decisions/0042-biblia-nvi-ntlh-escopo.md)).** As versões de entrega passam a ser **NVI** e **NTLH**, para **uso interno, sem fins lucrativos**; a **BLIVRE** é só **versão futura** e a **Almeida 1911** segue fora. Fonte técnica: release [`damarals/biblias` v1.0.0](https://github.com/damarals/biblias/releases/tag/v1.0.0) (publicada em 2026-06-12, commit `154a2fd`), assets `NVI.json` (SHA-256 `cdb6561abaf060002334b4b2ab00bbd8a1f448cfc25ee167490bc0cc3e879628`) e `NTLH.json` (SHA-256 `189f042fb52e41a5b92e6428defb1aae0a33a14571c0e9c0cf1085096af18b34`), formato JSON. **Isto é a autorização de Arthur do escopo do projeto, separada da licença dos titulares.** NVI © Biblica e NTLH © SBB; o README upstream diz que traduções fora do domínio público pertencem às editoras e a MIT cobre só o software. A Biblica exige **licença escrita** para app com texto integral ou mais de 500 versículos ([permissões](https://www.biblica.com/permissions/), [uso geral](https://www.biblica.com/general-use-guidelines/); Express Licensing só por parceiros e condições próprias); a SBB ([NTLH](https://www.sbb.org.br/biblia/NTLH/2CO.3), [traduções](https://www.sbb.org.br/traducoes-da-biblia)) detém o copyright da NTLH. **O release público NÃO prova autorização para importar nem hospedar.** **Gate G-NVI-NTLH: nenhum texto de NVI/NTLH é baixado, importado ou publicado sem a licença escrita de Biblica (NVI) e de SBB (NTLH) comprovada; quem obtém é Arthur, pela igreja.** O repositório de código é **público**: nenhum texto ou asset real entra no Git; testes usam só fixtures originais fictícias; o arquivo real, se um dia autorizado, fica em `dados-locais/` (ignorado). Onde este documento ainda diz "BLIVRE" como versão de entrega, valem NVI e NTLH (texto histórico mantido). O corpus passa a ser planejado **no Supabase** (tabela `biblia_versiculos`, fechada e vazia) em vez de arquivos estáticos; a leitura pública/offline fica em aberto (ver [validacao.md](validacao.md)).

> **Decisão de leitura (Arthur, 2026-12-19; fecha T070), de menor exposição:** (1) versão padrão **NVI** (a primeira listada); (2) o texto só chega a **pessoa autenticada**, por **leitura de capítulo no servidor** (uma função/rota que devolve um capítulo por vez, sem listagem em massa); (3) `biblia_versiculos` **permanece sem SELECT direto** para `anon` e `authenticated`; (4) **sem pacote estático público e sem cache público** do texto; (5) **anônimo não acessa texto**, coerente com o uso interno: em páginas públicas a referência aparece como texto comum e a leitura convida a entrar. **Consequências** (revisar T044–T047): sem pacote público não há download de versão para leitura offline sem login nem janela para visitante; o offline, se mantido, só pode guardar capítulos já lidos por pessoa autenticada, em armazenamento privado do aparelho e limpo na saída da conta (a definir em T044). **Formato de origem confirmado** no código do upstream (commit `154a2fd`, `src/exporters/json.py`, verificado por Arthur): lista de livros `{abbrev, chapters: [[texto por versículo]], name}`, que é o formato aceito por `scripts/biblia/importar-corpus.ts`. A execução real segue **bloqueada** só pelo gate de licença escrita de Biblica e SBB.


Desenho para implementação futura; não é migração executada. A BLIVRE só publica após a validação do arquivo exato, e dados pessoais só são guardados com o consentimento específico do B-02 ([plano](plan.md)). Texto bíblico público e dados pessoais nunca compartilham tabela ou cache.

## 1. Catálogo público e arquivos

### Versão e licença

`biblia_catalogos`: tabela de metadados estruturais, sem versículos textuais e sem pessoa.

| Campo | Tipo e regra |
|---|---|
| `versao` | text, chave estável: `nvi` e `ntlh` (versões de entrega, ADR 0042; `blivre-2018-tr` fica como versão futura; mesmo padrão kebab-case) |
| `revisao` | text, identificação imutável da revisão publicada |
| `nome`, `edicao`, `variante` | text não vazio |
| `licenca`, `fonte`, `verificado_em`, `atribuicao` | metadados obrigatórios do pacote aprovado |
| `estrutura` | jsonb validado: livros, ordem, capítulos e conjunto de números/segmentos existentes |
| `publicada` | boolean; só verdadeiro depois do gate de conteúdo |

Escrita exclusivamente por migração/rotina de publicação do mantenedor, nunca pelo app ou `anon`/`authenticated`. Leitura pública só de versões publicadas. A migração de estrutura pode existir vazia; testes inserem catálogos fictícios em ambiente isolado. Validação RPC usa este catálogo confiável, não contagens enviadas pelo cliente. A revisão em banco e o manifesto devem corresponder; preparar catálogo antes de publicar manifesto e manter compatibilidade durante rollout.

Livro tem identificador canônico estável, nome pt-BR, aliases e ordem. Capítulo tem número positivo e conjunto explícito de unidades existentes. Versículo/unidade tem número positivo, segmento opcional e texto simples somente no arquivo estático. Não presumir continuidade nem quantidades iguais entre versões. Atualização que altere numeração exige nova edição/identidade e revisão de migração; não remapear marcações silenciosamente.

Relacionamentos: versão contém livros; livro contém capítulos; capítulo contém unidades. O [contrato de conteúdo](contracts/conteudo-e-licencas.md) define distribuição, integridade e atribuição. O catálogo do banco não contém corpo de texto.

## 2. Estado pessoal

### `biblia_estado_pessoal`

Uma linha por pessoa, criada na primeira sincronização autorizada, não ao visitar página pública.

| Campo | Tipo e validação |
|---|---|
| `pessoa_id` | uuid PK/FK → `perfis.id`, exclusão em cascata |
| `geracao` | uuid gerado no servidor; muda ao limpar os dados |
| `revisao` | bigint não negativo, contador de alterações aceitas por pessoa |
| `versao_padrao` | text nullable, FK lógica ao catálogo publicado; null significa escolha não feita, efetivo a versão padrão do app (provisória NVI) |
| `preferencia_momento`, `preferencia_sequencia`, `preferencia_operacao` | timestamptz, bigint, uuid; todos nulos ou todos preenchidos |
| `posicao_versao`, `posicao_livro`, `posicao_capitulo` | text, text, integer; todos nulos ou referência de capítulo existente |
| `posicao_momento`, `posicao_sequencia`, `posicao_operacao` | relógio próprio da posição; nulos apenas sem posição |

Posição é capítulo, não histórico de leitura ou scroll. Mudar de capítulo atualiza posição após capítulo renderizado; abrir janela não atualiza posição. Escolher versão dentro do leitor preserva livro/capítulo quando existente; ausência gera aviso e seleção explícita, sem gravar posição inexistente. A versão padrão é decisão explícita; uma troca temporária na janela não a sobrescreve. Ao retomar posição, prevalece a versão gravada nela; novas consultas usam a preferência.

### `biblia_marcacoes`

| Campo | Tipo e validação |
|---|---|
| `pessoa_id` | uuid FK → estado pessoal, cascade |
| `versao`, `livro`, `capitulo`, `versiculo` | identidade canônica válida no catálogo |
| `marcada` | boolean; false é tombstone, não linha publicável |
| `momento` | timestamptz do momento da ação corrigido no aparelho |
| `sequencia` | bigint não negativo para desempate |
| `operacao_id` | uuid estável no reenvio |
| `revisao` | bigint atribuído pelo servidor para sincronização |

PK composta `(pessoa_id, versao, livro, capitulo, versiculo)`. A cor é única, definida por token visual, sem coluna de preferência de cor. Se um número tiver segmentos, o destaque cobre todos os segmentos daquele número na versão; não transfere para outra versão. Índice `(pessoa_id, revisao, versao, livro, capitulo, versiculo)` para sincronizar e PK para lookup de capítulo.

Estado da marca: ausente → marcada; marcada → desmarcada com tombstone; desmarcada → marcada se a nova operação vencer. Não remover tombstones por prazo arbitrário, pois aparelho antigo poderia reenviar marca; exclusão total remove tudo e troca geração. Não armazenar log de todos os toques.

## 3. Referências editoriais

`ReferenciaSolicitada`: livro canônico e lista ordenada de trechos `{capitulo, inicio, fim}`; início/fim ausentes significam capítulo inteiro. Novo livro começa outra referência. `ReferenciaResolvida`: unidades encontradas e faltas por versão, mantendo pedido original e ordem dos trechos.

`AnotacaoDeReferencia`: `id` UUID, `tipo` (`referencia` ou `ignorar`), `inicio`, `fim`, `texto_esperado`, `referencia` apenas no tipo explícito. Intervalos são offsets UTF-16 no texto original do campo, semiabertos; mesma convenção de `selectionStart/selectionEnd`. Cada conjunto declara `esquema = 1` e revisão do campo. Não persistir HTML, texto bíblico nem pessoa visitante.

Armazenar anotações junto do campo: propriedade opcional `referencias_biblicas` nos blocos JSON; coluna JSONB `referencias_biblicas` mapeada por campo nas linhas com strings independentes. Default vazio preserva conteúdo antigo. Não usar uma tabela polimórfica global. Pergunta, explicação reservada e alternativas do quiz preservam exatamente a fronteira de leitura original: não colocar explicações/gabarito em metadados públicos.

Salvar texto/anotações na mesma transação, sob revisão otimista existente ou nova revisão do conteúdo. Mudança concorrente rejeita o salvamento obsoleto; cliente antigo que modifica texto sem metadados limpa anotações desse campo. Metadados inválidos enviados pelo cliente são rejeitados; conteúdo antigo inconsistente é mostrado como texto comum, sem link enganoso. Toda coluna nova deve ser classificada no registro de dados pessoais conforme o campo de origem. Supressão pertence ao conteúdo, não a uma preferência do leitor.

## 4. Dados no aparelho

| Armazenamento | Chave/valor | Ciclo de vida |
|---|---|---|
| IndexedDB público | versão/revisão/livro/capítulo → unidades; manifesto, índice, créditos, progresso do download | reutilizável entre contas; pronto só após conferência completa |
| Cache API | shell neutro, CSS/JS permitidos, recursos públicos necessários | versionado por build; nunca HTML/RSC privado ou API pessoal |
| IndexedDB pessoal | pessoa/geração → estado, marcações, revisão recebida, calibração de relógio | somente conta local ativa; limpar na saída/troca e mudança de geração |
| Fila pessoal | pessoa/geração/operação → alvo, valor, momento, sequência, tentativas | gravar atomicamente com efeito local; remover só após confirmação/superação ou descarte por exclusão |
| Preferência visitante | chave local de versão, sem pessoa nem marcações | só aparelho; nunca anexar automaticamente a uma conta |

Fila não contém token de sessão; sincronização usa cliente Supabase existente no momento do envio. Se IndexedDB falhar, não apresentar marcação como salva: informar indisponibilidade e permitir tentar novamente. Credenciais e senhas não entram em nenhum desses registros.

## 5. Exclusão, exportação e classificação

`biblia_limpar_meus_dados` remove marcações e tombstones, zera posição/preferência/relógios e troca geração, numa transação com lock da linha pessoal. A linha técnica com nova geração/revisão permanece para impedir ressurreição, sem referências de leitura. Excluir conta remove também essa linha. Navegadores offline só apagam cópias ao reconectar; a interface deve explicar isso antes da confirmação, sem alegar apagamento instantâneo.

| Dado | Classificação e cópia |
|---|---|
| Marcações ativas, versão, livro, capítulo, versículo e momento | Sensível; entra na seção Bíblia |
| Tombstone e referência retida para sincronização | Sensível; entra na cópia estruturada como desmarcação retida, com explicação na tela/arquivo de leitura |
| Posição e versão padrão explicitamente escolhida | Sensível; entram na cópia e na tela |
| Valor padrão do app quando não houve escolha | Mostrar como padrão do app, não preferência coletada |
| Pessoa, geração, revisão, IDs de operação e sequências | Controles técnicos relacionados à pessoa; classificar todas as colunas e justificar exclusão da cópia legível |
| Fila ainda não enviada | Sensível e apenas local; informar que a cópia do servidor não a inclui; oferecer sincronizar antes de exportar |
| Corpus e catálogo | Sem dados pessoais; licença própria |

Atualizar em um mesmo PR futuro `src/lib/meus-dados/{registro,tipos,documento,secoes}.ts`, `meus_dados()` por nova migração, página `(titular)/meus-dados` e `(legal)/privacidade`. As tabelas pessoais entram em `COBERTURA` como `nao_registrada` pelo sigilo; catálogo não registrado por ser apoio sem pessoas. Nenhum gatilho do histórico sobre essas tabelas e nenhuma ação explícita de marcação, leitura, preferência ou limpeza. Metadados editoriais acompanham a política do conteúdo original, sem registrar valores antes/depois nem criar log de leitura.


## Corpus no Supabase (ADR 0042)

`biblia_versiculos (versao, revisao, livro, capitulo, numero, texto)`, chave composta nos cinco primeiros; `texto` 1 a 5000 caracteres. **Fechada e vazia**: RLS ligada sem política (nem `anon` nem `authenticated` leem), escrita só por `service_role` na rotina local `scripts/biblia/importar-supabase.ts`, que exige a autorização escrita registrada. Sem FK para `biblia_catalogos` (a importação pode vir antes da publicação do catálogo, que continua só por migração e traz `estrutura` sem texto). Não é dado pessoal; fica fora do histórico (`nao_registrada`) e do registro de dados pessoais. Segmentos de versículo (letras) não existem no JSON de origem assumido: `numero` é a posição no capítulo.
