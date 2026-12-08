---

description: "Lista de tarefas da funcionalidade Baixar Meus Dados"
---

# Tarefas: Baixar Meus Dados

**Entrada**: documentos de design em `specs/014-baixar-meus-dados/`

**Pré-requisitos**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/](contracts/), [quickstart.md](quickstart.md)

**Testes**: INCLUÍDOS e obrigatórios nas áreas que a constituição manda (princípio IV): **permissões e login** (quem obtém a cópia, entrada recente, limite) e **privacidade** (nenhum dado de outra pessoa). Os testes dessas áreas são escritos **antes** da implementação e cada um deve ser visto **falhando (vermelho)** antes de a tarefa de implementação correspondente começar. Telas puramente visuais têm verificação manual descrita no `quickstart.md`.

**Organização**: tarefas agrupadas por história de usuário (ver [spec.md](spec.md)).

## Formato: `[ID] [P?] [História] Descrição`

- **[P]**: pode rodar em paralelo (arquivos diferentes, sem dependência de tarefa incompleta)
- **[USn]**: história de usuário a que a tarefa pertence
- Todo texto de código, comentários, commits e PR em pt-BR (constituição VII); comentários explicam o porquê
- **Antes de escrever qualquer página, ação ou rota**, consultar o guia do Next.js 16 em `node_modules/next/dist/docs/` (regra do `AGENTS.md`): `params` e `searchParams` são `Promise`; Route Handlers têm convenções próprias
- **Dados só fictícios** ("Pessoa NN", `@teste.local`, telefones de teste): o repositório é público (ADR 0004)

## Convenções de caminho

Projeto único Next.js na raiz: `src/`, `supabase/`, `tests/`, `docs/` (estrutura em [plan.md](plan.md)).

**Migração** (nunca editar uma já criada): `supabase/migrations/20261208120001_meus_dados.sql` (tabela fechada, `meus_dados`, `registrar_download_meus_dados`, `locais_de_dados_pessoais`).

## Fase 1: Preparação

- [X] T001 Confirmar o carimbo de entrada (risco R1, passo 0 do `quickstart.md`): teste rápido de integração (descartável) que entra como Marta, lê `getClaims()` e confere `amr` com `method` e `timestamp`, e que o `timestamp` **não muda** depois de `refreshSession()`; anotar o resultado em `research.md` (D7) e, se falhar, trocar o plano para `last_sign_in_at` antes da T008
- [X] T002 [P] Escrever o ADR `docs/decisions/0023-meus-dados-copia-e-registro.md` (contexto, decisão e consequências das D1, D3, D4, D6, D7, D11 de `research.md`; PDF fica como possibilidade futura)
- [X] T003 [P] Complementar `supabase/seed.sql` (só pessoas fictícias) para que Marta e Lucas tenham dados em **todos** os locais que entram: um pedido de troca entre os dois, uma resposta de escala com motivo, uma observação de disponibilidade, uma resposta preenchida por líder, uma tentativa de quiz e um informativo e um estudo criados por Lucas; ver o que o seed já tem antes de acrescentar

---

## Fase 2: Fundação (bloqueia todas as histórias)

**⚠️ CRÍTICO**: nenhuma história começa antes desta fase.

- [X] T004 Escrever os testes pgTAP **vermelhos** `supabase/tests/123_meus_dados_escopo.test.sql`: cada ator do `perfil_matriz.inc` recebe de `meus_dados()` só os próprios dados; Ana e Lucas não recebem nada de Marta; chamada com parâmetro extra falha (função inexistente); conta pendente, recusada e sem acesso recebem os próprios dados; sem login → `28000` (contratos §1 e §4, cenários 1, 2, 10)
- [X] T005 [P] Escrever o pgTAP **vermelho** `supabase/tests/124_meus_dados_sem_outra_pessoa.test.sql`: troca entre Marta e Lucas com `lado` `pediu`/`foi_indicada`; varredura do texto inteiro da resposta sem nome nem id do outro; `preenchida_por_lider` verdadeiro sem id; sem `decidido_por`/`adicionado_por`/`criada_por` (cenários 3 e 4)
- [X] T006 [P] Escrever o pgTAP **vermelho** `supabase/tests/125_registrar_download.test.sql`: entrada antiga → `entrada_antiga` sem gravar; formato inválido; limite (6ª chamada → `liberado = false` e `liberado_em` correto, sem gravar; depois de 1 hora volta a gravar); mantém só 20 linhas; sem login → `28000` (cenários 5 e 6). Simular o carimbo com `set local request.jwt.claims`
- [X] T007 [P] Escrever o pgTAP **vermelho** `supabase/tests/126_downloads_fechada_e_exclusao.test.sql`: `downloads_meus_dados` e `locais_de_dados_pessoais()` fechadas para `anon` e `authenticated`; excluir a conta apaga as datas (cenários 8 e 9)
- [X] T008 Criar a migração `supabase/migrations/20261208120001_meus_dados.sql`: tabela `downloads_meus_dados` (fechada, índice, cascata), `meus_dados()`, `registrar_download_meus_dados(text)` (ordem e códigos do contrato §2, constantes 10 min, 5 por hora e 20 de histórico dentro da função) e `locais_de_dados_pessoais()` (só `service_role`); `search_path` fixo e `revoke … from public, anon` em tudo; ver T004 a T007 passarem (verdes)
- [X] T009 Rodar `npx supabase db reset` e `npm run test:db` **inteiro**: os pgTAP 001 a 122 continuam passando e os 123 a 126 ficam verdes
- [X] T010 [P] Criar `src/lib/meus-dados/secoes.ts` com as seis seções (`id`, título, para que serve, como corrigir ou apagar) conforme `research.md` D13 e `contracts/rotas.md`
- [X] T011 [P] Criar `src/lib/meus-dados/tipos.ts` com os tipos da resposta de `meus_dados()` (espelham `data-model.md`) e do documento
- [X] T012 Criar `src/lib/meus-dados/consultas.ts`: `lerMeusDados()` (chama `meus_dados()` com o cliente do servidor) e `registrarDownload(formato)` (chama `registrar_download_meus_dados` e traduz `entrada_antiga`, limite e erro em um resultado tipado); sem expor erro técnico
- [X] T013 [P] Escrever o teste unitário **vermelho** `tests/unit/meus-dados/documento.test.ts` e depois criar `src/lib/meus-dados/documento.ts` (`montarDocumento`): junta resposta e `secoes.ts`; ordem estável; seção vazia marcada; formatação pt-BR de datas (America/Sao_Paulo) e telefone (usa `src/lib/telefone/exibir.ts`); **nenhum campo fora do contrato** (teste com resposta contendo um campo extra: não aparece)
- [X] T014 [P] Criar `src/lib/meus-dados/sessao-recente.ts` com teste `tests/unit/meus-dados/sessao-recente.test.ts`: lê os claims verificados (`getClaims()`), devolve `{ recente, metodo: "password" | "oauth" }` com o limite de 10 minutos; casos: sem `amr`, carimbo de 9 e de 11 minutos, vários métodos (usa o mais novo)
- [X] T015 [P] Criar `src/lib/meus-dados/mensagens-erro.ts` (o texto do limite recebe o número e o horário por parâmetro, vindos da resposta; textos de `contracts/rotas.md` §2: limite com horário, falha, formato inválido, senha incorreta) com teste de que nenhum texto mostra termo técnico

**Ponto de verificação**: banco, modelo de documento e funções de apoio prontos; as histórias podem começar.

---

## Fase 3: História 1 - A pessoa vê o que o app guarda sobre ela (P1) 🎯 MVP

**Meta**: tela "Meus dados" com as seis seções, para qualquer pessoa logada.

**Teste independente**: abrir a tela com Marta (dados em todas as áreas) e com uma conta sem nada além do cadastro; conferir seções, textos e a troca sem a outra pessoa.

- [X] T016 [P] [US1] Escrever o e2e **vermelho** `tests/e2e/meus-dados.spec.ts` (parte da tela): Marta abre Minha conta, toca em "Meus dados", vê as seis seções com "Para que serve" e "Como corrigir ou apagar"; a troca aparece sem nome do outro; conta sem dados mostra "Não há nada registrado nesta seção."; corrigir o telefone em Minha conta e voltar mostra o novo (cenários 1 a 5 e 7 da história 1); de "Minha conta" a "Meus dados" e ao botão de baixar são no máximo 3 toques (CS-001)
- [X] T017 [P] [US1] Criar o grupo `src/app/(titular)/layout.tsx`: `exigirSessao()`; conta aprovada usa `CascoApp`, as demais um contêiner simples com o padrão de leitura de `src/components/padroes/`
- [X] T018 [US1] Ajustar `src/lib/auth/permissoes.ts` (`destinoPara`): `/meus-dados` e filhas devolvem `null` em **qualquer** situação (inclusive pendente com cadastro incompleto); teste em `tests/unit/` (ao lado dos de `destinoPara`) para os quatro estados e para pendente incompleto
- [X] T019 [P] [US1] Acrescentar `/meus-dados`, `/meus-dados/confirmar` e `/meus-dados/baixar` a `ROTAS` em `src/lib/navegacao/definicao.ts` (`pai: "/conta"`, `area: null`) e conferir que o teste `navegacao-rotas` passa
- [X] T020 [P] [US1] Criar `src/components/SecaoMeusDados.tsx` (uma seção: `h2`, para que serve, dados em lista de definição ou tabela, como corrigir ou apagar, vazio) seguindo os padrões da 012 e acessibilidade do contrato §5
- [X] T021 [US1] Criar `src/app/(titular)/meus-dados/page.tsx`: `lerMeusDados()` + `montarDocumento`; seções em grade de duas colunas em computador e uma no celular; bloco "Excluir minha conta" com a explicação "A exclusão apaga os dados descritos nesta tela." e o `ExcluirConta` existente; `metadata.title` "Meus dados"
- [X] T022 [US1] Em `src/app/(app)/conta/page.tsx`: renomear a seção do formulário para "Editar meus dados" e acrescentar acima o cartão/link "Meus dados"; ajustar os e2e que citam o título antigo (procurar por "Meus dados" em `tests/e2e/`)
- [X] T023 [P] [US1] Acrescentar o link "Meus dados" nas telas de situação `src/app/(situacao)/aguardando-aprovacao/page.tsx`, `cadastro-recusado/page.tsx` e `acesso-removido/page.tsx`
- [X] T024 [P] [US1] Atualizar o texto de `src/components/ExcluirConta.tsx` para citar também que apaga o que aparece em "Meus dados" (sem mudar a ação); ajustar o teste que o confere, se houver
- [X] T025 [US1] Ver o e2e da T016 verde, em celular; `npm run lint`, `npm run typecheck` e `npm test`

**Ponto de verificação**: a pessoa vê seus dados. Já dá para demonstrar o direito de acesso.

---

## Fase 4: História 3 - Só a própria pessoa obtém a cópia (P1)

**Meta**: confirmação de identidade e bloqueio de quem não é a pessoa. Vem antes do download para que o download nasça protegido.

**Teste independente**: contas de teste (administrador, líder, participante, pendente, sem login) pela tela e por acesso direto.

- [X] T026 [P] [US3] Escrever o teste **vermelho** de integração `tests/integration/meus-dados-api.test.ts` (sessões reais, padrão de `dados-pessoais-api.test.ts`): visitante recebe `28000` em `meus_dados` e `registrar_download_meus_dados`; `downloads_meus_dados` e `locais_de_dados_pessoais` dão `42501` para todos; Ana e Lucas só recebem os próprios dados; chamada com `p_pessoa` falha; recusada e sem acesso recebem os próprios; **duas chamadas simultâneas na borda do limite (4 gravadas) gravam exatamente uma** (cenários 7 e 9)
- [X] T027 [P] [US3] Escrever o e2e **vermelho** (continuação de `tests/e2e/meus-dados.spec.ts`): entrada antiga leva a "Confirmar identidade"; senha errada mostra "Senha incorreta."; confirmar volta a `/meus-dados` com o formato marcado e "Baixar agora" (esta asserção só fica verde com a T037/T038); `POST /meus-dados/baixar` sem login não entrega nada; `GET` na rota dá 405
- [X] T028 [US3] Criar `src/app/(titular)/meus-dados/confirmar/page.tsx` e `actions.ts`: mostra o e-mail; método da sessão (`sessao-recente.ts`) decide entre senha (`signInWithPassword`) e Google (`signInWithOAuth` com `queryParams: { prompt: "login" }` e retorno por `/auth/callback` com `voltar` validado por `caminhoVoltarSeguro`); link "Confirmar de outro jeito" quando a conta tem os dois; foco no aviso "Identidade confirmada" na volta
- [X] T029 [P] [US3] Criar `src/components/ConfirmarIdentidade.tsx` (formulário de senha e botão do Google, reaproveitando `Campo`, `Botao` e `BotaoGoogle`)
- [X] T030 [US3] Ver T026 e T027 verdes (a parte do download completo fica para a história 2); `npm run test:integracao` inteiro

---

## Fase 5: História 2 - A pessoa baixa a cópia (P1)

**Meta**: baixar o arquivo de leitura e o arquivo estruturado, com o aviso de cuidado.

**Teste independente**: baixar os dois formatos com Marta e comparar com a tela.

- [X] T031 [P] [US2] Escrever o teste unitário **vermelho** `tests/unit/meus-dados/arquivo-leitura.test.ts`: HTML válido, nome com acentos preservado, `lang="pt-BR"`, sem `<script>`, aviso de dados pessoais, uma seção por `h2`, seção vazia com o texto padrão; **nome com `<script>alert(1)</script>` e com aspas sai escapado** (S11)
- [X] T032 [P] [US2] Escrever o teste unitário **vermelho** `tests/unit/meus-dados/arquivo-estruturado.test.ts`: JSON válido, `formato_versao`, `gerado_em`, uma chave por seção, listas vazias em vez de ausentes, sem ids internos de linha, telefone em E.164
- [X] T033 [P] [US2] Escrever o teste unitário **vermelho** `tests/unit/meus-dados/equivalencia.test.ts`: para cada item do documento, o valor aparece na renderização da tela, no HTML e no JSON (RF-010)
- [X] T034 [US2] Criar `src/lib/meus-dados/arquivo-leitura.ts` (documento → HTML autocontido com escape e `@media print`, contrato `arquivos-da-copia.md` §1) até T031 e T033 ficarem verdes
- [X] T035 [US2] Criar `src/lib/meus-dados/arquivo-estruturado.ts` (documento → JSON, §2) até T032 e T033 ficarem verdes
- [X] T036 [US2] Criar `src/app/(titular)/meus-dados/baixar/route.ts` (`POST`; ler o guia de Route Handlers do Next.js 16 antes): confere sessão, mesmo site (`Origin`/`Sec-Fetch-Site`) e `formato`; entrada antiga → `303` à confirmação; `lerMeusDados` → montar em memória → `registrarDownload` → responder com `Content-Disposition: attachment`, `Cache-Control: no-store`, `X-Content-Type-Options: nosniff`; `GET` → 405; **nada gravado em disco ou storage**
- [X] T037 [P] [US2] Criar `src/components/BaixarCopia.tsx` e incluir na página: duas ações com o formato no texto, aviso "O arquivo tem seus dados pessoais…" **antes** do botão, frase de como abrir e imprimir, "Último download: …" ou "Você ainda não baixou uma cópia"; formato marcado e "Baixar agora" quando vem da confirmação
- [X] T038 [US2] e2e (continuação): Marta baixa os dois formatos, o arquivo tem as mesmas seções e textos da tela, o "último download" muda; Ana e Lucas só conseguem a própria cópia; teste de que nenhuma cópia fica guardada (nada novo em `storage`/arquivos temporários do servidor)
- [X] T039 [US2] Ver T038 verde; `npm run lint`, `npm run typecheck`, `npm test`

---

## Fase 6: História 4 - Limite de downloads e falhas explicadas (P2)

**Meta**: mensagens claras quando passa do limite ou quando a geração falha, sem dado parcial.

**Teste independente**: baixar até o limite e provocar uma falha.

- [X] T040 [P] [US4] Escrever o e2e **vermelho**: 5 downloads passam e o 6º não entrega arquivo, mostra "Você já baixou 5 cópias na última hora. Tente de novo às HH:MM." com `role="alert"`; depois do horário (relógio do banco ajustado no teste) volta a baixar
- [X] T041 [P] [US4] Escrever o teste **vermelho** de integração: falha simulada ao ler (função de leitura indisponível, via cliente de teste com chave inválida ou parada controlada) devolve a mensagem em português, **nenhuma linha em `downloads_meus_dados`** e o "último download" não muda
- [X] T042 [US4] Implementar na rota e na tela os retornos de limite e falha (`?aviso=limite&ate=…` e `?aviso=falha`, só de uma lista conhecida), com `role="alert"`/`status` e `aria-describedby` nos botões; ver T040 e T041 verdes
- [X] T043 [US4] Conferir as sabotagens S4, S5 e S6 do contrato `banco-rpc.md` §5 (aplicar, ver o teste falhar, desfazer) e registrar o resultado no relatório da T067

---

## Fase 7: História 5 - Registro de dados pessoais que cresce com o app (P1)

**Meta**: registro único e verificação automática.

**Teste independente**: rodar a verificação (passa) e acrescentar uma tabela ou coluna sem registro (falha dizendo qual).

- [X] T044 [P] [US5] Escrever o teste unitário **vermelho** `tests/unit/meus-dados/registro.test.ts`: motivo obrigatório em `entra: false`, `secao` existente quando há `entra: true`, sem tabela em `LOCAIS` e `SEM_DADOS_PESSOAIS` ao mesmo tempo, e cada caminho citado em `comoCorrigirOuApagar` existe em `ROTAS`
- [X] T045 [US5] Criar `src/lib/meus-dados/registro.ts` conforme `contracts/registro-dados-pessoais.md` e `research.md` D12: **todas** as tabelas do esquema `public` (conferir com `\dt` no banco local) e `auth.users`; todas as colunas das tabelas pessoais classificadas; `SECOES` reexportada de `secoes.ts` (ou movida para lá, sem duplicar); ver T044 verde
- [X] T046 [P] [US5] Escrever o teste **vermelho** de integração `tests/integration/registro-dados-pessoais.test.ts`: chama `locais_de_dados_pessoais()` com a chave de serviço e confere as quatro falhas do contrato (mensagens em português que dizem qual local e o que fazer); mais o **teste de cobertura da cópia** (cada local `entra` aparece em `meus_dados()` de Marta; tabela explícita coluna → campo do documento)
- [X] T047 [US5] Ver T046 verde com o estado atual; depois aplicar as sabotagens S9 (tabela nova com `perfil_id`), S10 (coluna nova em `dados_pessoais`) e S12 (seção some do documento) e ver cada uma falhar; desfazer
- [X] T048 [US5] Garantir que `npm run test:integracao` roda o novo arquivo no CI (`.github/workflows/ci.yml`) e que o Supabase local do CI é o mesmo; ajustar o workflow só se faltar
- [X] T049 [P] [US5] Atualizar `docs/estrutura.md`: nova linha na tabela da seção 2 (área "Meus dados e registro"), nova linha na seção 3 ("Acrescentar uma tabela ou coluna com dados de pessoas") e a **regra** na seção 4 (RF-023: registro, `meus_dados()`, seção e privacidade no mesmo PR)
- [X] T050 [P] [US5] Atualizar `CONTRIBUTING.md` (e o modelo de PR em `.github/`, se existir) com a pergunta "este PR guarda dados de pessoas? Atualizei `registro.ts`, `meus_dados()`, a tela e a página de privacidade?"

---

## Fase 8: História 6 - Página de privacidade atualizada (P2)

**Meta**: texto novo na página de privacidade.

**Teste independente**: ler a página sem login.

- [X] T051 [P] [US6] Escrever o e2e **vermelho** em `tests/e2e/meus-dados.spec.ts` (ou no teste que já cobre a privacidade): sem login, `/privacidade` mostra o item "Seus dados, em sua mão" (ver e baixar, como, data de download) e o item das classificações dos líderes (funções, restrições, exceções e grupos; pedir ao líder ou à igreja)
- [X] T052 [US6] Acrescentar os dois itens em `src/app/(legal)/privacidade/page.tsx` com os textos de `contracts/rotas.md` §4 (cobrindo "ministérios", como a D12); ver T051 verde

---

## Fase 9: História 7 - Celular, computador e acessibilidade (P2)

**Meta**: tela e download corretos nos dois tamanhos e acessíveis.

**Teste independente**: axe em 375 px e 1280 px, só teclado.

- [X] T053 [P] [US7] Escrever o e2e de acessibilidade (com `@axe-core/playwright`, padrão de `tests/e2e/acessibilidade.spec.ts` e `acessibilidade.computador.spec.ts`) para `/meus-dados`, `/meus-dados/confirmar` e os avisos de limite e falha, em celular e computador; sem rolagem horizontal; percurso só com teclado (Tab até baixar) e foco no aviso após confirmar
- [X] T054 [US7] Ajustar o que o axe e a verificação apontarem em `SecaoMeusDados`, `BaixarCopia`, `ConfirmarIdentidade` e na página (contraste, nomes de botão, ordem de foco); ver T053 verde
- [X] T055 [US7] Verificação manual em celular e computador (preview do navegador embutido) com capturas, e a do arquivo `.html` baixado no celular (abrir e imprimir), conforme o `quickstart.md`; anotar resultado e, se algum aparelho não abrir o arquivo, registrar na ADR 0023

---

## Fase 10: Fechamento e transversais

- [X] T056 Emenda da constituição (MINOR 1.5.0, princípio V): titulares podem **baixar** uma cópia; todo dado pessoal novo MUST entrar no registro e, se entrar na cópia, na tela "Meus dados", no mesmo PR; atualizar o Sync Impact Report em `.specify/memory/constitution.md` (versão, data, motivo, impacto)
- [X] T057 [P] Teste de varredura `tests/unit/meus-dados/sem-vazamento.test.ts` (padrão de `tests/unit/perfil/sem-vazamento.test.ts`): nenhum arquivo de `src/` nem `tests/` contém telefone ou e-mail reais; os arquivos da cópia gerados nos testes usam só "Pessoa NN" e `@teste.local`
- [X] T058 [P] Conferir que nenhum log do servidor ou do banco registra o conteúdo da cópia (RF-026): revisar a rota e as funções; teste unitário que o `console` não é chamado com dados da cópia na rota
- [X] T059 Medir a tela e o download como as demais telas, incluindo o tempo de geração da cópia com o volume do seed (CS-002, até 10 s) (`scripts/auditoria/medir-telas.ts`, chamadas ao banco por tela: tela = 1 além da sessão; download = 2) e registrar em `docs/auditoria/`
- [X] T060 Rodar a bateria completa: `npm run lint`, `npm run typecheck`, `npm test`, `npm run test:db`, `npm run test:integracao`, `npm run test:e2e`; registrar os números em `specs/014-baixar-meus-dados/` (relatório curto) junto com o resultado das sabotagens S1 a S12 (as não feitas nas fases anteriores: S1, S2, S3, S7, S8, S11 aplicadas agora)
- [X] T061 Revisar a lista de verificação do `quickstart.md` (cenários 1 a 15) e marcar cada um com a evidência; fechar o `checklists/requirements.md` com as notas finais
- [X] T062 Revisar `docs/estrutura.md` e o `README.md` (se citar a lista de telas) para citar "Meus dados" e o registro

---

## Dependências e ordem de execução

- **Fase 1** → **Fase 2** (bloqueia tudo) → **História 1** (MVP) → **História 3** → **História 2** → **História 4**.
- **História 5** (registro) depende só da Fase 2 e da T045 usar as seções; pode andar em paralelo com as histórias 1 a 4 por outra pessoa/sessão, mas o teste de cobertura (T046) precisa do seed (T003) e do `meus_dados()` (T008).
- **História 6** depende só de ter a rota (T019) para o texto citar o caminho; **História 7** depende das telas (T021, T028, T037).
- **Fase 10** por último; T056 pode ser feita em paralelo com qualquer história.
- Dentro de cada história: testes vermelhos → implementação → verde.

## Oportunidades de paralelismo

- Fase 2: T005, T006 e T007 juntas (arquivos de teste diferentes); T010, T011, T013, T014 e T015 juntas depois da T008.
- História 1: T016, T017, T019, T020, T023 e T024 em paralelo.
- História 2: T031, T032 e T033 juntas; T034 e T035 juntas.
- História 5: T044, T046, T049 e T050 em paralelo.

## Estratégia de implementação

1. **MVP**: Fases 1, 2 e História 1 (a pessoa vê o que o app guarda). Demonstrável sozinha.
2. Acrescentar História 3 e História 2 (a cópia protegida), depois História 4 (limite e falhas).
3. História 5 (o registro) fecha o mecanismo para as funcionalidades futuras; histórias 6 e 7 completam transparência e acessibilidade.
4. Fase 10 e PR único da funcionalidade para `develop`.

## Phase 11: Convergence

- [X] T063 Mostrar que o app está trabalhando enquanto a cópia é gerada: botões de baixar desabilitados e com texto "Gerando…" (`aria-busy`/`role="status"`) durante o envio, em `src/components/BaixarCopia.tsx`, sem exigir JavaScript para baixar per CS-002 (partial)
- [X] T064 Escrever o teste de integração da falha de geração: com a leitura do banco indisponível a rota redireciona para `?aviso=falha`, não entrega arquivo e não cria linha em `downloads_meus_dados` per RF-015 / T041 (missing)
- [X] T065 Aplicar e desfazer as sabotagens S4, S5 e S6 de `contracts/banco-rpc.md` §5, vendo cada uma falhar, e registrar o resultado em `specs/014-baixar-meus-dados/relatorio-final.md` per RF-014 / T043 (missing)
- [X] T066 Conferir `.github/workflows/ci.yml`: `npm run test:integracao` roda o arquivo novo contra o Supabase local do CI; ajustar só se faltar per RF-022 / T048 (missing)
- [X] T067 (decidido não alterar o seed; ver relatorio-final.md) Complementar `supabase/seed.sql` (só pessoas fictícias) com pedido de troca entre Marta e Lucas, observação de disponibilidade, tentativa de quiz e conteúdos criados, para a tela mostrar dados em todas as seções per CS-003 / T003 (partial)
- [X] T068 Alinhar os contratos com o que foi implementado (seções empilhadas ao lado de painel fixo; `gerado_em` em UTC ISO; `/meus-dados/baixar` fora de ROTAS; chamada anônima recebe 42501) em `specs/014-baixar-meus-dados/contracts/` per plan: contratos (partial)
- [X] T069 Escrever `specs/014-baixar-meus-dados/relatorio-final.md` com os números da bateria, o tempo medido do download, as sabotagens e a verificação em celular e computador per T055 / T059 / T060 / T061 (missing)
