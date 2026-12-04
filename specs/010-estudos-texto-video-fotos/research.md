# Pesquisa e Decisões: Estudos

**Funcionalidade**: `010-estudos-texto-video-fotos` | **Data**: 2026-12-04 | **Plano**: [plan.md](plan.md)

Cada decisão segue o formato **Decisão → Por quê → Alternativas descartadas**. Nenhum item do Contexto Técnico ficou
como "NEEDS CLARIFICATION": a stack é a da 001 a 009 e os pontos novos (vídeo, várias fotos, blocos) estão resolvidos
abaixo. As decisões 1, 2 e 3 reaproveitam o que a 007 (informativos) já provou; as demais tratam o que é **novo**.

> **Medições feitas nesta pesquisa (2026-12-04).** O endereço público de verificação do YouTube (`oEmbed`) respondeu
> `200` com título e imagem para um vídeo existente e **`404`** para um inexistente. A imagem de pré-visualização
> (`i.ytimg.com`) pesa **9 a 27 KB** no tamanho `mqdefault` (320×180) e **65 a 184 KB** no `maxresdefault` (1280×720,
> que **não existe** para vídeos mais antigos e responde `404`). O endereço de incorporação com `youtube-nocookie.com`
> abre normalmente. Esses números sustentam as decisões 6 a 8.

---

## 1. Acesso por linha: o mesmo desenho da 007, com tabelas e funções próprias

**Decisão**: O acesso a estudos repete o desenho da ADR 0013: **RLS na tabela `estudos`**, a regra "quem pode ler" escrita
**uma vez** em `pode_ler_estudo(ministerio_id, situacao)`, leitura pelos leitores por uma **visão `security_invoker`**
(`estudos_leitura`), e **escrita só por funções `security definer`** que conferem `pode_gerir_estudo` antes de tudo e
devolvem códigos de erro estáveis. As tabelas filhas (`blocos_estudo`, `imagens_estudo`) **não têm regra própria**: a
política delas é "existe o estudo para mim", ou seja, herdam a RLS de `estudos`.

A regra em português é a mesma da 007, sem a validade: conta não aprovada ou visitante, nada; administrador, tudo;
rascunho, só o líder válido do ministério (o geral, só o administrador); publicado e arquivado, o geral para toda conta
aprovada e o de ministério para quem participa dele **hoje**.

**Por quê**: Estudos têm exatamente as mesmas linhas de acesso dos informativos (geral × ministério, líder × participante
× quem saiu × conta pendente) e o mesmo risco: um esquecimento numa consulta vazaria estudo de ministério alheio. A regra
única já foi provada por 3 camadas de teste. As funções-base (`papel_aprovado_atual`, `eh_lider_de`, `eh_participante_de`,
`eh_administrador_aprovado`, `agora_sp`) **já existem** e são reaproveitadas, não copiadas.

**Alternativas descartadas**:
- *Reusar `pode_ler_informativo` e `pode_gerir_informativo` para estudos*: acopla duas funcionalidades pelo nome e pela
  assinatura (a de leitura recebe o tipo `situacao_informativo`); uma mudança futura em informativos mudaria estudos sem
  querer. O custo de duas funções de 5 linhas é menor que esse acoplamento.
- *Tabela única "conteúdos" com um campo de tipo (informativo ou estudo)*: refatora uma funcionalidade já entregue e
  testada (007/008) e a página pública, para ganhar pouco. Fora do princípio II.
- *Funções de leitura em vez de RLS* (padrão da 004): repetiriam o filtro em cada consulta (ADR 0013).

---

## 2. Modelo: estudo, blocos e imagens em tabelas separadas

**Decisão**: Quatro tabelas, detalhadas em [data-model.md](data-model.md):

1. `estudos`: escopo, título, resumo, estado, datas, autor e a **capa** (id e descrição, copiados para a própria linha).
2. `blocos_estudo`: uma linha por bloco, com `posicao` e `tipo` (`texto`, `video`, `fotos`). Os campos próprios de cada
   tipo (texto; id do vídeo e título) ficam na mesma tabela, com **restrições** que exigem os campos certos para cada
   tipo e proíbem os outros.
3. `imagens_estudo`: uma linha por imagem, com `papel` (`capa`, `foto` ou `previa_video`), descrição, legenda, largura e
   altura, e os bytes (JPEG). As fotos de um bloco são as linhas com o `bloco_id` dele, em `posicao`.
4. `imagens_pendentes_estudo`: **área de espera** das imagens enviadas e ainda não salvas no estudo (decisão 4).

**Por quê**: Uma linha por bloco permite reordenar e trocar um bloco sem reescrever o estudo inteiro, e a restrição por
tipo impede bloco "meio de cada tipo". Os bytes ficam em tabela própria, como na 007, para as listas nunca carregarem
imagem. A capa vai copiada na linha do estudo (`capa_id`, `capa_alt`) para a **lista** (10 itens) não precisar de uma
segunda consulta com a RLS de imagens avaliada por item.

**Alternativas descartadas**:
- *Blocos como um documento JSON na própria linha do estudo*: simples de gravar, mas o banco não consegue conferir o
  conteúdo (descrição obrigatória, tipos, limites) nem ligar as imagens por chave; a regra "foto sem descrição nunca é
  guardada" ficaria só na aplicação (constituição III e V pedem a regra no banco).
- *Uma tabela por tipo de bloco (três tabelas)*: mais junções e mais políticas para o mesmo ganho; com 3 tipos fixos, uma
  tabela com restrições por tipo é mais simples.

---

## 3. Texto: o mesmo Markdown restrito, acrescido de título e itálico

**Decisão**: O bloco de texto usa o **subconjunto de Markdown da 007** (ADR 0014), **estendido** com duas formatações que
os estudos pedem e os informativos não têm: **título** (uma linha começando com `## `, desenhada como `<h2>`) e
**itálico** (`*texto*`). O desenho continua **em elementos React, nunca HTML**, com as três camadas: o app limpa ao salvar,
o banco recusa fora do contrato (`texto_estudo_valido`), e a leitura só gera elementos conhecidos com links `http`,
`https` e `mailto` abertos em nova aba com `rel="noopener noreferrer"`.

A extensão é feita **por opções** no interpretador existente (`interpretarTexto(texto, { titulos, italico })`),
**desligadas por padrão**. Assim os informativos e a página pública (008) continuam desenhando exatamente como hoje:
um `#` ou um `*` num informativo antigo não vira formatação do nada.

No banco, `texto_estudo_valido` repete as regras de `texto_informativo_valido` (sem HTML, sem link com esquema
executável, até 10.000 caracteres, algo legível além das marcas) e também ignora o marcador `#` de título vazio.

**Por quê**: Reaproveita o ponto mais sensível (a defesa contra conteúdo executável, já testada com textos hostis) em vez
de escrever outra. Uma biblioteca de Markdown ou sanitização de HTML seria dependência nova com a mesma brecha potencial
que o ADR 0014 evitou.

**Alternativas descartadas**:
- *Biblioteca de Markdown/HTML sanitizado*: dependência pesada; a sanitização "é a parte que costuma falhar" (ADR 0014).
- *Editor visual (WYSIWYG)*: dependência grande e HTML guardado; viola II e a defesa em camadas. O editor segue com os
  botões que **inserem a marcação** (Título, Negrito, Itálico, Lista, Link), como o `EditorTexto` da 007.
- *Mais níveis de título*: um nível já organiza um estudo em seções; outros seriam hipotéticos (II).

---

## 4. Salvar o estudo "por inteiro": uma função, e as imagens passam por uma área de espera

**Decisão**: O conteúdo (título, resumo, capa e todos os blocos, com a ordem) é gravado por **uma única função**,
`salvar_estudo`, **atômica**: ou grava tudo, ou nada. As **imagens** não viajam nela. O corpo máximo de uma Server Action
é de ~1 MB (ADR 0014) e um estudo pode ter 20 fotos de ~200 KB, então:

1. Ao salvar, o navegador envia **uma imagem por vez** (`guardar_imagem_pendente_estudo`) e recebe o **identificador**
   de cada uma. Elas ficam na tabela `imagens_pendentes_estudo`, ligadas só a quem enviou.
2. Depois de todas, o navegador chama `salvar_estudo` com o conteúdo em JSON, **referindo as imagens pelo
   identificador**. Dentro da mesma transação a função **move** as pendentes citadas para `imagens_estudo`, mantém as
   imagens já gravadas que continuam citadas, **apaga as que deixaram de ser citadas** (foto removida) e apaga as
   pendentes antigas (mais de 24 h) de qualquer pessoa, **sem tarefa agendada**.
3. Se qualquer envio falhar, **nada do estudo é alterado** e a tela mantém tudo (texto, blocos e os arquivos já
   reduzidos). Os identificadores das imagens que já subiram ficam guardados na tela, então a nova tentativa **não
   reenvia o que já foi**.

O **estudo novo** com fotos não precisa existir antes: a pendente liga-se à **pessoa**, não ao estudo. Por isso não existe
"estudo casca" (um estudo gravado sem conteúdo porque o envio falhou no meio).

**Por quê**: Atende o requisito RF-037 (salvar por inteiro ou não salvar) sem exceder o corpo das requisições e sem
tarefa agendada. A área de espera é pequena (uma tabela, uma função de envio) e mantém o princípio de que **o estado do
estudo só muda dentro de uma transação**. Limite de 50 pendentes por pessoa evita encher o banco por engano.

**Alternativas descartadas**:
- *Enviar tudo (texto e imagens) numa única requisição*: 20 fotos passam do limite de 1 MB das Server Actions e dos
  4,5 MB da Vercel.
- *Criar o estudo antes e anexar as fotos uma a uma ao estudo*: deixa estudo pela metade quando um envio falha e exige
  decidir o que fazer com ele; viola RF-037.
- *Salvamento automático de rascunho parcial*: foi descartado na especificação (Premissas); aumenta muito a lógica de
  conflito.
- *Supabase Storage com URL assinada*: ver decisão 5.

---

## 5. Imagens ficam no Postgres, como na 007, com tamanhos menores e plano B com gatilho de uso

**Decisão**: As imagens ficam em `bytea` no Postgres (ADR 0014), com a **mesma regra de acesso do estudo** e a exclusão em
cascata. Os tamanhos mudam para caber em mais fotos:

| Imagem | Lado maior | Alvo do navegador | Teto no banco |
|--------|-----------|-------------------|---------------|
| Foto de bloco | 1280 px | **200 KB** | 500 KB (CS-005) |
| Capa (leitura) | 1280 px | 200 KB | 500 KB |
| Capa (miniatura, para a lista) | 320 px | 40 KB | 60 KB |
| Pré-visualização do vídeo | tamanho do YouTube | — | **150 KB** |

A foto do bloco usa **um único tamanho** para a leitura e para a ampliação (a ampliada só dá mais espaço ao mesmo
arquivo): nada de uma terceira versão. Só a **capa** tem miniatura, porque só ela aparece na lista.

**Números do plano gratuito (constituição VI)**, estimativa em [plan.md](plan.md#limites-gratuitos-e-o-que-acontece-ao-ultrapassar-constituição-vi):
um estudo típico (capa + 6 fotos + 1 vídeo) ≈ **1,5 MB**; ~40 estudos por ano ≈ **60 MB por ano**, contra os ~18 MB por ano
dos informativos. O banco de 500 MB comporta isso por **vários anos**, e o **plano B** (mover os bytes para o Supabase
Storage, 1 GB grátis, mudando só a rota de imagem e uma migração) tem um **gatilho de ~300 MB** com conferência a cada
trimestre. O custo de não adotar o Storage agora é aceito porque o plano B existe e é local.

**Por quê**: O Storage exigiria subir a `storage-api` no CI (hoje excluída de propósito, 009), duplicar a regra de acesso
em `storage.objects` e tratar arquivos órfãos ao excluir um estudo. A tabela `imagens_estudo` herda a RLS do estudo e some
junto com ele. Baixar o alvo de 300 KB para 200 KB reduz a conta em um terço, com perda de qualidade pequena em fotos de
celular a 1280 px.

**Alternativas descartadas**:
- *Supabase Storage desde já*: ver acima; fica como plano B.
- *Duas versões por foto (miniatura e leitura)*: dobra o trabalho do navegador e a conta de espaço por um ganho que só
  existiria numa lista de fotos, que não existe.
- *WebP no armazenamento*: o Safari antigo cai para PNG sem avisar (ADR 0014); JPEG funciona em todo aparelho. A
  **entrada** aceita JPEG, PNG e WebP, e o navegador converte tudo para JPEG antes do envio.

**Atenção medida na pesquisa (tráfego)**: o PostgREST devolve `bytea` em hexadecimal, o que **dobra** o tráfego de saída do
Supabase por imagem lida (limite gratuito de 5 GB por mês). Com `Cache-Control: private, immutable` cada aparelho baixa cada
foto uma vez; o pior caso estimado (todos os 300 membros lendo todos os estudos novos) fica em ~2,4 GB por mês. Na
implementação, **medir** se pedir o campo como `application/octet-stream` (sem hexadecimal) funciona com o cliente atual;
se funcionar, adota-se (risco R4 do plano).

---

## 6. Vídeo: verificar no servidor ao adicionar e ao assistir, sem nenhum código do Google no app

**Decisão**: Todo contato com o YouTube é feito **pelo servidor do app**, nunca pelo navegador do leitor antes do toque,
e **sem carregar nenhum script do YouTube**.

**Ao adicionar (autor)**:
1. O app extrai o **identificador do vídeo** do link, aceitando só os formatos do YouTube listados em
   [contracts/rotas.md](contracts/rotas.md) (endereço completo, encurtado `youtu.be`, `shorts`, `embed` e `live`, nos
   domínios `youtube.com`, `www`, `m` e `youtu.be`). Qualquer outro endereço é recusado com mensagem clara.
2. O servidor consulta o **endereço público de verificação do YouTube (oEmbed)**. `200` confirma que o vídeo existe,
   é público e pode ser incorporado, e **devolve o título**, que preenche o campo do título (a pessoa pode editar).
   `404`, `401` ou `403` viram "vídeo não encontrado ou que não permite ser exibido em outros sites". Falha de rede ou
   `5xx` viram "não foi possível verificar agora, tente de novo" (não deixa salvar sem verificar).
3. O servidor baixa a **imagem de pré-visualização** e a guarda como `previa_video` (decisão 7). A tela do autor a mostra.

**Ao assistir (leitor)**: o leitor vê o cartão do vídeo (imagem guardada pelo app, título e botão **Assistir**). Ao tocar,
o app pede ao servidor para **conferir de novo** que o vídeo continua disponível (a mesma consulta oEmbed, feita pelo
servidor) e então cria a **incorporação** com `youtube-nocookie.com`. Se a conferência disser que o vídeo não está mais
disponível, o bloco mostra a **mensagem clara com o link** para tentar abrir no YouTube (RF-024), e o resto do estudo segue
intacto. Se a conferência falhar por rede (resposta inconclusiva), a incorporação é criada mesmo assim: o próprio player
do YouTube mostrará o aviso dele; o app só se antecipa quando a resposta é definitiva.

**Por quê**: O requisito de privacidade é que **ler o estudo não gere conexão com o YouTube** até o toque (RF-023,
CS-006). Quem carrega algo do YouTube revela o endereço de rede e o aparelho do leitor ao Google; quando é o servidor
quem consulta, o YouTube só vê o servidor do app. Detectar "vídeo removido" no momento do toque, **sem a API de
`iframe`** (que exigiria carregar o script `iframe_api` do Google), dá a mesma mensagem clara sem código de terceiros.

**Alternativas descartadas**:
- *API de `iframe` do YouTube para detectar erro do player*: carrega JavaScript do Google na página de leitura.
- *Carregar o `iframe` direto no toque, sem conferir*: o leitor veria a tela de erro do próprio YouTube, em inglês ou no
  idioma do aparelho, e o app não poderia oferecer o link claro (RF-024).
- *Link de miniatura direto de `i.ytimg.com` na página*: contato com o Google na abertura do estudo; viola RF-023.
- *Aceitar outras plataformas de vídeo*: fora da especificação; cada plataforma teria outro formato de link e outra
  política de privacidade.

**Requisitos de segurança da consulta (servidor)**: o host é **fixo no código** (a única entrada da pessoa é o identificador
de 11 caracteres `[A-Za-z0-9_-]`, validado antes), com tempo limite de 5 s, sem seguir redirecionamentos para outros
hosts e com tamanho máximo da resposta. Não há como apontar o servidor para um endereço escolhido por quem digita.

**Para testar sem a internet**: os endereços-base do YouTube vêm de duas variáveis de ambiente do servidor
(`YOUTUBE_OEMBED_URL`, `YOUTUBE_IMAGENS_URL`) que valem **só no servidor** e têm como padrão os endereços reais. Os testes
ponta a ponta sobem um servidor falso local e apontam as variáveis para ele (a consulta é feita pelo servidor do Next,
fora do alcance de `page.route` do navegador).

---

## 7. A pré-visualização do vídeo é guardada pelo app

**Decisão**: Ao adicionar o vídeo, o servidor baixa a imagem e a guarda como linha `previa_video` do bloco, com as mesmas
regras de acesso das fotos. A ordem de tentativa: `maxresdefault.jpg` (1280×720, sem faixas pretas) se existir **e** pesar
até 150 KB; senão `mqdefault.jpg` (320×180, 9 a 27 KB, também sem faixas pretas). O servidor confere que a resposta é
JPEG (assinatura `FF D8 FF`) e do tamanho permitido. Se nenhuma puder ser obtida, o bloco guarda **sem** imagem e o leitor vê
um cartão neutro com o título e o botão **Assistir**. A descrição (texto alternativo) da imagem é o **título do vídeo**.

**Por quê**: É a única forma de a lista e a leitura mostrarem uma imagem **sem** contato com o Google (RF-023). Custa 10 a 150
KB por vídeo, contado no orçamento da decisão 5. A escolha por `maxresdefault`/`mqdefault` evita o `hqdefault`, que tem
faixas pretas em vídeos 16:9.

**Alternativas descartadas**:
- *Carregar a imagem do YouTube na hora de ler*: ver decisão 6.
- *Sempre `mqdefault`*: mais simples e mais leve, mas borrada em tela cheia de celular (320 px esticados para ~1000 px).
  Fica como fallback e como plano de simplificação se as 150 KB pesarem na conta.
- *Reduzir a imagem baixada no servidor*: exigiria biblioteca nativa (como a `sharp`, já descartada na ADR 0014).

**Ponto de atenção jurídico**: guardar a imagem de pré-visualização de um vídeo público do YouTube é uso editorial pequeno
para identificar o vídeo no próprio estudo; a imagem é **removida junto com o bloco ou o estudo** e nunca redistribuída
fora do app. É uma premissa da especificação (conferência no planejamento) e fica registrada na ADR 0017.

---

## 8. Leitura: texto no servidor, mídia sob demanda, ampliação com `<dialog>`

**Decisão**:
- A página `/estudos/[id]` é **renderizada no servidor** com os blocos de texto, que chegam no primeiro envio de HTML (o
  texto aparece primeiro, RF-026). Fotos usam `<img loading="lazy" decoding="async" width height>`, com as dimensões
  guardadas para a página **não pular** quando a imagem chega. O vídeo é um componente de cliente que só cria a
  incorporação no toque.
- A **ampliação** da foto usa o elemento nativo `<dialog>` aberto com `showModal()`, que já entrega bloqueio de foco,
  fechamento por `Esc`, plano de fundo inerte e foco devolvido ao elemento de origem. Botões **Fechar**, **Anterior** e
  **Próxima** com ≥ 44 px; setas do teclado navegam; a navegação é entre as fotos **do estudo** inteiro, em ordem.
- As imagens são servidas por uma **rota autenticada** `/estudos/[id]/imagem/[imagemId]?t=leitura|miniatura`, que lê com a
  sessão de quem pede (RLS) e responde **404 idêntico** a "não existe" e "não pode ler" (RF-012), com
  `Cache-Control: private, max-age=31536000, immutable`: o **identificador** da imagem muda a cada nova versão (a linha é
  nova), então não é preciso `?v=`.

**Por quê**: O `<dialog>` evita escrever (e testar) uma armadilha de foco própria; a rota autenticada é o padrão provado na
007. Imagem nova = identificador novo, então o cache imutável é seguro.

**Alternativas descartadas**:
- *Biblioteca de galeria/lightbox*: dependência nova por algo que a plataforma já faz (II).
- *Componente de cliente para a página inteira*: levaria o texto para depois do JavaScript e quebraria "texto primeiro".

---

## 9. Lista, busca e paginação: a visão e um "Carregar mais" de 10 em 10

**Decisão**: A lista lê a visão `estudos_leitura`, filtrada por `situacao = 'publicado'` (ou `'arquivado'` na seção
Arquivados), ordenada por `publicado_em` decrescente e `id`, com o mesmo mecanismo da 007: o endereço leva `?limite=`, a
consulta pede **um a mais** que o limite para saber se há mais, e o botão **Carregar mais** soma 10. A **busca** é por
parte do título, **sem diferenciar maiúsculas nem acentos**, e se combina com o filtro de escopo.

A busca usa uma **coluna gerada** `titulo_busca` (título em minúsculas e sem acentos, por `translate` + `lower`, ambas
imutáveis, **sem extensão no banco**), e o app normaliza o que a pessoa digita com a **mesma tabela de letras**
(`NFD` e remoção dos sinais). Um teste unitário compara as duas normalizações letra a letra, para não divergirem. O texto
digitado vai como parâmetro e tem `%`, `_` e `\` escapados antes do `ilike`.

**Por quê**: Reaproveita a paginação já testada; com poucas centenas de estudos não há ganho em índice de trigramas nem em
paginação por chave. A coluna gerada evita a extensão `unaccent` (risco de depender de um esquema do Supabase) e mantém a
consulta simples.

**Alternativas descartadas**:
- *Paginação por chave (keyset)*: mais complexa, e a 009 já mediu que, nesse volume, o custo está nas chamadas, não na
  quantidade de linhas.
- *Extensão `unaccent` ou busca de texto completo*: dependência de extensão sem necessidade; a busca é só por título.
- *Rolagem infinita*: pior para leitor de tela e para quem usa teclado; o botão atende "permite carregar mais".

---

## 10. Estados e ações: cinco funções pequenas, e o gatilho do ministério

**Decisão**: `publicar_estudo`, `despublicar_estudo`, `arquivar_estudo`, `desarquivar_estudo` e `excluir_estudo`, cada uma
com `exigir_gestor_estudo` (trava a linha com `for update`) e as transições permitidas:

| Ação | De → Para | Regras extras |
|------|-----------|---------------|
| Publicar | rascunho → publicado | ao menos 1 bloco; ministério ativo; grava `publicado_em` **se for a primeira vez** |
| Despublicar | publicado → rascunho | mantém `publicado_em` (RF-034) |
| Arquivar | publicado → arquivado | |
| Desarquivar | arquivado → publicado | ministério ativo |
| Excluir | qualquer → apagado | cascata nos blocos e imagens |

**Desativar o ministério** arquiva os estudos publicados dele por um **gatilho** em `ministerios` (depois de `ativo`
passar de verdadeiro para falso), e **não** reescrevendo `desativar_ministerio` mais uma vez.

**Por quê**: `desativar_ministerio` já foi redefinida **três vezes** (003, 004 e 007), cada uma copiando a versão
anterior; a quarta cópia é o ponto de maior risco de regressão do plano da 007 (risco 7). Um gatilho age na **mudança do
dado**, qualquer que seja a função que a provoque, e não toca em nenhuma função existente. A restrição
`publicado_em` nula se, e só se, rascunho, que a 007 usa, **não vale para estudos** (um rascunho despublicado mantém a
data); no lugar dela vale: `publicado_em` não pode ser nula em `publicado` ou `arquivado`.

**Alternativas descartadas**:
- *Quinta redefinição de `desativar_ministerio`*: risco de regressão nas escalas e consultas (tem teste, mas é o ponto mais
  frágil).
- *Função única `mudar_estado_estudo(id, estado)`*: esconde as regras de cada transição numa só função longa; funções
  pequenas deixam cada teste e cada erro mais claros.

---

## 11. Editor: um componente de cliente com estado em memória, e aviso ao sair

**Decisão**: A tela de criar e editar é **um componente de cliente** que guarda em memória a lista de blocos
(`useReducer`, com ações puras `adicionar`, `mover`, `remover`, `editar`, testáveis em Vitest sem navegador). Cada bloco
tem um identificador gerado no navegador (`crypto.randomUUID()`), que o banco **mantém** ao salvar (as linhas existentes
são atualizadas, não recriadas). Botões **Subir**/**Descer** (sem arrastar) com nome acessível "Subir bloco 3, vídeo",
**Remover** com confirmação.

O botão **Salvar** é uma função de cliente (não um `<form action>`), porque precisa enviar as imagens em sequência e depois
chamar `salvar_estudo`. Se qualquer passo falhar, a mensagem em português diz o que fazer e **todo o estado permanece**.

O **aviso ao sair com alterações não salvas** (RF-038) cobre: fechar ou recarregar a aba (`beforeunload`), clicar em
links do app (um ouvinte de cliques em âncoras internas que abre um `<dialog>` de confirmação) e o botão **Voltar** do
aparelho (uma entrada sentinela no histórico). O botão **Salvar** fica desabilitado enquanto não há alteração, e é essa
marca de "há alteração" que também decide se `editado_em` muda: salvar sem alterar não conta como edição.

**Por quê**: O requisito de "não perder o que escreveu" (RF-037) e a necessidade de enviar imagens em sequência pedem
estado de cliente; manter a lógica de blocos em funções puras a deixa testável sem montar a tela. O botão Voltar é o caso
que mais escapa nos aplicativos de celular, por isso é tratado explicitamente e **coberto por teste ponta a ponta**.

**Alternativas descartadas**:
- *Formulário nativo com `useActionState` (padrão da 007)*: funciona para um texto e uma imagem, mas não para vários
  blocos e envios em sequência sem perder o estado da tela.
- *Salvamento automático*: descartado na especificação.
- *Biblioteca de formulários ou de arrastar e soltar*: o requisito é explicitamente sem arrastar; sem dependência (II).

---

## 12. Prévia: do que está salvo, como na 007

**Decisão**: A prévia (`/estudos/gerenciar/[id]/visualizar`) mostra o estudo **como está gravado**, com os mesmos
componentes dos leitores (item da lista e página completa) e uma faixa "Prévia: os leitores ainda não veem" quando não está
publicado. O editor oferece **Salvar e ver a prévia**: salva e abre a prévia, e o botão **Voltar a editar** retorna.

**Por quê**: Reusa 100% dos componentes de leitura (a prévia **não pode** divergir do que o leitor vê) e é o padrão da 007.
Uma prévia do que ainda **não** foi salvo exigiria desenhar o estudo a partir do estado do editor, em duas implementações.

**Alternativas descartadas**: *prévia ao vivo ao lado do editor*: duplica a renderização e ocupa a tela pequena do celular.

---

## 13. Rotas, permissões e navegação

**Decisão**: Rotas novas sob `/estudos` (leitura) e `/estudos/gerenciar` (gestão), listadas em
[contracts/rotas.md](contracts/rotas.md). `REGRAS_DE_ROTA` ganha `/estudos/gerenciar` (administrador e líder), e o atalho
**Gerenciar estudos** entra em `atalhosPorPapel`. A tela inicial troca o espaço reservado "Estudos" (hoje em `RESERVADOS`)
por um cartão **Estudos** que leva à lista: **1 toque** a partir do início, **2** para abrir um estudo (constituição I,
CS-002). A barra de navegação inferior **não ganha item novo**: já tem 5 a 6 itens e os informativos também não estão nela.

**Por quê**: O proxy já manda quem não está logado para `/entrar` para toda rota fora das públicas, então `/estudos/**`
**não precisa de nenhuma mudança no proxy** e **não** entra na lista de rotas públicas (RF-010).

**Alternativas descartadas**: *item na barra inferior*: a barra de 6 itens em 360 px já é apertada.

---

## 14. Testes: a matriz de papéis da 007 estendida, mais as regras novas

**Decisão**: Permissões e acesso estão entre as áreas de teste obrigatório (constituição IV), então a **mesma matriz de 13
papéis** da 007 é reaproveitada para os estudos, nas **três camadas** (pgTAP, API real, telas), e **acrescentam-se** os
testes das regras que são novas: salvamento atômico dos blocos, a área de espera de imagens, a regra de descrição, o gatilho
de desativação do ministério e a busca sem acentos. Detalhes em [contracts/matriz-permissoes.md](contracts/matriz-permissoes.md).

Para **não editar** a massa de teste da 007 (`informativos_matriz.inc`, já entregue e usada por 077 a 090), cria-se
`supabase/tests/fixtures/estudos_matriz.inc`, que repete os 13 atores e os ministérios X, Y e Z com os mesmos
identificadores e traz os 10 estudos da matriz.

**Por quê**: A prova de que "o teste roda como a pessoa e não como dono do banco" (armadilha 1) já está no auxiliar
`pg_temp.como`; copiá-lo mantém a garantia. Editar a massa existente colocaria 14 arquivos de teste da 007 em risco por uma
refatoração que não é desta funcionalidade.

**Alternativas descartadas**: *extrair os atores para um arquivo comum e alterar 077 a 090*: refatoração de teste fora do
escopo; pode ser feita depois como tarefa própria.

---

## 15. Documentação e registro de decisões

**Decisão**: Duas ADRs novas, escritas na implementação: **0017 — Estudos: acesso herdado, imagens em área de espera e
vídeo consultado pelo servidor** (decisões 1, 4, 5, 6 e 7) e **0018 — Estudos: gatilho de arquivamento ao desativar o
ministério** (decisão 10). Atualizar `docs/estrutura.md` (linha da área Estudos nas seções 2 e 3) e o README.

**Por quê**: A constituição VII pede registro das decisões que mudam arquitetura; a 007 fez o mesmo (ADR 0013 e 0014).
