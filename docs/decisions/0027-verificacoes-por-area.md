# 0027 — Verificações da CI por área, com suíte completa no `develop` e no `main`

- **Data**: 2026-12-09
- **Situação**: Aceita
- **Origem**: `018-verificacoes-ci-rapidas` ([research](../../specs/018-verificacoes-ci-rapidas/research.md))

## Contexto

A CI era um job único e sequencial de 12 a 17 minutos (≈ 505 testes ponta a ponta, um depois do outro, num único banco) e **crescia cerca de 1 minuto a cada funcionalidade**. Cada PR esperava
isso, e o mesmo trabalho se repetia no push logo depois do merge. A meta: PR comum em cerca de metade do tempo, **sem enfraquecer nenhuma proteção** e sem custo.

## Decisão

1. **Testes ponta a ponta por área nos PRs para `develop`**: roda a **fumaça** (login, tela inicial, uma escala, um estudo) mais os e2e das **áreas tocadas**, conforme o **mapa de áreas**
   (`.github/mapa-de-areas.json`). Verificações rápidas, pgTAP e integração (as proteções de acesso aos dados) rodam **sempre e inteiras**.
2. **Suíte completa** em PR para `main`, em **push** para `develop` e `main`, com o rótulo **`suite-completa`**, e em mudanças que afetam tudo (migrações, `package.json`, Playwright, Next, CI,
   casco e padrões de tela, navegação, autenticação, ajudantes de teste). **Na dúvida, completa**: arquivo que o mapa não reconhece nunca reduz o que roda, e mapa com erro reprova o PR.
3. **Fragmentos em paralelo**: a suíte e2e é dividida em até 4 jobs, cada um com seu Supabase e seu build, balanceados **por duração** (`.github/duracoes-e2e.json`), junto dos jobs de verificações
   rápidas e de banco. Um único job final, **`verificar`**, é o resultado obrigatório (o mesmo nome de antes).
4. **Testes mais baratos**: login por atalho (sessão pela API), dados criados direto, e2e que só conferem API movidos para integração (com tabela de correspondência), esperas por condição, e testes
   instáveis (falham e passam na repetição) listados em toda execução. A repetição automática continua.
5. **Cache** do Chromium e de `.next/cache`; execuções antigas de PR são canceladas; push em `main` reaproveita o PR para `main` de **árvore idêntica**.

## Consequências

- O tempo de um PR comum deixa de depender do tamanho da suíte inteira; o do `develop` e do `main` ainda cresce com ela, mas dividido em fragmentos (ver `docs/ci/relatorio-tempos.md`).
- A regressão **entre áreas** que o filtro do PR não viu aparece **logo após o merge no `develop`**, não no PR. É o preço consciente da decisão.
- Quem cria uma funcionalidade **registra a área no mapa** (e2e novo sem área reprova o PR) e prefere teste de banco ou integração a e2e para regra de dados.
- Custo zero: só minutos gratuitos do GitHub. Repositório **público**: sem limite de minutos, 20 jobs simultâneos (uma execução completa usa 8; duas ao mesmo tempo, 16). Se ficar **privado**: 2.000 min/mês;
  reduzir os fragmentos (`MAX_FRAGMENTOS`), rodar só por área também no `develop` ou usar o rótulo para a completa.
- Nenhum segredo novo: as chaves de teste continuam geradas no próprio job.

## Alternativas descartadas

- **Sempre a suíte completa, só em paralelo**: ganho de tempo menor e muito mais minutos.
- **Ação de terceiros de filtro de caminhos**: dependência externa que não entende o mapa de e2e.
- **Build uma vez e compartilhado entre fragmentos**, **cache das imagens do Supabase** e **cache de `node_modules`**: não compensam (medições em `research.md`, D5).
- **Mais de 4 fragmentos**: cada um custa ~2,5 min de preparo; o ganho some.
- **Reaproveitar a verificação também no `develop`**: o PR rodou só por área, e o push é justamente a rede de segurança.
