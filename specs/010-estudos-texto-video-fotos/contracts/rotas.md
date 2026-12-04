# Contrato de Rotas (telas), Ações e Vídeo: Estudos

Complementa o [rotas.md da 007](../../007-informativos-igreja-ministerios/contracts/rotas.md). A regra efetiva de
segurança está no banco ([banco-rpc.md](banco-rpc.md), [matriz-permissoes.md](matriz-permissoes.md)); este contrato define
a experiência. Toda a interface em pt-BR, mobile-first, alvos ≥ 44 px, estado sempre por **ícone + texto + cor** (nunca só
cor), datas por extenso no formato brasileiro e fuso de São Paulo.

## Rotas novas e ajustadas

| Rota | Quem acessa | Função |
|------|-------------|--------|
| `/inicio` (ajustada) | `aprovado` | O espaço reservado "Estudos" vira o cartão **Estudos** (link para `/estudos`). Para administradores e líderes, o bloco de gestão ganha **Gerenciar estudos** |
| `/estudos` | `aprovado` | Lista principal: publicados que a pessoa pode ler. Busca por título, filtros **Todos**, **Da igreja** e um por ministério dela (administrador: todos os ativos). Link para **Arquivados**. Botão **Carregar mais** (`?limite=`, de 10 em 10) |
| `/estudos/arquivados` | `aprovado` | Seção "Arquivados": mesmo formato, busca, filtros e paginação (o filtro inclui ministérios desativados com arquivados que a pessoa pode ler) |
| `/estudos/[id]` | quem pode ler | Estudo completo (ver "Leitura") |
| `/estudos/[id]/imagem/[imagemId]` | quem pode ler | **Rota de arquivo** (não é tela). `?t=leitura` (padrão) ou `?t=miniatura` (só a capa). `404` idêntico para "não existe" e "não pode ler"; `Cache-Control: private, max-age=31536000, immutable`; `X-Content-Type-Options: nosniff` |
| `/estudos/gerenciar` | administrador, líder | **Gerenciar estudos** (lista com título, escopo, estado, data e ações por estado; filtros por escopo e por estado; **Carregar mais**). Botão **Novo estudo** |
| `/estudos/gerenciar/novo` | administrador, líder | Editor em modo criação |
| `/estudos/gerenciar/[id]` | quem gere o estudo | Editor em modo edição (escopo **só leitura**), ações de estado e **Excluir** |
| `/estudos/gerenciar/[id]/visualizar` | quem gere o estudo | **Prévia**: item da lista e página completa **como os leitores veriam**, com a faixa "Prévia: os leitores ainda não veem" quando não está publicado. Botão **Voltar a editar** |

Visitante: o proxy já o manda para `/entrar` (com `?voltar=`) em **qualquer** rota fora das públicas; `/estudos` **não**
entra em `ROTAS_PUBLICAS` e a página pública de informativos não lista nem linka estudos. Conta pendente ou recusada:
levada à tela da situação pelo layout. Participante comum e membro sem liderança: `/estudos/gerenciar*` redireciona ao
início (`REGRAS_DE_ROTA`), e o banco recusa do mesmo jeito se alguém chamar as funções.

## Lista (item)

Cada item é **um único link** de alvo grande para `/estudos/[id]`, na ordem: **capa** (miniatura, com a descrição como
texto alternativo; sem capa, nada), selos (**Novo**; **Da igreja** ou o nome do ministério), **título**, **resumo** e **data
de publicação**. Estados: lista vazia com mensagem amigável por filtro/busca ("Nenhum estudo no momento.", "Nenhum estudo
encontrado para esta busca."); imagem com falha não quebra o item.

## Leitura (`/estudos/[id]`)

Ordem na página: selos e **título**; linha de escopo; **data de publicação** e, quando houver, **editado em** com a data;
a **capa** (tamanho de leitura); o **resumo**; e os **blocos na ordem** do estudo.

| Bloco | Como aparece |
|-------|--------------|
| Texto | Elementos React gerados do Markdown restrito: parágrafos, `<h2>` para título, negrito, itálico, listas e links `http`/`https`/`mailto` em nova aba (`rel="noopener noreferrer"`). Nada de HTML |
| Fotos | Cada foto com `alt` = descrição, `width`/`height` guardados, `loading="lazy"`, legenda abaixo. Tocar abre a ampliação |
| Vídeo | Cartão em 16:9, largura total: imagem guardada pelo app (ou fundo neutro), **título do vídeo** e botão grande **Assistir**; aviso curto "Este vídeo é exibido pelo YouTube." |

**Ampliação de foto** (`<dialog>` modal): foto inteira na tela, botões **Fechar**, **Anterior** e **Próxima** (≥ 44 px, com
nome acessível "Foto 2 de 7"), legenda visível, `Esc` fecha, setas do teclado navegam, o foco volta à foto de origem. Navega
entre as fotos **de todo o estudo**, na ordem em que aparecem, e a primeira não oferece "Anterior" nem a última "Próxima".

**Vídeo ao tocar em Assistir**:

1. O botão passa a "Carregando…" e o app chama a ação `verificarVideoParaAssistir(estudoId, blocoId)`.
2. A ação lê o bloco **com a sessão da pessoa** (RLS: sem permissão, resposta "indisponível" igual à de vídeo removido) e
   consulta o YouTube (decisão 6 do research).
3. `disponivel` → cria o `<iframe>` com
   `src="https://www.youtube-nocookie.com/embed/<id>?autoplay=1&rel=0&playsinline=1"`,
   `title="<título do vídeo>"`, `allow="encrypted-media; picture-in-picture; fullscreen"`, `allowfullscreen`,
   `referrerpolicy="strict-origin-when-cross-origin"` (o YouTube recusa incorporação sem referência) e `sandbox`
   restritivo com `allow-scripts allow-same-origin allow-presentation allow-popups allow-popups-to-escape-sandbox`.
   O `<iframe>` ocupa a largura da tela em 16:9.
4. `indisponivel` → o cartão mostra "Este vídeo não está mais disponível no YouTube." e o link **Tentar abrir no
   YouTube** (`https://www.youtube.com/watch?v=<id>`, nova aba). O resto da página não muda.
5. `inconclusivo` (rede) → cria o `<iframe>` como no passo 3.

Nada de YouTube é pedido pelo navegador antes do toque. O **CSP** do app hoje é inexistente; se for criado, precisará
liberar `frame-src https://www.youtube-nocookie.com` e nada de `i.ytimg.com`.

Quem **não pode ler** (ou o id não existe) vê a **mesma** tela "Estudo não disponível", com link para a lista (e **sem**
distinguir). O mesmo vale para o `404` da rota de imagem.

## Editor (`/estudos/gerenciar/novo` e `/estudos/gerenciar/[id]`)

Componente de cliente (decisão 11 do research). Estrutura da tela, de cima para baixo:

1. **Lembrete de privacidade** (aviso curto e fixo): "Não escreva dados pessoais de membros (nomes, telefones, saúde,
   família) nos estudos." (RF-036)
2. **Para quem é**: escolha do escopo na criação (um só ministério → já definido; vários → seleção; administrador → "Da
   igreja" ou qualquer ministério ativo), **só leitura** na edição. Opções vindas de `ministerios_para_estudo()`.
3. **Título** (contador 120), **Resumo** (contador 300).
4. **Capa** (opcional): escolher imagem, prévia, **descrição obrigatória** com a explicação de que serve a quem usa
   leitor de tela, **Trocar**, **Remover**.
5. **Conteúdo**: a lista de blocos, cada um num cartão com número e tipo, e os botões **Subir**, **Descer** (desabilitados no
   primeiro e no último) e **Remover** (com confirmação). Dentro do bloco:
   - **Texto**: o editor de texto com os botões **Título**, **Negrito**, **Itálico**, **Lista** e **Link** (inserem a
     marcação) e contador (10.000).
   - **Vídeo**: campo do link do YouTube + botão **Verificar**; a ação `consultarVideo(url)` devolve o título e a
     pré-visualização (que é mostrada) ou a mensagem de recusa; campo do **título do vídeo** (preenchido pelo YouTube, editável).
   - **Fotos**: **Adicionar fotos** (seleção múltipla); cada foto com prévia, **descrição obrigatória**, **legenda
     opcional**, **Subir**/**Descer** dentro do bloco e **Remover**. A tela explica os limites (JPEG, PNG ou WebP; até 10 MB
     cada; até 20 fotos por estudo, capa incluída) antes e na mensagem de recusa.
   - Botões **Adicionar texto**, **Adicionar vídeo** e **Adicionar fotos** abaixo da lista (≥ 44 px, rótulo visível).
6. **Salvar**, **Salvar e ver a prévia** e, quando cabível, **Salvar e publicar**. **Salvar** fica desabilitado sem
   alterações. Em estudo já criado: ações de estado (**Publicar**, **Voltar a rascunho**, **Arquivar**, **Desarquivar**) e
   **Excluir** (confirmação clara de que não pode ser desfeito, com a sugestão de arquivar quando publicado).

**Erros**: mensagem em português **no topo e junto do campo**, ligada por `aria-describedby`; o estado do editor
(textos, blocos, arquivos já reduzidos e identificadores já enviados) **nunca é descartado**. Falha de conexão: "Sem
conexão. Seu texto e seus blocos continuam aqui. Verifique a internet e toque em Salvar de novo."

**Sair com alteração não salva**: `beforeunload`, interceptação de cliques em links internos e botão Voltar, todos com a
mesma confirmação em `<dialog>`.

## Ações do servidor (Server Actions)

Em `src/app/(app)/estudos/gerenciar/acoes.ts`. Cada uma valida a **forma** com Zod, **limpa** o texto (`limparTexto`) e
repassa ao banco, que é quem decide; devolve `{ ok: true, ... }` ou `{ ok: false, erro: "<código ou mensagem>" }`.

| Ação | Entrada | Faz |
|------|---------|-----|
| `enviarImagem` | `FormData`: papel, arquivo(s) JPEG já reduzidos, largura, altura | Confere assinatura e tamanho; `guardar_imagem_pendente_estudo`; devolve o id |
| `consultarVideo` | `url` | Extrai o id; consulta o oEmbed; baixa e guarda a pré-visualização como pendente; devolve `{ videoId, titulo, previaId, previaDataUrl }` ou o erro |
| `salvarEstudo` | JSON do conteúdo (ver `salvar_estudo`) | Valida a forma, limpa os textos e chama `salvar_estudo`; devolve o `id` |
| `mudarEstado` | `id`, ação (`publicar`, `despublicar`, `arquivar`, `desarquivar`) | Chama a função do estado |
| `excluirEstudo` | `id` | Chama `excluir_estudo` |

E, na leitura: `verificarVideoParaAssistir(estudoId, blocoId)` em `src/app/(app)/estudos/acoes.ts`.

Depois de salvar ou mudar o estado, `revalidatePath` em `/estudos`, `/estudos/arquivados`, `/estudos/gerenciar`,
`/estudos/[id]` e `/inicio`.

## Formatos de link do YouTube aceitos

O app aceita **somente** estes formatos e extrai o identificador (11 caracteres `[A-Za-z0-9_-]`); o resto, inclusive
parâmetros extras como tempo de início e lista de reprodução, é **ignorado**:

| Domínio | Caminho | Exemplo |
|---------|---------|---------|
| `youtube.com`, `www.youtube.com`, `m.youtube.com` | `/watch?v=<id>` | `https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=30s` |
| mesmos | `/shorts/<id>`, `/embed/<id>`, `/live/<id>` | `https://youtube.com/shorts/dQw4w9WgXcQ` |
| `youtu.be` | `/<id>` | `https://youtu.be/dQw4w9WgXcQ?si=abc` |
| `www.youtube-nocookie.com` | `/embed/<id>` | |

Só `https`. Outro domínio (inclusive parecido, como `youtube.com.exemplo.com`), canal, lista, página inicial, texto que
não é link ou identificador inválido: recusado com "Use um link de vídeo do YouTube, como https://youtu.be/…".

## Mensagens (textos fixos, em pt-BR)

| Situação | Texto |
|----------|-------|
| Estudo não disponível | "Estudo não disponível. Ele pode ter sido retirado ou você pode não ter acesso." |
| Link que não é do YouTube | "Use um link de vídeo do YouTube, como https://youtu.be/…" |
| Vídeo não encontrado na verificação | "Não encontramos esse vídeo ou ele não permite ser exibido em outros sites." |
| Verificação sem resposta | "Não foi possível verificar o vídeo agora. Tente de novo em instantes." |
| Foto sem descrição | "Escreva uma descrição curta da foto. Ela serve a quem usa leitor de tela." |
| Arquivo que não é imagem | "Escolha uma imagem JPEG, PNG ou WebP." |
| Limite de fotos | "Um estudo pode ter no máximo 20 fotos, contando a capa." |
| Vídeo indisponível ao assistir | "Este vídeo não está mais disponível no YouTube." |
| Publicar sem blocos | "Adicione ao menos um bloco antes de publicar." |
| Aviso do YouTube | "Este vídeo é exibido pelo YouTube." |
