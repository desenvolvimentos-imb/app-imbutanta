# Plano de Implementação: Informativos da Igreja e dos Ministérios

**Branch**: `007-informativos-igreja-ministerios` | **Data**: 2026-12-02 | **Spec**: [spec.md](spec.md)

**Entrada**: Especificação em `specs/007-informativos-igreja-ministerios/spec.md`

## Resumo

Sétima funcionalidade do app IM Butantã: administradores e líderes publicam **informativos** (avisos,
eventos, comunicados), gerais ou de um ministério, e os membros os leem dentro do app. Há rascunho,
publicação, arquivamento (manual, por validade ou por desativação do ministério), fixação (até 3 por escopo),
imagem opcional e a marcação "público" (só registrada, para uma página pública futura).

A stack **não muda** (Next.js 16 + Supabase + Vercel). Como na 001 a 006, **as regras vivem no banco** e a
interface só as reflete. O que é **novo** aqui é o tipo de regra de acesso:

> **É a primeira tabela em que linhas diferentes são visíveis a pessoas diferentes** (geral × ministério,
> líder × participante × quem saiu × conta pendente). Por isso o plano trata o **acesso por linha** e a sua
> **prova por testes** como o centro do desenho.

Pontos centrais (detalhes em [research.md](research.md)):

- **Leitura por RLS, regra escrita uma vez**: a função `pode_ler_informativo` é a única fonte; a política da
  tabela e a da imagem a usam. Os leitores consultam a visão `informativos_leitura` (`security_invoker`), então
  **a RLS vale por baixo dela**. Quem sai ou entra no ministério muda de acesso na hora (nada é copiado).
- **Escrita só por funções** `security definer`, atômicas e com permissão conferida por dentro; a gestão lê por
  `listar_informativos_gestao` / `ler_informativo_gestao`, que entregam também a marcação "público".
- **Situação efetiva calculada**: validade vencida vale como arquivado **sem tarefa agendada**
  (`hoje_sp()`, como o prazo da 004). Já **desativar o ministério grava** "arquivado" (reativar não republica).
- **Texto em subconjunto de Markdown, desenhado como elementos React** (nunca HTML), com limpeza ao salvar,
  restrição no banco e escape ao exibir: nenhuma dependência nova e nenhum conteúdo executável.
- **Imagem dentro do Postgres**, em tabela própria, em dois tamanhos JPEG reduzidos **no navegador**, servida
  por rota autenticada com cache imutável. Uma só regra de acesso e exclusão atômica.
- **Limite de 3 fixados por escopo** com trava consultiva da transação (vale em ações simultâneas).
- **Prova do acesso por linha em três camadas** (banco, API real, telas) a partir de **uma matriz de 13
  papéis** ([contracts/matriz-permissoes.md](contracts/matriz-permissoes.md)).

## Contexto Técnico

**Linguagem/Versão**: TypeScript 5.x em Node.js 22 LTS; SQL (Postgres 15+ do Supabase), igual à 001 a 006

**Dependências principais**: as da 001 a 006 (Next.js 16, React 19, `@supabase/supabase-js`, `@supabase/ssr`,
Tailwind CSS, Zod). **Nenhuma dependência nova**, nem extensão no banco: o texto usa um interpretador próprio
(~150 linhas) e a imagem é reduzida com o `canvas` do navegador (constituição II).

**Armazenamento**: Supabase Postgres: 2 tabelas, 1 tipo, 1 visão e ~18 funções novas; imagens em `bytea`. Ver
[data-model.md](data-model.md). Sem Supabase Storage.

**Testes**: Vitest (texto, limpeza, trecho, validação, imagem, mensagens, rotas), pgTAP via `supabase test db`
(matriz de permissões e regras do banco), Vitest com sessões reais do `supabase-js` (acesso pela API para os
papéis com login e fixados simultâneos), Playwright (fluxos e acesso nas telas, em celular emulado, com axe)

**Plataforma alvo**: navegadores móveis modernos (Chrome Android, Safari iOS) e desktop; PWA

**Tipo de projeto**: aplicação web única (Next.js com o Supabase como backend)

**Metas de desempenho**: lista utilizável em ≤ 3 s em conexão móvel comum com 200 informativos publicados
(CS-007): 20 itens por vez, um índice, `trecho` de 400 caracteres e miniaturas de ≤ 60 KB com cache do navegador

**Restrições**: custo zero; somente online; pt-BR; WCAG AA; mobile-first (leitura a 360 px sem rolagem
horizontal); dados mínimos (único dado pessoal novo: `criado_por`, uma referência); datas no formato brasileiro
e fuso America/Sao_Paulo; **o CI não sobe o serviço de armazenamento do Supabase**

**Escala/Escopo**: dezenas de ministérios, centenas de pessoas, ~100 informativos por ano, até 20 miniaturas
por tela de lista; 7 telas novas, 1 rota de arquivo (imagem) e 1 tela ajustada (início)

### Limites gratuitos e o que acontece ao ultrapassar (constituição VI)

Nenhum serviço novo. Os limites da 001 continuam valendo. Impacto desta funcionalidade:

| Serviço | Limite relevante | Impacto desta funcionalidade |
|---------|------------------|------------------------------|
| Supabase Postgres (500 MB) | espaço do banco | ~100 informativos/ano × 60% com imagem × ~0,3 MB (leitura ≤ 500 KB + miniatura ≤ 60 KB; típico bem menor) ≈ **18 MB/ano**; texto é desprezível. Os dados da 001 a 006 somam poucos MB. **Alerta**: conferir "Uso do banco" a cada trimestre; ao passar de ~300 MB, aplicar o **plano B** (mover imagens ao Supabase Storage: só a rota de imagem e uma migração mudam; Storage tem 1 GB grátis) ou excluir imagens de informativos antigos. Ao estourar de fato, o Supabase pausa escritas: por isso o alerta vem bem antes |
| Supabase (tráfego de saída, 5 GB/mês) | banda | miniatura ~30 KB × 5 itens novos/mês × 300 pessoas ≈ 45 MB/mês, pois o navegador guarda cada imagem (`immutable`). Sem o cache seriam ~100× mais: o cabeçalho é verificado por teste |
| Vercel Hobby | banda, tempo de execução | rota de imagem leve e lista dinâmica leve; sem efeito perceptível. Envio de imagem ~0,3 MB, bem abaixo do limite de 4,5 MB de corpo |

## Verificação da Constituição

*Portão: deve passar antes da Fase 0. Reavaliado após o design da Fase 1.*

| Princípio | Avaliação | Como o plano atende |
|-----------|-----------|---------------------|
| I. Mobile-first, PWA, pt-BR, WCAG AA | ✅ | Ler um informativo: início → toque no item (**1 toque**; máx. 3). Lista em cartão único com alvo grande; selos "Fixado", "Novo", escopo por **texto + ícone**; imagem com `alt` obrigatório; editor com 3 botões rotulados; verificação axe e foco visível nos testes |
| II. Simplicidade e YAGNI | ✅ | **Sem dependência nova** (texto próprio, canvas do navegador); sem cron (validade calculada); sem Storage (imagem no banco, decisão 5); sem WYSIWYG; sem notificações; sem histórico de edições; "Mostrar mais" no lugar de paginação |
| III. Robustez onde importa | ✅ | Funções atômicas com trava da linha; limite de fixados com trava por escopo; transições de situação fechadas; texto limpo em 3 camadas; erros com código estável em pt-BR; exclusão apaga imagem na mesma transação; "informativo publicado sem data" impossível por restrição |
| IV. Testes automatizados | ✅ | Permissões estão entre as áreas obrigatórias: **matriz de 13 papéis em 3 camadas** (banco, API real, telas), controle positivo em toda negação, prova de que o teste roda como a pessoa e teste por sabotagem antes do PR. Conceitos explicados em [matriz-permissoes.md §8](contracts/matriz-permissoes.md) |
| V. Privacidade/LGPD | ✅ | Único dado pessoal novo: `criado_por` (referência, `set null` ao excluir a conta, nenhuma tela o lê); acesso por papel **no banco** (RLS + funções); conta pendente nunca lê; a marcação "público" só é visível a quem gere; informativo não guarda nome nem email de ninguém; aviso e confirmação ao marcar "público" para não expor dados pessoais |
| VI. Custo zero | ✅ | Nenhum serviço novo; limites e alerta registrados acima; foto reduzida antes do envio (princípio VI); sem vídeo |
| VII. Documentação pt-BR | ✅ | ADR 0013 (acesso por linha: RLS + visão) e ADR 0014 (imagem no banco e texto em Markdown limitado) a escrever na implementação; comentários com o porquê; README e CONTRIBUTING atualizados |
| Migrações automatizadas (constituição 1.3.0) | ✅ | Migrações novas seguem pelo workflow `migracoes.yml` (ADR 0005); `desativar_ministerio` é **redefinida por migração nova**, sem editar a anterior |
| Fluxo de branches | ✅ | Branch `007-informativos-igreja-ministerios` criada a partir de `origin/develop`, que já contém a 006 (PR #19, mergeada por squash; conteúdo idêntico, conferido por `git diff`) |
| Fluxo Spec Kit | ✅ | specify → **plan** (este) → tasks → implement |

**Resultado do portão**: aprovado, sem violações.

**Reavaliação pós-design (Fase 1)**: mantida a aprovação. O design acrescentou duas tabelas, uma visão e ~18
funções, nada além do que a spec exige. Duas escolhas **fogem do padrão** das funcionalidades anteriores e
estão justificadas em "Complexidade" (leitura por RLS em vez de funções; imagem no banco em vez do Storage).

## Estratégia de testes de permissão (exigência deste plano)

A exigência: *a mesma tabela tem acesso por linha conforme o ministério e o papel; testar as combinações de
**membro de fora do ministério**, **líder de outro ministério**, **ex-participante** e **conta pendente**,
além de administrador, líder do próprio ministério, participante, rascunho, arquivado e imagem.*

Como o plano atende, em resumo (tudo em [contracts/matriz-permissoes.md](contracts/matriz-permissoes.md)):

1. **13 papéis de teste**, incluindo os quatro pedidos (★ **NM** membro de fora, ★ **LY** líder de outro
   ministério, ★ **EXP** ex-participante, ★ **PEN** conta pendente) e casos de borda: **REB** (rebaixado de
   líder), **ENT** (entrou depois), **PY** (participante só de outro ministério), **REC** (acesso removido,
   ainda constando como líder) e **ANO** (visitante sem login).
2. **12 recursos**: geral e de ministério (X, Y), em **rascunho, publicado, arquivado e vencido**, mais um
   ministério **desativado (Z)**, com imagem em seis deles. Resultado esperado de **cada célula** ator ×
   recurso (leitura) e ator × escopo (10 operações de escrita) escrito **antes** do código.
3. **Três camadas** ([research, decisão 11](research.md)): pgTAP (regra completa, rápida), API real com login
   de verdade (JWT, chave pública, **conta pendente com login válido**) e Playwright (tela, endereço direto e
   rota da imagem).
4. **Mudanças no tempo**: sair, entrar, ser rebaixado, promovido, aprovado, ter o acesso removido, desativar e
   reativar o ministério e a validade que vence: **o mesmo informativo e a mesma pessoa, resultado diferente
   depois da mudança** (T1 a T10).
5. **Rigor dos testes**: controle positivo em toda negação; checagem de que o teste roda como a pessoa (e não
   como dono do banco, que ignora a RLS); negação por RLS = **0 linhas**, por função = `sem_permissao`, por
   imagem = **404**; **teste do teste** por sabotagem antes do PR.

**Cobertura mínima aceita para fechar a funcionalidade**: as 3 tabelas da matriz (leitura 12 recursos × 13
atores, escrita 10 operações × 3 escopos × 13 atores, T1 a T10, E1 a E19) executadas **sem células
omitidas**; qualquer célula pulada precisa de justificativa no PR.

## Estrutura do Projeto

### Documentação (esta funcionalidade)

```text
specs/007-informativos-igreja-ministerios/
├── plan.md                    # Este arquivo
├── research.md                # Fase 0: decisões e alternativas
├── data-model.md              # Fase 1: tabelas, visão, estados, regras de acesso
├── quickstart.md              # Fase 1: como rodar e validar de ponta a ponta
├── contracts/
│   ├── matriz-permissoes.md   # 13 papéis × recursos × operações; plano de testes de acesso
│   ├── banco-rpc.md           # Visão, leitura por RLS e funções (RPC) e seus erros
│   ├── rotas.md               # Telas novas e ajustadas, e quem pode acessar
│   └── formato-texto.md       # Subconjunto de Markdown, limpeza e casos de teste
├── checklists/
│   └── requirements.md        # Qualidade da especificação
└── tasks.md                   # Fase 2 (gerado por /speckit-tasks, não por este comando)
```

### Código-fonte (acréscimos e mudanças sobre a 001 a 006)

```text
supabase/
├── migrations/
│   ├── 20261202120001_informativos_tipos_e_tabelas.sql     # tipo, tabelas, restrições, índices, gatilho do escopo
│   ├── 20261202120002_informativos_acesso.sql              # auxiliares, RLS, permissões por coluna, visão (US1)
│   ├── 20261202120003_informativos_escrita.sql             # criar, editar (com trava de fixados), ler/ministérios p/ gestão (US2)
│   ├── 20261202120004_informativos_publicar.sql            # publicar e voltar a publicar (US2)
│   ├── 20261202120005_informativos_imagem.sql              # salvar e remover imagem (US2)
│   ├── 20261202120006_informativos_arquivar_excluir.sql    # arquivar, excluir, listar pela gestão (US3)
│   └── 20261202120007_desativar_ministerio_informativos.sql # redefine desativar_ministerio (arquiva publicados) (US7)
├── tests/                                                   # pgTAP, 077 a 091 (ver matriz §7)
└── seed.sql                                                 # AJUSTA: informativos fictícios

src/
├── app/(app)/
│   ├── inicio/page.tsx                                      # AJUSTA: seção Informativos e atalho de gestão
│   └── informativos/
│       ├── page.tsx                                         # NOVO: lista principal + filtros
│       ├── arquivados/page.tsx                              # NOVO: seção Arquivados
│       ├── [id]/
│       │   ├── page.tsx                                     # NOVO: leitura completa
│       │   └── imagem/route.ts                              # NOVO: rota de imagem (RLS; 404; cache imutável)
│       └── gerenciar/
│           ├── page.tsx                                     # NOVO: lista de gestão + filtros
│           ├── acoes.ts                                     # NOVO: ações do servidor
│           ├── novo/page.tsx                                # NOVO: criar
│           └── [id]/
│               ├── page.tsx                                 # NOVO: editar, imagem, situação
│               └── visualizar/page.tsx                      # NOVO: como os leitores veriam
├── lib/
│   ├── informativos/
│   │   ├── texto.ts                                         # NOVO: limpar, interpretar e gerar trecho
│   │   ├── validacao.ts                                     # NOVO: esquemas Zod
│   │   ├── consultas.ts                                     # NOVO: leituras (visão, imagem, gestão)
│   │   ├── datas.ts                                         # NOVO: datas por extenso e dia em São Paulo (RF-042)
│   │   └── imagem.ts                                        # NOVO: reduzir no navegador; conferir arquivo, assinatura e limites
│   └── auth/
│       ├── permissoes.ts                                    # AJUSTA: rota /informativos/gerenciar (Fundação) e atalho de gestão (US3)
│       └── mensagens-erro.ts                                # AJUSTA: novos códigos de erro
└── components/                                              # NOVOS: ItemInformativo, TextoInformativo,
                                                             #   EditorTexto, CampoImagem, FiltroInformativos,
                                                             #   SelosInformativo, AcoesInformativo,
                                                             #   ConfirmarPublico, FormularioInformativo,
                                                             #   FiltroGestao, AvisoLimiteFixados,
                                                             #   SecaoInformativosInicio

tests/
├── unit/                    # texto-informativo, validacao-informativos, imagem-informativos, permissoes (ajusta)
├── integration/             # informativos-acesso-api, informativos-fixados-concorrentes
└── e2e/                     # informativos-acesso, -leitura, -gestao, -imagem, -fixados-validade, -publico

docs/decisions/              # NOVAS: 0013 (acesso por linha), 0014 (imagem no banco e texto em Markdown limitado)
```

**Decisão de estrutura**: aplicação web única já existente; mantém a organização por funcionalidade (`lib/<área>`,
rotas em `app/(app)`). As rotas de leitura ficam em `/informativos` e as de gestão em
`/informativos/gerenciar` (e não dentro de `/ministerios/[id]`, como a disponibilidade) porque o informativo
**geral** não pertence a nenhum ministério e a tela de gestão reúne todos os escopos.

## Complexidade e Desvios (a justificar)

| Desvio do padrão | Por que é necessário | Alternativa mais simples descartada |
|------------------|----------------------|-------------------------------------|
| **Leitura por RLS + visão** em vez de só funções de leitura (padrão da 004) | Primeira tabela com linhas visíveis a pessoas diferentes; uma regra escrita uma vez e aplicada pelo banco a toda consulta, inclusive imagens; "entrar/sair do ministério" sem cópia | Funções de leitura repetindo o filtro: cada nova consulta pode esquecê-lo e vazar linhas. Registrado na ADR 0013 |
| **Colunas de gestão fora da permissão dos leitores** + duas funções de leitura de gestão | `publico` só para quem gere (RF-025) e `criado_por` como dado pessoal mínimo | Expor tudo e esconder na tela: não é regra no servidor (RF-039) |
| **Imagem em `bytea` no Postgres** em vez do Supabase Storage (constituição II: preferir recursos prontos) | Regra de acesso única, exclusão atômica, sem peça nova no CI, margem de 20+ anos no plano gratuito; plano B documentado | Storage: serviço extra no CI, política duplicada em `storage.objects`, arquivos órfãos. Registrado na ADR 0014 |
| **Interpretador próprio de Markdown limitado** em vez de biblioteca | Superfície de ataque mínima e zero dependência; o conjunto aceito é de 4 formatações | Biblioteca de sanitização de HTML ou editor visual: dependência pesada e risco de brecha |
| **Trava consultiva** (`pg_advisory_xact_lock`) para o limite de fixados | Não há uma linha única a travar (o escopo geral não tem linha) e "máximo 3" não cabe em índice único | `for update` numa linha de ministério: não cobre o geral |

## Riscos e pontos de atenção para a implementação

1. **Visão `security_invoker`**: confirmar no Supabase local que a RLS da tabela de fato vale pela visão
   (teste 077 cobre) e que o PostgREST não a expõe a `anon`.
2. **Permissão por coluna + visão**: a visão só pode citar colunas permitidas; qualquer coluna nova de gestão
   deve ficar **fora** da permissão e da visão (o teste E17 pega a regressão).
3. **Relógio**: `hoje_sp()` continua sem permissão pública; a visão usa as duas funções `security definer`
   (`situacao_efetiva_informativo`, `informativo_novo`). Os testes redefinem `agora_sp()` na transação.
4. **Montar PEN e REC** nos testes: inserir a participação direto (como dono do banco); se algum gatilho
   da 002 impedir, atualizar a situação da conta **depois** de inserir a participação.
5. **Imagem**: conferir o limite de corpo das ações do Next (padrão 1 MB) com o envio de ~0,35 MB; se
   necessário, `serverActions.bodySizeLimit` em `next.config.ts`. Medir o tamanho real de fotos de celular
   antes de fixar a qualidade do JPEG (alvo: ≤ ~300 KB; teto do banco: 500 KB).
6. **Safari/iOS**: arquivo de foto `HEIC` chega como JPEG pelo seletor de arquivo; validar o fluxo de
   `createImageBitmap`/`canvas` em iOS real (verificação manual no PR).
7. **Desativação**: `desativar_ministerio` já foi redefinida duas vezes (003 e 004); copiar a **versão mais
   recente** e acrescentar só o novo trecho, com teste de regressão do comportamento anterior (escalas
   canceladas, consultas fechadas, idempotência).
