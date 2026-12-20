# Contrato de referências, edição e interface

## Rotas e acesso

- `/biblia`: leitura completa autenticada no grupo `(titular)`, sem exigir aprovação da conta. Usa sessão já existente; online, nenhum indicador local concede acesso. URL aceita parâmetros canônicos `versao`, `livro`, `capitulo` e `versiculo` opcional para foco; validar todos e não aceitar destino externo. Sem parâmetros válidos, retomar posição; sem posição, começar no primeiro livro/capítulo da versão padrão. Parâmetro inválido mostra mensagem de referência indisponível, sem salvar nova posição.
- “Abrir na Bíblia” leva ao primeiro trecho da referência e destaca o alvo visualmente, sem criar marcação pessoal. Outros trechos continuam discriminados na janela.
- Ícone “Bíblia” fixo no cabeçalho de `CabecalhoApp`, `CascoSimples` para titular e telas autenticadas de `(situacao)`. Cobrir também telas logadas com casco próprio/impressão por ação de tela oculta apenas na mídia impressa. Mapear rota em `lib/navegacao/definicao.ts` e forma de leitura em `forma-esqueleto.ts`, sem sexto destino na navegação principal nem `loading.tsx`.
- Visitante consulta só texto já público. “Abrir na Bíblia” oferece “Entrar para abrir a Bíblia”; não abre leitura completa. Janela de visitante não oferece destaque; tentativa de ação por teclado/chamada direta também não marca e convida a entrar.
- Sem internet, shell neutro da Bíblia funciona apenas com sessão local previamente estabelecida e download completo; `/biblia/conteudo/` e shell público têm exceção explícita no Proxy, sem renovar sessão nem incluir cookies. `/biblia` online e RPCs pessoais permanecem autenticados. O shell não contém perfil, dados privados ou autorização de servidor.

## Reconhecimento

Gramática aceita nome/alias de livro, espaço, capítulo positivo, opcional separador `.` ou `:` e versículo/intervalo crescente com `-`. `;` separa trechos; livro omitido herda o livro anterior apenas no mesmo grupo. Novo livro inicia outro link. Capítulo sem versículos seleciona capítulo inteiro. Espaçamento e caixa são normalizados para análise, preservando texto exibido.

| Entrada | Resultado |
|---|---|
| `Jo 3.16` / `João 3:16` | Um link para um versículo |
| `Jo 3.16-18` | Um link, três números em ordem quando existentes |
| `Rm 8.1-4; 12.1` | Um link com dois trechos separados |
| `Jo 3.16; Mt 5.3` | Dois links independentes |
| `Is 53` | Link para capítulo inteiro |
| `Is`, `Am`, `Mc` sem capítulo | Texto comum |
| `Jo 99:1` | Texto comum quando capítulo não existe no catálogo |
| `Jo 3.16-60` | Link se há parte existente; janela lista faltas |
| `Mc2` / `abcJo 3.16` / trecho de URL | Texto comum; separação de livro e capítulo obrigatória |
| `Joao 3:16`, `Genesis 1`, `Isaias 53` | Aliases sem acento aceitos |
| `João 3:18-16` / números zero/negativos | Texto comum |

Dicionário inicial cobre nomes pt-BR e abreviações usuais dos livros das versões publicadas e das fixtures de teste, inclusive livros numerados. Erros aceitos são lista fechada: omissão de acentos e alias `Joao`, `Genesis`, `Exodo`, `Isaias`, `Corintios`, `Tessalonicenses`; não adivinhar palavras. Intervalo entre capítulos com hífen não pertence à gramática inicial: usar grupos separados por `;`. Testes enumeram todos os aliases, fronteiras Unicode e combinações aceitas.

Analisador linear, sem regex de retrocesso ilimitado: texto máximo segue limite do campo existente; por referência, até 20 trechos, número até 999 e extensão textual até 512 caracteres. Ao ultrapassar limite, preservar como texto sem travar a página. Janela renderiza capítulo com rolagem, sem truncar silenciosamente versículos. A validação usa números explícitos do catálogo, não constantes aproximadas.

Texto automático só vira link se existir ao menos um trecho em catálogo publicado. Ao trocar versão, resolver novamente e informar faltas sem substituir números. Overlaps dos trechos são mantidos por grupo para preservar o pedido; não colapsar referências diferentes sem avisar. Conteúdo bíblico exibido dentro do próprio leitor não passa novamente por detecção.

## Edição, inserção garantida e desfazer

Botão “Incluir referência” ao lado de cada campo de prosa; abre seletor livro → capítulo → início/fim de versículos, incluindo capítulo inteiro. Usar catálogo validado; intervalo inválido não confirma. Inserir no cursor ou substituir seleção, devolver foco e respeitar limite do campo. Operação gera texto legível e anotação `referencia` com alvo canônico: o renderizador usa o alvo explicitamente, independente do reconhecimento automático do rótulo. Texto sem versão fixa é resolvido na preferência do leitor.

Na prévia do autor, cada referência automática tem ação “Manter como texto”. Ela salva anotação `ignorar` daquele trecho, junto ao conteúdo. Todos os leitores passam a ver texto comum, inclusive na página pública. É possível remover a supressão ou inserir novamente pelo seletor. Anotação explícita e supressão nunca se sobrepõem; a última decisão editorial substitui a anotação anterior do mesmo intervalo.

Offsets são do texto original, em UTF-16. O parser Markdown existente deve expor mapeamento dos intervalos da fonte para nós renderizados; títulos, negrito e listas preservam esse vínculo. O botão não permite inserir por dentro de URL, link existente ou delimitador incompleto. Alteração antes de uma anotação desloca offsets; alteração depois a mantém; edição que intercepta o trecho remove a anotação afetada e recalcula somente detecção automática. Corte/cola entre campos leva texto simples; para link explicitamente garantido, usar seletor no destino. Não prometer preservar metadados em clipboard de texto puro.

No servidor, conferir revisão, limites, ausência de sobreposição e `texto_esperado === texto.slice(inicio, fim)`, e validar alvo canônico. Não aceitar HTML/JavaScript, URLs arbitrárias ou “ignore tudo” fora do trecho. Ao salvar sem metadados por cliente antigo, invalidar anotações dos campos alterados. Exibição de registros anteriores sem anotações continua com detecção normal.

## Cobertura de textos

A integração é por renderizador e adaptador de campo, não por script que modifica todos os nós do DOM. A tabela é inventário inicial de famílias a cobrir; na implementação, conferir os pontos reais de entrada/saída e criar registro de cobertura verificável, inclusive campos adicionados desde este plan.

| Família | Campos e superfícies | Integração prevista |
|---|---|---|
| Avisos, inclusive públicos | título, corpo, legendas exibidas, cartões e prévias | `EditorTexto`, `TextoAviso`, formulários e leitura de avisos |
| Estudos | título, resumo, blocos textuais, títulos e legendas | `FormularioEstudo`, `BlocoTextoEditor`, `TextoEstudo`, `EditorBlocos` |
| Agenda | título, descrição, local em texto livre, mensagem da ocorrência | `FormularioEvento`, páginas e cartões de agenda |
| Trilhas | título, descrição e textos dos passos | `FormularioTrilha`, leitura e cartões |
| Quiz | pergunta, alternativas e explicação somente onde já autorizada | `PerguntaEditor`, editores e renderizadores de quiz; preservar segredo do gabarito |
| Escalas e disponibilidade | evento/rótulo, observação, mensagem, motivo da resposta | `FormularioConsulta`, `FormularioResposta`, `BotoesResposta`, formulários/leitura das áreas |
| Ministérios e Louvor | nomes/rótulos livres, descrições, notas de regras e publicação | formulários da área, `FormularioRegra`, `FormularioRegraNova`, `PublicarRegras` |
| Conta e demais prosa editável | nomes, rótulos de aparelhos e demais campos livres persistidos | adaptar `Campo` com suporte opt-in explícito e classificar todos os usos; mesmo controle de acesso do campo |
| Texto estático e gerado | ajuda, mensagens, notificações dentro do app e leitura legal | renderizador comum onde houver texto visível; não inserir controles dentro de botões/links existentes |

Campos semanticamente estruturados (senha, email, telefone, URL, data, horário, número, código de acesso, arquivo JSON/importação e filtros de busca) não são escrita de conteúdo: manter tipo/validação, sem inserir referências neles. Esse é o recorte técnico explícito de FR-012; nenhum campo de prosa pode ser omitido apenas por não usar `EditorTexto`. Acessibilidade textual não interativa (`alt`, `aria-label`, título do documento) permanece texto simples; a legenda visível equivalente pode receber links. Exportações/ICS/push mantêm texto simples, pois não são telas interativas do app.

Nunca aninhar link dentro de link, botão ou label. Cartão cujo título/corpo ganha referências deve separar a ação “Abrir” da região de texto. Preservar links HTTP(S)/mailto existentes e não detectar em seus rótulos/endereço, nem em código ou campos durante digitação. Listagens privadas continuam privadas; o reconhecedor não busca nem revela conteúdo de áreas às quais a pessoa não tem acesso. Texto do gabarito nunca é enviado só para identificar referências.

## Janela, leitura e preferência

Usar `dialog` nativo com comportamento de foco/retorno já usado por `FolhaDeAcoes`: título acessível, Escape, botão “Fechar”, foco inicial, rolagem interna e fundo bloqueado. Abrir não muda URL nem desmonta a tela; fechar restaura scroll e foco. Carregamento e erros são anunciados por região de status. Resposta visual ao toque até 100 ms; texto em menos de 1 s com pacote local completo.

Seletores de versão mostram qual está baixada. Ausente com rede oferece “Baixar”; sem rede informa indisponibilidade. A primeira consulta/abertura online inicia carga da versão escolhida, mostra progresso e só anuncia prontidão completa ao fim. Não baixar ambas silenciosamente. Toda leitura e janela exibem atribuição mesmo offline.

Trocar versão na janela vale para aquela consulta; ação explícita “Usar como padrão” grava a preferência da pessoa. Para visitante, troca persiste localmente. O leitor retoma posição salva; sem posição usa preferência (BLIVRE quando ausente). Escolha padrão não apaga posição. Marcar é botão acessível no versículo, `aria-pressed`, uma única cor por token e indicação além da cor; toque posterior solicita `marcada=false`.

Leitura móvel em uma coluna, seletores alcançáveis, alvos >=44 px; computador usa `LeituraComLateral` para seletores/estado ao lado do texto com largura confortável. Temas claro/escuro, teclado, leitor de tela, redução de movimento e zoom 200% sem corte. Não definir cores fora de tokens nem contêineres fora dos padrões existentes.
