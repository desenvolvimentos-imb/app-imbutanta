# Plano de Implementação: Geração Automática de Escalas do Louvor

**Branch**: `005-geracao-escalas-louvor` | **Data**: 2026-11-25 | **Spec**: [spec.md](spec.md)

**Entrada**: Especificação em `specs/005-geracao-escalas-louvor/spec.md`

## Resumo

Quinta funcionalidade do app IM Butantã: gerar, **por programação e sem IA**, escalas em rascunho do
Louvor a partir de uma consulta de disponibilidade (004), aplicando as regras do ministério, e
mostrar o que não foi possível preencher e por quê (limitações, relatório e conferência do mês).

A stack **não muda** (Next.js 16 + Supabase + Vercel). Diferente da 001–004, as **regras de
negócio do gerador não ficam no banco**: ficam num **motor TypeScript puro** (sem banco, rede,
relógio nem sorteio), porque é uma busca cheia de preferências, difícil de escrever e testar em SQL.
O banco continua responsável por **acesso, integridade e atomicidade**: quem lê, quem grava, "tudo ou
nada".

Pontos centrais do desenho (detalhes em [research.md](research.md)):

- **Motor puro e determinístico** ([Decisão 1](research.md#decisao-1), [2](research.md#decisao-2)):
  otimização exata por data, com custo na ordem de prioridade da spec, mais refinamento; empates por
  ordem alfabética; corte por número de passos, não por tempo. Mesmos dados, mesmo resultado.
- **Regras como dados** ([Decisão 3](research.md#decisao-3)): tabela `regras_ministerio` (tipo,
  parâmetros, classificação), já cadastrada para o Louvor por migração, sem nenhuma pessoa dentro.
  Tela de leitura "Regras do Louvor".
- **Dados de apoio** ([Decisão 10](research.md#decisao-10)): sexo, grupos familiares, dependências e
  exceções de acúmulo em tabelas por ministério, **sem acesso direto**, só por funções de gestor.
- **Aplicar o resultado atomicamente** ([Decisão 5](research.md#decisao-5)): `salvar_geracao` trava o
  ministério, confere a versão do retrato, pede confirmação para substituir rascunhos, nunca toca em
  publicadas.
- **Relatório e conferência calculados** ([Decisão 6](research.md#decisao-6)): a partir das escalas
  atuais, refletindo as edições do líder; só as limitações da última geração e as exceções do líder
  são gravadas.
- **Dados reais só locais** ([Decisão 9](research.md#decisao-9)): como o repositório é público, nenhum
  nome real entra no git. O mesmo motor roda sobre um arquivo em `dados-locais/` (ignorado pelo git),
  em memória, para o teste com a situação real de novembro. O repositório só tem dados fictícios.

## Contexto Técnico

**Linguagem/Versão**: TypeScript 5.x em Node.js 22 LTS; SQL (Postgres 15+ do Supabase), igual à 001–004

**Dependências principais**: as da 001–004 (Next.js 16, React 19, `@supabase/supabase-js`,
`@supabase/ssr`, Tailwind CSS, Zod). **Nenhuma dependência nova de produção**, nem extensão no banco.
O motor usa apenas a linguagem (sem biblioteca de otimização) e Zod para validar parâmetros de
regras. **Possível exceção, só de desenvolvimento**: `tsx`, para executar os scripts locais fora do
Next (o `tsconfig` usa o alias `@/`, que o Node puro não resolve); a escolha é feita na tarefa T069 e,
se confirmada, fica justificada na tabela de Complexidade e no ADR 0010.

**Armazenamento**: Supabase Postgres: 4 tipos e 10 tabelas novas; ver [data-model.md](data-model.md).
Arquivos locais (`dados-locais/`) só na máquina do mantenedor, nunca versionados.

**Testes**: Vitest (motor: um cenário por regra e por conflito, teste de propriedade com semente
fixa, determinismo, desempenho, textos das regras, trava do `.gitignore`), pgTAP via `supabase test db`
(permissões, privacidade do sexo, cadastros, geração atômica, substituição de rascunho, publicada
intocável, versão desatualizada), Playwright (fluxos ponta a ponta em celular emulado, axe nas telas
novas)

**Plataforma alvo**: navegadores móveis modernos (Chrome Android, Safari iOS) e desktop; PWA

**Tipo de projeto**: aplicação web única (Next.js com o Supabase como backend)

**Metas de desempenho**: gerar 5 datas com ~40 pessoas em **< 2 s** no servidor (teste de desempenho
com dados sintéticos fictícios); telas utilizáveis em < 10 s em conexão móvel comum; retrato do mês em
**uma** chamada de função

**Restrições**: custo zero; somente online; pt-BR; WCAG AA; mobile-first (360 px); dados mínimos
(único dado pessoal novo: sexo; parentescos e dependências são vínculos de apoio com mesmo acesso
restrito); datas no formato brasileiro e fuso America/Sao_Paulo; **nenhum dado real no repositório**

**Escala/Escopo**: um ministério (Louvor) usa a geração; ~40 participantes; até ~5 datas por mês (31
no máximo, pela 004); 7 telas novas e 2 ajustadas

### Limites gratuitos e o que acontece ao ultrapassar (constitution VI)

Nenhum serviço novo. Os limites da 001 continuam valendo. Impacto desta funcionalidade:

| Serviço | Limite relevante | Impacto desta funcionalidade |
|---------|------------------|------------------------------|
| Supabase Postgres (500 MB) | espaço do banco | dados de apoio de dezenas de pessoas e uma geração por ministério (só a última é guardada): menos de 1 MB. Escalas geradas seguem o volume da 003 |
| Vercel Hobby | tempo de cada execução e banda | o motor roda em < 2 s numa execução; se um dia passar do limite, a saída é reduzir passos da busca (Decisão 2) ou processar fora do servidor; sem efeito hoje |

## Verificação da Constitution

*Portão: deve passar antes da Fase 0. Reavaliado após o design da Fase 1.*

| Princípio | Avaliação | Como o plano atende |
|-----------|-----------|---------------------|
| I. Mobile-first, PWA, pt-BR, WCAG AA | ✅ | Painel único do Louvor com atalhos grandes; formulário de geração em passos curtos; resultados em cartões por data no celular e tabela no computador; situação nunca só por cor; alvos ≥ 44 px; textos em pt-BR (regras em linguagem natural) |
| II. Simplicidade e YAGNI | ✅ | Sem biblioteca nova; motor puro de busca simples e explicável; modelo de escala como constante; só a última geração é guardada; relatório e conferência calculados em vez de gravados; um único painel. Complexidades justificadas na tabela abaixo |
| III. Robustez onde importa | ✅ | Regras obrigatórias nunca violadas pelo gerador (verificadas por teste de propriedade); `salvar_geracao` atômica com trava e versão; erros com código estável em pt-BR; confirmação antes de apagar rascunho; publicada intocável |
| IV. Testes automatizados | ✅ | Escalas são área crítica: cenários por regra, teste de propriedade, determinismo, pgTAP para toda função de escrita e leitura, Playwright nos fluxos; conceitos novos explicados em "Como os testes funcionam" |
| V. Privacidade/LGPD | ✅ | Dado novo mínimo e justificado na spec (sexo); sem acesso direto às tabelas; leitura só por funções de gestor; exclusão de conta apaga os dados (cascata); correção/remoção do sexo pelo líder; **dados reais nunca versionados** (Decisão 9) |
| VI. Custo zero | ✅ | Nenhum serviço novo; carga local só no Supabase local |
| VII. Documentação pt-BR | ✅ | ADR 0009 (motor em TypeScript fora do banco) e ADR 0010 (dados reais só locais) a escrever na implementação; comentários com o porquê; README atualizado com o fluxo local |
| Migrações automatizadas (constituição 1.3.0) | ✅ | Somente migrações novas, pelo workflow `migracoes.yml` (ADR 0005); nenhuma migração aplicada é editada |
| Fluxo de branches | ⚠️ a cumprir | A 004 já está em `develop` (PR #17). A branch `005-geracao-escalas-louvor` ainda **não foi criada**; deve sair de `develop`. Ver "Pendência de branch" |

**Resultado do portão**: aprovado, sem violações; uma pendência operacional (branch) registrada.

**Reavaliação pós-design (Fase 1)**: mantida a aprovação. O design acrescentou tabelas por ministério e
um motor de ~8 módulos; tudo exigido pela spec. A seção de Complexidade registra as decisões não
óbvias.

### Pendência de branch

A branch atual ainda é `004-disponibilidade-participantes` e o trabalho desta spec está nela, não
commitado. A 004 já foi mergeada em `develop` (PR #17, por *squash*, por isso o `git log` da branch
parece "à frente" mesmo sem diferença de conteúdo: `git diff origin/develop HEAD` vazio). Antes de
implementar, criar `005-geracao-escalas-louvor` a partir de `develop` (constitution, Fluxo de
Desenvolvimento) e commitar a spec e o plano nela. As alterações não commitadas acompanham a troca de
branch sem conflito, pois as árvores são idênticas.

## Estrutura do Projeto

### Documentação (esta funcionalidade)

```text
specs/005-geracao-escalas-louvor/
├── plan.md              # Este arquivo
├── research.md          # Fase 0: decisões e alternativas
├── data-model.md        # Fase 1: tipos, tabelas, regras de acesso
├── quickstart.md        # Fase 1: como rodar, validar e testar com dados reais locais
├── contracts/
│   ├── rotas.md           # Telas novas e ajustadas, e quem pode acessar
│   ├── banco-rpc.md       # Funções SQL (RPC) novas e suas regras
│   ├── motor-geracao.md   # Interface do motor (entrada, saída, garantias)
│   └── dados-locais.md    # Formato do arquivo local de dados reais (com exemplo fictício)
├── checklists/
│   └── requirements.md  # Qualidade da especificação
└── tasks.md             # Fase 2 (gerado por /speckit-tasks, não por este comando)
```

### Código-fonte (acréscimos e mudanças sobre a 001–004)

```text
src/
├── app/(app)/ministerios/[id]/
│   ├── page.tsx                           # AJUSTA: atalho "Louvor" quando o ministério tem geração
│   ├── louvor/
│   │   ├── page.tsx                       # NOVO: painel (atalhos, situação do mês, alertas)
│   │   ├── gerar/page.tsx                 # NOVO: formulário de geração + resultado imediato
│   │   ├── limitacoes/page.tsx            # NOVO: limitações da última geração
│   │   ├── relatorio/page.tsx             # NOVO: relatório de participações do mês
│   │   ├── conferencia/page.tsx           # NOVO: conferência do mês
│   │   ├── regras/page.tsx                # NOVO: Regras do Louvor (leitura)
│   │   ├── cadastros/page.tsx             # NOVO: sexo, grupos, dependências, exceções de acúmulo
│   │   └── acoes.ts                       # NOVO: ações do servidor (gerar, cadastros, restrições)
│   └── escalas/[escalaId]/                # AJUSTA: aviso de limite obrigatório + selo "exceção do líder"
├── lib/louvor/                            # NOVO: o motor (funções puras) e acesso a dados
│   ├── tipos.ts                           # tipos do retrato, do pedido e do resultado
│   ├── modelo-escala.ts                   # as 11 vagas do Louvor (constante)
│   ├── regras.ts                          # validação (Zod) dos parâmetros + descreverRegra (pt-BR)
│   ├── verificar.ts                       # verificador: violações obrigatórias e preferências flexibilizadas
│   ├── gerar.ts                           # gerador (otimização por data + refinamento)
│   ├── pedido.ts                          # validarPedido: erros e avisos antes de gerar
│   ├── textos.ts                          # textos em pt-BR de limitações, flexibilizações e ausências
│   ├── relatorio.ts                       # relatório e explicarAusencia
│   ├── conferencia.ts                     # situação do mês (sem pendências / exceções / pendências)
│   ├── avisos-edicao.ts                   # aviso de limite obrigatório na edição manual
│   ├── validacao.ts                       # esquemas Zod dos formulários (restrições, ministros, cadastros)
│   ├── dados.ts                           # leituras por funções SQL (retrato do mês, regras, limitações)
│   └── mes.ts                             # utilidades de mês e formatação pt-BR
├── lib/escalas/avisos.ts                  # AJUSTA: novo tipo de aviso `limite_regra`
├── lib/auth/mensagens-erro.ts             # AJUSTA: novos códigos de erro
└── components/                            # NOVOS: PainelLouvor, FormularioGeracao, ListaMinistrosMes,
                                           #   EditorRestricoesMes, ResultadoGeracao, TabelaLimitacoes,
                                           #   TabelaRelatorio, ListaConferencia, SeloSituacaoMes,
                                           #   TextoRegra, EditorSexo, EditorGruposFamiliares,
                                           #   EditorDependencias, EditorExcecoesAcumulo

scripts/louvor/                            # NOVO: execução local, fora do app
├── arquivo-para-retrato.ts                # converte o arquivo (nomes) no retrato do motor (ids)
├── destino-local.ts                       # trava: só aceita Supabase local (127.0.0.1/localhost)
├── gerar-local.ts                         # modo 1: lê dados-locais/<mês>.json, roda o motor em memória
├── carregar-local.ts                      # modo 2: carrega o arquivo no Supabase LOCAL (recusa outro destino)
└── exemplo-ficticio.json                  # exemplo FICTÍCIO versionado do formato de entrada

dados-locais/                              # IGNORADA pelo git: dados reais de novembro e saídas (nunca versionar)

supabase/
├── migrations/                            # NOVAS (ver data-model.md): tipos e tabelas, acesso, regras padrão,
│                                          #   cadastros de apoio, leitura, geração, restrições e exceções
├── seed.sql                               # AJUSTA: Louvor FICTÍCIO (participantes, aptidões, sexo, família,
│                                          #   dependência, acúmulo, consulta com respostas)
└── tests/                                 # NOVOS pgTAP 055+

tests/
├── unit/louvor/                           # NOVOS: cenários por regra, propriedade, determinismo, desempenho
└── e2e/                                   # NOVOS: gerar, relatório, conferência, cadastros, acesso

docs/decisions/
├── 0009-motor-de-geracao-fora-do-banco.md # NOVO (a escrever na implementação)
└── 0010-dados-reais-so-locais.md          # NOVO (a escrever na implementação)
```

**Decisão de estrutura**: a mesma da 001–004 (projeto único Next.js, sem API própria), com **uma
exceção deliberada**: a lógica do gerador vive em `src/lib/louvor/` (código puro e testável), não no
banco. O banco guarda dados, aplica acesso e garante atomicidade. `permissoes.ts` continua sendo a
fonte da interface; a fonte de verdade do acesso é o banco.

> **Next.js 16**: parâmetros de rota dinâmica (`params`, `searchParams`) são `Promise` e precisam de
> `await`. A implementação deve consultar `node_modules/next/dist/docs/` antes de escrever código,
> conforme o `AGENTS.md`.

## Como os testes funcionam (didático, constitution IV)

Os conceitos de unitário, banco (pgTAP), ponta a ponta e "escrever antes" são os da 001 (ver
[../001-login-papeis-acesso/plan.md](../001-login-papeis-acesso/plan.md#como-os-testes-funcionam-didático-constitution-iv)).
O relógio fixo vem da 003. Nesta funcionalidade, em linguagem simples:

- **Teste de cenário**: monta-se uma situação minúscula e fictícia (ex.: "só uma pessoa sabe tocar
  baixo e ela já tem duas participações") e confere-se o que o gerador faz e o que ele escreve como
  motivo. Há um por regra da spec e um por conflito entre regras.
- **Teste de propriedade** *(conceito novo)*: em vez de escolher casos à mão, o teste fabrica
  **300 situações fictícias** com um sorteio de semente fixa (por isso repetível) e, para cada uma,
  confere uma "propriedade" que deve valer sempre: **nenhuma regra obrigatória é violada** (quem
  confere é o verificador, escrito separado do gerador) e **rodar duas vezes dá o mesmo resultado**.
  Se um dia o gerador quebrar uma regra num caso que ninguém imaginou, o teste aponta qual situação.
- **Teste de determinismo**: mesma entrada duas vezes, resultado idêntico, byte a byte.
- **Teste de desempenho**: situação sintética de 5 datas e 40 pessoas; o teste falha se o gerador
  passar de 2 segundos.
- **Teste de privacidade (pgTAP)**: participante comum, líder de outro ministério e visitante tentam
  ler sexo, grupos, dependências, regras, limitações e relatório, por função e por tabela: tudo
  barrado.
- **Teste de geração atômica (pgTAP)**: forçar erro no meio do `salvar_geracao` e conferir que nada
  mudou; duas versões do retrato: a segunda é recusada; rascunho só é apagado com confirmação;
  publicada nunca muda.
- **Teste do `.gitignore`**: um teste lê o `.gitignore` e falha se a pasta `dados-locais/` deixar de
  estar nele (protege contra vazamento de dados reais por descuido).
- **Teste de segurança da carga local**: o script de carga se recusa a rodar contra qualquer endereço
  que não seja o Supabase local.

## Rastreabilidade dos requisitos

| Requisitos | Onde é atendido |
|------------|-----------------|
| RF-001–005 | tabelas `sexos_participantes`, `grupos_familiares`, `integrantes_grupo`, `dependencias_pessoas`, `excecoes_acumulo`; funções de cadastro; tela `cadastros` |
| RF-006–007 | `modelo-escala.ts`; `ler_dados_louvor` e `salvar_geracao` (erro `geracao_sem_funcoes`) |
| RF-008–010 | `regras_ministerio`, `semear_regras_louvor`, `listar_regras`; `regras.ts` (`descreverRegra`); tela `regras` |
| RF-011–017 | `gerar.ts`, `ler_dados_louvor`, `salvar_geracao`; formulário `gerar`; determinismo por construção |
| RF-018–023 | `gerar.ts` e `verificar.ts` (regras obrigatórias); limitações |
| RF-024–030 | `gerar.ts` (custo em ordem de prioridade), `verificar.ts` (preferências flexibilizadas) |
| RF-031–034 | formulário `gerar` (ministros e restrições), `restricoes_mes`, `salvar_restricoes_mes`; validação em `validacao.ts` |
| RF-035 | `geracoes_escala`, `limitacoes_geracao`, `ler_ultima_geracao`; tela `limitacoes` |
| RF-036–038 | `relatorio.ts`, `ler_dados_louvor`; tela `relatorio` |
| RF-039 | escalas em rascunho editadas pelas telas da 003 |
| RF-040–042 | `conferencia.ts`, `verificar.ts`; tela `conferencia`; `avisos-edicao.ts`, `excecoes_do_lider`, `registrar_excecao_lider` |
| RF-043–044 | `exigir_gestor_ministerio` em toda função; nenhuma política de leitura direta; telas só para gestor |

## Acompanhamento de Complexidade

| Decisão | Por que é necessária | Alternativa mais simples rejeitada porque |
|---------|----------------------|-------------------------------------------|
| Motor TypeScript fora do banco (rompe o "regras no banco" da 001–004) | O gerador é uma busca com muitas preferências; precisa ser legível, testável em milissegundos e executável sobre um arquivo local para o teste com dados reais | PL/pgSQL tornaria as regras ilegíveis e os testes lentos e opacos para quem está aprendendo (constitution IV) |
| Tabela genérica `regras_ministerio` com parâmetros em JSON | RF-008 exige regras como dados e a funcionalidade 6 as edita | Constantes no código contrariam a spec e obrigariam retrabalho na 6 |
| Otimização exata por data + refinamento (em vez de guloso) | O guloso erra quando uma pessoa escassa é gasta cedo, o caso mais importante | Um guloso puro entregaria escalas piores que o processo manual |
| Execução local sem banco (`scripts/louvor/`) | Único jeito seguro de testar com dados reais sem versioná-los nem subir contas reais | Carregar dados reais em ambiente online violaria LGPD e custo/risco; só pelo app seria lento para iterar |
| `tsx` como dependência **só de desenvolvimento** (se confirmada na T069) | Executar o motor e os scripts locais fora do Next, resolvendo o alias `@/` do projeto, para testar com dados reais sem banco | Node puro não resolve o alias nem imports sem extensão; reescrever todo o motor com imports relativos e extensões acoplaria o código à ferramenta de execução |
| Duas chamadas ao salvar vaga com exceção (salvar + registrar) | Mantém a regra num lugar só (o motor) | Duplicar a regra em SQL criaria duas fontes de verdade que divergem |
