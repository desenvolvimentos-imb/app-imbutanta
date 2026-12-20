# Guia de validação — Bíblia no app

> **DECISÃO DE ESCOPO (Arthur, 2026-12-19; [ADR 0042](../../docs/decisions/0042-biblia-nvi-ntlh-escopo.md)).** As versões de entrega passam a ser **NVI** e **NTLH**, para **uso interno, sem fins lucrativos**; a **BLIVRE** é só **versão futura** e a **Almeida 1911** segue fora. Fonte técnica: release [`damarals/biblias` v1.0.0](https://github.com/damarals/biblias/releases/tag/v1.0.0) (publicada em 2026-06-12, commit `154a2fd`), assets `NVI.json` (SHA-256 `cdb6561abaf060002334b4b2ab00bbd8a1f448cfc25ee167490bc0cc3e879628`) e `NTLH.json` (SHA-256 `189f042fb52e41a5b92e6428defb1aae0a33a14571c0e9c0cf1085096af18b34`), formato JSON. **Isto é a autorização de Arthur do escopo do projeto, separada da licença dos titulares.** NVI © Biblica e NTLH © SBB; o README upstream diz que traduções fora do domínio público pertencem às editoras e a MIT cobre só o software. A Biblica exige **licença escrita** para app com texto integral ou mais de 500 versículos ([permissões](https://www.biblica.com/permissions/), [uso geral](https://www.biblica.com/general-use-guidelines/); Express Licensing só por parceiros e condições próprias); a SBB ([NTLH](https://www.sbb.org.br/biblia/NTLH/2CO.3), [traduções](https://www.sbb.org.br/traducoes-da-biblia)) detém o copyright da NTLH. **O release público NÃO prova autorização para importar nem hospedar.** **Gate G-NVI-NTLH: nenhum texto de NVI/NTLH é baixado, importado ou publicado sem a licença escrita de Biblica (NVI) e de SBB (NTLH) comprovada; quem obtém é Arthur, pela igreja.** O repositório de código é **público**: nenhum texto ou asset real entra no Git; testes usam só fixtures originais fictícias; o arquivo real, se um dia autorizado, fica em `dados-locais/` (ignorado). Onde este documento ainda diz "BLIVRE" como versão de entrega, valem NVI e NTLH (texto histórico mantido). O corpus passa a ser planejado **no Supabase** (tabela `biblia_versiculos`, fechada e vazia) em vez de arquivos estáticos; a leitura pública/offline fica em aberto (ver [validacao.md](validacao.md)).

> **Decisão de leitura (Arthur, 2026-12-19; fecha T070), de menor exposição:** (1) versão padrão **NVI** (a primeira listada); (2) o texto só chega a **pessoa autenticada**, por **leitura de capítulo no servidor** (uma função/rota que devolve um capítulo por vez, sem listagem em massa); (3) `biblia_versiculos` **permanece sem SELECT direto** para `anon` e `authenticated`; (4) **sem pacote estático público e sem cache público** do texto; (5) **anônimo não acessa texto**, coerente com o uso interno: em páginas públicas a referência aparece como texto comum e a leitura convida a entrar. **Consequências** (revisar T044–T047): sem pacote público não há download de versão para leitura offline sem login nem janela para visitante; o offline, se mantido, só pode guardar capítulos já lidos por pessoa autenticada, em armazenamento privado do aparelho e limpo na saída da conta (a definir em T044). **Formato de origem confirmado** no código do upstream (commit `154a2fd`, `src/exporters/json.py`, verificado por Arthur): lista de livros `{abbrev, chapters: [[texto por versículo]], name}`, que é o formato aceito por `scripts/biblia/importar-corpus.ts`. A execução real segue **bloqueada** só pelo gate de licença escrita de Biblica e SBB.


Este é o roteiro para depois da implementação. **Não foi executado nesta fase de plan**, não prova funcionalidade já existente e não exige baixar texto bíblico real. Todos os cenários automatizados usam frases próprias fictícias e contas `Pessoa NN`/`@teste.local`.

## Pré-condições

- Para validação sintética: implementar os contratos da 030, configurar `.env.local` conforme README e Supabase local, Node >=22 e Docker disponíveis. Manter a branch de trabalho, sem renomeá-la.
- Para conteúdo real: cumprir [gate de conteúdo](contracts/conteudo-e-licencas.md). BLIVRE tem licença confirmada; arquivo exato ainda deve ser conferido antes de importar. A Almeida 1911 está fora da importação por falta de prova (decisão registrada) e não é requisito desta validação. A suíte não carrega corpus real nem com licença confirmada.
- Para dados pessoais: a base legal está decidida (consentimento específico, B-02); a persistência real só vale com o aceite implementado e testado (T064–T067). O teste usa apenas contas artificiais, e sem aceite nenhum dado pessoal é gravado.
- Após `npm ci`, ler `node_modules/next/dist/docs/` nos temas App Router, componentes cliente/servidor, Proxy, cache, Route Handlers e PWA **antes de escrever código**. Essa pasta estava ausente durante o plan.
- A implementação deve oferecer modo isolado de fixtures bíblicas em teste, com manifesto `teste-*` e bloqueio de ativação em deploy de produto; não buscar arquivos de tradução na rede. Usar dois catálogos sintéticos com capítulo inteiro, lacunas e numeração diferente.

## Preparar e executar no futuro

Na raiz do repositório, com código da feature implementado:

```sh
npm ci
npx supabase start
npx supabase db reset
npm run lint
npm run typecheck
npm test
npm run test:integracao
npx supabase db reset
npm run test:db
node scripts/ci/verificar-mapa.mjs
npm run test:e2e
```

O reset é apenas do Supabase **local**, com dados descartáveis; nunca apontar os comandos a produção. Reset entre integração e pgTAP evita contagens contaminadas. pgTAP e integração rodam inteiros por haver novas permissões; o e2e padrão seleciona áreas tocadas e constrói produção. **Nunca usar `npm run dev` ou `test:e2e:dev` para e2e.** Registrar a nova área e dependências transversais no mapa para incluir login/titular, avisos públicos, editores, quiz e Meus dados tocados.

Para checagem manual do SW em ambiente local isolado de fixtures, usar `npm run build` seguido de `npm start`, separadamente, e abrir o endereço mostrado pelo servidor. Service Worker exige HTTPS ou localhost e só é registrado em produção pelo app. Dois perfis/contextos de navegador representam dois aparelhos; não usar duas abas como substituto do teste entre aparelhos.

## Cenários e resultados esperados

| Cenário | Procedimento | Evidência esperada |
|---|---|---|
| Conteúdo/atribuição — H10 | Inspecionar registro de licença; tentar gerar manifesto sem aprovação, com origem divergente e sem crédito | Falha antes de gerar/publicar pacote; nenhuma passagem real na suíte; crédito fictício visível na janela e leitor |
| Leitura/retomada — H1 | Entrar como Pessoa 01, usar ícone, mudar versão/livro/capítulo; abrir outro contexto com mesma conta | Capítulo e versão retomados; sem posição começa no início da versão padrão |
| Todas telas logadas — FR-001 | Percorrer cascos app/titular/situação, conta pendente e recusada; abrir Bíblia | Ícone acessível em todas, leitura autorizada só por sessão; outras áreas mantêm suas restrições |
| Janela — H2 | Em aviso sintético, tocar referência única, intervalo e grupo; trocar versão; abrir leitura; fechar | Trechos numerados, faltas informadas, primeiro trecho como destino; tela de origem/foco preservados ao fechar |
| Detecção — H3 | Rodar matriz do contrato com aliases, limites, acentos, inválidas, palavras coladas e links existentes | 100% das válidas do conjunto previstas viram link; 0% das inexistentes; nenhum link aninhado |
| Autoria — H4 | Em cada família de prosa, inserir no cursor, salvar/reabrir, desfazer link automático e editar trecho antes/depois | Inserção explicitamente vinculada; supressão visível para todos; offsets ajustados, metadados inválidos rejeitados |
| Texto antigo — H3 | Abrir conteúdo criado sem metadados | Links aparecem sem reedição/migração em massa |
| Marcações — H5 | Marcar/desmarcar, repetir mesmo pedido e entregar operações fora de ordem | Uma cor, sem duplicação/toggle por retry; ação mais recente pelo contrato vence; tombstone impede replay |
| Download completo — H6 | Abrir com rede e esperar pronta; desligar rede, abrir capítulo nunca visitado e referência | Texto e atribuição disponíveis; nenhum pedido externo necessário |
| Reabertura offline — H6 | Com pacote/shell prontos, fechar página, desligar rede, reabrir diretamente `/biblia` | Shell neutro inicia leitor da conta local, sem HTML/RSC privado no cache |
| Primeira abertura/quota — H6 | Contexto vazio offline; versão não baixada; interromper download; simular falta de espaço/arquivo | Aviso claro, opção baixar quando possível, nenhuma versão parcial marcada pronta; versão anterior preservada |
| Visitante — H7 | Contexto anônimo em aviso público, abrir janela, trocar versão e recarregar; tentar marcar/abrir leitor | Preferência só naquele aparelho; convite de entrada, zero registros pessoais no banco |
| Preferência — H8 | Escolher versão padrão explicitamente, abrir janela no segundo contexto; trocar temporariamente na janela | Padrão sincronizado; troca temporária não altera posição ou preferência |
| Isolamento — H9 | Conta A marca; B, líder, admin e anônimo tentam SELECT/RPC e export de A diretamente | Nenhum dado de A; nenhum argumento permite escolher outro titular; escrita direta negada |
| Meus dados — H9 | Gerar as duas cópias e tela; incluir tombstone; repetir com titular recusado | Seção Bíblia só da pessoa, referência/versão/posição/preferência e desmarcações retidas explicadas; demais seções preservadas |
| Exclusão/replay — H9 | B offline mantém fila; A limpa dados; B volta online e tenta reenviar; repetir com corrida no servidor | Geração antiga rejeitada, cache/fila descartados; zero ressurreição, posição/preferência limpas |
| Logout/troca de conta | Com marca pendente, sair, entrar com outra conta e usar outra aba já aberta | Nenhum dado/fila da conta anterior; corpus público pode permanecer |
| Histórico e logs — FR-031 | Marcar, ler, preferir versão e limpar; consultar histórico e capturar logs de teste | Nenhuma atividade ou payload sensível dessas ações; catálogo de cobertura/registro completo |
| Falha de sync — H5 | Cortar rede, marcar, reconectar; simular erro transitório e relógio futuro inválido | Fila preservada, aviso após 60 s; sync <=1 min com rede saudável/app ativo; relógio inválido não vira “agora” |

## Medidas e revisão visual

SC-001: inventário de telas logadas com ícone em 100%. SC-002: em aparelho móvel de referência, medir abertura de janela após download concluído em 30 repetições; cada tentativa abaixo de 1 s, até dois toques. SC-003: corpus de referências sintéticas com expectativas explícitas. SC-004: executar leitura de todos os capítulos sintéticos e consultas offline, inclusive reabertura fria. SC-005: medir propagação/reconexão em dois contextos ativos, limite de 60 s; registrar latência/rede e casos suspensos separadamente. SC-006/007: zero vazamentos/versões publicadas sem evidências. SC-008: inserir referência em menos de 30 s em cada família de campo, com teste manual cronometrado.

Conferir 360, 1280 e 1920 px, zoom 200%, temas claro/escuro e teclado: foco retorna ao acionador, Escape fecha, fundo não rola, crédito legível, não há overflow horizontal, marcação não depende só de cor e os seletores cabem com teclado móvel aberto. Verificar também Push já existente após alteração do SW.

Unitário é teste de função isolada, como reconhecer referência. pgTAP executa as regras dentro do Postgres. Integração tenta usar a API como um cliente, inclusive sem permissão. E2e percorre a interface real no navegador. Manter os testes de políticas e conflitos nos níveis baratos; usar e2e para offline, interação e as jornadas essenciais.

Salvar resultados de execução futura no relatório da implementação, com ambiente, duração, medidas e falhas. Ausência de execução neste plan não equivale a testes aprovados ou a liberação dos gates.
