# Pesquisa e Decisões: Informativos da Igreja e dos Ministérios

**Data**: 2026-12-02 | **Plano**: [plan.md](plan.md) | **Spec**: [spec.md](spec.md)

Cada decisão segue o formato **Decisão / Motivo / Alternativas descartadas**. Não há marcadores
`NEEDS CLARIFICATION`: a spec já os resolveu e o Contexto Técnico do plano não deixou incógnitas.
As decisões 1, 2 e 11 são as de maior risco (acesso por linha); as demais são de apoio.

---

## 1. Leitura com acesso por linha: RLS na própria tabela, regra escrita uma vez

**Decisão**: a tabela `informativos` é lida **diretamente** (via visão, decisão 2) com **política de
RLS**, e a regra "quem pode ler esta linha" vive em **uma única função**, `pode_ler_informativo(ministerio_id,
situacao)`, usada pela política da tabela e pela política da tabela de imagens. A **escrita** continua
só por funções `security definer`, como em toda a 001–006.

A regra, em português, é a da spec:

1. conta não aprovada (pendente, recusada, sem acesso) ou visitante: **nada**;
2. administrador: **tudo**;
3. rascunho: só o líder válido do ministério do informativo (geral não tem líder: só o administrador);
4. publicado ou arquivado: **geral** para toda conta aprovada; **de ministério** só para quem participa
   (ou lidera) aquele ministério hoje.

**Motivo**:

- É a primeira funcionalidade em que **a mesma tabela** mostra linhas diferentes a pessoas diferentes
  (geral × ministério, líder × membro). Com a RLS, a regra é aplicada pelo banco a **toda** consulta,
  inclusive uma consulta que alguém esqueça de filtrar na tela ou uma chamada direta à API. Em funções
  de leitura (padrão da 004) cada função precisaria repetir o filtro; um esquecimento vazaria linhas.
- "Quem saiu do ministério deixa de ver, quem entrou passa a ver" (RF-033) vem **de graça**: a função
  consulta a participação **na hora**, sem cache e sem cópia.
- Já há precedente no projeto: `funcoes_ministerio` é lida direto, com política (003). Os dados de
  informativos não trazem nome nem email de ninguém, que era o motivo de fechar as tabelas de
  disponibilidade (ADR 0006).

**Efeito importante para os testes**: a RLS **não dá erro**: ela **some com as linhas** (a consulta
devolve 0 linhas, como se o informativo não existisse, que é exatamente o que RF-039 pede). Já uma
**função** de escrita nega com erro `sem_permissao`. Por isso os testes têm dois formatos (decisão 11).

**Alternativas descartadas**:

- *Só funções `security definer` de leitura (padrão da 004)*: seguro, mas repete a regra em cada função e
  esconde os dados do teste direto; aqui o ganho de "tabela fechada" é pequeno (não há dado pessoal).
- *Filtro só no aplicativo (Next.js)*: viola a constituição V (regras no servidor/banco) e RF-039.
- *Guardar uma lista de "quem pode ler" por informativo (cópia das participações)*: ficaria desatualizada
  ao entrar/sair do ministério.

---

## 2. Visão de leitura e "situação efetiva" calculada

**Decisão**:

- O app lê por uma **visão** `informativos_leitura` criada com `security_invoker = true`: a visão roda com
  os direitos de quem consulta, então **a RLS da tabela continua valendo** por baixo dela. Ela acrescenta:
  `situacao_efetiva`, `novo`, `trecho` (primeiros 400 caracteres do texto) e `ministerio_nome`.
- **Situação efetiva**: `publicado` com `validade` anterior a hoje (fuso de São Paulo) vale como
  `arquivado`. É **calculada** (nenhuma tarefa agendada), como o prazo da 004 (ADR 0008): "a validade é o
  último dia em que o informativo aparece". O relógio é `agora_sp()`, que os testes fixam.
- **Desativar ministério NÃO é calculado**: grava `arquivado` nos informativos publicados do ministério
  (RF-019), na mesma transação de `desativar_ministerio`. Se fosse calculado, **reativar** republicaria
  tudo sozinho, e a spec manda não fazê-lo.
- As funções de relógio (`hoje_sp`, `agora_sp`) continuam **sem permissão de execução** para o público
  (ADR 0007: nada no app pode "mudar o relógio"). A visão não as chama direto: usa duas funções pequenas
  `security definer` (`situacao_efetiva_informativo`, `informativo_novo`) que o público pode executar.

**Motivo**: expressar a situação efetiva e o "Novo" no banco evita que a tela e as regras de fixados
discordem (um fixado vencido libera a vaga; a contagem usa a mesma definição).

**Alternativas descartadas**: calcular a validade no TypeScript (duplica a regra e o relógio, e os testes
de banco não a veriam); tarefa agendada (cron) para arquivar (mais uma peça para falhar; ADR 0007);
visão sem `security_invoker` (executa como dono e **ignora a RLS**, anulando a decisão 1).

---

## 3. A marcação "público" e o autor não são lidos pelos leitores

**Decisão**: leitores têm permissão de leitura por **coluna**: todas, **menos** `publico` e `criado_por`.
Quem gerencia lê a lista e a edição por duas funções `security definer`: `listar_informativos_gestao` e
`ler_informativo_gestao`, que devolvem também `publico`. A visão de leitura não tem essas colunas.

**Motivo**: RF-025 (a marcação é exibida só a quem gerencia). Embora a marcação não seja sigilosa, o custo
de cumprir a regra no banco é pequeno e o teste "leitor não consegue obter `publico` nem por consulta direta" é
barato. O autor (`criado_por`) é dado pessoal mínimo: existe só para auditoria e **não é lido por
nenhuma tela** nesta funcionalidade.

**Alternativas descartadas**: tabela irmã só com colunas de gestão (uma tabela e uma política a mais por
um booleano); máscara com `case` na visão (a tabela ainda poderia ser lida direto, vazando a marcação);
esconder só na tela (RF-039 pede regra no servidor).

---

## 4. Texto formatado: subconjunto de Markdown, desenhado como elementos, nunca como HTML

**Decisão**: o texto é guardado como **texto simples com um subconjunto de Markdown** (parágrafos
separados por linha em branco, `**negrito**`, listas `- item` e `1. item`, links `[texto](endereço)`). O app
tem um interpretador próprio e pequeno (`lib/informativos/texto.ts`) que transforma o texto em **elementos
React**; **nunca** usa `dangerouslySetInnerHTML`. Defesa em **três camadas**, para RF-009:

1. **Ao salvar (aplicativo)**: remove marcas de HTML e o conteúdo de `<script>`/`<style>` ("descartado"),
   normaliza o texto e valida endereços de links;
2. **No banco (CHECK, rede de segurança)**: recusa texto com marcas de HTML (`texto_invalido`) e links com
   endereço que não comece por `http://`, `https://` ou `mailto:`. Protege contra chamadas diretas à API;
3. **Ao exibir**: tudo que não é negrito, lista ou link aceito é desenhado como **texto puro** (o React
   escapa), e links só viram `<a>` com os três esquemas permitidos, `rel="noopener noreferrer"` e abertura
   em nova aba. Mesmo que algo passasse pelas camadas 1 e 2, não executaria.

O editor é um `<textarea>` com **três botões** (Negrito, Lista, Link) que inserem as marcas. O trecho da
lista tira as marcas do começo do texto.

**Motivo**: constituição II (simplicidade, sem dependência nova) e CS-004. Texto colado de Word ou de site
chega como texto simples (a caixa de texto descarta a formatação do outro programa), e o que sobrar de
marcas é tratado pelas camadas acima.

**Alternativas descartadas**:

- *Guardar HTML e limpá-lo com biblioteca (`sanitize-html`, DOMPurify)*: dependência pesada (DOMPurify no
  servidor exige simulador de navegador) e superfície de ataque maior: um deslize na lista permitida vira
  falha de segurança.
- *Editor visual (TipTap, Quill)*: dependência grande para três formatações e piora o desempenho no
  celular; o público de líderes não precisa de mais que três botões.
- *Markdown completo com biblioteca (`marked`, `remark`)*: aceita HTML cru por padrão e traz recursos que
  a spec não pede (títulos, imagens, código, tabelas).

---

## 5. Imagem: no próprio Postgres, em dois tamanhos, reduzida no navegador

**Decisão**:

- A imagem fica em uma tabela própria, `imagens_informativo` (1 linha por informativo), com dois campos
  binários: `leitura` (até **500 KB**, lado maior até ~1280 px) e `miniatura` (até **60 KB**, lado maior ~320
  px), **sempre JPEG**. A tabela tem **a mesma política de leitura** do informativo (a imagem é visível
  se, e somente se, o informativo for visível ao leitor): uma política com `exists (select … from informativos …)`.
- A **redução acontece no navegador** (canvas, sem biblioteca): a foto original (até 10 MB) é decodificada,
  redimensionada e recomprimida (qualidade reduzida em passos até caber no limite) antes do envio. O envio
  vai para a ação do servidor **já pequeno** (~0,3 MB), abaixo do limite padrão de 1 MB das ações do Next e
  muito abaixo do limite de 4,5 MB da Vercel.
- O **banco confere** o que recebe, mesmo que o navegador seja burlado: tamanho máximo, **assinatura** de
  JPEG nos primeiros bytes e a descrição obrigatória. Não há como guardar outro tipo de arquivo.
- A imagem é entregue por uma **rota autenticada** (`/informativos/[id]/imagem?t=miniatura|leitura`) que
  lê a tabela **com a sessão da pessoa** (RLS aplicada): se a linha não é visível, responde 404, como
  para um informativo que não existe. Resposta com `Cache-Control: private, max-age=31536000, immutable`
  (a URL leva a versão da imagem: ao trocar a imagem, a URL muda) e `X-Content-Type-Options: nosniff`.

**Motivo**:

- **Uma única regra de acesso** vale para texto e imagem; sem URL pública adivinhável e sem regras
  duplicadas em outro serviço. Excluir o informativo apaga a imagem na **mesma transação** (constituição
  III: nenhuma ação parcial); com arquivos em outro serviço sobrariam arquivos órfãos quando a exclusão do
  arquivo falhasse.
- **Custo zero (VI)**: contas feitas no plano gratuito do Supabase (banco de **500 MB**):
  ~100 informativos/ano × 60% com imagem × ~0,3 MB ≈ **18 MB/ano**, bem abaixo do limite; os dados da
  001–006 somam poucos MB. Margem para mais de **20 anos** de uso.
  Alerta e saída estão em "Limites gratuitos" do plano.
- **Sem peça nova no CI**: o CI sobe o Supabase **sem** o serviço de armazenamento (`-x ...,storage-api,...`
  em `ci.yml`). Usar o Storage exigiria subir mais contêineres em todo PR e uma camada de testes extra.
- Ver a imagem na lista custa ~30 KB por item; com `immutable` e cache do navegador, cada aparelho baixa
  cada miniatura **uma vez**.

**Alternativas descartadas**:

- *Supabase Storage (bucket privado + políticas em `storage.objects` + URL assinada)*: é a "plataforma
  pronta" (constituição II), porém exige subir o serviço no CI, duplica a regra de acesso fora das tabelas,
  e a exclusão de arquivo é uma chamada separada da exclusão da linha (órfãos). **Plano B** registrado: se o
  banco passar de ~300 MB, mover imagens para o Storage (a rota de imagem é o único ponto que muda).
- *Redução no servidor (biblioteca `sharp`)*: dependência nativa; a Vercel recebe a foto grande (limite de
  4,5 MB) e o plano gratuito tem tempo de execução curto.
- *Transformação de imagens do Supabase*: exige plano pago.
- *WebP*: o Safari antigo não gera WebP no canvas (cai para PNG sem avisar). JPEG funciona em todo
  aparelho; imagem com transparência fica sobre fundo branco.

**Observação de implementação**: o PostgREST devolve `bytea` em hexadecimal (2× o tamanho). Na rota de
imagem usar `Accept: application/octet-stream` (suportado para coluna única) para receber binário; se não
ficar claro na implementação, o custo é pequeno com o cache acima.

---

## 6. Limite de três fixados por escopo, mesmo com ações simultâneas

**Decisão**: toda função que pode **aumentar** a contagem de fixados (editar com `fixado`, publicar,
voltar a publicar) pega primeiro uma **trava consultiva** da transação, `pg_advisory_xact_lock`, com
chave do **escopo** (`geral` ou o id do ministério). Dentro da trava, conta os informativos **efetivamente
publicados e fixados** do escopo (exceto o próprio); se já houver 3, levanta `limite_fixados`. Rascunhos,
arquivados e vencidos **não contam** (RF-022).

**Motivo**: "no máximo 3" não cabe num índice único comum. Sem trava, duas pessoas poderiam fixar o 3º e
o 4º ao mesmo tempo e ambas passariam na contagem (CS-006). A trava é solta sozinha ao fim da transação e
é por escopo, então escopos diferentes não esperam um pelo outro. É o mesmo cuidado que a 004 tem com
`for update` na consulta; aqui a trava é consultiva porque não há **uma** linha comum a travar (o escopo
geral não tem linha).

**Alternativas descartadas**: `for update` na linha do ministério (não existe para o escopo geral; e
travaria também a gestão de escalas); contador guardado (outra coisa para ficar errada); verificar só no
aplicativo (corrida e RF-039).

O aviso "quais estão fixados" (RF-022) é montado pelo aplicativo: ao receber `limite_fixados` ele consulta
a lista dos fixados do escopo (visível ao gestor), sem alterar a função.

---

## 7. Datas: primeira publicação, "Novo" e "editado em"

**Decisão** (todas já combinadas na spec, aqui só onde guardar):

- `publicado_em` grava a **primeira** publicação e não muda ao voltar a publicar (RF-014). Ordem e "Novo"
  usam essa data.
- `editado_em` só muda quando **título, texto ou imagem** mudam **depois** da primeira publicação. Mudar
  fixado, público, validade, situação ou editar um rascunho **não** altera (RF-015). A função compara o valor
  novo com o antigo, em vez de confiar no que o aplicativo diz.
- "Novo": `publicado_em` há 7 dias ou menos, por data em São Paulo. Sem controle de "lido".

---

## 8. Ministério desativado e mudanças de liderança

**Decisão**:

- **Ler**: quem participa (ou participava, sem ter saído) de um ministério **desativado** continua lendo os
  informativos arquivados dele, porque `eh_participante_de` não exige ministério ativo.
- **Gerir**: o líder de um ministério desativado **perde a gestão** (`eh_lider_de` exige ministério ativo,
  regra da 002), e por isso também não vê rascunhos dele. O **administrador** continua gerindo e lendo.
- **Publicar/voltar a publicar** em ministério desativado: recusado para **todos** (`ministerio_inativo`),
  inclusive o administrador, como toda escrita que cria conteúdo ativo (002/003). Editar, arquivar e excluir
  continuam permitidos ao administrador, para poder limpar o histórico.
- Quem deixa de liderar mas continua participando: **lê** os publicados e arquivados, **não gere** mais.

**Motivo**: reaproveita as funções de permissão existentes (002 e 003), sem regra nova de liderança.

---

## 9. Listas: "Mostrar mais", sem paginação numerada

**Decisão**: as listas pedem `limite` itens (20 por vez, parâmetro `?limite=` na URL) e oferecem o botão
"Mostrar mais" (que aumenta o limite em 20). Filtros também por URL (`?f=gerais` ou `?f=<id do ministério>`;
na gestão, `?escopo=` e `?situacao=`).

**Motivo**: funciona sem JavaScript no navegador, é fácil de testar e basta para ~200 informativos (CS-007).
Há um índice por `(ministerio_id, situacao, fixado desc, publicado_em desc)`.

**Alternativas descartadas**: rolagem infinita (JavaScript extra, ruim para leitor de tela); paginação
numerada (mais toques no celular).

---

## 10. Onde a funcionalidade aparece no app

**Decisão**: a tela inicial ganha a seção **Informativos** (até 5 itens + "Ver todos"), no lugar do
espaço reservado "Em breve → Informativos". A barra de navegação inferior **não ganha** item novo: ela já
tem 6 itens para líderes, o limite combinado na 003. "Gerenciar informativos" entra no bloco **Gestão** da
tela inicial para administradores e líderes (por `atalhosPorPapel`). Ler um informativo leva **1 toque**
a partir da tela inicial (constituição I: no máximo 3).

---

## 11. Como testar o acesso por linha (a exigência central deste plano)

**Decisão**: a segurança é provada por **uma matriz de permissões**
([contracts/matriz-permissoes.md](contracts/matriz-permissoes.md)): 13 papéis de teste × os recursos
(informativo geral e de ministério, em cada situação, mais imagem) × cada operação. Ela é executada em
**três camadas**, cada uma pega um tipo de falha diferente:

| Camada | Ferramenta | O que prova | Por que ela sozinha não basta |
|--------|-----------|-------------|-------------------------------|
| 1. Banco | pgTAP, por tabela-verdade | A regra em si (políticas e funções), em **todas** as combinações, rápido | roda como papel simulado do banco, não passa pelo login nem pela API real |
| 2. API real | Vitest + `supabase-js` com sessões reais | O que vale pela API pública: chave anônima, JWT de verdade, colunas e visão expostas, conta **pendente com login válido** | não vê a tela nem o roteamento |
| 3. Telas | Playwright | O que a pessoa vê: lista, endereço direto, rota da imagem, ações escondidas | a tela pode esconder o botão e esquecer o banco (por isso as camadas 1 e 2) |

Cuidados de projeto dos testes (explicados no plano, constituição IV):

- **Matriz em vez de casos soltos**: uma tabela `ator × recurso → esperado` com a lista completa. Cada
  asserção compara **o mapa inteiro** de atores de um recurso, então uma combinação esquecida aparece como
  diferença, e adicionar um papel é acrescentar uma linha.
- **Controle positivo em toda negação**: um teste "não vê nada" passa também quando o dado de teste
  **não foi criado**. Por isso cada recurso é verificado também por quem **deve** ver (o mapa tem ✓ e ✗) e
  o teste confere antes que a massa existe.
- **Provar que o teste roda como a pessoa**: se o teste esquecer de trocar de papel, roda como administrador
  do banco (que ignora a RLS) e tudo "passa". A função auxiliar `como(ator)` confere `current_user =
  'authenticated'` e o `sub` do JWT.
- **Negação por RLS ≠ negação por função**: leitura negada = **0 linhas**; escrita negada = erro
  `sem_permissao`; imagem negada = **404**. Cada formato tem o seu assert.
- **Mutação por desfazer**: a escrita de cada ator roda dentro de um sub-bloco que **sempre desfaz**, para
  poder repetir a mesma operação com 13 atores sobre os mesmos dados.
- **Mudança ao longo do tempo**: sair do ministério, entrar, ser rebaixado, ter a conta aprovada ou
  removida e ministério desativado/reativado são testes próprios (RF-033, RF-019): o mesmo informativo,
  a **mesma** pessoa, resultado diferente depois da mudança.

**Alternativas descartadas**: só testes de tela (a tela esconder o botão não é segurança); só um caso
"membro de fora" (a exigência é cobrir as combinações; os erros costumam estar nas bordas: líder de
*outro* ministério, ex-participante, conta pendente com participação).

---

## 12. Decisões menores

- **Sem notificação**: fora do escopo (premissa da spec).
- **Sem página pública**: `publico` é só uma marcação; não há rota, política ou índice para visitantes. O
  visitante sem login não tem permissão de tabela alguma (`revoke all … from anon`).
- **Autor**: `criado_por` com `on delete set null`; excluir a conta de quem criou **não apaga** o
  informativo (RF-041).
- **Sem histórico de edições**: só `editado_em` (YAGNI).
- **Limites de conteúdo**: título 1–120, texto 1–10.000, descrição da imagem 1–200 caracteres; 1 imagem.
- **Identificação de erros**: códigos estáveis levantados pelas funções, traduzidos em
  `lib/auth/mensagens-erro.ts` (padrão da 001–006).
- **Documentação**: duas ADRs a escrever na implementação (`docs/decisions/0013` acesso por linha com RLS e
  visão; `0014` imagem no banco e texto em subconjunto de Markdown).
