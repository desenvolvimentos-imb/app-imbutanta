# Plano de Implementação: Página Pública de Informativos

**Branch**: `008-pagina-publica-informativos` | **Data**: 2026-12-03 | **Spec**: [spec.md](spec.md)

**Entrada**: Especificação em `specs/008-pagina-publica-informativos/spec.md`

## Resumo

Oitava funcionalidade do app IM Butantã: **qualquer pessoa, sem login, lê os informativos gerais que a igreja
marcou como "públicos"**, e cada um tem um link permanente para ser compartilhado (com prévia em aplicativos de
mensagem). A marcação "público" existe desde a 007; aqui ela passa a ter efeito.

A stack **não muda** (Next.js 16 + Supabase + Vercel, sem dependência nova). O que é **novo** é o tipo de acesso:

> **É a primeira vez que um visitante sem login lê dados do banco.** O texto de entrada exige que isso seja
> "o mais restrito possível" e que **não abra leitura geral nas tabelas existentes**. Por isso o plano trata o
> **acesso anônimo mínimo** e a sua **prova por testes** como o centro do desenho.

Pontos centrais (detalhes em [research.md](research.md)):

- **O visitante não ganha permissão em nenhuma tabela.** Ele só pode **executar 3 funções** do banco
  (`listar_informativos_publicos`, `ler_informativo_publico`, `ler_imagem_informativo_publica`), que devolvem
  **somente os campos que a página exibe** e **só de informativos públicos**. Tabelas, visão e RLS da 007
  **ficam exatamente como estão** (decisão 1).
- **A regra "o que é público" é escrita uma vez**, numa função interna que nem o visitante nem o membro
  executam; as três funções públicas a usam (decisão 2). Mudou a marcação, a situação, a validade ou o
  informativo foi excluído? **A próxima leitura já reflete**: o servidor lê o banco a cada pedido.
- **As páginas são dinâmicas, sem cache de dados do Next** (não se liga o *Cache Components*, que obrigaria a
  reescrever todas as telas da 001–007). Assim a retirada em "no máximo 5 minutos" (RF-015) vale **no mesmo
  instante** para a lista e para o link; **só a imagem** é guardada pela CDN por 4 minutos + 1 minuto no
  navegador (decisão 4).
- **O servidor lê como visitante de verdade**: um cliente Supabase **sem cookies e sem sessão**. Quem está
  logado vê exatamente o mesmo que um visitante (RF-009, RF-023), e o `proxy.ts` **não toca** nessas rotas
  (decisões 3 e 9).
- **Link permanente = o `id` do informativo** (`/informativos-publicos/<id>`): não muda ao editar o título
  (decisão 5). **"Não público" tem uma só cara**: o mesmo 404 e a mesma tela, para inexistente, rascunho,
  ministério, arquivado, vencido ou excluído (decisão 6).
- **Prévia do link** (título, trecho, imagem) por metadados da página; para não público, prévia genérica
  (decisão 8). **Copiar link público** na gestão; o **aviso de "público"** é reescrito (decisões 10 e 11).
- **Sem cookies, sem rastreamento e sem terceiros**: sem biblioteca de análise, sem fontes ou scripts externos;
  um teste confere que a visita não grava cookie nem fala com outro domínio (decisão 12).
- **Prova do acesso mínimo em três camadas** (banco, API real como visitante, telas), com uma **fotografia dos
  privilégios do visitante** que quebra se alguém abrir mais uma porta ([contracts/matriz-acesso-publico.md](contracts/matriz-acesso-publico.md)).

## Contexto Técnico

**Linguagem/Versão**: TypeScript 5.x em Node.js 22 LTS; SQL (Postgres 15+ do Supabase), igual à 001 a 007

**Dependências principais**: as de sempre (Next.js 16, React 19, `@supabase/supabase-js`, Tailwind CSS, Zod).
**Nenhuma dependência nova**, nenhuma extensão no banco, **nenhum serviço novo**. O texto reaproveita o
interpretador próprio da 007 (`interpretarTexto`, que desenha elementos React, nunca HTML).

**Armazenamento**: Supabase Postgres: **nenhuma tabela, coluna ou política nova**. Entram 1 função interna,
3 funções públicas e 1 índice parcial. Imagens continuam em `imagens_informativo` (007). Ver [data-model.md](data-model.md)

**Testes**: Vitest (texto hostil, constantes de cache, endereço, validação do id), pgTAP via
`supabase test db` (regra de "público" em 14 casos, campos devolvidos, imagem e a **fotografia de
privilégios do visitante**), Vitest com a API real do Supabase como visitante e como membro logado, Playwright
em celular emulado com axe (lista, leitura, 404, prévia, retirada, privacidade, entradas e saídas)

**Plataforma alvo**: navegadores móveis modernos (Chrome Android, Safari iOS) e desktop; a página é aberta,
quase sempre, **a partir de um link de grupo de mensagem**, em navegador interno de aplicativo

**Tipo de projeto**: aplicação web única (Next.js com o Supabase como backend)

**Metas de desempenho**: lista utilizável em ≤ 3 s em conexão móvel comum com 200 informativos públicos
(CS-002): 10 itens por vez, uma chamada ao banco por página, miniaturas de ≤ 60 KB (carregadas sob demanda)

**Restrições**: custo zero; pt-BR; WCAG AA; mobile-first (360 px sem rolagem horizontal); **sem cookies de
acompanhamento e sem terceiros**; datas no formato brasileiro e fuso America/Sao_Paulo; o CI não sobe o
Storage do Supabase (não é usado)

**Escala/Escopo**: ~100 informativos por ano, dos quais uma fração pública; **3 telas novas** (lista, leitura,
indisponível), **1 rota de imagem**, **3 telas ajustadas** (entrar, gestão, edição) e **1 ajuste no
`proxy.ts`**

### Limites gratuitos e o que acontece ao ultrapassar (constituição VI)

Nenhum serviço novo. O que muda é que **gente de fora da igreja** passa a gerar tráfego. Estimativa
conservadora para uma igreja de poucas centenas de pessoas (cada informativo público compartilhado em
alguns grupos de mensagem):

| Serviço | Limite relevante | Impacto desta funcionalidade |
|---------|------------------|------------------------------|
| Supabase, tráfego de saída (5 GB/mês) | banda de saída | **Texto**: ~10 KB por visita (uma chamada de lista ou de leitura), 5.000 visitas/mês ≈ **50 MB**. **Imagem**: a rota entrega a imagem e a CDN a guarda por 4 min; só chega ao banco **uma busca por imagem, por região da CDN, a cada 4 min com visita**. Miniatura típica ~30 KB. **Pior caso teórico** (10 miniaturas sempre quentes, 24 h por dia): ~3 GB/mês; com visitas só em ~8 h por dia fica **perto de 1 GB**. O banco devolve a imagem em binário (`octet-stream`), que **dobra a folga** em relação ao formato de texto hexadecimal (decisão 4). **Alerta**: conferir "Egress" no painel do Supabase **uma vez por mês**; acima de ~2,5 GB, aplicar a **alavanca** descrita em [research.md](research.md) (decisão 4): decidir com o administrador se a imagem pode ficar guardada por mais de 4 min. Ao estourar de fato, o Supabase restringe o projeto: por isso o alerta vem antes |
| Supabase, chamadas à API | sem limite por requisição no plano gratuito | uma chamada por visita; irrelevante |
| Vercel (plano Hobby) | banda e execuções de função | páginas dinâmicas leves (1 chamada ao banco, HTML de poucos KB); imagens vêm da CDN. Conferir no painel da Vercel junto com o Supabase. **Ao ultrapassar**, a Vercel suspende o projeto até o fim do ciclo: o alerta mensal é o mesmo |
| Supabase Postgres (500 MB) | espaço | **sem efeito**: nada é gravado; a funcionalidade só lê |

## Verificação da Constituição

*Portão: deve passar antes da Fase 0. Reavaliado após o design da Fase 1.*

| Princípio | Avaliação | Como o plano atende |
|-----------|-----------|---------------------|
| I. Mobile-first, PWA, pt-BR, WCAG AA | ✅ | Receber o link e ler: **1 toque** (máx. 3). Cabeçalho com nome da igreja e botão "Entrar" de alvo grande; lista em cartão único por informativo; imagem com `alt` (a descrição já é obrigatória desde a 007); "Carregar mais" é um **link**, funciona até sem JavaScript; foco visível; teste axe em lista, leitura e 404 |
| II. Simplicidade e YAGNI | ✅ | **Sem dependência, sem tabela, sem coluna, sem política nova**; reaproveita texto, datas, trecho e miniatura da 007; sem cache de dados (a leitura direta já cumpre os 5 min); sem painel de acessos; sem CSP personalizada (o texto não vira HTML) |
| III. Robustez onde importa | ✅ | **Uma só regra** de "o que é público", em uma função; falha de conexão tem tela amigável com "tentar de novo"; o 404 é igual em todos os casos; limite máximo de itens por chamada dentro do banco (anti-abuso) |
| IV. Testes automatizados | ✅ | Acesso/permissões é área obrigatória: **matriz de 14 casos de "público" × 4 atores × 5 saídas**, mais a **fotografia dos privilégios do visitante** (tabelas, colunas e funções), em **3 camadas** (banco, API real, telas), controle positivo em toda negação e **teste do teste** por sabotagem antes do PR. Conceitos explicados em [matriz-acesso-publico.md §7](contracts/matriz-acesso-publico.md) |
| V. Privacidade/LGPD | ✅ | **Sem dado do visitante**: sem cadastro, cookie, analítico ou terceiro (testado); o visitante só executa 3 funções e **nenhuma tabela**; campos devolvidos = os exibidos (nada de autor, ministério, situação, validade ou `publico`); acesso restrito **no banco**, não só na tela; aviso de "público" reescrito com confirmação; retirada rápida |
| VI. Custo zero | ✅ | Nenhum serviço novo; limites e alerta mensal registrados acima; foto já reduzida (007); imagem servida com cache de CDN para poupar a banda do banco |
| VII. Documentação pt-BR | ✅ | **ADR 0015** (acesso do visitante por funções; páginas dinâmicas; CDN só para imagem) a escrever na implementação; comentários com o porquê; README atualizado |
| Migrações automatizadas (constituição 1.3.0) | ✅ | 2 migrações novas seguem pelo workflow `migracoes.yml` (ADR 0005); nenhuma migração anterior é editada |
| Fluxo de branches | ✅ | Branch `008-pagina-publica-informativos` criada a partir de `origin/develop`, que já contém a 007 (PR #20) |
| Fluxo Spec Kit | ✅ | specify → **plan** (este) → tasks → implement |

**Resultado do portão**: aprovado, sem violações.

**Reavaliação pós-design (Fase 1)**: mantida a aprovação. O design acrescentou 4 funções e 1 índice, nada além
do que a spec exige. Duas escolhas **fogem do padrão** da 007 e estão em "Complexidade": o visitante lê por
**funções** (e não por RLS, como o membro), e a rota de imagem pública **usa cache de CDN** (a de membro é privada).

## Estratégia de testes de acesso (exigência deste plano)

A exigência do texto de entrada: *a regra de acesso sem login precisa ser a mais restrita possível e não pode abrir leitura geral nas tabelas existentes.* Como o plano atende, em resumo
(tudo em [contracts/matriz-acesso-publico.md](contracts/matriz-acesso-publico.md)):

1. **O que "público" quer dizer** é testado em **14 casos** de informativo (P1 a P3 públicos; rascunho público,
   geral não público, arquivado, vencido, de ministério, excluído, voltando a rascunho, entre outros), cada um
   conferido em **lista, leitura e imagem**. Resultado esperado de cada célula escrito **antes** do código.
2. **A fotografia dos privilégios do visitante** (teste pgTAP `095`): lista **exatamente** em que tabelas e
   colunas o visitante pode ler (hoje: só as 4 colunas de `ministerios` da 002, que **não** são tocadas), em
   que funções pode executar (hoje as já existentes + **só as 3 novas**) e que ele **não escreve em nada**. Se
   alguém abrir uma porta nova, o teste quebra e obriga a decidir de propósito. É o que prova "não abre leitura
   geral".
3. **Três camadas**: pgTAP (regra completa, rápida), **API real** (cliente Supabase como visitante e como
   membro logado, com a chave pública e o JWT de verdade) e Playwright (tela, endereço direto, imagem, prévia).
4. **Mudanças no tempo**: marcar, desmarcar, publicar, arquivar, vencer a validade, excluir e voltar a
   publicar: **o mesmo informativo, resultado diferente depois da mudança**, sem espera (a leitura é ao vivo).
5. **Rigor**: controle positivo em toda negação (o informativo público **aparece** antes de a mudança o tirar);
   negação por **0 linhas/null** (função) e **404** (rota); **teste do teste** por sabotagem (enfraquecer a
   regra de propósito e ver os testes quebrarem) antes do PR.

**Cobertura mínima aceita para fechar a funcionalidade**: as três tabelas da matriz executadas **sem células
omitidas**; qualquer célula pulada precisa de justificativa no PR.

## Estrutura do Projeto

### Documentação (esta funcionalidade)

```text
specs/008-pagina-publica-informativos/
├── plan.md                         # Este arquivo
├── research.md                     # Fase 0: decisões e alternativas
├── data-model.md                   # Fase 1: a regra de "público", campos expostos, transições
├── quickstart.md                   # Fase 1: como rodar e validar de ponta a ponta
├── contracts/
│   ├── banco-rpc.md                # As 3 funções públicas, a função interna, permissões e retornos
│   ├── rotas.md                    # Telas, rota de imagem, cabeçalhos, prévia e ajustes nas telas existentes
│   └── matriz-acesso-publico.md    # Casos × atores × operações; fotografia de privilégios; plano de testes
├── checklists/
│   └── requirements.md             # Qualidade da especificação
└── tasks.md                        # Fase 2 (gerado por /speckit-tasks, não por este comando)
```

### Código-fonte (acréscimos e mudanças sobre a 001 a 007)

```text
supabase/
├── migrations/
│   ├── 20261203120001_informativos_publicos_leitura.sql   # regra única, índice parcial, listar e ler (US1, US2)
│   └── 20261203120002_informativos_publicos_imagem.sql    # imagem pública (US2, US5)
├── tests/                                                  # pgTAP 092 a 095 (ver matriz §6)
└── seed.sql                                                # AJUSTA: informativos gerais públicos fictícios

src/
├── app/
│   └── informativos-publicos/                              # FORA do grupo (app): sem login, sem exigir sessão
│       ├── layout.tsx                                      # NOVO: cabeçalho (igreja + Entrar/Ir para o app) e rodapé legal
│       ├── page.tsx                                        # NOVO: lista (10 por vez, "Carregar mais")
│       ├── error.tsx                                       # NOVO: falha de conexão amigável, com "Tentar de novo"
│       └── [id]/
│           ├── page.tsx                                    # NOVO: leitura + metadados da prévia
│           ├── not-found.tsx                               # NOVO: "informativo não disponível" (uma só cara)
│           └── imagem/route.ts                             # NOVO: imagem pública (CDN 4 min; 404 igual)
├── app/(publico)/entrar/page.tsx                           # AJUSTA: link "Ver informativos públicos" (RF-022)
├── app/(app)/informativos/gerenciar/page.tsx               # AJUSTA: "Copiar link público" (RF-018)
├── proxy.ts                                                # AJUSTA: rotas públicas sem renovar sessão (decisão 9)
├── lib/
│   ├── supabase/anonimo.ts                                 # NOVO: cliente sem cookies e sem sessão
│   ├── informativos/
│   │   ├── publicas.ts                                     # NOVO: listar/ler/imagem públicos (chama as 3 funções)
│   │   └── url-publica.ts                                  # NOVO: caminho do link, validar id, base da requisição
│   └── auth/sessao.ts                                      # AJUSTA: `estaLogado()` leve, só para o botão do topo
└── components/
    ├── CabecalhoPublico.tsx                                # NOVO
    ├── ItemInformativoPublico.tsx                          # NOVO: item da lista pública (um link)
    ├── LeituraInformativoPublico.tsx                       # NOVO: informativo completo, sem selos de gestão
    ├── InformativoIndisponivel.tsx                         # NOVO: a tela única de "não disponível"
    ├── CopiarLinkPublico.tsx                               # NOVO: botão da gestão (cópia + alternativa manual)
    ├── MiniaturaInformativo.tsx                            # AJUSTA: aceita o endereço-base (público ou do app)
    ├── ConfirmarPublico.tsx                                # AJUSTA: novo aviso e variante "já publicado" (RF-016, RF-021)
    └── FormularioInformativo.tsx                           # AJUSTA: passa a situação ao ConfirmarPublico

tests/
├── unit/                    # texto-hostil-publico, cache-imagem-publica, url-publica
├── integration/             # informativos-publicos-api (visitante e membro logado pela API real)
└── e2e/                     # informativos-publicos-{lista,leitura,indisponivel,previa,compartilhar,
                             #   retirada,privacidade,entradas}; ajustes em informativos-publico (007)

docs/decisions/              # NOVA: 0015 (visitante lê por funções; páginas dinâmicas; CDN só para imagem)
```

**Decisão de estrutura**: aplicação web única já existente. A página pública fica em
`/informativos-publicos`, **fora** dos grupos `(app)` (que exige login) e `(publico)` (telas de formulário
centralizadas, em coluna estreita), com o próprio `layout.tsx`. O endereço **não** pode ser `/informativos`,
que já é a tela interna dos membros e que logado/deslogado mostram coisas diferentes (RF-009 exige que o
logado veja a página pública como visitante).

## Complexidade e Desvios (a justificar)

| Desvio do padrão | Por que é necessário | Alternativa mais simples descartada |
|------------------|----------------------|-------------------------------------|
| **Visitante lê por funções**, não por RLS na tabela (a 007 usa RLS para membros) | O pedido é "o mais restrito possível" e "sem abrir leitura geral nas tabelas": com funções, o visitante recebe **zero** permissão de tabela e a lista de campos devolvidos é fechada no código da função | Política de RLS para `anon` em `informativos` + permissão de colunas: abriria `select` ao visitante numa tabela real, protegido só por uma política (uma coluna nova ou uma política mal escrita viraria vazamento). Registrado na ADR 0015 |
| **Cliente Supabase sem sessão** em vez do cliente com cookies da 001 | Garante que quem está logado veja a página como visitante (RF-009) e evita ler cookie nessas rotas | Reaproveitar `criarClienteServidor`: o resultado dependeria de quem pede, e o papel do membro vazaria para a página pública |
| **Cache de CDN na imagem pública** (a imagem de membro é `private`) | A imagem é a parte mais pesada e o banco gratuito tem limite de saída; 4 minutos de CDN + 1 de navegador respeitam os 5 minutos | Sem cache: cada visita baixaria dezenas de KB do banco; com 5.000 visitas/mês estouraria a folga do plano |
| **`proxy.ts` ignora estas rotas** (hoje renova a sessão em toda requisição) | Evita uma ida ao serviço de login por requisição e impede que a resposta leve cookie (o que impediria o cache da CDN) | Deixar como está: cada miniatura de membro logado faria uma chamada de validação de sessão |

## Riscos e pontos de atenção para a implementação

1. **Permissão padrão de funções no Supabase**: funções novas nascem executáveis por `anon` e `authenticated`
   (concessão automática do Supabase). A função interna **precisa** de `revoke` explícito, e o teste `095` pega
   o esquecimento. Conferir o conjunto atual de funções executáveis pelo visitante **antes** de escrever o teste
   (a fotografia nasce do estado real, não de suposição).
2. **Binário pela API**: confirmar no Supabase local que a chamada com `Accept: application/octet-stream`
   devolve os bytes da imagem direto. Se o cabeçalho não for aceito pela versão em uso, volta-se ao formato
   hexadecimal que a 007 já decodifica (dobra o tráfego do banco, mas funciona; os números do quadro acima
   já indicam o efeito).
3. **404 de verdade na leitura**: `notFound()` só devolve status 404 se a resposta ainda não tiver começado a ser
   enviada. **Não criar `loading.tsx` em `[id]`**, ou o status viraria 200 com a tela de "indisponível" (visualmente
   igual, mas um verificador de prévia leria 200). Há teste de status para os 6 casos.
4. **Prévia no WhatsApp**: o aplicativo costuma recusar imagens grandes (a referência prática é ~300 KB). A
   imagem de leitura da 007 tem alvo de 300 KB e teto de 500 KB; **validar no WhatsApp real** (passo manual do
   [quickstart.md](quickstart.md)). Se alguma foto passar do limite, a saída é gerar um terceiro tamanho
   ("prévia") só para isso, **fora do escopo desta entrega** e registrada como decisão no PR.
5. **Cache da CDN na Vercel**: conferir no ambiente de *preview* que a imagem vem de CDN
   (`x-vercel-cache: HIT` na segunda busca) e que a resposta **não** leva `Set-Cookie`.
6. **Endereço de base** (`og:image` e "Copiar link"): vem da própria requisição (cabeçalho do servidor) e do
   `window.location.origin`, então funciona em produção, em *preview* e em local sem configuração. Em teste,
   conferir que o link copiado em *preview* aponta para o *preview*.
7. **Informativos já marcados como "público" antes da 008**: aparecem na página **assim que a migração e o app
   forem para produção**. Antes de fechar a `main`, o administrador deve **revisar** quais estão marcados (a
   gestão já mostra o selo "Público"). Isso entra no *checklist* de release do PR.
8. **Testes da 007 que citam o aviso antigo**: o rótulo e o texto de `ConfirmarPublico` mudam (RF-021); os
   testes `informativos-publico.spec.ts` (e o que mais citar o texto) **são atualizados no mesmo PR**.
