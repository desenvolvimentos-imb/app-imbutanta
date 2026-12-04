# Plano de Implementação: Estudos

**Branch**: `010-estudos-texto-video-fotos` | **Data**: 2026-12-04 | **Status**: Implementada | **Spec**: [spec.md](spec.md)

**Entrada**: Especificação em `specs/010-estudos-texto-video-fotos/spec.md`

## Resumo

Décima funcionalidade do app IM Butantã: administradores e líderes publicam **estudos**, gerais ou de um ministério,
compostos por **blocos** de texto, vídeo do YouTube e fotos, e os membros os leem no celular. Há rascunho, publicação,
despublicação, arquivamento (manual ou por desativação do ministério), capa opcional, busca por título e paginação de 10
em 10. Estudos são **só para conta aprovada**: nada aparece a visitantes nem na página pública.

A stack **não muda** (Next.js 16 + Supabase + Vercel) e **nenhuma dependência nova** entra. A funcionalidade repete o
desenho de acesso da 007 (informativos) e acrescenta três coisas que **são novas**:

> **(1) Conteúdo em blocos salvo por inteiro, com imagens passando por uma área de espera. (2) Vídeo do YouTube que
> nunca contata o Google a partir do aparelho do leitor antes do toque. (3) Várias fotos por estudo dentro do plano
> gratuito.** Por isso o plano trata a **atomicidade do salvamento**, a **privacidade do vídeo** e o **orçamento de
> espaço** como o centro do desenho.

Pontos centrais (detalhes em [research.md](research.md)):

- **Acesso por linha como na 007**: RLS em `estudos` com a regra escrita **uma vez** em `pode_ler_estudo`; blocos e imagens
  **herdam** a política do estudo; leitura pela visão `estudos_leitura` (`security_invoker`); escrita só por funções
  `security definer`. Funções-base da 001 a 007 são **reaproveitadas**.
- **Salvar por inteiro**: `salvar_estudo` grava título, resumo, capa e **todos os blocos** de uma vez (ou nada). Imagens
  sobem **uma por vez** para uma área de espera (`imagens_pendentes_estudo`) e `salvar_estudo` as move na mesma transação,
  respeitando o limite de 1 MB das Server Actions. Não existe "estudo casca".
- **Vídeo sem contato com o Google antes do toque**: o **servidor** valida o link, confere a existência pelo oEmbed do
  YouTube, preenche o título e **guarda a imagem de pré-visualização**. A incorporação (`youtube-nocookie.com`) só nasce
  no toque, depois de uma nova conferência feita pelo servidor, **sem carregar nenhum script do YouTube**.
- **Texto**: o Markdown restrito da 007, **estendido** com título (`## `) e itálico (`*x*`) por opções desligadas por
  padrão, de modo que informativos e página pública não mudam. Desenhado em elementos React, nunca HTML.
- **Imagens no Postgres** (ADR 0014), em um tamanho por foto (alvo 200 KB) e miniatura só na capa; plano B (Storage) com
  gatilho de ~300 MB.
- **Estados** em cinco funções pequenas; **desativar o ministério** arquiva os publicados por um **gatilho**, sem
  redefinir `desativar_ministerio` pela quarta vez.
- **Editor de cliente** com blocos em memória, subir/descer sem arrastar, aviso ao sair e nada perdido em falha.
- **Prova do acesso em três camadas** a partir da **mesma matriz de 13 papéis** da 007
  ([contracts/matriz-permissoes.md](contracts/matriz-permissoes.md)).

## Contexto Técnico

**Linguagem/Versão**: TypeScript 5.x em Node.js 22 LTS; SQL (Postgres 15+ do Supabase), igual à 001 a 009

**Dependências principais**: as da 001 a 009 (Next.js 16, React 19, `@supabase/supabase-js`, `@supabase/ssr`, Tailwind CSS,
Zod). **Nenhuma dependência nova**, nem extensão no banco: texto com o interpretador próprio, imagem reduzida com o
`canvas` do navegador, ampliação com `<dialog>`, vídeo por `fetch` do servidor e `<iframe>`.

**Armazenamento**: Supabase Postgres: 4 tabelas, 3 tipos, 1 visão e ~14 funções novas; imagens em `bytea`. Ver
[data-model.md](data-model.md). Sem Supabase Storage.

**Testes**: Vitest (texto, endereço do YouTube, validação, imagem, lógica do editor, mensagens, rotas), pgTAP via
`supabase test db` (matriz de acesso e regras do banco), Vitest com sessões reais do `supabase-js` (acesso pela API e
gravações simultâneas), Playwright (fluxos e acesso nas telas, celular emulado, axe), com um **servidor falso de YouTube**
para o ponta a ponta.

**Plataforma alvo**: navegadores móveis modernos (Chrome Android, Safari iOS) e desktop; PWA

**Tipo de projeto**: aplicação web única (Next.js com o Supabase como backend)

**Metas de desempenho** (CS-007): texto de um estudo com 20 fotos e 3 vídeos legível em ≤ 3 s em conexão móvel comum e
lista utilizável em ≤ 3 s com 200 estudos publicados: 10 itens por vez, uma consulta à visão, **só miniaturas de capa**
na lista, fotos com carregamento tardio e dimensões conhecidas

**Restrições**: custo zero; somente online; pt-BR; WCAG AA; mobile-first (leitura a 360 px sem rolagem horizontal); dados
mínimos (único dado pessoal novo: `criado_por`, uma referência); datas no formato brasileiro e fuso America/Sao_Paulo;
**o CI não sobe o serviço de armazenamento do Supabase**; **ler um estudo não pode contatar o YouTube antes do toque**

**Escala/Escopo**: dezenas de ministérios, centenas de pessoas, ~40 estudos por ano, até 30 blocos e 20 fotos por estudo;
8 telas novas, 1 rota de arquivo (imagem) e 1 tela ajustada (início)

### Limites gratuitos e o que acontece ao ultrapassar (constituição VI)

Nenhum serviço novo. Os limites da 001 continuam valendo. Impacto desta funcionalidade, **maior que o da 007** porque os
estudos carregam várias fotos:

| Serviço | Limite relevante | Impacto desta funcionalidade |
|---------|------------------|------------------------------|
| Supabase Postgres (500 MB) | espaço do banco | Estudo típico: capa (≈ 200 + 40 KB) + 6 fotos (≈ 6 × 200 KB) + 1 pré-visualização de vídeo (≈ 70 KB) ≈ **1,5 MB**. **~40 estudos por ano ≈ 60 MB por ano** (os informativos somam ≈ 18 MB por ano). **Pior caso** de um estudo: 20 fotos de 500 KB + capa ≈ 10,5 MB, e a área de espera guarda no máximo 50 imagens por pessoa por 24 h (~25 MB). **Alerta**: conferir "Uso do banco" a cada trimestre; ao passar de **~300 MB**, aplicar o **plano B** (mover os bytes para o Supabase Storage, 1 GB grátis: só a rota de imagem e uma migração mudam) ou excluir estudos antigos. Ao estourar de fato, o Supabase pausa escritas: por isso o alerta vem bem antes |
| Supabase (tráfego de saída, 5 GB/mês) | banda | O PostgREST devolve `bytea` em hexadecimal (**2×**). Com cache `immutable` cada aparelho baixa cada foto **uma vez**. Pior caso (300 pessoas leem 3 estudos novos por mês, cada um com ~8 imagens de ~150 KB): ≈ 1,1 GB × 2 ≈ **2,2 GB/mês**, abaixo do limite, mas é o ponto mais próximo dele: **medir** e, se der, pedir o binário sem hexadecimal (risco R4). A consulta do vídeo não tem custo (só texto) |
| Vercel Hobby | banda, tempo de execução | Rota de imagem leve. Cada envio de imagem ≤ 0,6 MB (abaixo dos 1 MB da Server Action e dos 4,5 MB da Vercel). Cada **toque em Assistir** faz 1 consulta ao oEmbed (≈ 0,2 s); cada **Verificar** do autor faz 2 (oEmbed e imagem) |
| YouTube (oEmbed e imagens) | sem chave, sem limite documentado | Uso **pequeno e feito só pelo servidor** (≈ 1 a 3 consultas por estudo com vídeo mais 1 por toque). Se o YouTube recusar ou mudar o endereço, a **leitura de estudos já salvos não é afetada** (a imagem é nossa); só **adicionar** vídeo novo e a conferência ao tocar se degradam (a conferência inconclusiva libera o player mesmo assim). Registrado na ADR 0017 |

## Verificação da Constituição

*Portão: deve passar antes da Fase 0. Reavaliado após o design da Fase 1.*

| Princípio | Avaliação | Como o plano atende |
|-----------|-----------|---------------------|
| I. Mobile-first, PWA, pt-BR, WCAG AA | ✅ | Abrir um estudo: início → **Estudos** → estudo (**2 toques**; máx. 3). Editor com botões ≥ 44 px, **subir/descer** em vez de arrastar, rótulos visíveis, erro ligado ao campo; ampliação de foto em `<dialog>` com foco, `Esc` e setas; vídeo em 16:9 na largura da tela; `alt` obrigatório; verificação axe e foco visível nos testes |
| II. Simplicidade e YAGNI | ✅ | **Sem dependência nova**; sem Storage (imagem no banco, plano B pronto); sem editor visual; sem salvamento automático; sem tarefa agendada (as pendentes velhas são apagadas na gravação seguinte); prévia só do que está salvo; sem pin, validade e "público". As poucas peças novas (área de espera, gatilho) têm justificativa em "Complexidade" |
| III. Robustez onde importa | ✅ | `salvar_estudo` **atômica** com trava da linha; transições de estado fechadas e com `for update`; texto limpo em 3 camadas; erros com código estável em pt-BR; **nada se perde** na tela em falha; excluir apaga imagens por cascata; restrições por tipo de bloco e por papel de imagem |
| IV. Testes automatizados | ✅ | Permissões estão entre as áreas obrigatórias: **matriz de 13 papéis em 3 camadas**, controle positivo em toda negação, prova de que o teste roda como a pessoa e **teste por sabotagem** antes do PR. Mais E1 a E22 para as regras novas. Conceitos explicados em [matriz-permissoes.md](contracts/matriz-permissoes.md) e na §8 da matriz da 007 |
| V. Privacidade/LGPD | ✅ | Único dado pessoal novo: `criado_por` (referência, `set null` ao excluir a conta, nenhuma tela o lê). **Nenhum registro de leitura.** Vídeo: **zero contato com o Google do aparelho do leitor antes do toque**, incorporação `nocookie`, aviso curto. Texto de estudo guarda a recomendação de não incluir dados pessoais (lembrete na criação). Acesso por papel **no banco**; conta pendente nunca lê |
| VI. Custo zero | ✅ | Nenhum serviço novo; consumo de espaço e tráfego **estimado, com gatilho e plano B** na tabela acima; vídeo só incorporado (nunca guardado); foto reduzida no navegador antes do envio |
| VII. Documentação pt-BR | ✅ | ADR 0017 (acesso herdado, área de espera de imagens, vídeo consultado pelo servidor) e ADR 0018 (gatilho do ministério) a escrever na implementação; comentários com o porquê; `docs/estrutura.md` e README atualizados |
| Migrações automatizadas (constituição 1.3.0) | ✅ | 6 migrações novas pelo workflow `migracoes.yml` (ADR 0005); **nenhuma migração existente é editada** e **nenhuma função existente é redefinida** (o gatilho evita a quarta cópia de `desativar_ministerio`) |
| Fluxo de branches | ✅ | A branch `010-estudos-texto-video-fotos` sai de `develop` ao começar a implementação (as pastas de spec já criadas vão junto). Nada em `main` |
| Fluxo Spec Kit | ✅ | specify → **plan** (este) → tasks → implement |

**Resultado do portão**: aprovado, sem violações.

**Reavaliação pós-design (Fase 1)**: mantida a aprovação. O design acrescentou 4 tabelas, 1 visão e ~14 funções, e **três
peças fora do padrão da 007** (área de espera de imagens, vídeo consultado pelo servidor e gatilho de desativação), todas
justificadas em "Complexidade". O ponto de maior risco para o princípio VI é o **tráfego de saída do Supabase** (R4),
que tem medição prevista antes do PR.

## Estratégia de testes

Acesso e permissões são área de teste obrigatória. A matriz completa está em
[contracts/matriz-permissoes.md](contracts/matriz-permissoes.md): **13 atores**, **10 recursos**, **8 operações**, mudanças
no tempo **T1 a T10** e regras novas **E1 a E22**. Conceitos (para o mantenedor que está aprendendo, constituição IV):

- **pgTAP** testa dentro do banco, **como cada pessoa** (papel e JWT do ator), nunca como dono do banco, que ignora a RLS.
- **RLS não dá erro, ela some com as linhas**: por isso o teste compara um mapa de quem vê (✓) e quem não vê (✗), e cada
  negação tem um **controle positivo**.
- **Teste do teste (sabotagem)**: antes do PR, tornar `pode_ler_estudo` ou `pode_gerir_estudo` sempre verdadeira, tirar a
  checagem de conta aprovada e tirar a política herdada de `imagens_estudo`; cada sabotagem deve deixar vermelho o que a
  vigia.
- **Servidor falso de vídeo**: o Next consulta o YouTube **pelo servidor**, fora do alcance do navegador de teste; as
  variáveis `YOUTUBE_OEMBED_URL` e `YOUTUBE_IMAGENS_URL` apontam para um servidor local que responde como o YouTube
  (200, 404, 401, erro de rede).

| Camada | Arquivos novos |
|--------|----------------|
| pgTAP | `097_rls_estudos`, `098_gestao_permissoes_estudos`, `099_salvar_estudo`, `100_imagens_estudo`, `101_ciclo_estudos`, `102_mudancas_participacao_estudos`, `103_busca_e_visao_estudos`, `104_restricoes_estudos`, `105_gestao_permissoes_estado_estudos` + `fixtures/estudos_matriz.inc` |
| Vitest unitário | `texto-estudo`, `texto-caracterizacao-informativos`, `youtube`, `validacao-estudos`, `imagem-estudos`, `editor-estudo` (a lógica de blocos), `salvar-cliente`, `busca-estudos`, `erros-estudos` |
| Vitest integração | `estudos-acesso-api`, `estudos-salvar-concorrente` |
| Playwright | `estudos-leitura`, `estudos-acesso`, `estudos-criar-publicar`, `estudos-video`, `estudos-fotos`, `estudos-gestao`, `estudos-arquivados`, `estudos-privacidade`, `estudos-desempenho` + acessibilidade das telas novas em `acessibilidade.spec.ts` |

A 009 pediu que testes de **acesso** rodem **inteiros** em toda mudança; o CI já roda `supabase test db` e a integração
inteiros. O ponta a ponta continua sobre o build de produção (009), então os testes novos entram **sem aumentar** o tempo
de CI além do que cada tela nova custa.

## Estrutura do Projeto

### Documentação (esta funcionalidade)

```text
specs/010-estudos-texto-video-fotos/
├── plan.md                    # Este arquivo
├── research.md                # Fase 0: 15 decisões e alternativas
├── data-model.md              # Fase 1: tabelas, visão, estados, limites
├── quickstart.md              # Fase 1: como rodar e validar de ponta a ponta
├── contracts/
│   ├── matriz-permissoes.md   # 13 papéis × recursos × operações; plano de testes de acesso
│   ├── banco-rpc.md           # Visão, leitura por RLS e funções (RPC) e seus erros
│   ├── rotas.md               # Telas, ações do servidor, vídeo e mensagens
│   └── formato-texto.md       # Diferença para o Markdown da 007 (título e itálico)
├── checklists/
│   └── requirements.md        # Qualidade da especificação
└── tasks.md                   # Fase 2 (gerado por /speckit-tasks, não por este comando)
```

### Código-fonte (acréscimos e mudanças sobre a 001 a 009)

```text
supabase/
├── migrations/
│   ├── 20261204120001_estudos_tipos_e_tabelas.sql     # tipos, texto_estudo_valido, 4 tabelas, restrições, índices, gatilho do escopo
│   ├── 20261204120002_estudos_acesso.sql              # pode_ler/pode_gerir, RLS, permissões por coluna, visão (US1)
│   ├── 20261204120003_estudos_escrita.sql             # exigir_gestor, pendentes, salvar_estudo, ministerios_para_estudo (US2, US4, US5)
│   ├── 20261204120004_estudos_publicar.sql            # publicar_estudo (US2)
│   ├── 20261204120005_estudos_estados.sql             # despublicar, arquivar, desarquivar, excluir (US3)
│   └── 20261204120006_estudos_desativar_ministerio.sql # gatilho: arquiva os publicados ao desativar o ministério (US6)
├── tests/                                              # pgTAP 097 a 105 + fixtures/estudos_matriz.inc
└── seed.sql                                            # AJUSTA: estudos fictícios

src/
├── app/(app)/
│   ├── inicio/page.tsx                                 # AJUSTA: cartão Estudos no lugar do espaço reservado; atalho de gestão
│   └── estudos/
│       ├── page.tsx                                    # NOVO: lista principal, busca e filtros
│       ├── acoes.ts                                    # NOVO: verificarVideoParaAssistir
│       ├── arquivados/page.tsx                         # NOVO: seção Arquivados
│       ├── [id]/
│       │   ├── page.tsx                                # NOVO: leitura completa
│       │   └── imagem/[imagemId]/route.ts              # NOVO: rota de imagem (RLS; 404 idêntico; cache imutável)
│       └── gerenciar/
│           ├── page.tsx                                # NOVO: lista de gestão
│           ├── acoes.ts                                # NOVO: enviarImagem, consultarVideo, salvarEstudo, mudarEstado, excluirEstudo
│           ├── novo/page.tsx                           # NOVO: editor (criar)
│           └── [id]/
│               ├── page.tsx                            # NOVO: editor (editar), estado, excluir
│               └── visualizar/page.tsx                 # NOVO: prévia
├── lib/
│   ├── estudos/
│   │   ├── texto.ts                                    # NOVO: reexporta o interpretador com título e itálico ligados
│   │   ├── validacao.ts                                # NOVO: esquemas Zod (forma do JSON, limites, filtros da lista)
│   │   ├── consultas.ts                                # NOVO: leituras (visão, blocos, imagens, gestão)
│   │   ├── youtube.ts                                  # NOVO: extrair o id; consultar oEmbed e imagem (só servidor)
│   │   ├── imagem.ts                                   # NOVO: limites e preparo no navegador (reusa informativos/imagem.ts)
│   │   ├── editor.ts                                   # NOVO: lógica pura dos blocos (adicionar, mover, remover, validar)
│   │   ├── salvar-cliente.ts                           # NOVO: orquestra o Salvar (imagens uma a uma, depois o estudo)
│   │   ├── busca.ts                                    # NOVO: normalização da busca (par do `titulo_busca`)
│   │   ├── erros.ts                                    # NOVO: tradução dos códigos do banco
│   │   └── datas.ts                                    # reusa informativos/datas.ts (reexporta)
│   ├── informativos/
│   │   ├── texto.ts                                    # AJUSTA: opções { titulos, italico } desligadas por padrão
│   │   └── imagem.ts                                   # AJUSTA: `reduzirImagem` aceita alvo e "sem miniatura"
│   └── auth/
│       ├── permissoes.ts                               # AJUSTA: rota /estudos/gerenciar e atalho Gerenciar estudos
│       └── mensagens-erro.ts                           # AJUSTA: códigos novos de estudos
└── components/                                         # NOVOS: ItemEstudo, LeituraEstudo, TextoEstudo, BlocoVideo,
                                                        #   GaleriaFotos, FormularioEstudo, EditorBlocos, BlocoTextoEditor,
                                                        #   BlocoVideoEditor, BlocoFotosEditor, CampoCapa, FiltroEstudos,
                                                        #   BuscaEstudos, AcoesEstudo, AvisoSair, EstudoIndisponivel;
                                                        #   AJUSTA EditorTexto (botões Título e Itálico, desligados por padrão) e FiltroGestao
                                                        #   (genérico: props `base` e `rotuloGeral`; não existe FiltroGestaoEstudos)

tests/
├── unit/          # ver "Estratégia de testes"
├── integration/   # estudos-acesso-api, estudos-salvar-concorrente
├── e2e/           # estudos-*.spec.ts + servidor falso de YouTube (tests/e2e/apoio/youtube-falso.ts)
└── ...

docs/
├── decisions/     # NOVAS: 0017 (acesso herdado, área de espera, vídeo pelo servidor), 0018 (gatilho do ministério)
└── estrutura.md   # AJUSTA: linha da área Estudos nas seções 2 e 3

playwright.config.ts   # AJUSTA: sobe o servidor falso de YouTube e define as variáveis do app nos testes
next.config.ts         # AJUSTA (se preciso): serverActions.bodySizeLimit, conforme o risco R1
```

**Decisão de estrutura**: aplicação web única já existente; mantém a organização por funcionalidade (`lib/<área>`, rotas em
`app/(app)`) e o mesmo desenho de URLs dos informativos: leitura em `/estudos`, gestão em `/estudos/gerenciar` (o estudo
**geral** não pertence a nenhum ministério e a gestão reúne todos os escopos). As telas de leitura e de prévia usam **os
mesmos componentes** (`ItemEstudo`, `LeituraEstudo`), para a prévia nunca divergir do que o leitor vê.

## Complexidade e Desvios (a justificar)

| Desvio do padrão | Por que é necessário | Alternativa mais simples descartada |
|------------------|----------------------|-------------------------------------|
| **Área de espera de imagens** (`imagens_pendentes_estudo`) | Um estudo tem até 20 fotos, e o corpo de uma Server Action é de ~1 MB; o salvamento precisa ser atômico sem criar "estudo casca" (RF-037) | Mandar tudo numa requisição (estoura o limite) ou criar o estudo antes e anexar fotos uma a uma (deixa estudo pela metade quando falha). Registrado na ADR 0017 |
| **Vídeo consultado e imagem guardada pelo servidor** em vez de carregar tudo do YouTube no navegador | Requisito de privacidade: ler o estudo não contata o Google antes do toque (RF-023, CS-006); permite recusar link inexistente e mostrar mensagem clara (RF-024) | `<iframe>` ou miniatura direto do YouTube (contato com o Google na leitura); API de `iframe` (script do Google na página). ADR 0017 |
| **Gatilho em `ministerios`** em vez de reescrever `desativar_ministerio` | A função já foi redefinida 3 vezes (003, 004, 007); a quarta cópia é o maior risco de regressão da 007. O gatilho age sobre o dado e não toca em nenhuma função existente | Quinta versão da função. ADR 0018 |
| **Extensão opcional do interpretador de texto** (`{ titulos, italico }`) em vez de outro interpretador | Reaproveita a defesa contra conteúdo executável já provada, sem mudar a saída dos informativos | Interpretador novo (duplica o ponto mais sensível) ou ligar título e itálico para todos (muda informativos já publicados) |
| **Editor como componente de cliente com estado em memória** (e não `<form action>` como na 007) | Vários blocos, envio de imagens em sequência e "nada se perde" exigem estado de cliente | Formulário nativo: não segura vários blocos e envios em sequência sem perder a tela |
| **Colunas `capa_id`/`capa_alt` copiadas em `estudos`** | A lista (10 itens) mostra a capa sem uma segunda consulta com RLS por item | Junção com `imagens_estudo` na visão: duas avaliações de política por linha |

## Riscos e pontos de atenção para a implementação

1. **R1 — Tamanho do corpo das Server Actions.** O padrão é 1 MB (confirmado na documentação do Next em
   `node_modules/next/dist/docs/01-app/02-guides/server-actions.md`). Cada envio de imagem fica ≤ ~0,6 MB (capa: leitura
   500 KB + miniatura 60 KB no pior caso), com folga, mas **medir fotos reais de celular** antes de fixar a qualidade do
   JPEG (alvo ≤ 200 KB, teto 500 KB). Se preciso, `serverActions.bodySizeLimit` em `next.config.ts`. **Ler antes de
   codificar** os guias de Server Actions e de Route Handlers do Next 16 em `node_modules/next/dist/docs/` (AGENTS.md).
2. **R2 — O endereço oEmbed e os de imagem do YouTube não têm contrato formal.** Estão estáveis há anos e foram
   conferidos hoje, mas podem mudar. Mitigações: o host e os caminhos ficam em **um só arquivo** (`youtube.ts`) e em
   variáveis de ambiente; a leitura de estudos já salvos **não depende** do YouTube; falha de rede **nunca** impede o
   player de carregar ao tocar. Tem teste com o servidor falso para 200, 404, 401 e queda de rede.
3. **R3 — `sandbox` e `referrerpolicy` do `<iframe>`.** O YouTube recusa incorporação sem referência (erro de
   configuração de player) e um `sandbox` apertado demais pode quebrar o vídeo. **Só se confirma em aparelho real**: está
   no roteiro manual (passo 26 do quickstart). O teste automático só confere que o `<iframe>` nasce com os atributos
   certos, **depois** do toque e **nunca antes**.
4. **R4 — Tráfego de saída do Supabase (hexadecimal 2×).** Ver tabela de limites. **Medir** a rota de imagem; testar
   `Accept: application/octet-stream` no cliente atual (o PostgREST devolve o binário puro para uma coluna `bytea` única).
   Se funcionar, adotar em `lerImagemEstudo`; se não, manter o hexadecimal e registrar o número na ADR 0017.
5. **R5 — Espaço do banco.** Ver tabela de limites e o gatilho de ~300 MB. Registrar o `pg_total_relation_size` das 4
   tabelas depois da massa de teste, para conferir a estimativa de 1,5 MB por estudo típico.
6. **R6 — Aviso ao sair com alterações (botão Voltar).** `beforeunload` não cobre navegação interna do Next nem o Voltar
   do aparelho. Plano: ouvinte de cliques em links internos + entrada sentinela no histórico; **coberto por teste
   ponta a ponta** (fechar aba, clicar em link e Voltar). Se o Voltar no Safari iOS se mostrar instável, registrar a
   limitação na ADR e manter os outros dois casos.
7. **R7 — Pendente que some no meio do caminho.** Uma imagem na área de espera só desaparece quando passa de 24 h ou
   quando um salvamento da **mesma pessoa** (por exemplo, em outra aba) a usa. Se `salvar_estudo` receber o identificador
   de uma pendente que sumiu, devolve `imagem_nao_encontrada` e o editor **reenvia** a imagem (ele ainda tem o arquivo
   reduzido em memória) e tenta de novo **uma vez**. Pendente de outra pessoa nunca é lida nem apagada por quem não a enviou
   (exceto a limpeza das de mais de 24 h).
8. **R8 — Gatilho e testes existentes.** O gatilho de `ministerios` precisa ser conferido contra os testes que já
   desativam ministérios (escalas, consultas, informativos): rodar **pgTAP inteiro** e a integração inteira. Um teste
   novo prova que `desativar_ministerio` continua com o mesmo comportamento (escalas canceladas, consultas fechadas,
   informativos arquivados) **e** arquiva os estudos.
9. **R9 — Normalização da busca.** `titulo_busca` (SQL) e `busca.ts` (TS) precisam tratar as mesmas letras. Teste
   unitário compara as duas tabelas (`áàâãäéèêëíìîïóòôõöúùûüçñ`, maiúsculas e minúsculas) letra a letra.
10. **R10 — Massa de teste da 007 intocada.** `estudos_matriz.inc` repete os atores e ministérios com os mesmos ids em vez
    de refatorar `informativos_matriz.inc`. Se a duplicação incomodar depois, extrair um arquivo comum é tarefa própria.
11. **R11 — HEIC e formatos que o navegador não decodifica.** Segue a mensagem "Não foi possível abrir esta imagem" da
    007; a verificação em celular real está no roteiro manual (passo 25).
12. **R12 — `docs/estrutura.md` e README.** Atualizar a linha da área Estudos (seções 2 e 3 do guia) e o README na
    implementação; o guia é o mapa de contexto que a 009 criou e não pode ficar defasado.
