# 0017 — Estudos: acesso herdado do estudo, área de espera das imagens, imagens no Postgres e vídeo consultado pelo servidor

- **Data**: 2026-12-04
- **Situação**: Aceita e implementada
- **Origem**: plano de `010-estudos-texto-video-fotos` ([research](../../specs/010-estudos-texto-video-fotos/research.md), decisões 1, 4, 5, 6 e 7)

## Contexto

Um estudo é feito de blocos (texto, vídeo e fotos), com capa opcional, e só quem tem conta aprovada o lê; o de ministério,
só quem participa dele. Pode ter até 20 fotos (cerca de 200 KB cada) e vídeos do YouTube. Três limites pesam: o corpo de uma
Server Action (cerca de 1 MB, ADR 0014), o plano gratuito (banco de 500 MB e 5 GB de tráfego por mês, constituição VI) e a
privacidade (ler um estudo não pode gerar conexão com o YouTube até a pessoa tocar para assistir).

## Decisão

### Acesso

1. O desenho é o da ADR 0013: **RLS em `estudos`**, a regra "quem pode ler" escrita **uma vez** em `pode_ler_estudo(ministerio_id,
   situacao)`, leitura pela **visão `security_invoker`** `estudos_leitura`, e **escrita só por funções `security definer`**
   (`salvar_estudo`, `publicar_estudo`, `despublicar_estudo`, `arquivar_estudo`, `desarquivar_estudo`, `excluir_estudo`,
   `guardar_imagem_pendente_estudo`) que conferem `pode_gerir_estudo` antes de tudo e devolvem códigos de erro estáveis.
2. **Blocos e imagens não têm regra própria**: a política deles é "existe o estudo para mim" (`exists` sobre `estudos`). Quem não
   lê o estudo não lê bloco nem imagem, por nenhuma das quatro origens (tabela, visão, blocos, imagens), e a rota de imagem dá o
   mesmo 404 para "não existe", "não pode ler" e "id mal formado".

### Salvar por inteiro e a área de espera das imagens

3. O conteúdo (título, resumo, capa e blocos, com a ordem) é gravado por **uma função atômica**, `salvar_estudo`: ou grava tudo ou
   nada. As **imagens não viajam nela**: o navegador as envia **uma por vez** (`guardar_imagem_pendente_estudo`), que as guarda em
   `imagens_pendentes_estudo`, ligadas à **pessoa** (não ao estudo), e devolve um identificador. Depois de todas, `salvar_estudo`
   recebe o conteúdo referindo as imagens por identificador e, na mesma transação, **move** as pendentes citadas, mantém as já
   gravadas que continuam citadas, apaga as que deixaram de ser citadas e limpa as pendentes com mais de 24 h (sem tarefa
   agendada). Limite de 50 pendentes por pessoa.
4. Uma falha no meio **não altera o estudo** e **não perde nada na tela**: o navegador guarda os identificadores já recebidos e a
   nova tentativa não reenvia o que já subiu; `imagem_nao_encontrada` (pendente expirada) reenvia as novas uma única vez.

### Imagens no Postgres

5. Ficam em `bytea` em `imagens_estudo`, sempre JPEG, com a regra de acesso do estudo e exclusão em cascata. Alvo do navegador e
   teto do banco: foto e capa **200 KB** e **500 KB**; miniatura da capa **40 KB** e **60 KB**; pré-visualização de vídeo
   **150 KB** no teto. Só a capa tem miniatura. O banco confere assinatura (`ffd8ff`), tamanho e medidas.
6. **Plano B**: mover os bytes para o Supabase Storage se o banco passar de cerca de **300 MB** (conferência a cada trimestre); só a
   rota de imagem e uma migração mudam. Um estudo típico (capa, 6 fotos e 1 vídeo) pesa cerca de 1,5 MB, ou 60 MB por ano.
7. **Tráfego**: a rota lê os bytes **crus** (`Accept: application/octet-stream`, pela função `ler_imagem_estudo`, que devolve o
   domínio `"application/octet-stream"`), medido no spike: imagem de cerca de 400 KB, **400 003 bytes** contra **800 023** em
   hexadecimal. Resposta `private, max-age=31536000, immutable` (imagem nova tem id novo): na segunda visita nenhum byte de imagem
   é baixado de novo (conferido no teste de cache, com o servidor de produção).

### Vídeo

8. **Todo contato com o YouTube é do servidor do app**: ao adicionar, o servidor extrai o identificador do link (só `youtube.com`,
   `www`, `m` e `youtu.be`), consulta o **oEmbed** (que confirma que o vídeo existe e pode ser incorporado, e dá o título) e baixa a
   imagem de pré-visualização (`maxresdefault`, se couber em 150 KB, senão `mqdefault`), guardada como `previa_video`. O host é fixo
   no código, com tempo limite de 5 s e sem seguir redirecionamento para outro host.
9. O leitor vê um cartão (imagem guardada pelo app, título e **Assistir**). Só ao tocar o servidor confere de novo a
   disponibilidade e nasce o `iframe` em `youtube-nocookie.com`, sem nenhum script do Google na página. Vídeo removido: mensagem
   clara com o link, sem quebrar o resto do estudo.
10. **Pré-visualização guardada**: é o único jeito de a lista e a leitura mostrarem uma imagem sem contato com o Google. Guardar a
    imagem de um vídeo público para identificá-lo no próprio estudo é uso editorial pequeno; ela some junto com o bloco ou o
    estudo e nunca é redistribuída fora do app. Premissa da especificação, conferida no planejamento.
11. Para testar sem a internet, as variáveis `YOUTUBE_OEMBED_URL` e `YOUTUBE_IMAGENS_URL` (só no servidor, padrão nos endereços
    reais) apontam, nos testes ponta a ponta, para um servidor falso local que sobe junto com o Playwright.

## Consequências

- Uma única regra de acesso vale para estudo, blocos, imagens e visão; sem URL pública adivinhável e sem arquivo órfão.
- Nunca existe "estudo casca": o estudo só passa a existir quando o conteúdo inteiro é válido.
- O custo de espaço é maior que o dos informativos (cerca de 60 MB por ano contra 18), aceito por haver plano B local.
- Fotos de câmera em formato que o navegador não decodifica (HEIC em alguns aparelhos) mostram "Não foi possível abrir esta
  imagem"; a conferência em celular real está no roteiro manual.

## Alternativas descartadas

- Reaproveitar `pode_ler_informativo`: acopla duas funcionalidades pelo nome e pela assinatura.
- Tabela única de "conteúdos": refatora uma funcionalidade entregue e a página pública, para ganhar pouco.
- Enviar texto e imagens numa só requisição: 20 fotos passam do limite do corpo (1 MB nas Server Actions, 4,5 MB na Vercel).
- Criar o estudo antes e anexar as fotos: deixa estudo pela metade quando um envio falha (viola salvar por inteiro).
- Supabase Storage agora: sobe mais um serviço no CI, duplica a regra de acesso e deixa arquivo órfão ao excluir.
- API de `iframe` do YouTube para detectar erro do player: carrega JavaScript do Google na página de leitura.
- Miniatura direto de `i.ytimg.com`: contato com o Google ao abrir o estudo.
- Reduzir a imagem no servidor (`sharp`): dependência nativa, e a hospedagem recebe a foto grande com pouco tempo de execução.
