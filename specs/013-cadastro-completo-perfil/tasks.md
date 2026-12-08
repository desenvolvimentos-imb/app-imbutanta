---

description: "Lista de tarefas da funcionalidade Cadastro Completo e Perfil"
---

# Tarefas: Cadastro Completo e Perfil

**Entrada**: documentos de design em `specs/013-cadastro-completo-perfil/`

**Pré-requisitos**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/](contracts/), [quickstart.md](quickstart.md)

**Testes**: INCLUÍDOS e obrigatórios nas áreas que a constituição manda (princípio IV): **permissões e login** (visibilidade de sexo e telefone, fila de aprovação, cadastro) e a regra de **telefone válido**. Os testes são escritos **antes** da implementação e cada um deve ser visto **falhando (vermelho)** antes de a tarefa de implementação correspondente começar. Telas puramente visuais têm verificação manual descrita no `quickstart.md`.

**Organização**: tarefas agrupadas por história de usuário (ver [spec.md](spec.md)) para permitir implementar e testar cada uma de forma independente.

## Formato: `[ID] [P?] [História] Descrição`

- **[P]**: pode rodar em paralelo (arquivos diferentes, sem dependência de tarefa incompleta)
- **[USn]**: história de usuário a que a tarefa pertence
- Todo texto de código, comentários, commits e PR em pt-BR (constituição VII); comentários explicam o porquê
- **Antes de escrever qualquer página, ação ou rota**, consultar o guia do Next.js 16 em `node_modules/next/dist/docs/` (regra do `AGENTS.md`): `params` e `searchParams` são `Promise`
- **Dados só fictícios** ("Pessoa NN", `@teste.local`, telefones de teste): o repositório é público (ADR 0004); nenhum número real em nenhum arquivo

## Convenções de caminho

Projeto único Next.js na raiz do repositório: `src/`, `supabase/`, `tests/`, `scripts/`, `docs/` (estrutura em [plan.md](plan.md)).

**Migrações** (`<data e hora>_<nome>.sql`, nunca editar uma já criada). Seis, como no plano:

| Arquivo | Conteúdo | Tarefa |
|---------|----------|--------|
| `20261206120001_dados_pessoais_tabelas.sql` | `dados_pessoais` (fechada), `perfis.cadastro_completo`, gatilhos de recálculo | T012 |
| `20261206120002_paises_telefone.sql` | tabela `paises_telefone` + dados **gerados** | T006 |
| `20261206120003_telefone_validacao.sql` | `validar_telefone` e gatilho de validação de `dados_pessoais` | T013 |
| `20261206120004_dados_pessoais_acesso.sql` | `pode_ver_dados_de`, `ver_meus_dados`, `salvar_meus_dados`, `listar_contatos_ministerio`, `listar_contatos_aprovados` | T014 |
| `20261206120005_cadastro_na_criacao_e_fila.sql` | gatilho de criação lê os metadados; política da fila exige `cadastro_completo` | T028 |
| `20261206120006_louvor_sexo_da_pessoa.sql` | Louvor lê `dados_pessoais`; remove `sexos_participantes` e `definir_sexo` | T076 |

**Atenção à ordem dos arquivos**: o `0002` é gerado antes do `0003` (a validação lê a tabela de países), mas criado depois do `0001`; o `0001` não depende dele.

**Regra de ouro**: nenhuma tarefa edita uma migração já criada. As funções do Louvor são redefinidas (`create or replace`) **somente** na migração `…0006`, e `sincronizar_perfil_auth` **somente** na `…0005`.

**Testes pgTAP** continuam a numeração da 011 (`115` em diante):

| Arquivo pgTAP | Conteúdo | História |
|---------------|----------|----------|
| `115_restricoes_dados_pessoais` | restrições, cascata, tabela fechada, gatilho de `cadastro_completo` | Fundação |
| `116_visibilidade_dados_pessoais` | matriz §2 e §3 dos 13 atores, sabotagens S1 a S5 | Fundação (consolida US6) |
| `117_salvar_meus_dados` | validações de nome, sexo, telefone vazio, maioridade, atomicidade | Fundação |
| `118_validar_telefone` | Brasil e exemplos de celular e fixo por país | Fundação |
| `119_cadastro_completo_fila` | gatilho de criação com metadados, fila só com cadastro completo | US1 |
| `120_louvor_sexo_da_pessoa` | Louvor lê o sexo da pessoa; líder não escreve; funções para IA sem telefone | US8 |
| `121_exclusao_dados_pessoais` | exclusão da conta apaga sexo e telefone | US5 |

---

## Fase 1: Preparação

**Propósito**: dependência nova, registros de decisão e o gerador da tabela de países.

- [X] T001 Acrescentar `libphonenumber-js` às dependências (`npm install libphonenumber-js`), atualizando `package.json` e `package-lock.json`; conferir licença MIT e que **nenhum** import da biblioteca entra em componente de cliente (regra do plano: só servidor e scripts)
- [X] T002 [P] Escrever `docs/decisions/0022-validacao-de-telefone.md` (contexto, decisão em duas camadas, tabela gerada, risco da sintaxe de expressões do Postgres, custo zero e peso no navegador, alternativas descartadas), conforme [research.md](research.md) D5 a D7
- [X] T003 [P] Escrever `docs/decisions/0021-dados-pessoais-tabela-fechada.md` (tabela sem permissão, marcador `cadastro_completo`, função de visibilidade, Louvor com sexo só da pessoa, restrição futura de consentimento para mensagens automáticas por WhatsApp), conforme [research.md](research.md) D1 a D3, D12 e D14
- [X] T004 Criar `scripts/telefone/gerar-paises.ts` (executado com `tsx`): lê os metadados de `libphonenumber-js` e escreve (a) a migração `supabase/migrations/20261206120002_paises_telefone.sql` com o `create table paises_telefone` e os `insert` (colunas do [data-model.md](data-model.md) §2), com `row level security` ligado e **sem** `grant`; (b) `supabase/tests/fixtures/telefones_exemplos.inc` com um celular de exemplo e, onde existir, um fixo de exemplo por país (da biblioteca); **falha com erro claro** se algum padrão de celular não for aceito pelo Postgres (D5)
- [X] T005 Documentar no cabeçalho do script (T004) como regenerar e que os arquivos gerados **não** são editados à mão; acrescentar o script ao `docs/estrutura.md` na linha de `scripts/` (uma frase)
- [X] T006 Rodar `npx tsx scripts/telefone/gerar-paises.ts` e conferir que o `…0002_paises_telefone.sql` e o `telefones_exemplos.inc` foram criados, com cerca de 240 países e sem dado pessoal (o gerador **nunca** é rodado em CI: os arquivos gerados são versionados)

---

## Fase 2: Fundação (bloqueia todas as histórias)

**Propósito**: banco (tabela fechada, validação, visibilidade, gravação), regras puras do telefone e o contrato de sessão.

**⚠️ CRÍTICO**: nenhuma história começa antes desta fase.

### Testes primeiro (devem falhar)

- [X] T007 [P] Escrever `supabase/tests/fixtures/perfil_matriz.inc`: inclui `estudos_matriz.inc` (13 atores e ministérios X, Y e Z) e dá sexo e telefone **fictícios** a todos os atores (inclusive PEN e REC e quem está em Z); define auxiliares `pg_temp` `dados(ator)` e `contatos_de(ator, ministerio)`; usa a função `como(ator)` como os testes da 011
- [X] T008 [P] Escrever `supabase/tests/115_restricoes_dados_pessoais.test.sql`: `dados_pessoais` existe, **sem nenhum grant** para `anon` e `authenticated` (catálogo), RLS ligada, `telefone_e164` e `telefone_pais` ambos nulos ou ambos preenchidos, formato E.164 recusa lixo, **sem índice único** de telefone (dois perfis com o mesmo número são aceitos, RF-018), cascata ao apagar o perfil, gatilho de `perfis.cadastro_completo` (sexo + telefone + maioridade enquanto pendente; sexo + telefone depois de aprovada) conforme [data-model.md](data-model.md) §3
- [X] T009 [P] Escrever `supabase/tests/118_validar_telefone.test.sql`: Brasil (válido; letras; tamanho; DDD `00` e `20`; fixo `(11) 3456-7890`; todos os dígitos iguais) e, para **cada país** de `telefones_exemplos.inc`, o celular de exemplo é aceito e o fixo de exemplo (quando o país distingue) é recusado com `fixo`; código de país inexistente é recusado com `pais` (contrato em [telefone.md](contracts/telefone.md) §2)
- [X] T010 [P] Escrever `supabase/tests/117_salvar_meus_dados.test.sql`: sem sessão → `sem_permissao`; nome curto → `nome_invalido`; sexo nulo → `sexo_invalido`; telefone vazio → `telefone_invalido`; telefone inválido não grava **nada**, nem o nome (atomicidade); pendente sem maioridade → `maioridade_obrigatoria`; maioridade grava a data só na primeira vez; conta aprovada ignora a maioridade; só altera a **própria** linha (sabotagem S7 deixa o teste vermelho)
- [X] T011 [P] Escrever `supabase/tests/116_visibilidade_dados_pessoais.test.sql`: toda a matriz de [matriz-permissoes.md](contracts/matriz-permissoes.md) §2 (quem lê de quem), §3 (cada objeto por papel, incluindo `select` direto negado e `listar_contatos_ministerio` por ator e por ministério) e a regra de **não duplicar** linhas quando o líder lidera dois ministérios com a mesma pessoa; EXP (removido do ministério) deixa de ser visto e REB (rebaixado) deixa de ler os dados de X, ambos **na hora**; colunas de `listar_participantes` continuam sem sexo nem telefone (S5); `pode_ver_dados_de` sem `execute` para `authenticated`

### Implementação do banco

- [X] T012 Criar `supabase/migrations/20261206120001_dados_pessoais_tabelas.sql`: `dados_pessoais` conforme [data-model.md](data-model.md) §1 (chave `perfil_id` com cascata, `check`s, RLS ligada, `revoke all` de `anon` e `authenticated`, sem política); `perfis.cadastro_completo boolean not null default false`; função interna `recalcular_cadastro_completo(uuid)` e gatilhos em `dados_pessoais` (insert/update) e em `perfis` (mudança de `situacao`); `atualizado_em` por gatilho; **`revoke update (nome) on public.perfis from authenticated`** (o nome passa a mudar só por `salvar_meus_dados`, que valida; confirmar antes que nenhum código ou teste atual atualiza `perfis.nome` direto, e ajustar o teste pgTAP 115 para provar a revogação); cabeçalho em pt-BR com o porquê (ADR 0021)
- [X] T013 Criar `supabase/migrations/20261206120003_telefone_validacao.sql`: `validar_telefone(text) → text` (regras de [telefone.md](contracts/telefone.md) §2: formato, Brasil com lista de DDDs, demais países pela `paises_telefone`) e o gatilho `antes de inserir ou atualizar` em `dados_pessoais` que levanta `telefone_invalido` com o motivo em `detail`; `telefone_pais` precisa existir em `paises_telefone`
- [X] T014 Criar `supabase/migrations/20261206120004_dados_pessoais_acesso.sql`: `pode_ver_dados_de` (interna), `ver_meus_dados`, `salvar_meus_dados` (uma transação, ordem e erros de [banco-rpc.md](contracts/banco-rpc.md) §4), `listar_contatos_ministerio`, `listar_contatos_aprovados`; `revoke`/`grant` como no contrato; reutilizar `eh_gestor_de`, `eh_lider_de` e `papel_aprovado_atual`
- [X] T015 Rodar `npm run test:db` e conferir que 115 a 118 passam (e que antes de T012 a T014 estavam vermelhos); registrar no PR o vermelho→verde

### Regras puras e sessão (código do app)

- [X] T016 [P] Criar `src/lib/telefone/ddds-br.ts` (lista única dos DDDs do Brasil), `src/lib/telefone/mascara-br.ts` (aplica `(11) 95673-2628` a partir de dígitos, limita a 11 dígitos, preserva a posição do cursor) e `src/lib/telefone/normalizar.ts` (limpa pontuação e remove `+55`, `0055` ou `55` só quando sobram 10 ou 11 dígitos com DDD válido; devolve dígitos e E.164), com testes **primeiro** em `tests/unit/telefone/mascara-br.test.ts` e `tests/unit/telefone/normalizar.test.ts` (inclui colar `+55 11 95673-2628`, `11 95673 2628`, `(11) 95673-2628`)
- [X] T017 [P] Criar `src/lib/telefone/validar.ts` (**só servidor**: usa `libphonenumber-js`; devolve `{ ok, e164, pais }` ou `{ erro, motivo, campo }` para país, código local, número, fixo, ddd, tamanho, repetido e formato; modo brasileiro com as regras de [telefone.md](contracts/telefone.md) §2), `src/lib/telefone/mensagens.ts` (mensagens e exemplos por motivo, [telefone.md](contracts/telefone.md) §3) e `src/lib/telefone/exibir.ts` (formatação por país: BR `(11) 95673-2628`, demais no formato internacional), com testes **primeiro** em `tests/unit/telefone/validar.test.ts`, `mensagens.test.ts` e `exibir.test.ts`; um teste compara os celulares de exemplo da biblioteca com `validar` para todos os países
- [X] T018 [P] Criar `src/lib/telefone/paises.ts` (**só servidor**: lista de países com nome em português por `Intl.DisplayNames`, código `+NN`, Brasil primeiro e o resto em ordem alfabética, exemplo de celular por país) e `src/lib/telefone/whatsapp.ts` (`linkWhatsApp(e164)` → `https://wa.me/<dígitos>`), com teste em `tests/unit/telefone/paises.test.ts` e `whatsapp.test.ts`
- [X] T019 [P] Criar `src/lib/perfil/validacao.ts` (nome 2 a 100; sexo `masculino` ou `feminino`; confirmação de idade) e `src/lib/perfil/mensagens-erro.ts` (traduz `sexo_invalido`, `nome_invalido`, `telefone_invalido`, `maioridade_obrigatoria`, `sem_permissao`), reutilizando `src/lib/auth/mensagens-erro.ts`; testes primeiro em `tests/unit/perfil/validacao.test.ts` e `mensagens-erro.test.ts`
- [X] T020 Criar `src/lib/perfil/consultas.ts` com `verMeusDados()`, `listarContatosMinisterio(ministerioId)` e `listarContatosAprovados()` (chamam as funções do T014; devolvem telefone já formatado para exibição e o E.164 para o link)
- [X] T021 Atualizar `src/lib/auth/perfil.ts` (`PerfilBanco` ganha `cadastro_completo`), `src/lib/auth/sessao.ts` (o **mesmo** `select` de `perfis` passa a trazer `cadastro_completo`; **nenhuma** chamada nova) e `src/lib/auth/permissoes.ts` (`destinoPara` recebe `cadastroCompleto`; pendente incompleto vai para `/completar-cadastro`, [rotas.md](contracts/rotas.md)); atualizar `tests/unit/permissoes.test.ts` e `tests/unit/perfil.test.ts` **primeiro** (vermelho) e depois o código
- [X] T022 Atualizar `src/lib/auth/destino-pos-login.ts` para ler `cadastro_completo` no mesmo `select` de `situacao` e `papel`, e devolver `/completar-cadastro` para aprovada incompleta e pendente incompleta (apagando o cookie `adiar_cadastro` ao entrar); atualizar `tests/unit/redirecionamento.test.ts` (ou criar `tests/unit/destino-pos-login.test.ts`)
- [X] T023 [P] Atualizar `supabase/seed.sql` para dar sexo e telefone **fictícios** às contas fictícias (inclusive as que o e2e usa), deixando **duas** contas aprovadas sem dados (para o "Complete seu cadastro") e uma pendente sem dados (cadastro por Google); trocar os `insert` de `sexos_participantes` por `dados_pessoais`; nenhum número real
- [X] T024 [P] Atualizar `scripts/auditoria/massa-ficticia.sql` e `scripts/louvor/carregar-local.ts` para gravar o sexo em `dados_pessoais` (o script local de dados reais continua lendo arquivos que ficam **fora** do Git, ADR 0010)
- [X] T025 Rodar `npm run lint`, `npm run typecheck` e `npm test`: tudo verde antes de começar as histórias

**Ponto de verificação**: banco e regras puras prontos e testados; nenhuma tela mudou ainda.

---

## Fase 3: História 1 - Cadastro novo com sexo, telefone e confirmação de idade (Prioridade: P1) 🎯 MVP

**Objetivo**: cadastro por e-mail e Google pedem sexo, telefone e a confirmação de idade; conta incompleta fica fora da fila de aprovação.

**Teste Independente**: criar conta nova pelo formulário com telefone fictício e ver a conta na fila de aprovação com os dados; criar conta com metadados inválidos pela API e ver que **não** aparece na fila.

### Testes (devem falhar primeiro)

- [X] T026 [P] [US1] Escrever `supabase/tests/119_cadastro_completo_fila.test.sql`: criar usuário em `auth.users` com metadados válidos (perfil completo; aparece na fila de líder e administrador), com sexo ausente, telefone fixo, telefone inválido e sem maioridade (perfil criado, **incompleto**, fora da fila, sem dado inválido gravado), alterar metadados depois **não** muda `dados_pessoais`, falha na validação **nunca** impede a conta; pendente e e-mail não confirmado continua fora da fila (sabotagem S8)
- [X] T027 [P] [US1] Escrever `tests/e2e/cadastro-completo.spec.ts` (celular): campos novos e explicações ao lado de sexo e telefone; falta de sexo, telefone ou caixa de idade mostra **quais** campos corrigir sem apagar o digitado; cadastro válido cria a conta, a pessoa confirma o e-mail, vê `aguardando-aprovacao` e o administrador a vê na fila; tentativa sem a caixa de idade não conclui; e uma pendente incompleta (do seed) cai em `/completar-cadastro` e **não** está na fila

### Implementação

- [X] T028 [US1] Criar `supabase/migrations/20261206120005_cadastro_na_criacao_e_fila.sql`: `create or replace` de `sincronizar_perfil_auth` (mantendo **todo** o comportamento atual: perfil, pedidos do cadastro e administrador inicial) acrescentando a leitura dos metadados `sexo`, `telefone`, `telefone_pais`, `maioridade` e a gravação de `dados_pessoais` só com o válido (falhas viram `raise warning`); recriar a política `perfis_ler_fila_lider` exigindo `cadastro_completo`; documentar no cabeçalho a ligação com a [research.md](research.md) D2 e D8
- [X] T029 [P] [US1] Criar `src/components/ExplicacaoDado.tsx` (texto curto "para que serve e quem vê", ligado ao campo por `aria-describedby`) e `src/components/CampoSexo.tsx` (grupo de opções "Masculino" e "Feminino" sem valor preenchido de antemão, com rótulo de grupo e erro anunciado), seguindo `src/components/Campo.tsx` e `src/components/padroes/`
- [X] T030 [P] [US1] Criar `src/components/CampoTelefone.tsx` (modo brasileiro apenas nesta história: rótulo "Telefone (WhatsApp)", exemplo `(11) 95673-2628`, `type="tel"`, `inputmode="numeric"`, `autocomplete="tel-national"`, aplica `mascara-br`, envia o E.164 e o país em campos ocultos); componente de cliente **sem** importar `libphonenumber-js`
- [X] T031 [US1] Atualizar `src/app/(publico)/cadastrar/actions.ts`: validar sexo, telefone (`src/lib/telefone/validar.ts`) e a confirmação de idade **no servidor**, devolver `erros` por campo sem apagar `valores`, e enviar `sexo`, `telefone`, `telefone_pais` e `maioridade` nos metadados do `signUp`; a mensagem de e-mail já existente continua igual
- [X] T032 [US1] Atualizar `src/app/(publico)/cadastrar/formulario.tsx` e `page.tsx`: acrescentar `CampoSexo`, `CampoTelefone`, as duas explicações (textos fixos em [rotas.md](contracts/rotas.md)) e a caixa "Tenho 18 anos ou mais, ou tenho autorização de um responsável para usar o app" com links para `/termos` e `/privacidade`; layout de formulário da 012 (celular e computador)
- [X] T033 [US1] Criar a página **única** `src/app/(situacao)/completar-cadastro/page.tsx` e `actions.ts` (o grupo `(situacao)` exige login sem exigir aprovação; a página confere a situação): modo **bloqueante** para pendente incompleta (sexo, telefone, ministérios com o `SeletorMinisterios` e a função `pedir_entrada` existente **só** para quem não tem pedido nem participação, e confirmação de idade; salvar pela `salvar_meus_dados`; ao completar, redireciona para `/aguardando-aprovacao`; sem "Agora não"). O modo adiável é acrescentado na T054 **na mesma página** (não criar outra página no mesmo endereço: o build do Next.js quebra)
- [X] T034 [P] [US1] Criar `src/components/FormularioDadosPessoais.tsx` (componente de cliente compartilhado pelas telas de completar cadastro e Minha conta: nome opcionalmente, `CampoSexo`, `CampoTelefone`, confirmação de idade quando o modo for pendente, erros por campo) e usá-lo em T033
- [X] T035 [US1] Atualizar `src/app/(situacao)/aguardando-aprovacao` e `src/app/(situacao)/layout.tsx` (se preciso) para que a pendente **incompleta** só alcance `/completar-cadastro` e a **completa** só `/aguardando-aprovacao` (consequência de `destinoPara`)
- [X] T036 [US1] Atualizar `src/app/(app)/aprovacoes/page.tsx` e `src/lib/navegacao/pendencias.ts`: a fila (e a contagem do painel) só lista pendentes com `cadastro_completo`
- [X] T037 [US1] (nada a fazer: `ROTAS` só lista páginas de `(app)`; `/completar-cadastro` fica em `(situacao)`) Atualizar `src/lib/navegacao/definicao.ts` (`ROTAS`: `/completar-cadastro`) e rodar `tests/unit/navegacao-rotas.test.ts`
- [X] T038 [US1] Criar `tests/e2e/ajuda/dados-pessoais.ts` (função `preencherDadosPessoais(page)` com sexo e telefone fictícios) e atualizar **todos** os e2e que criam conta pelo formulário para usá-la: `tests/e2e/cadastro.spec.ts`, `cadastro-ministerios.spec.ts`, `aprovacao.spec.ts`, `aprovacao-por-lider.spec.ts`, `entrar.spec.ts`, `erro-claro.spec.ts`, `excluir-conta.spec.ts` e os demais que a busca `grep -l "Criar conta" tests/e2e` apontar
- [X] T039 [US1] Rodar `npm run test:db`, `npm test` e os e2e de cadastro e aprovação; conferir 119 e T027 verdes

**Ponto de verificação**: cadastro novo (e-mail e Google) funcional e testado; MVP da funcionalidade.

---

## Fase 3b: História 9 - Transparência: a página de privacidade (Prioridade: P2, mas entra no mesmo PR da História 1)

**Objetivo**: a página de privacidade descreve os dados reais e os usos limitados.

**⚠️ Constituição V**: mudança nos dados coletados atualiza a página de privacidade **no mesmo PR**. Por isso esta fase vem logo depois da História 1 e é concluída antes do T090; a funcionalidade inteira vai em **um único PR**.

**Teste Independente**: ler a página com e sem login.

### Testes (devem falhar primeiro)

- [X] T081 [P] [US9] Escrever `tests/e2e/privacidade-dados.spec.ts`: a página lista nome, e-mail, sexo e telefone, cada um com finalidade, quem vê e como corrigir ou apagar; **não** diz mais que nome e e-mail são os "únicos dados"; informa a confirmação de idade e que não há mensagens automáticas por WhatsApp (e que, se vierem, exigirão consentimento próprio, separado e revogável); abre sem login

### Implementação

- [X] T082 [US9] Atualizar `src/app/(legal)/privacidade/page.tsx`: nova lista de dados (nome, e-mail, sexo, telefone, confirmação de idade e a data), finalidade de cada um, quem vê (próprio, administradores, líderes dos ministérios da pessoa; colegas veem só nome e papel), como corrigir (Minha conta) e apagar (exclusão da conta), a nota sobre WhatsApp, e a data da última atualização (2026-12-04); revisar também `src/app/(legal)/termos` se citar os dados
- [X] T083 [US9] Rodar T081 e conferir verde

---

## Fase 4: História 2 - Telefone brasileiro com máscara, exemplo e validação clara (Prioridade: P1)

**Objetivo**: o campo de telefone aceita colar em vários formatos, recusa o que é inválido com a mensagem certa e é amigável a teclado e leitor de tela.

**Teste Independente**: digitar e colar números válidos e inválidos em `/cadastrar` e ver máscara, normalização e mensagens.

### Testes (devem falhar primeiro)

- [X] T040 [P] [US2] Escrever `tests/e2e/telefone-brasileiro.spec.ts` (a máscara ao digitar já passa desde a T030; **devem nascer vermelhos**: colar nos três formatos, recusas com mensagem e exemplo, DDD `20`, fixo, repetidos e teclas de edição): máscara ao digitar; colar `+55 11 95673-2628`, `11 95673 2628` e `(11) 95673-2628`; recusa e mensagem de letras, 10 dígitos, DDD `20`, fixo `(11) 3456-7890` e `(11) 99999-9999` (cada uma com o exemplo); números válidos iguais em duas contas aceitos; Backspace, Delete, setas e Tab funcionam com a máscara
- [X] T041 [P] [US2] Escrever `tests/e2e/telefone-acessibilidade.spec.ts` (axe): rótulo do campo, exemplo e erro ligados por `aria-describedby`, `aria-invalid` ao errar, resumo de erros anunciado, uso só com teclado

### Implementação

- [X] T042 [US2] Endurecer `src/components/CampoTelefone.tsx`: tratar colar (`onPaste`) com `normalizar.ts`, preservar a posição do cursor na reformatação, não bloquear teclas de edição nem atalhos (Ctrl/Cmd+A, C, V, Z), `aria-describedby` (exemplo, explicação e erro), `aria-invalid`
- [X] T043 [US2] Ligar as mensagens de [telefone.md](contracts/telefone.md) §3 ao retorno de `src/app/(publico)/cadastrar/actions.ts` e de `src/app/(situacao)/completar-cadastro/actions.ts` (cada recusa diz o que corrigir e mostra o exemplo), usando `src/lib/telefone/mensagens.ts`
- [X] T044 [US2] Escrever o teste de integração `tests/integration/telefone-api.test.ts`: chamar `salvar_meus_dados` e o `signUp` **direto pela API** com telefone fixo, com letras, com DDD inexistente e todo repetido: nada é gravado (RF-015)
- [X] T045 [US2] Rodar T040, T041, T044 e conferir verdes; registrar no PR a conferência manual no celular (teclado numérico) descrita no `quickstart.md`

---

## Fase 5: História 3 - Telefone de outro país (Prioridade: P1)

**Objetivo**: quem tem número de outro país o informa escolhendo o país, com validação por país e sem perder o que digitou ao alternar.

**Teste Independente**: marcar a opção, escolher Portugal e digitar números válidos e inválidos.

### Testes (devem falhar primeiro)

- [X] T046 [P] [US3] Escrever `tests/e2e/telefone-internacional.spec.ts` (tudo aqui deve nascer vermelho: o modo internacional só existe a partir da T048): marcar "Meu número é de outro país", ver a lista de países com `+código` (Brasil primeiro), Portugal `912 345 678` aceito, `12345` recusado com o motivo de número, fixo recusado onde o país distingue, alternar para brasileiro e voltar **preserva** o digitado em cada modo, e salvar um número internacional mostra a opção marcada ao reabrir
- [X] T047 [P] [US3] Escrever `tests/unit/telefone/internacional.test.ts`: classificação dos motivos (`pais`, `codigo_local`, `numero`, `fixo`), remoção do código do país digitado de novo e a mensagem de país quando o código colado confere com outro país

### Implementação

- [X] T048 [US3] Estender `src/components/CampoTelefone.tsx` com o modo "Meu número é de outro país": caixa de seleção com rótulo, `<select>` nativo "País do número" (lista vinda do servidor por `src/lib/telefone/paises.ts`), campo do número nacional com exemplo do país escolhido, estado separado por modo para preservar o digitado, foco mantido na caixa ao alternar, E.164 e país em campos ocultos
- [X] T049 [US3] Passar a lista de países (já serializada, sem a biblioteca) de `src/app/(publico)/cadastrar/page.tsx` e das telas de completar cadastro e Minha conta ao componente; a validação internacional continua só no servidor (`validar.ts`)
- [X] T050 [US3] Conferir no `next build` que **nenhum** módulo de cliente carrega `libphonenumber-js` (inspecionar o relatório de tamanhos) e registrar no PR o tamanho da rota `/cadastrar` antes e depois
- [X] T051 [US3] Rodar T046, T047 e conferir verdes

---

## Fase 6: História 4 - Quem já tem conta completa o cadastro (Prioridade: P1)

**Objetivo**: a conta aprovada sem sexo ou telefone vê "Complete seu cadastro", pode adiar com "Agora não" e nunca é bloqueada.

**Teste Independente**: entrar com a conta antiga de teste, completar e adiar.

### Testes (devem falhar primeiro)

- [X] T052 [P] [US4] Escrever `tests/e2e/completar-cadastro.spec.ts`: conta aprovada incompleta vê a tela após entrar, com a explicação de cada dado; "Agora não" leva ao app e ler escalas, informativos e estudos funciona; fechar a sessão (novo contexto) e entrar de novo mostra a tela; completar faz a tela sumir e `/completar-cadastro` redireciona a `/inicio`; conta completa nunca a vê; a tela só pede o que falta
- [X] T053 [P] [US4] Escrever `tests/unit/completar-cadastro.test.ts` (destino por situação e cookie `adiar_cadastro`, conforme a tabela de [rotas.md](contracts/rotas.md))

### Implementação

- [X] T054 [US4] Acrescentar o modo **adiável** à página `src/app/(situacao)/completar-cadastro/page.tsx` e a `actions.ts` criadas na T033 (conta aprovada: só os campos que faltam, sem confirmação de idade, com `FormularioDadosPessoais` e o botão "Agora não"; conta aprovada **completa** redireciona a `/inicio`; conta recusada ou sem acesso vai à tela da sua situação); a ação "Agora não" grava o cookie `adiar_cadastro` (`httpOnly`, `sameSite=lax`, `path=/`, teto de 12 h) e volta para a página pedida validada por `caminhoVoltarSeguro` ou `/inicio`
- [X] T055 [US4] Fazer `src/app/(app)/inicio/page.tsx` redirecionar para `/completar-cadastro` quando a conta é incompleta e **não** há o cookie `adiar_cadastro` (nenhuma outra rota exige a tela, RF-020); `/completar-cadastro` redireciona a `/inicio` quando a conta já está completa (a lógica é a da T054)
- [X] T056 [US4] Conferir que a rota `/completar-cadastro` (registrada na T037) **não** entra nas abas nem no menu; rodar `tests/unit/navegacao-rotas.test.ts`
- [X] T057 [US4] Rodar T052, T053 e conferir verdes

---

## Fase 7: História 5 - A pessoa vê e corrige os próprios dados em "Minha conta" (Prioridade: P1)

**Objetivo**: em "Minha conta", editar nome, sexo e telefone, ver e-mail e papel, e a exclusão da conta apaga sexo e telefone.

**Teste Independente**: editar os dados de uma conta de teste e recarregar; excluir a conta e conferir o banco.

### Testes (devem falhar primeiro)

- [X] T058 [P] [US5] Escrever `supabase/tests/121_exclusao_dados_pessoais.test.sql`: `excluir_minha_conta` apaga a linha de `dados_pessoais` (cascata) e o perfil; o único administrador continua sem poder se excluir
- [X] T059 [P] [US5] Escrever `tests/e2e/minha-conta-dados.spec.ts`: ver nome, sexo, telefone preenchidos e e-mail e papel só leitura, com o aviso "O e-mail é o login da conta e não pode ser alterado aqui."; salvar mostra confirmação clara e os valores persistem ao recarregar; telefone inválido bloqueia **tudo** (nem o nome muda); apagar o telefone é recusado com a explicação da exclusão da conta; número internacional reabre com a opção marcada

### Implementação

- [X] T060 [US5] Reescrever `src/app/(app)/conta/page.tsx` e criar `src/app/(app)/conta/actions.ts`: carregar `verMeusDados()`, mostrar `FormularioDadosPessoais` (nome, sexo e telefone editáveis) e o e-mail e o papel apenas para leitura com o aviso do e-mail; `salvar_meus_dados` pela ação, mensagem de sucesso por `role="status"`, layout de formulário em computador (padrão da 012)
- [X] T061 [US5] Atualizar `src/components/ExcluirConta.tsx` (texto avisa que sexo e telefone também são apagados) e conferir que `src/app/actions/excluir-conta.ts` não muda
- [X] T062 [US5] Atualizar `tests/e2e/excluir-conta.spec.ts` para conferir a mensagem nova e rodar T058 e T059 verdes

---

## Fase 8: História 6 - Quem decide vê sexo e telefone, só de quem lhe cabe (Prioridade: P1)

**Objetivo**: provar, por todos os caminhos, que ninguém lê o que não deve (a regra mora no banco e já foi testada em 116; aqui se prova pelo acesso direto e por varredura de código).

**Teste Independente**: com as contas de teste de cada papel, consultar pela tela e **pela API**.

### Testes (devem falhar primeiro)

- [X] T063 [P] [US6] Escrever `tests/integration/dados-pessoais-api.test.ts`: com o token de cada ator da matriz, chamar `from("dados_pessoais")` (negado), `listar_contatos_ministerio` e `listar_contatos_aprovados` e conferir o resultado da [matriz-permissoes.md](contracts/matriz-permissoes.md) §2 e §3; pedir contatos de ministério alheio devolve zero linhas **sem revelar** nada; `listar_participantes` e `buscar_pessoas` não trazem sexo nem telefone
- [X] T064 [P] [US6] Escrever `tests/unit/perfil/sem-vazamento.test.ts`: varredura do código-fonte que **falha** se `telefone` ou `sexo` aparecerem junto de `nome` em `src/lib/louvor/relatorio.ts`, `prompt-ia.ts`, `arquivo-regras.ts` e nos módulos de exportação, ou se qualquer arquivo fora de `src/lib/perfil/`, das telas de conta, participantes e Usuários chamar `listar_contatos_*` (sabotagem S10)
- [X] T065 [P] [US6] Escrever `tests/e2e/dados-pessoais-acesso.spec.ts`: participante comum e membro sem ministério não veem sexo nem telefone de colegas em nenhuma tela; líder de X não vê quem só está em Y; líder rebaixado deixa de ver; pessoa removida do ministério some para o líder; pendente e recusada não aparecem para o líder

### Verificação

- [X] T066 [US6] Rodar T063, T064, T065 e a bateria `116`; **executar as sabotagens S1 a S5 e S7 a S10** de [matriz-permissoes.md](contracts/matriz-permissoes.md) §5 uma a uma (aplicar, ver vermelho, desfazer) e registrar o resultado no PR — **feito**: S1–S10 vermelhas e desfeitas; S2/S3 só ficaram vermelhas após o teste 122 (chama `pode_ver_dados_de` direto, pois as listas filtram por conta própria)

---

## Fase 9: História 7 - Líder abre uma conversa no WhatsApp com o participante (Prioridade: P2)

**Objetivo**: quem decide vê o telefone formatado e a ação "Abrir conversa no WhatsApp", só na lista de participantes e no cartão da pessoa em Usuários.

**Teste Independente**: como líder de teste, tocar na ação de um número brasileiro e de um internacional.

### Testes (devem falhar primeiro)

- [X] T067 [P] [US7] Escrever `tests/e2e/whatsapp-lider.spec.ts`: líder vê telefone formatado e a ação em participantes do ministério que lidera (link `https://wa.me/<número>` correto para BR e internacional, sem texto, `target` e `rel` seguros); administrador vê na lista de qualquer ministério e no cartão em Usuários; participante comum não vê telefone nem ação; o telefone **não** aparece em escalas, listas gerais nem relatórios
- [X] T068 [P] [US7] Escrever `tests/e2e/whatsapp.computador.spec.ts` (projeto de computador do Playwright): mesma lista em 1440 px sem rolagem horizontal e com a ação alcançável por teclado

### Implementação

- [X] T069 [P] [US7] Criar `src/components/AcaoWhatsApp.tsx` (link "Abrir conversa no WhatsApp", `nomeAcessivel` com o nome da pessoa, `target="_blank"`, `rel="noopener noreferrer"`)
- [X] T070 [US7] Atualizar `src/components/ListaParticipantes.tsx` e `src/app/(app)/ministerios/[id]/page.tsx`: para quem decide, chamar `listarContatosMinisterio` **em paralelo** com `listarParticipantes` e mostrar o telefone formatado e a `AcaoWhatsApp` em cada cartão; quem não decide **não** faz a chamada nem vê nada
- [X] T071 [US7] Atualizar `src/app/(app)/usuarios/page.tsx` e `lista.tsx`: o administrador vê sexo e telefone (e a ação) no cartão das pessoas **aprovadas** (`listarContatosAprovados`, em paralelo à lista); pendentes e recusadas sem esses dados
- [X] T072 [US7] Rodar T067, T068 e conferir verdes; repetir a medição da 009 (`scripts/auditoria`) nas telas `/ministerios/<id>` e `/usuarios` e registrar no PR (critério: sem piora acima da variação medida)

---

## Fase 10: História 8 - O sexo informado pela pessoa é a fonte da composição vocal do Louvor (Prioridade: P2)

**Objetivo**: o Louvor lê o sexo de `dados_pessoais`; o líder vê só leitura; nada de sexo ou telefone em arquivos para IA.

**Teste Independente**: gerar escala com participantes com e sem sexo informado.

### Testes (devem falhar primeiro)

- [X] T073 [P] [US8] Escrever `supabase/tests/120_louvor_sexo_da_pessoa.test.sql`: `listar_dados_apoio`, a leitura do mês e a leitura de regras vigente devolvem o sexo de `dados_pessoais` (nulo quando não informado) só para gestor do ministério; `definir_sexo` e `sexos_participantes` **não existem**; as funções que alimentam arquivos para IA não devolvem telefone nem nome junto de sexo (sabotagem S9)
- [X] T074 [P] [US8] Reescrever `supabase/tests/058_cadastros_sexo.test.sql` (sexo só leitura; escrita pelo líder recusada) e atualizar `supabase/tests/055_restricoes_louvor.test.sql`, `056_rls_louvor.test.sql`, `060_leitura_dados_louvor.test.sql` e `065_visibilidade_louvor.test.sql` para a nova origem do sexo (sem `sexos_participantes`)
- [X] T075 [P] [US8] Atualizar `tests/e2e/louvor-cadastros.spec.ts`, `louvor-gerar.spec.ts`, `louvor-gerar-ministros.spec.ts`, `louvor-conferencia.spec.ts`, `regras-publicar.spec.ts` e `acessibilidade.spec.ts` (o sexo passa a ser informado pela **própria pessoa** na massa de teste; a tela do líder o mostra só para leitura, com "ainda não informado pela pessoa" para quem não informou, e o painel continua avisando quem está sem sexo)

### Implementação

- [X] T076 [US8] Criar `supabase/migrations/20261206120006_louvor_sexo_da_pessoa.sql`: `create or replace` de `listar_dados_apoio`, da leitura do mês e da leitura de regras vigente (arquivos de origem `20261125120004`, `20261125120005`, `20261201120002`), lendo `dados_pessoais.sexo` (sem telefone), **mantendo todo o resto** das funções idêntico; `drop function definir_sexo` e `drop table sexos_participantes` (descarta os valores fictícios antigos, [research.md](research.md) D12); comentários explicando o porquê
- [X] T077 [P] [US8] Remover `salvarSexos` de `src/app/(app)/ministerios/[id]/louvor/acoes.ts` e `validarSexo` de `src/lib/louvor/validacao.ts` (e seus testes em `tests/unit/louvor/`); remover `src/components/EditorSexo.tsx`
- [X] T078 [P] [US8] Criar `src/components/ListaSexoLeitura.tsx` e usá-lo em `src/app/(app)/ministerios/[id]/louvor/cadastros/page.tsx` no lugar do `EditorSexo` (texto: "O sexo é informado pela própria pessoa" e, para quem não informou, "ainda não informado pela pessoa")
- [X] T079 [US8] Conferir `src/components/PainelLouvor.tsx` e `src/lib/louvor/textos.ts` (mensagens de "sem sexo informado") e ajustar o texto para a nova realidade (ex.: "peça à pessoa para informar o sexo em Minha conta"), sem mudar `gerar.ts`
- [X] T080 [US8] Rodar `npm run test:db`, `npm test` e os e2e do Louvor, e conferir que `tests/unit/louvor/` continua verde sem alterar o motor

---

## Fase 12: Acabamento e Itens Transversais

- [X] T084 [P] Acrescentar a área **Perfil e contato** em `docs/estrutura.md` (telas, `lib/perfil/` e `lib/telefone/`, pgTAP 115 a 121, specs/013, ADR 0021 e 0022, linha de "Para esta tarefa, leia isto" para permissão de sexo e telefone, **regra de manutenção** "objeto novo que leia `dados_pessoais` exige teste novo") e atualizar `docs/navegacao-e-padroes.md` com a rota `/completar-cadastro`
- [X] T085 [P] Acrescentar `tests/e2e/acessibilidade.spec.ts` e `tests/e2e/acessibilidade.computador.spec.ts` para `/cadastrar`, `/completar-cadastro` e `/conta` (axe em celular e computador), e conferir `tests/unit/sem-larguras-proprias.test.ts` com as telas novas (sem larguras fixas fora dos padrões da 012)
- [X] T086 [P] Atualizar `.specify/memory/constitution.md` **apenas** no bloco de Follow-up TODOs do relatório de impacto (marcar a funcionalidade de cadastro completo e perfil como entregue; mantendo as pendências de revisão jurídica da base legal e de integração com WhatsApp); sem mudar versão nem princípios
- [X] T087 Rodar `npm run lint`, `npm run typecheck`, `npm test`, `npm run test:db`, `npm run test:integracao` e `npm run test:e2e`: tudo verde — **feito**: tudo verde, exceto 7 testes de vídeo do YouTube (estudos-video, estudos-privacidade) que dependem do servidor falso de YouTube: falham quando o Playwright reaproveita o servidor de desenvolvimento já aberto na porta 3000 (sem as variáveis `YOUTUBE_*`); 2 testes instáveis (ministerios-admin, regras-editar) passaram ao repetir
- [X] T088 Percorrer o roteiro manual do [quickstart.md](quickstart.md) em celular (375 px) e computador (1440 px), com teclado e leitor de tela, e anotar o resultado no PR
- [X] T089 Conferir o repositório contra dados reais: busca por telefones, e-mails e nomes reais nos arquivos novos e no seed (só "Pessoa NN", `@teste.local` e números fictícios); confirmar que `.gitignore` continua cobrindo `dados-locais/`
- [X] T090 Abrir o PR para `develop` com: contexto, o que mudou, o vermelho→verde dos testes de banco, as sabotagens executadas, a medição de desempenho e a lista de conferências manuais; descrição em pt-BR; **depois do merge**, lembrar o mantenedor de que a produção (`main`) está atrás de `develop` e que a promoção segue a regra de aprovação manual das migrações

---

## Dependências e Ordem de Execução

### Entre fases

- **Preparação (Fase 1)**: sem dependências; T004 antes de T006; T006 gera os arquivos que a Fase 2 usa
- **Fundação (Fase 2)**: depende da Fase 1; **bloqueia todas as histórias**; os testes (T007 a T011) vêm **antes** das migrações (T012 a T014)
- **Histórias (Fases 3 a 11)**: todas dependem da Fundação. Execução recomendada: **US1 → US9 → US2 → US3 → US4 → US5 → US6 → US7 → US8** (a US9 é só texto e entra cedo por causa da regra da constituição V)
- **Acabamento (Fase 12)**: depois das histórias desejadas

### Entre histórias

- **US1 (cadastro novo)** é o MVP. Cria `FormularioDadosPessoais`, `CampoTelefone` (modo brasileiro) e a tela bloqueante
- **US2** endurece o campo criado em US1 (colar, teclado, mensagens); **US3** estende o mesmo campo com o modo internacional (depende de US1 e US2 no arquivo `CampoTelefone.tsx`: **não** paralelizar essas três no mesmo arquivo)
- **US4** (completar cadastro) reaproveita `FormularioDadosPessoais` de US1
- **US5** (Minha conta) reaproveita `FormularioDadosPessoais` e `CampoTelefone` completos (depois de US3)
- **US6** é verificação transversal; pode rodar assim que a Fundação estiver pronta, mas fica depois de US5 para cobrir todas as telas
- **US7** depende só da Fundação e das funções de contatos; independe de US2 a US6
- **US8** independe das telas de cadastro; só precisa de `dados_pessoais` da Fundação
- **US9** independe do resto (só texto)

### Dentro de cada história

- Testes (que falham) → migração → regras puras → componentes → telas → verificação
- Migrações **nunca** se editam depois de criadas; cada uma é compatível com o código anterior (o `…0006` só roda depois de o app deixar de chamar `definir_sexo`, por isso T077 e T078 entram na **mesma mudança**, e o deploy é um só)

---

## Exemplos de Paralelismo

```text
# Fase 1 (depois de T001):
T002  ADR 0022       T003  ADR 0021       T004  gerador de países

# Fase 2, testes em paralelo (arquivos diferentes):
T007  fixture   T008  pgTAP 115   T009  pgTAP 118   T010  pgTAP 117   T011  pgTAP 116

# Fase 2, regras puras em paralelo:
T016  máscara e normalização BR   T017  validar/mensagens/exibir   T018  países e whatsapp   T019  perfil/validação

# US1, componentes em paralelo (antes das telas):
T029  ExplicacaoDado e CampoSexo   T030  CampoTelefone (modo BR)   T034  FormularioDadosPessoais

# US6, tudo em paralelo:
T063  API   T064  varredura   T065  e2e de acesso

# US8, testes em paralelo:
T073  pgTAP 120   T074  pgTAP 058 e vizinhos   T075  e2e do Louvor
```

---

## Estratégia de Implementação

### MVP primeiro (apenas a História 1)

1. Fase 1 (preparação) e Fase 2 (fundação): o banco e as regras ficam prontos e testados.
2. Fase 3 (US1): cadastro novo com sexo, telefone e confirmação de idade; conta incompleta fora da fila.
3. **PARAR e VALIDAR** com o roteiro do `quickstart.md` e o pgTAP 119.
4. Nada vai para produção sem decisão explícita do mantenedor (a `main` está atrás da `develop`).

### Entrega incremental

1. Fundação + US1 → cadastro novo funcional (MVP).
2. + US2 e US3 → telefone confiável, brasileiro e internacional.
3. + US4 e US5 → quem já tem conta completa e corrige os próprios dados.
4. + US6 → provas de privacidade pelo acesso direto e sabotagens.
5. + US7 → contato dos líderes por WhatsApp.
6. + US8 → Louvor usando o sexo da pessoa (**o deploy da US8 troca o app e o banco juntos**).
7. A US9 (página de privacidade) é feita logo depois da US1 e **vai no mesmo PR**, como manda a constituição; todas as histórias seguem em **um único PR** (T090).

### Avisos específicos

- O `…0006` remove `sexos_participantes` e `definir_sexo`: a tela de cadastros do Louvor e a ação `salvarSexos` precisam sair **na mesma mudança**; se a US8 for entregue separada, **não** aplicar o `…0006` antes de T077 e T078.
- Pessoas reais **ainda não usam** o app (decisão do mantenedor em 2026-12-04): por isso os valores antigos de sexo são descartados sem período de transição; se isso mudar antes da entrega, parar e rever o D12 do [research.md](research.md).

## Fase 13: Convergência

- [X] T091 Medir no pacote do navegador que nenhum módulo de cliente carrega `libphonenumber-js` e registrar o tamanho de `/cadastrar` antes e depois (`scripts/auditoria/medir-pacotes.ts --rota /cadastrar`, com o servidor de desenvolvimento parado) per T050 e ADR 0022 item 4 (partial) — **feito** (cópia limpa do `develop` e da branch, sem tocar o `.next` do servidor): `libphonenumber-js` ausente do JavaScript do navegador; `/cadastrar` 241074 → 244043 bytes gz (+1,2%)
- [X] T092 Repetir a medição da 009 (`scripts/auditoria`) em `/ministerios/<id>` e `/usuarios` e registrar se há piora acima da variação medida, per T072 e plano de desempenho (partial) — **feito só em parte**: peso do JavaScript (gz) antes → depois: `/usuarios` 247654 → 248116, `/ministerios/[id]` 252135 → 252520, `/conta` 247367 → 251248, `/inicio`, `/aprovacoes` e Louvor sem mudança; o tempo das telas com `medir-telas` não foi repetido
- [X] T093 Atualizar a descrição do PR 28 com as medições de T091 e T092 e com o resultado do roteiro manual do quickstart feito pelo mantenedor, per T088 e T090 (partial)
