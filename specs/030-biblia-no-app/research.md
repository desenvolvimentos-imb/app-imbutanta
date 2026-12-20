# Pesquisa técnica — Bíblia no app (030)

> **DECISÃO DE ESCOPO (Arthur, 2026-12-19; [ADR 0042](../../docs/decisions/0042-biblia-nvi-ntlh-escopo.md)).** As versões de entrega passam a ser **NVI** e **NTLH**, para **uso interno, sem fins lucrativos**; a **BLIVRE** é só **versão futura** e a **Almeida 1911** segue fora. Fonte técnica: release [`damarals/biblias` v1.0.0](https://github.com/damarals/biblias/releases/tag/v1.0.0) (publicada em 2026-06-12, commit `154a2fd`), assets `NVI.json` (SHA-256 `cdb6561abaf060002334b4b2ab00bbd8a1f448cfc25ee167490bc0cc3e879628`) e `NTLH.json` (SHA-256 `189f042fb52e41a5b92e6428defb1aae0a33a14571c0e9c0cf1085096af18b34`), formato JSON. **Isto é a autorização de Arthur do escopo do projeto, separada da licença dos titulares.** NVI © Biblica e NTLH © SBB; o README upstream diz que traduções fora do domínio público pertencem às editoras e a MIT cobre só o software. A Biblica exige **licença escrita** para app com texto integral ou mais de 500 versículos ([permissões](https://www.biblica.com/permissions/), [uso geral](https://www.biblica.com/general-use-guidelines/); Express Licensing só por parceiros e condições próprias); a SBB ([NTLH](https://www.sbb.org.br/biblia/NTLH/2CO.3), [traduções](https://www.sbb.org.br/traducoes-da-biblia)) detém o copyright da NTLH. **O release público NÃO prova autorização para importar nem hospedar.** **Gate G-NVI-NTLH: nenhum texto de NVI/NTLH é baixado, importado ou publicado sem a licença escrita de Biblica (NVI) e de SBB (NTLH) comprovada; quem obtém é Arthur, pela igreja.** O repositório de código é **público**: nenhum texto ou asset real entra no Git; testes usam só fixtures originais fictícias; o arquivo real, se um dia autorizado, fica em `dados-locais/` (ignorado). Onde este documento ainda diz "BLIVRE" como versão de entrega, valem NVI e NTLH (texto histórico mantido). O corpus passa a ser planejado **no Supabase** (tabela `biblia_versiculos`, fechada e vazia) em vez de arquivos estáticos; a leitura pública/offline fica em aberto (ver [validacao.md](validacao.md)).

> **Decisão de leitura (Arthur, 2026-12-19; fecha T070), de menor exposição:** (1) versão padrão **NVI** (a primeira listada); (2) o texto só chega a **pessoa autenticada**, por **leitura de capítulo no servidor** (uma função/rota que devolve um capítulo por vez, sem listagem em massa); (3) `biblia_versiculos` **permanece sem SELECT direto** para `anon` e `authenticated`; (4) **sem pacote estático público e sem cache público** do texto; (5) **anônimo não acessa texto**, coerente com o uso interno: em páginas públicas a referência aparece como texto comum e a leitura convida a entrar. **Consequências** (revisar T044–T047): sem pacote público não há download de versão para leitura offline sem login nem janela para visitante; o offline, se mantido, só pode guardar capítulos já lidos por pessoa autenticada, em armazenamento privado do aparelho e limpo na saída da conta (a definir em T044). **Formato de origem confirmado** no código do upstream (commit `154a2fd`, `src/exporters/json.py`, verificado por Arthur): lista de livros `{abbrev, chapters: [[texto por versículo]], name}`, que é o formato aceito por `scripts/biblia/importar-corpus.ts`. A execução real segue **bloqueada** só pelo gate de licença escrita de Biblica e SBB.


**Data da consulta:** 2026-12-19. **Escopo:** fase 0 de `speckit-plan`; nenhuma importação de texto bíblico, implementação ou execução de testes.

## 1. Fontes, edição e direitos autorais

**Decisão:** BLIVRE de fevereiro de 2018, release `2018.2.0`, variante Textus Receptus (TR), sob **CC BY 3.0 Brasil**. A escolha TR é técnica para identificar um corpus único; não mistura TR e n4 nem impõe equivalência de numeração com Almeida. A licença está confirmada; a incorporação futura continua condicionada à conferência do arquivo exato e de seus créditos. Almeida 1911 **fica fora da importação e publicação por falta de prova de direitos** (decisão de Arthur, 2026-12-19); não é requisito de entrega nem pendência de decisão desta feature. O [contrato de conteúdo](contracts/conteudo-e-licencas.md) registra evidências e critérios de liberação.

**Fundamento:** o [site oficial BLIVRE](https://blivre.org/) remete às [releases do projeto](https://github.com/blivre/BibliaLivre/releases/tag/2018.2.0). O [README da release](https://github.com/blivre/BibliaLivre/blob/2018.2.0/README.md) identifica os autores, a edição e a atribuição; a [licença na mesma release](https://github.com/blivre/BibliaLivre/blob/2018.2.0/LICENCA.md) declara CC BY 3.0 Brasil. A [página atual do eBible](https://ebible.org/porbr2018/copyright.htm) também declara 3.0 Brasil, com data própria de atualização de 2026-11-28. Menções anteriores de espelhos a 4.0 não substituem a licença da fonte escolhida. Não usar “4.0 Brasil” como licença presumida.

**Alternativas:** API bíblica remota descartada por dependência de rede, termos e custo; cópias de terceiros descartadas como prova autoral. Para Almeida, o [Gutenberg 62383](https://www.gutenberg.org/ebooks/62383) confirma domínio público apenas nos EUA e identifica os transcritores. Sua [política de licença](https://www.gutenberg.org/policy/license.html) exige verificar outras jurisdições. O [módulo oficial CrossWire PorAlmeida1911](https://www.crosswire.org/sword/modules/ModInfo.jsp?modName=PorAlmeida1911) declara GPL, não uma autorização irrestrita de domínio público do arquivo. Nenhuma dessas constatações, isoladamente, satisfaz FR-016 para o pacote pretendido no Brasil.

**Resultado:** a Almeida 1911 foi excluída desta funcionalidade por falta de prova dos direitos da edição/transcrição para o uso pretendido (decisão de Arthur, 2026-12-19). FR-015 é só a BLIVRE, bloqueada até a validação do arquivo exato; não se substitui por outra Almeida e não se solicita autorização em nome da igreja nesta fase.

## 2. Stack e limites da verificação

**Decisão:** manter TypeScript, Next.js App Router, React, Tailwind, Supabase Auth/Postgres/RLS, Vitest, pgTAP e Playwright existentes; IndexedDB, Cache API, Service Worker e `dialog` nativos. Nenhuma biblioteca, provedor ou serviço pago novo.

**Fundamento:** `package.json` declara Next 16.4.6, React 19.3.0, Node >=22, TypeScript ^5, Tailwind 4.3.3, Supabase JS ^2.119.2 e SSR ^0.12.7. Essas são versões declaradas, não execução confirmada. `node_modules/next/dist/docs/` está ausente neste workspace. Antes de escrever código, instalar pelo lockfile e ler os guias locais de componentes servidor/cliente, rotas, Proxy, cache e PWA, conforme AGENTS.md. A [documentação oficial PWA](https://nextjs.org/docs/app/guides/progressive-web-apps) serve de orientação, sem presumir equivalência com a versão instalada.

**Alternativas:** framework separado, Workbox, parser bíblico de terceiros e armazenamento remoto de todo o corpus não são necessários. ADR de arquitetura/offline e registro da licença deverão acompanhar a implementação; esta fase produz apenas os documentos da 030.

## 3. Corpus e consulta local

**Decisão:** manifesto de versões públicas mais JSON por capítulo, gerados deterministamente de uma fonte aprovada. Índice estrutural por versão conserva os números realmente existentes, incluindo lacunas e segmentos. Publicar no mesmo domínio em `public/biblia/`; não importar corpus em módulos React, não gravá-lo no Postgres e não enviar a referência consultada a um provedor externo. A chave canônica usa livro estável, capítulo, número e segmento opcional, nunca posição num array.

**Fundamento:** consulta local permite janela em menos de 1 segundo após download, evita custo por versículo e separa texto público de hábitos privados. Cada versão baixa índice, créditos e todos os capítulos; só então recebe estado “disponível sem internet”. Leitura inicial pode mostrar o capítulo pedido durante o download, sem prometer disponibilidade completa.

**Alternativas:** um JSON gigante aumenta uso de memória; baixar só capítulos visitados não satisfaz ler outro capítulo offline; igualar números das versões silenciosamente falsifica referências.

## 4. Reconhecimento e autoria

**Decisão:** analisador determinístico próprio, puro, com dicionário explícito pt-BR, limites de palavras e validação no índice. Aceitar caixa, acentos omitidos, abreviações e aliases de grafia enumerados; não usar distância aproximada irrestrita. Tokenizar somente nós de texto dos renderizadores, antes de montar React; não varrer/mutar o DOM e não interpretar HTML.

**Fundamento:** `TextoAviso`, `TextoEstudo` e textos simples têm formatos diferentes. Um núcleo comum deve preservar links externos, formatação e acessibilidade. “Jo 99:1” fica texto; intervalos parcialmente válidos mostram os existentes e informam faltas. Livros diferentes geram links distintos. Texto antigo funciona sem migração em massa.

**Persistência:** referências explícitas e supressões são anotações estruturadas junto ao campo original, na mesma linha/JSON de domínio, com as mesmas permissões e salvamento atômico. Não criar tabela global consultável por id arbitrário, nem guardar a decisão apenas no navegador. Atualizar RPCs, validadores e cópias desse campo, inclusive versões/rascunhos. O [contrato de referências](contracts/referencias-e-interface.md) define offsets, edição, limites e inventário.

**Alternativas:** Markdown especial dentro de campos simples exibiria sintaxe em títulos/exports; guardar apenas offsets sem vínculo com a revisão causaria links errados; regex global sem catálogo produziria falsos positivos.

## 5. Offline e sessão

**Decisão:** estender `public/sw.js` mantendo Push. Cachear apenas shell genérico da Bíblia, assets públicos da aplicação e corpus licenciado. Nunca guardar HTML/RSC autenticado, cookies, respostas de dados pessoais, estudos privados ou avisos privados na Cache API. IndexedDB separa corpus público e estado pessoal por conta/geração. O leitor hidratado e a janela já aberta funcionam localmente; uma navegação fria offline para `/biblia` recebe shell neutro pré-carregado, não cópia da página autenticada.

**Fundamento:** o SW atual não cacheia páginas autenticadas. Acesso online usa sessão existente. Offline só retoma a identidade previamente autenticada no aparelho e ainda não encerrada; não cria login novo nem autorização de servidor. Ao sair/trocar de conta, apagar estado privado, fila e indicador local de sessão; cache bíblico público pode permanecer. Remoção de acesso e exclusão em aparelho desconectado só são conhecidas ao reconectar. Sem sessão local reconhecida, shell pede entrada e não exibe leitura completa ou dados pessoais.

**Limites reais:** [IndexedDB](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API) suporta dados estruturados; [quotas e expulsão](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria) variam por navegador. Pedir persistência quando disponível, conferir espaço e recuperar download interrompido não garante retenção contra limpeza do usuário/sistema. [Background Sync](https://developer.mozilla.org/en-US/docs/Web/API/Background_Synchronization_API) tem disponibilidade limitada: sincronizar ao abrir, recuperar foco, receber `online` e a cada 20 segundos enquanto a tela estiver ativa. Não prometer sincronização com app fechado ou suspenso.

**Alternativas:** cache geral das rotas privadas rejeitado por vazamento; localStorage para corpus rejeitado por bloqueio da interface e tamanho; depender exclusivamente de sincronização em segundo plano rejeitado por compatibilidade.

## 6. Sincronização e apagar dados

**Decisão:** operações idempotentes de definir estado, nunca “alternar” no servidor. Ordenar por momento da ação, com desempate por sequência do aparelho e UUID de operação; manter tombstone de desmarcação. Relógios por marcação, posição e preferência evitam que ler sobrescreva a versão padrão. Uma geração de dados por conta invalida todas as filas anteriores ao apagar. Banco serializa operações e exclusão pela linha de estado da pessoa.

**Fundamento:** horário de recebimento faria uma marcação offline antiga vencer uma desmarcação nova. O relógio do aparelho é ajustado com a última hora do servidor e sequência monotônica; relógios arbitrariamente incorretos não permitem descobrir a ordem física real entre aparelhos offline. Rejeitar instantes futuros acima da tolerância e pedir correção, sem trocar a intenção pelo horário do recebimento. O [contrato de sincronização](contracts/banco-e-sincronizacao.md) explicita essa limitação e os cenários de conflito.

**Alternativas:** apenas delete de marca ressuscita ações antigas; log permanente de cada toque acumula dados sensíveis desnecessários; Realtime e CRDT não são necessários para este estado pequeno. Polling incremental por revisão e snapshots paginados atendem SC-005 em sessões ativas com rede saudável.

## 7. Privacidade e acesso

**Decisão:** `/biblia` no grupo `(titular)`, para toda pessoa autenticada, inclusive pendente/recusada, sem ampliar acesso às outras áreas. Isso satisfaz FR-001 também onde `CabecalhoApp` não existe. Visitantes só consultam janela em conteúdo já público e guardam preferência no aparelho. RPCs derivam a pessoa de `auth.uid()`; líder/administrador não têm exceção sobre dados alheios. Exportar/apagar segue o acesso de titular de `meus-dados`.

**Fundamento:** `src/lib/auth/sessao.ts` distingue exigir sessão e exigir aprovação. Novas tabelas entram no registro de dados pessoais como sensíveis e na cobertura do histórico como `nao_registrada`, com motivo. Não emitir eventos, logs de payload ou métricas com referência/pessoa. Dados editoriais continuam sob as permissões originais; metadados do gabarito não podem migrar para superfícies do participante.

**Bloqueio B-02 (decidido):** o princípio V da constituição exige base legal apropriada para dados sensíveis. Arthur decidiu em 2026-12-19: **consentimento específico e destacado**, com aviso de finalidade e aceite afirmativo antes da primeira persistência (marcações, posição e versão padrão), sem consentimento presumido; recusa mantém leitura e janela sem persistir dados pessoais; retirada e exclusão em Meus dados/privacidade ([spec](spec.md#decisão-base-legal-dos-dados-sensíveis), [privacidade da Bíblia](../../docs/privacidade-biblia.md)). Cadastro, papel ou aceite genérico não substituem esse aceite. A implementação (T064–T067) segue pendente e, até ela existir e ser testada, nada pessoal é guardado; o desenho pode ser validado somente com pessoas e textos fictícios.

## 8. Custo, escala e validação

**Decisão:** corpus em arquivos estáticos, no máximo 20 MiB descomprimidos por versão publicada como orçamento inicial de engenharia; medir o pacote da BLIVRE após a liberação, sem apresentar isso como tamanho real. Orçamento inicial de carga: 500 contas, 5.000 marcações por conta; testar paginação sem tornar esses números limites de produto.

**Limites consultados:** [Supabase Free](https://supabase.com/pricing): 500 MB de banco, 1 GB de arquivos, 5 GB de saída e 5 GB de saída em cache, 50 mil usuários ativos/mês, dois projetos ativos e pausa após uma semana inativo. [Vercel Hobby](https://vercel.com/docs/plans/hobby): 100 GB de transferência, 10 GB de origem e um milhão de requisições CDN; excedentes podem suspender recursos até renovação da janela. Limites são compartilhados com o restante do app. Não ativar upgrade automático. Ao chegar a 80% do orçamento de uso, medir/reduzir polling e pacotes; se exceder, preservar leitura baixada e fila local, explicar indisponibilidade e suspender publicação de novos pacotes até recuperar capacidade gratuita.

**Validação:** unitários verificam regras puras; pgTAP testa políticas dentro do banco; integração tenta os mesmos acessos pela API; e2e verifica a jornada real no navegador. Priorizar banco/integração em privacidade e conflitos; poucos e2e móveis/computador, sempre build de produção. Detalhes em [quickstart](quickstart.md). Nenhum desses testes foi executado no planejamento.

## 9. Conferência Next local (T001, gate P-02)

**Data:** 2026-12-19. `npm ci` executado pelo lockfile (Next 16.4.6 instalado). Guias lidos em `node_modules/next/dist/docs/01-app/`:

| Guia | O que vale para a 030 |
|---|---|
| `01-getting-started/05-server-and-client-components.md` | Páginas e layouts são Server Components; `"use client"` só onde há estado, evento ou API do navegador. Por isso `TextoComReferencias`, o leitor, a janela e o armazenamento local são clientes, e `/biblia/page.tsx` e a leitura do aceite ficam no servidor |
| `03-api-reference/03-file-conventions/proxy.md` | `src/proxy.ts` roda em toda requisição sem `matcher`; a exceção do shell público e de `/biblia/conteudo/` deve usar `matcher`/exclusão por caminho constante (valores analisáveis em build). Server Functions são POST na rota onde são usadas: excluir um caminho no matcher também ignora as ações dele |
| `02-guides/progressive-web-apps.md` | Service worker em `public/sw.js`, manifesto em `app/manifest.ts`; o SW atual trata só Push e **não** faz cache de páginas autenticadas: qualquer pré-cache da 030 será só do shell neutro e de assets públicos |
| `01-getting-started/08-caching.md` | O cache de dados/UI do Next é do servidor e **não** é o armazenamento do corpus; respostas pessoais ficam fora de qualquer cache compartilhado. O corpus é arquivo estático em `public/` com cache próprio, e o estado pessoal é consultado por RPC sem cache |

Nenhuma API foi usada de memória: onde esta conferência indica restrição (matcher constante, Server Functions como POST), a implementação seguirá o guia local.



## Decisão 2026-12-19: versões de entrega NVI e NTLH (ADR 0042)

**Decisão (Arthur):** NVI e NTLH substituem BLIVRE/Almeida 1911 como versões de entrega; BLIVRE fica futura; uso interno, sem fins lucrativos (autorização de escopo, separada da licença dos titulares).

**Fundamento:** fonte técnica em JSON, release `damarals/biblias` v1.0.0 (2026-06-12, commit `154a2fd`; SHA-256 dos assets no [contrato](contracts/conteudo-e-licencas.md)). O README upstream diz que traduções fora do domínio público pertencem às editoras; a MIT cobre o software. Biblica: licença escrita para app com texto integral/mais de 500 versículos ([permissões](https://www.biblica.com/permissions/), [uso geral](https://www.biblica.com/general-use-guidelines/)). SBB: copyright da NTLH ([aviso](https://www.sbb.org.br/biblia/NTLH/2CO.3), [traduções](https://www.sbb.org.br/traducoes-da-biblia)). Logo, o release público **não** prova direito de importar/hospedar.

**Armazenamento:** a importação planejada é para o Supabase (`biblia_versiculos`, migração `20261219120007`, tabela fechada e vazia, escrita só por `service_role` via rotina local protegida pelo gate). Isso substitui, para NVI/NTLH, a decisão anterior de corpus em arquivos estáticos; **como o texto é lido** (API autenticada, visitante na janela, offline) é decisão de produto em aberto e afeta T044–T047.

**Alternativas descartadas:** importar já com base na MIT ou no release (não prova direitos); copiar o JSON para o Git (repositório público); manter a BLIVRE como entrega (decisão de Arthur).
