# Plano de Implementação: Notificações, Lembretes e Avisos no Celular

**Branch**: `015-notificacoes-avisos` | **Data**: 2026-12-08 | **Especificação**: [spec.md](spec.md)

**Entrada**: Especificação da funcionalidade em `specs/015-notificacoes-avisos/spec.md`

## Resumo

Cada pessoa passa a ter **avisos** (sino no cabeçalho e tela "Avisos"), **lembretes** antes de escalas e prazos e, se quiser, **avisos na tela do aparelho** (Web Push),
com **preferências por categoria e por canal** em "Minha conta". Os avisos nascem por **gatilhos no banco**, na mesma transação do acontecimento, e o aparelho recebe só um
**texto genérico** que nunca leva título nem nome.

Abordagem técnica (detalhes em [research.md](research.md)):

- **Avisos criados no banco**: uma função interna única `criar_aviso` (ator excluído, só conta aprovada, preferência "No app", deduplicação por `chave`); gatilhos por acontecimento
  em migrações novas. Excluir o conteúdo remove os avisos por cascata; a leitura obedece à participação no ministério (RLS), também na contagem.
- **Modelo com canais**: `preferencias_aviso (categoria, canal)` e `entregas_aviso (aviso, canal)`; hoje `app` e `aparelho`, e o WhatsApp entra depois acrescentando um canal e um enviador.
- **Texto montado no app** a partir de `tipo` + `dados` (sem nomes de pessoas); **texto do aparelho** de uma tabela fixa que só recebe o tipo.
- **Lembretes** por `gerar_lembretes(p_agora)` (SQL), executada pelo `pg_cron` a cada 30 minutos e ativa só entre 8h e 9h59 (São Paulo); a chave de deduplicação garante "uma vez por pessoa e evento".
- **Envio ao aparelho**: `pg_cron` a cada 2 minutos chama (via `pg_net`) a rota `POST /api/avisos/enviar` **só se há entrega pendente**; a rota reserva as entregas de forma atômica e envia
  com `web-push`. Silêncio das 22h às 7h por `enviar_apos`. Aparelho inalcançável (404/410) é removido; falha nunca impede o aviso no app.
- **Aparelhos** em tabela fechada (endereço e chaves nunca saem do banco para a tela nem para a cópia), limite de cinco, aviso de teste limitado, limpeza ao sair da conta e ao trocar de dono.
- **Sino** reaproveita o caminho das pendências (uma contagem a mais na mesma chamada, lida dentro de `<Suspense>`); atualiza ao navegar e ao voltar ao app, sem consulta contínua.
- **"Meus dados" e privacidade** estendidos (três seções, classificação no registro da 014); avisos guardados por 90 dias; ADR 0024.

## Contexto Técnico

**Linguagem/Versão**: TypeScript 5 (Node 22), Next.js 16.4 (App Router; **ler `node_modules/next/dist/docs/`**, em especial `01-app/02-guides/progressive-web-apps.md` e a de Route Handlers, antes de escrever rota ou service worker), React 19.3; SQL (PostgreSQL 17 do Supabase)

**Dependências Principais**: Supabase (auth, banco, `pg_cron`, `pg_net`, Vault) e Zod 4 (já existem). **Uma dependência nova: `web-push`** (MIT), justificada no ADR 0024 (D7).

**Armazenamento**: PostgreSQL. Tabelas novas: `avisos`, `preferencias_aviso`, `configuracoes_aviso`, `aparelhos_aviso` (fechada), `entregas_aviso` (fechada). Tipos novos: `categoria_aviso`, `canal_aviso`, `tipo_aviso`.
Nada guardado em disco ou storage.

**Testes**: Vitest (mensagens, textos do aparelho, nome do aparelho, padrões de preferência, regra do convite, rota de envio com enviador falso), pgTAP (gatilhos, deduplicação, preferências, janela 22h–7h, lembretes com tempo controlado,
leitura por pessoa e por ministério, aparelhos e limite, reserva única, tabelas fechadas, cascatas, exclusão de conta), Vitest de integração pela API (acesso direto, execução das funções, registro de dados pessoais, rota 401),
Playwright com axe (celular e computador; Push simulado por script de inicialização)

**Plataforma Alvo**: PWA em celular, tablet e computador (princípio I); avisos no aparelho: Android e computador no navegador; iPhone/iPad só com o app instalado (iOS 16.4+)

**Tipo de Projeto**: aplicação web (Next.js + Supabase); estrutura única em `src/`, `supabase/`, `tests/`

**Metas de Desempenho**: sino sem atrasar o conteúdo (uma contagem a mais, dentro de `<Suspense>`); lista com **uma** chamada ao banco por página de 20; aviso criado fora de 22h–7h chega ao aparelho em até ~5 minutos
(CS-005; o agendador roda a cada 2 minutos); lembrete gerado no máximo 30 minutos depois do início da janela

**Restrições**: custo zero (Web Push gratuito; `pg_cron`/`pg_net` do Supabase gratuito; chamadas à Vercel só quando há pendência); regras de acesso no banco; dados reais fora do repositório; nenhuma chave no Git;
migração nova e compatível com o código anterior; textos em português do Brasil

**Escala/Escopo**: dezenas a poucas centenas de pessoas; até 5 aparelhos cada; centenas de avisos por mês; 3 telas novas (`/avisos`, `/avisos/[id]`, `/conta/avisos`), 1 rota de envio, 1 service worker estendido, sino, convite, ajustes
em `/conta`, `/inicio`, `/meus-dados`, `/privacidade`, no botão Sair e na navegação; 11 migrações pequenas

## Verificação da Constituição

*Portão: passou antes da pesquisa; reavaliado depois do desenho (sem violações).*

| Princípio | Verificação | Resultado |
|---|---|---|
| I. Mobile-first e bom no computador | Telas novas usam os padrões da 012; sino no cabeçalho em celular e computador; lista e preferências aproveitam a largura em computador; sino e lista em até 1 toque da tela inicial; axe em celular e computador; passo a passo de instalação para iPhone | Atende (e2e) |
| II. Simplicidade e YAGNI | Uma dependência (justificada) em vez de escrever o protocolo; sem serviço externo; sem reenvio automático nem tabela por aparelho; só dois canais; recursos do banco que já existem | Atende (ver "Acompanhamento de Complexidade") |
| III. Robustez onde importa | Aviso e acontecimento na mesma transação; deduplicação por chave; reserva atômica (uma vez por aparelho); falha de envio nunca afeta o app; mensagens em português; sem erro técnico na tela | Atende |
| IV. Testes para regras críticas | Permissões/acesso: matriz por ator em pgTAP, teste pela API e sabotagens ([contracts/banco-rpc.md](contracts/banco-rpc.md) §6); lembretes e janela com tempo controlado; escalas e trocas são áreas críticas e ganham testes de aviso; conceitos explicados no `quickstart.md`; telas visuais descritas no PR | Atende |
| V. Privacidade e dados necessários | Dados novos: avisos (mensagem de acontecimento, lido ou não), preferências, aparelhos (nome, data, endereço técnico). **Finalidade** avisar a pessoa; **quem vê**: só ela; **base legal**: execução da relação com a igreja para os avisos no app e **consentimento da própria pessoa**, específico e revogável, para o aviso no aparelho (autorização do sistema + chave "No aparelho" + remover). Endereço e chaves técnicos nunca em tela nem na cópia. Sem sexo/telefone/nomes de terceiros nos avisos. Classificação no `registro.ts`, "Meus dados" e privacidade no mesmo PR; ADR 0024 | Atende. Sem emenda: o consentimento exigido para "outro canal" é cumprido e registrado |
| VI. Custo zero | Web Push sem custo; `pg_cron` e `pg_net` do plano gratuito do Supabase; Vercel só quando há pendência (Cron da Vercel descartado). **Limites gratuitos e o que acontece ao ultrapassá-los estão registrados em `research.md` D8** (conferidos em 2026-12-08, com fontes), incluindo o risco da pausa do projeto gratuito; o ADR copia a tabela e a reconferência acontece ao ligar em produção | Atende |
| VII. Documentação em pt-BR | ADR 0024; contratos; `docs/estrutura.md` (área "Avisos"); README (variáveis e ligar em produção); `CONTRIBUTING.md` (nota sobre `criar_aviso` para novas funcionalidades); comentários em português | Atende |

**Restrições técnicas e fluxo**: migrações só novas e compatíveis; o `migracoes.yml` aplica em desenvolvimento e pede aprovação manual em produção (as extensões e o agendamento vão por migração, o Vault e as chaves por configuração manual, descrita).

## Estrutura do Projeto

### Documentação (esta funcionalidade)

```text
specs/015-notificacoes-avisos/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── banco-rpc.md           # funções, gatilhos, permissões, matriz de acesso e sabotagens
│   ├── rotas-e-telas.md       # telas, rotas, estados da ativação e textos fixos
│   └── envio-aparelho.md      # rota de envio, notificação, service worker, agendador e variáveis
├── checklists/requirements.md
└── tasks.md                   # /speckit-tasks
```

### Código-fonte (raiz do repositório)

```text
supabase/
├── migrations/
│   ├── 20261209120001_avisos_tabelas.sql              # tipos, tabelas, índices, RLS, permissões
│   ├── 20261209120002_avisos_criar.sql                # criar_aviso, preferencia_efetiva, entrega_apos_de, destinatários
│   ├── 20261209120003_avisos_gatilhos_escalas_trocas.sql
│   ├── 20261209120004_avisos_gatilhos_conteudo_e_gestao.sql   # disponibilidade, informativos, estudos, entrada, contas
│   ├── 20261209120005_avisos_resolver.sql             # gatilhos que marcam como resolvido
│   ├── 20261209120006_avisos_leitura.sql              # abrir aviso, marcar todos como lidos
│   ├── 20261209120007_avisos_preferencias.sql         # preferências, lembrete de escala, convite
│   ├── 20261209120008_avisos_lembretes.sql            # gerar_lembretes, limpar_avisos_antigos
│   ├── 20261209120009_avisos_aparelhos.sql            # ativar, listar, remover, sincronizar, teste
│   ├── 20261209120010_avisos_envio_e_agenda.sql       # reservar entregas, disparo, extensões e trabalhos agendados
│   └── 20261209120011_avisos_meus_dados.sql           # meus_dados() com as três seções
└── tests/127_… em diante                              # pgTAP (127 a 140; a 014 terminou na 126)

public/sw.js                                           # ganha push e notificationclick (sem cache)

src/
├── app/
│   ├── (app)/avisos/page.tsx + [id]/page.tsx + actions.ts        # lista, abrir, carregar mais, marcar todos
│   ├── (app)/conta/avisos/page.tsx + actions.ts                  # preferências, aparelhos, teste
│   ├── (app)/inicio/…                                            # convite de ativação
│   ├── (app)/conta/page.tsx                                      # cartão "Preferências de avisos"
│   ├── (titular)/meus-dados/…                                    # seções novas
│   ├── (legal)/privacidade/page.tsx                              # itens novos
│   ├── actions/sair.ts                                           # remove o aparelho antes de sair
│   └── (proxy) src/proxy.ts                                      # deixa passar /api/avisos/enviar sem login (D20)
│   └── api/avisos/enviar/route.ts                                # POST: envio (segredo)
├── components/
│   ├── casco/SinoDeAvisos.tsx + AtualizarAoVoltar.tsx            # sino e "ao voltar ao app"
│   ├── ListaDeAvisos.tsx, PreferenciasDeAvisos.tsx, AtivarAvisosNoAparelho.tsx, ConviteAvisos.tsx, SincronizarAparelho.tsx
│   └── casco/MenuDaPessoa.tsx (ajuste: Sair leva o endereço do aparelho)
└── lib/
    ├── avisos/
    │   ├── tipos.ts              # categorias, canais, tipos (espelho do banco), padrões de preferência
    │   ├── mensagem.ts           # tipo + dados → texto do app (pura)
    │   ├── texto-aparelho.ts     # tipo → texto genérico (pura; nunca recebe dados)
    │   ├── consultas.ts          # lista (cursor), contagem, preferências, aparelhos
    │   ├── agrupar-por-dia.ts    # "Hoje", "Ontem", data (São Paulo)
    │   ├── convite.ts            # regra do convite (30 dias)
    │   ├── aparelho-cliente.ts   # suporte, iPhone/instalado, permissão, assinatura, nome do aparelho
    │   ├── enviar.ts             # monta a notificação e envia (enviador injetável) e trata 404/410
    │   └── mensagens-erro.ts     # textos em português
    ├── supabase/servico.ts           # cliente service_role, só servidor, só para a rota de envio
    ├── navegacao/definicao.ts + pendencias.ts                    # destinos novos e contagem de avisos
    └── meus-dados/registro.ts, secoes.ts, documento.ts           # classificação e seções novas

tests/
├── unit/avisos/                                       # mensagem, texto do aparelho, nome do aparelho, padrões, convite, agrupar, enviar
├── integration/avisos-api.test.ts                     # acesso direto, funções, rota 401, tabelas fechadas
├── integration/avisos-envio.test.ts                   # reserva única com duas conexões, 404/410, falha isolada
├── integration/registro-dados-pessoais.test.ts        # (existente) passa a cobrir as tabelas novas
└── e2e/avisos.spec.ts, avisos-preferencias.spec.ts    # celular e computador, axe, Push simulado
```

**Decisão de Estrutura**: segue o desenho do projeto (uma pasta por área em `src/lib/`, telas em `src/app/`, regras de acesso no banco). Sem grupo de rotas novo: as telas ficam em `(app)`, porque só contas aprovadas recebem avisos (RF-015).

## Acompanhamento de Complexidade

Sem violações da constituição. Pontos para atenção na revisão:

| Ponto | Por que é assim | Alternativa mais simples rejeitada |
|---|---|---|
| Dependência nova `web-push` | A criptografia do Web Push é código de segurança; usar a biblioteca pronta é mais simples e mais seguro que escrever (D7) | Escrever o protocolo com `crypto` |
| `SUPABASE_SERVICE_ROLE_KEY` no app (só na rota de envio) | A rota precisa ler dados técnicos que nenhuma pessoa lê; fica restrita por segredo próprio e por funções de finalidade fixa (D18) | Dar acesso de leitura aos aparelhos a `authenticated` (vazaria endereços) |
| `pg_cron` + `pg_net` + Vault | Única forma gratuita e confiável de rodar "a cada alguns minutos" sem serviço novo (D8) | Vercel Cron (1x por dia), GitHub Actions (atrasos) |
| Onze migrações pequenas | Uma por assunto, como nas funcionalidades anteriores; facilita revisão e aprovação em produção | Uma migração única enorme |
| Canais (`canal_aviso`) já na modelagem | Pedido explícito de deixar o WhatsApp entrar depois sem mudar o que a pessoa vê; custo é uma coluna de enum em duas tabelas | Colunas `no_app`/`no_aparelho` (reformar tudo para o WhatsApp) |
| Gatilhos em várias tabelas existentes | Cobrir qualquer caminho de escrita e manter a atomicidade (D1) | Criar aviso no código da Server Action |
