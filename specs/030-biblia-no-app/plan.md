# Plano de implementação: Bíblia no app (030)

> **Ajuste (Arthur, 2026-12-20): pop-up e trecho citado.** Tocar numa referência abre a **janela (pop-up)** na própria página (`LinkReferencia` → `JanelaReferencia`), com troca de versão quando houver mais de uma e o botão "Abrir na Bíblia"; a navegação ao leitor só acontece por esse botão (ou clique com Ctrl/Cmd, que usa o `href`). A janela e o leitor mostram **só o trecho citado**: versículo único, intervalo (`versiculo` + `ate` na URL) ou capítulo inteiro (sem destaque). O leitor destaca o trecho e rola até o primeiro versículo (`RolarParaTrecho`).

> **ESCOPO ATUALIZADO (Arthur, 2026-12-19; [ADR 0043](../../docs/decisions/0043-biblia-blivre-entrega-nvi-ntlh-extensoes.md)).** A versão de entrega da 030 é a **BLIVRE TR** (release oficial `2018.2.0`, commit `a386942`, asset `bliv-tr_vpl.zip`, SHA-256 `af8d9876919c4ca67195b8d8adcb9998a63f25ea4509750574ab6a7eedb9e2f1`, licença **CC BY 3.0 BR**, crédito obrigatório na leitura e na janela de consulta e nos documentos). **NVI e NTLH são extensões futuras**, condicionadas à permissão escrita dos titulares (gate G-NVI-NTLH, só para elas); **Almeida 1911 fica fora**. Onde este documento ainda diz que NVI/NTLH são as versões de entrega (ADR 0042), vale este aviso; a decisão de leitura T070 (autenticado, capítulo por capítulo no servidor, sem pacote nem cache públicos) **não muda**.

> **DECISÃO DE ESCOPO (Arthur, 2026-12-19; [ADR 0042](../../docs/decisions/0042-biblia-nvi-ntlh-escopo.md)).** As versões de entrega passam a ser **NVI** e **NTLH**, para **uso interno, sem fins lucrativos**; a **BLIVRE** é só **versão futura** e a **Almeida 1911** segue fora. Fonte técnica: release [`damarals/biblias` v1.0.0](https://github.com/damarals/biblias/releases/tag/v1.0.0) (publicada em 2026-06-12, commit `154a2fd`), assets `NVI.json` (SHA-256 `cdb6561abaf060002334b4b2ab00bbd8a1f448cfc25ee167490bc0cc3e879628`) e `NTLH.json` (SHA-256 `189f042fb52e41a5b92e6428defb1aae0a33a14571c0e9c0cf1085096af18b34`), formato JSON. **Isto é a autorização de Arthur do escopo do projeto, separada da licença dos titulares.** NVI © Biblica e NTLH © SBB; o README upstream diz que traduções fora do domínio público pertencem às editoras e a MIT cobre só o software. A Biblica exige **licença escrita** para app com texto integral ou mais de 500 versículos ([permissões](https://www.biblica.com/permissions/), [uso geral](https://www.biblica.com/general-use-guidelines/); Express Licensing só por parceiros e condições próprias); a SBB ([NTLH](https://www.sbb.org.br/biblia/NTLH/2CO.3), [traduções](https://www.sbb.org.br/traducoes-da-biblia)) detém o copyright da NTLH. **O release público NÃO prova autorização para importar nem hospedar.** **Gate G-NVI-NTLH: nenhum texto de NVI/NTLH é baixado, importado ou publicado sem a licença escrita de Biblica (NVI) e de SBB (NTLH) comprovada; quem obtém é Arthur, pela igreja.** O repositório de código é **público**: nenhum texto ou asset real entra no Git; testes usam só fixtures originais fictícias; o arquivo real, se um dia autorizado, fica em `dados-locais/` (ignorado). Onde este documento ainda diz "BLIVRE" como versão de entrega, valem NVI e NTLH (texto histórico mantido). O corpus passa a ser planejado **no Supabase** (tabela `biblia_versiculos`, fechada e vazia) em vez de arquivos estáticos; a leitura pública/offline fica em aberto (ver [validacao.md](validacao.md)).

> **Decisão de leitura (Arthur, 2026-12-19; fecha T070), de menor exposição:** (1) versão padrão **NVI** (a primeira listada); (2) o texto só chega a **pessoa autenticada**, por **leitura de capítulo no servidor** (uma função/rota que devolve um capítulo por vez, sem listagem em massa); (3) `biblia_versiculos` **permanece sem SELECT direto** para `anon` e `authenticated`; (4) **sem pacote estático público e sem cache público** do texto; (5) **anônimo não acessa texto**, coerente com o uso interno: em páginas públicas a referência aparece como texto comum e a leitura convida a entrar. **Consequências** (revisar T044–T047): sem pacote público não há download de versão para leitura offline sem login nem janela para visitante; o offline, se mantido, só pode guardar capítulos já lidos por pessoa autenticada, em armazenamento privado do aparelho e limpo na saída da conta (a definir em T044). **Formato de origem confirmado** no código do upstream (commit `154a2fd`, `src/exporters/json.py`, verificado por Arthur): lista de livros `{abbrev, chapters: [[texto por versículo]], name}`, que é o formato aceito por `scripts/biblia/importar-corpus.ts`. A execução real segue **bloqueada** só pelo gate de licença escrita de Biblica e SBB.


**Branch preservada:** `arthur-lzrs/fluxo-speckit-briefing-implementation`  
**Feature:** `030-biblia-no-app`  
**Data:** 2026-12-19  
**Especificação:** [spec.md](spec.md)  
**Etapa:** plan (fases 0 e 1) e tasks concluídos documentalmente; analyze aplicado em 2026-12-19. Implementação e publicação condicionadas aos gates abaixo. Aprovação do escopo por Arthur registrada na [spec](spec.md#aprovação-do-escopo).

## Resumo

Adicionar leitura completa da Bíblia para pessoas autenticadas, consulta de referências em janela sem sair da tela, inserção assistida e supressão editorial de links, marcações pessoais, preferência de versão e retomada entre aparelhos. Distribuir corpus público por versão/revisão em arquivos estáticos, consultar localmente com IndexedDB e sincronizar apenas estado pessoal via Supabase com RLS/RPC. Preservar os renderizadores seguros e a navegação existentes.

A licença **BLIVRE de fevereiro de 2018, variante TR, CC BY 3.0 Brasil** foi confirmada na fonte oficial. A BLIVRE só entra após validação do arquivo exato. A Almeida 1911 fica fora da importação/publicação: as fontes verificadas não confirmam os direitos da edição/transcrição para o uso pretendido no Brasil. Nenhum conteúdo bíblico real foi incluído. A Almeida 1911 não é requisito de entrega: FR-015 é só a BLIVRE, bloqueada até a validação do arquivo exato.

## Contexto técnico

| Aspecto | Decisão |
|---|---|
| Linguagem e runtime | TypeScript 5.9.3 no lockfile; Node >=22 |
| Dependências principais | Next 16.4.6, React 19.3.0, Tailwind 4.3.3, Supabase JS 2.119.2, SSR 0.12.7 e Zod 4.6.7 já presentes no lockfile; nenhuma nova biblioteca |
| Armazenamento | Arquivos estáticos para corpus; Postgres para catálogo estrutural e dados pessoais; IndexedDB para corpus/fila/estado local; Cache API apenas para recursos públicos e shell neutro |
| Testes previstos | Vitest 5.1.1, pgTAP, integração pela API e Playwright 1.65.1; e2e exclusivamente em build de produção |
| Plataforma | PWA responsivo, navegadores móveis e desktop; pt-BR, temas claro/escuro, teclado e WCAG AA |
| Tipo de projeto | Aplicação web existente com App Router e Supabase; sem serviço novo |
| Desempenho | Resposta visual até 100 ms; janela em menos de 1 s após carga completa e até 2 toques; sync até 60 s com app ativo/rede saudável; inserção em menos de 30 s |
| Restrições | Licença confirmada antes de conteúdo; fixtures originais fictícias; nenhum dado pessoal no cache público, histórico ou logs; dados próprios por RLS; custo zero |
| Escala de projeto | **NVI e NTLH** previstas (após o gate G-NVI-NTLH, ADR 0042; BLIVRE só futura); Almeida 1911 fora da importação por falta de prova (decisão de Arthur, 2026-12-19); esquema extensível por manifesto; orçamento inicial de ensaio de 500 contas e 5.000 marcações por conta, sem impor limite funcional |
| Orçamento local | Até 20 MiB descomprimidos por versão publicada; meta de engenharia a medir após a liberação de NVI/NTLH, não tamanho já comprovado. Com o corpus no Supabase (`biblia_versiculos`) o orçamento passa a ser de banco e de cache do aparelho (a definir com a decisão de leitura pública/offline) |

`node_modules/next/dist/docs/` não existe neste workspace. Não foi escrito código nem instalada dependência. Antes de implementar, instalar pelo lockfile e ler os guias locais de componentes servidor/cliente, Proxy, rotas, cache e PWA, como exige AGENTS.md; documentação externa não substitui essa conferência.

## Verificação da constituição

Avaliação inicial antes do desenho e reavaliação após fase 1. A constituição vigente é 1.5.0 (a 2.0.0 de 2026-12-18 foi desfeita no #53). Aprovação documental do desenho não autoriza coletar dados ou publicar conteúdo bloqueado.

| Princípio/gate | Antes da pesquisa | Após o desenho |
|---|---|---|
| I — Usabilidade e acessibilidade | Requer celular/computador, janela acessível e ícone em toda tela logada | Atendido no contrato: cascos app/titular/situação, dialog, foco/scroll, 360/1280/1920 px, tokens e uma cor com indicação acessível |
| II — Simplicidade | Reaproveitar stack e padrões | Atendido: APIs nativas, módulos puros, arquivos estáticos e RPCs; sem serviço/dependência nova |
| III — Robustez | Resolver conflitos, downloads parciais e exclusão; tabelas novas com tratamento no histórico | Atendido no desenho: operações idempotentes, tombstones, geração de exclusão, download atômico e erros em pt-BR; tabelas pessoais como `nao_registrada` com motivo no catálogo (ADR 0039), junto da migração (T009/T053) |
| IV — Testes críticos | Permissões e sincronização exigem testes | Estratégia definida: pgTAP/API com cenário permitido e negações por papel (administrador, líder, membro, pendente/recusada, visitante) e e2e de produção das áreas tocadas; relatório de validação (cenários, resultados, omissões, motivos, riscos) em `validacao.md`, tarefa T061; execução só na implementação |
| V — Privacidade | Finalidade/sigilo descritos; base legal de dados sensíveis ausente | **B-02: decidido por Arthur — consentimento específico, com aviso de finalidade e aceite antes do primeiro uso** ([spec](spec.md#decisão-base-legal-dos-dados-sensíveis)). RLS, exportação, exclusão e ausência de histórico definidos; sem consentimento presumido; aceite é pré-condição de persistência pessoal (FR-033; T064–T067) |
| VI — Custo zero | Reutilizar Supabase/Vercel gratuitos | Limites e ação ao exceder registrados na pesquisa; medir corpus/banco antes de liberar; sem upgrade automático |
| VII — Documentação | Documentos em pt-BR e decisões rastreáveis | Atendido nesta etapa; ADR e atualização dos guias previstas no PR de implementação |
| FR-016/017 — Direitos do corpus | Divergência BLIVRE 3.0/4.0 e Almeida sem comprovação suficiente | BLIVRE 3.0 BR confirmada, bloqueada até validar o arquivo exato; Almeida fora por falta de prova (decisão registrada), sem gate nesta feature |
| Fluxo e branch | Aprovação do escopo registrada na spec | Branch mantida; aprovação do escopo não cobre licenças. Base legal **decidida à parte por Arthur** (consentimento específico, B-02) — não aguarda decisão; implementação parcial posterior não altera specs/029 nem libera os gates |

### Pré-condições e critérios de liberação

| Identificador | Bloqueio | Como liberar e o que permanece impedido |
|---|---|---|
| Almeida 1911 (fora) | Fonte/direitos não confirmados para edição, transcrição e jurisdição pretendidas | Decisão de Arthur (2026-12-19): fica fora da importação por falta de prova. Não é gate, promessa nem requisito de entrega desta feature; nenhum texto Almeida entra no repositório ou app. As evidências ficam registradas no contrato de conteúdo |
| B-02 | Base legal decidida (consentimento específico), mas aviso/aceite ainda não implementados | Registrar base legal e texto do aviso na documentação de privacidade (T002) e implementar aviso/aceite, persistência da decisão, bloqueio e retirada (T064–T067). Sem aceite não há persistência pessoal nem sincronização; recusa mantém leitura e janela. Antes disso, validação apenas sintética |
| P-01 | Arquivo exato e pacote de conteúdo ainda não conferidos | Após licença confirmada, conferir créditos do arquivo, revisão, integridade, transformações e manifesto; qualquer divergência bloqueia importação/publicação. Esta etapa não baixa corpus |
| P-02 | Guias Next locais ausentes | Instalar dependências pelo lockfile e ler os guias relevantes antes de escrever código; não alegar compatibilidade validada apenas com documentação online |

Em B-02, a guarda de aceite cobre somente dados sensíveis na conta (marcações, posição e versão padrão escolhida); preferência de versão só do aparelho (visitante) fica fora dela. A Almeida 1911 está fora por decisão registrada (não é gate nem exceção); B-02 está decidido e pendente só de implementação. O plano técnico está concluído com essas pré-condições registradas; não autoriza seguir automaticamente para implementação ou reduzir a spec.

## Arquitetura e decisões

### Conteúdo, numeração e licença

Selecionar BLIVRE `2018.2.0`, variante TR; licença comprovada no [README da release](https://github.com/blivre/BibliaLivre/blob/2018.2.0/README.md) e [LICENCA da release](https://github.com/blivre/BibliaLivre/blob/2018.2.0/LICENCA.md). Não misturar n4/TR nem adotar 4.0 por declaração de espelho. Registro completo e o registro da exclusão da Almeida em [conteúdo e licenças](contracts/conteudo-e-licencas.md).

Gerar manifesto e capítulos JSON imutáveis por revisão somente após os gates. Índice de números reais por versão resolve divergências: apresentar unidades existentes e faltas, sem renumerar ou usar um versículo vizinho. Banco guarda somente metadados estruturais confiáveis para validar operações; corpo bíblico fica fora do bundle React e do banco pessoal. Atribuição acompanha pacote e aparece tanto na janela quanto na leitura offline.

### Referências e escrita

Parser puro com nomes/aliases pt-BR e regras fechadas de tolerância, validação no catálogo e transformação de nós textuais dos renderizadores existentes. Texto antigo ganha links sem regravação. Não inserir HTML, mexer globalmente no DOM ou aninhar links. Grupos do mesmo livro permanecem juntos; novo livro começa outro link.

Inserção assistida salva alvo canônico explícito; desfazer detecção salva supressão junto ao campo e revisão do conteúdo, com as mesmas permissões e gravação atômica. Edição desloca ou invalida anotações por intervalo. Cobrir prosa de todas as áreas, inclusive títulos, resumos, quiz, trilhas, motivos e observações; campos estruturados como senha/email/URL não são prosa. O inventário e os limites estão no [contrato de interface](contracts/referencias-e-interface.md).

### Leitura e acesso

`/biblia` no grupo `(titular)`, acessível a toda pessoa autenticada, inclusive pendente/recusada, sem liberar outras áreas. Ícone no `CabecalhoApp`, `CascoSimples` e telas logadas com casco próprio. Registrar rota/forma de esqueleto na fonte única de navegação; não criar `loading.tsx` nem sexto destino principal. Visitantes consultam janela em conteúdo já público, guardam escolha apenas no aparelho e recebem convite para entrar ao tentar leitura completa/marcação.

Reaproveitar `LeituraComLateral`, `FolhaDeAcoes`/dialog, tokens e controles acessíveis. Troca temporária de versão na janela não altera padrão; “Usar como padrão” persiste escolha. Retomada usa a posição salva com sua versão; sem posição usa preferência, BLIVRE por padrão.

### Offline, conflitos e privacidade

Estender SW existente preservando Push. Pré-carregar shell neutro e assets públicos para reabertura fria; não cachear HTML/RSC autenticado, conteúdo privado de outras áreas ou respostas pessoais. A janela funciona offline nas telas já carregadas; isso não transforma estudos/avisos privados inteiros em páginas offline.

Versão só fica pronta após baixar/conferir todos os capítulos, índice e créditos. Downloads parciais, quota e limpeza do navegador têm estados explícitos. Pacotes públicos podem permanecer após logout; estado, fila e memória pessoais são segregados por conta e limpos na saída/troca, inclusive entre abas.

RPCs derivam identidade de `auth.uid()`, sem exceção administrativa. Marcar envia estado desejado, não alternância; instante da ação e desempate determinístico resolvem chegada fora de ordem, com limitação explícita de relógios offline. Desmarcar mantém tombstone. Limpeza remove referências pessoais e muda geração, impedindo filas antigas de ressuscitar dados. Dispositivo desconectado só recebe exclusão ao reconectar; navegador suspenso não garante sync em um minuto.

Registrar todas as colunas pessoais como sensíveis ou controles técnicos justificados; ampliar `meus_dados()`, cópias, tela e privacidade no mesmo PR futuro. Cobertura do histórico classifica tabelas pessoais como não registradas; nenhuma marcação, posição, preferência ou limpeza entra em histórico/log/telemetria. B-02: nada pessoal é gravado antes do aceite (T064–T066).

## Estrutura do projeto

### Artefatos desta etapa

```text
specs/030-biblia-no-app/
├── spec.md                         # entrada preservada
├── plan.md                         # plano concluído
├── research.md                     # decisões, alternativas e evidências
├── data-model.md                    # entidades, validação e ciclos de vida
├── quickstart.md                    # validação futura com fixtures próprias
└── contracts/
    ├── conteudo-e-licencas.md        # proveniência, gates e pacotes
    ├── banco-e-sincronizacao.md      # RLS, RPCs, conflitos e exclusão
    └── referencias-e-interface.md   # gramática, edição, rotas e acessibilidade
```

[tasks.md](tasks.md) foi gerado depois deste plano. A spec recebeu a aprovação do escopo, a decisão de base legal (consentimento específico) e a entrega condicionada (analyze 2026-12-19); o checklist de requisitos permanece como recebido.

### Organização prevista da implementação, sem criação de código neste plan

```text
src/
├── app/(titular)/biblia/page.tsx
├── components/biblia/
│   ├── LeitorBiblia.tsx
│   ├── JanelaReferencia.tsx
│   ├── TextoComReferencias.tsx
│   └── IncluirReferencia.tsx
└── lib/biblia/
    ├── catalogo.ts
    ├── referencias.ts
    ├── anotacoes.ts
    ├── armazenamento.ts
    ├── sincronizacao.ts
    └── validacao.ts
public/biblia/                       # somente shell e corpus aprovado na implementação
scripts/biblia/                      # geração/validação de pacotes após gates
supabase/migrations/                 # novas migrações, sem alterar aplicadas
supabase/tests/                     # políticas, conflitos, privacidade
tests/unit/                        # parser, anotações, resolução e fila
tests/integration/                 # acesso pela API, concorrência e exclusão
tests/e2e/                         # leitura, janela, autoria e offline em produção
```

**Decisão de estrutura:** estender a aplicação única existente. Módulo de domínio puro reutilizado por servidor/cliente; componentes cliente apenas onde há interação/armazenamento. Nomes acima indicam arquivos futuros, não arquivos implementados.

Pontos existentes a integrar no PR futuro: `public/sw.js`, `src/proxy.ts`, layouts app/titular/situação, `src/components/casco/CabecalhoApp.tsx`, `CascoSimples`, `src/lib/auth/permissoes.ts`, `src/lib/navegacao/{definicao,forma-esqueleto}.ts`, `EditorTexto`, `TextoAviso`, `TextoEstudo` e adaptadores das famílias listadas no contrato. Logout em `src/app/actions/sair.ts` precisa protocolo de limpeza cliente. Privacidade envolve `src/lib/meus-dados/`, página de privacidade e `src/lib/historico/cobertura.ts`. Planejar atualização de `.github/mapa-de-areas.json`, `docs/estrutura.md`, guia de navegação, README e ADR das decisões. Nenhum desses arquivos é alterado agora; specs/029 permanece intocada.

## Fase 0 — Pesquisa concluída

[research.md](research.md) registra decisões, justificativas e alternativas: fonte/licença exata; armazenamento do corpus; parser/anotações; offline/SW; conflitos/exclusão; privacidade/acesso; custos e validação. Pesquisa de arquitetura e dados foi delegada em modo somente leitura conforme a skill. Divergências autorais não foram resolvidas por suposição: a Almeida 1911 foi excluída por falta de prova (decisão de Arthur), e a BLIVRE ficou condicionada à validação do arquivo exato. Base legal (consentimento específico) virou B-02, com tarefas T064–T067. Não restam decisões técnicas marcadas como lacunas de template.

## Fase 1 — Modelo, contratos e validação concluídos

[data-model.md](data-model.md) define catálogo sem texto, estado pessoal, marcações/tombstones, anotações editoriais e dados locais. Os três contratos detalham publicação, endpoints públicos, RPCs, matriz de acesso, ordenação, erros, exclusão, gramática e experiência. [quickstart.md](quickstart.md) fornece pré-condições, comandos futuros e resultados esperados para as dez histórias.

| Requisitos | Cobertura do desenho e validação |
|---|---|
| FR-001–004 / H1 | rota autenticada, ícone em todos os cascos, retomada e atribuição; testar contas em diferentes situações |
| FR-005–014 / H2–H4 | gramática, aliases, intervalos, janela, inserção explícita e supressão persistida; matriz unitária e famílias de editores |
| FR-015–019 / H10 | NVI e NTLH como versões de entrega, gate G-NVI-NTLH (licença escrita Biblica/SBB, digest do asset, autorização local), extensibilidade e fixtures fictícias; BLIVRE futura, Almeida fora |
| FR-020–026 / H5–H6/H8 | marcação/preferência/posição, idempotência, conflitos, download completo e numeração distinta; banco/API e offline |
| FR-027–028 / H7 | consulta pública, preferência local e nenhuma persistência anônima |
| FR-029–032 / H9 | RLS titular, exportação/exclusão, registro sensível, ausência de histórico e dados reais; persistência só após aceite (B-02) |
| SC-001–008 | medidas, matriz de referência, zero vazamentos/licenças ausentes e jornadas cronometradas no quickstart |

Unitários verificam funções isoladas; pgTAP executa regras no banco; integração tenta os acessos pela API; e2e percorre a interface real. Na implementação, permissões exigem pgTAP e integração completos; e2e usa apenas `npm run test:e2e`, build de produção e áreas tocadas corretamente registradas. Não executar esses comandos no plan: não houve mudança funcional e o pedido se limita ao planejamento.

## Complexidade e limitações

Não há exceção constitucional aprovada. B-02 exige aceite antes de coletar; não é justificativa para coletar sem ele. A complexidade adicional tem causa direta na spec: anotações persistidas para desfazer links para todos; shell offline para reabertura sem servidor; tombstone/geração para conflito e exclusão sem ressurreição. Remover essas peças deixaria FR-013/014, FR-022/023 ou FR-030 sem atendimento.

Não prometer ordem física absoluta entre relógios offline incorretos, apagamento remoto de aparelho desligado, execução em navegador suspenso ou retenção contra limpeza de armazenamento. Essas limitações e os comportamentos de recuperação estão nos contratos, sem ampliar escopo para busca, notas, áudio, múltiplas cores ou novas traduções protegidas.

## Encerramento da etapa

`setup-plan.sh --json` executado e direcionado à feature 030. O campo BRANCH retornado pelo script identifica a feature; a branch Git real registrada no início foi preservada. `.specify/extensions.yml` ausente: nenhum hook pré/pós-plan a executar. Fases 0/1 encerradas com os artefatos acima; tasks e analyze concluídos depois. Implementação parcial ocorreu em sessões posteriores (parcial, sem publicar); a validação segue incompleta — ver [validacao.md](validacao.md) (integração e e2e com falhas não diagnosticadas; nenhuma tarefa marcada completa por esses testes).
