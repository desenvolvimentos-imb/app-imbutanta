# Pesquisa e Decisões: Quiz com Imagens

Cada decisão: o que, por quê, alternativas descartadas.

## D1 — Onde ficam os bytes
**Decisão**: no Postgres (`bytea`), como as imagens dos estudos e informativos (ADR 0017), em tabela própria `imagens_quiz`.
**Por quê**: custo zero, nenhuma dependência de serviço novo, o CI não precisa da storage-api, e a regra de acesso é a RLS que já existe. Estimativa e gatilho de espaço no plano.
**Alternativas**: Supabase Storage (serviço a mais, políticas separadas que poderiam divergir das do estudo, CI mais pesado); reaproveitar `imagens_estudo` (mistura papéis, sua RLS herda de `estudos` e liberaria a imagem de alternativa a quem lê o estudo, mesmo com o quiz em rascunho: **violaria RF-022/RF-024**).

## D2 — Como a imagem se liga à pergunta e à alternativa
**Decisão**: `imagens_quiz(quiz_id → quizzes on delete cascade, pergunta_id uuid, alternativa_id uuid nulo)`. Sem chave estrangeira para pergunta/alternativa. `alternativa_id` nulo = imagem da pergunta.
**Por quê**: `salvar_quiz` apaga as perguntas e regrava (a cascata levaria as imagens). A coerência é garantida **dentro** da função (só mantém/insere imagem cujo alvo está no payload e apaga o resto) e a âncora da exclusão é o quiz (que cai com o estudo).
**Alternativas**: chave estrangeira com `deferrable` (o delete de perguntas ainda dispara a cascata); mudar `salvar_quiz` para atualizar em vez de regravar (reescreve a 011 inteira, risco desnecessário); colunas em `perguntas_quiz` e `alternativas_quiz` (as tabelas são regravadas e as listas leriam bytes).

## D3 — Como a imagem entra
**Decisão**: o navegador reduz (JPEG, lado maior 1280 px, alvo 200 KB; miniatura 320 px, alvo 40 KB, o mesmo `reduzirCapa`), envia **uma por vez** a `guardar_imagem_pendente_quiz(p_estudo, ...)` (só quem gerencia o estudo; até 50 pendentes por pessoa; as de mais de 24 h são apagadas) e o `salvar_quiz` **move** as citadas para `imagens_quiz`.
**Por quê**: é o desenho que a 010 validou: o corpo de uma Server Action cabe ~1 MB, "salvar por inteiro ou não salvar" continua valendo, e a escrita direta fica sem permissão (RF-008 e RF-027).
**Alternativas**: enviar imagens dentro do JSON do `salvar_quiz` (estoura o corpo); rota de upload própria (novo caminho de escrita a proteger).

## D4 — Leitura de metadados
**Decisão**: `grant select (id, quiz_id, pergunta_id, alternativa_id, descricao, largura, altura) on imagens_quiz`; política `imagens_quiz_ler` = `exists (select 1 from quizzes q where q.id = quiz_id)` (passa pela RLS de `quizzes`, que passa pela de `estudos`). Os bytes TAMBÉM têm grant de coluna (a mesma RLS os protege; a função `ler_imagem_quiz` é o caminho usado pela rota); só `criado_em` fica de fora, porque a ordem de envio não pode servir de pista.
**Por quê**: mesma regra de herança que `perguntas_quiz`; nenhuma regra de ministério copiada.

## D5 — Leitura dos bytes
**Decisão**: `ler_imagem_quiz(p_estudo, p_imagem, p_tamanho)` `security invoker`, `stable`, retorna `application/octet-stream` ou nulo; rota `GET /estudos/[id]/quiz/imagem/[imagemId]?t=leitura|miniatura`, 404 idêntico para inexistente, proibida e id mal formado; cache `private, max-age=31536000, immutable` (imagem nova = id novo).
**Por quê**: é o padrão da `ler_imagem_estudo`. O visitante é barrado antes pelo `proxy.ts`, igual a qualquer rota inexistente de `/estudos/...` (conferido por teste de igualdade).

## D6 — Nenhuma pista do gabarito
**Decisão**: (a) ids de imagem nascem no banco (`gen_random_uuid`), nunca derivados do id da alternativa nem da ordem; (b) **todas** as imagens passam pela mesma redução; metadados têm a mesma forma para todas; (c) o cabeçalho e o corpo de erro são idênticos; (d) nenhuma função de imagem lê `gabaritos_quiz` nem recebe o id da correta; (e) a resposta de `ler_quiz_para_responder` não ordena nem filtra por imagem; (f) teste de varredura: a definição das funções e das colunas de `imagens_quiz` não contém "correta", "gabarito" nem referência a `gabaritos_quiz`.
**Por quê**: RF-023. A própria **imagem** pode ser auto-explicativa: isso é conteúdo do autor, fora do que o app controla (a spec reconhece: "além do próprio conteúdo da imagem").
**Limite honesto**: o **tamanho em bytes** depende da imagem; o autor pode ter uma só alternativa com foto pesada. O app não equaliza tamanhos (seria distorcer a imagem); o teto de 500 KB e o alvo comum reduzem o efeito, e a pista só existiria para quem abre as imagens antes de responder, o que já é o uso normal. Registrado no ADR 0025.

## D7 — Ciclo de vida
**Decisão**: trocar ou remover = o `salvar_quiz` apaga as imagens do quiz que **não** foram citadas; remover pergunta ou alternativa idem (já não são citadas); excluir quiz/estudo = cascata por `quiz_id`; pendentes sem uso somem em 24 h na próxima chamada de `guardar_imagem_pendente_quiz` e do `salvar_quiz` (sem tarefa agendada).
**Por quê**: "nada fica órfão" (RF-006, RF-025). Imagem reutilizada em duas alternativas = duas linhas (cada uma conta no limite).

## D8 — Redução e formatos
**Decisão**: reaproveitar `conferirArquivoOriginal` (formatos comuns, teto do arquivo escolhido) e `reduzirCapa`; o servidor reconfere assinatura JPEG e tetos (500 KB leitura, 60 KB miniatura); o banco confere de novo (`check`).
**Descrição**: obrigatória, 1 a 150 caracteres sem espaços nas pontas; recusada na tela, na Server Action e no banco.

## D9 — Leitor: espaço reservado, falha, ampliação, toque
**Decisão**: componente `ImagemQuiz`: caixa com `aspect-ratio` de `largura/altura` (limitada em altura no computador), `<img>` com `decoding="async"`; `onError` troca por caixa com a descrição e botão "Tentar carregar de novo" (reinsere a `<img>` com `?r=n`); ampliação em `<dialog>` com `showModal()` (foco preso, Esc fecha, foco volta ao botão de origem; o estado das respostas fica no componente pai, que nem desmonta). Alternativa com imagem: contêiner com o `<label>` cobrindo toda a área (rádio + texto + miniatura) e o botão "Ampliar imagem" **irmão** do rótulo, acima dele, `type="button"`.
**Por quê**: botão dentro de `<label>` pode disparar o rádio em alguns leitores de tela; irmão garante ação separada (RF-017).

## D10 — Carregar só a pergunta atual e a seguinte
**Decisão**: o `QuizResponder` renderiza `<img>` só da pergunta atual; a seguinte é pré-carregada com `new Image()` depois da pintura; a tela de resultado usa `loading="lazy"`. O enunciado e as alternativas vêm do HTML do servidor (sem esperar a imagem).
**Alternativas**: `loading="lazy"` em todas (o navegador decide; não garante "atual e seguinte").

## D11 — Privacidade e registro
**Decisão**: `imagens_quiz` entra em `SEM_DADOS_PESSOAIS` (conteúdo da igreja); `imagens_pendentes_quiz` entra em `TABELAS` com `criado_por: nao("envio temporário de imagem, apagado automaticamente")`, como a dos estudos. A tela de envio mostra o aviso sobre fotos de pessoas e crianças. Página de privacidade e "Meus dados": **sem mudança** (nenhum dado novo sobre pessoas); o teste `registro-dados-pessoais` prova a classificação.

## D12 — Prévia e publicação
**Decisão**: a prévia usa os mesmos componentes e a mesma rota (quem gerencia lê o rascunho pela RLS); `validar_quiz_para_publicar` ganha `imagem` e `imagem:M` (descrição vazia ou alvo inexistente), na mesma ordem dos demais campos, **sem alterar** o resultado de quizzes sem imagem.
**Por quê**: RF-007 e RF-009. Como a descrição é obrigatória também no banco, a conferência de publicação é a segunda camada, exercitada em teste com sabotagem.

## D13 — Compatibilidade
**Decisão**: `salvar_quiz` aceita o formato antigo (sem `imagem`) e **mantém** as imagens ao salvar quando o payload as cita; sem citação, apaga. Como o código antigo nunca teve imagens, nada muda para ele. `ler_quiz_para_edicao` devolve `imagem` nulo onde não há.
