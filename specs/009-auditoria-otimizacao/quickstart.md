# Quickstart: validar a Auditoria e Otimização do Projeto

**Plano**: [plan.md](plan.md) | **Contratos**: [medicoes](contracts/medicoes.md),
[relatório](contracts/relatorio.md), [proteções](contracts/protecoes-inalteraveis.md)

Guia para **rodar e conferir** a funcionalidade de ponta a ponta. Os scripts de `scripts/auditoria/` ainda **não
existem**: eles nascem na implementação, e os comandos abaixo são o **contrato de uso** que eles devem cumprir.
Detalhes de implementação ficam em `tasks.md`.

## 0. Pré-requisitos

- Node.js 22+, Docker Desktop aberto, `npm install` feito, `gh` autenticado (`gh auth status`).
- `.env.local` apontando para o Supabase **local** (como em "Como rodar localmente" do `README.md`).
- **Servidor de desenvolvimento parado** (`npm run dev` fora): ele e o `next start` compartilham a pasta `.next`.
- **Banco local só com dados de teste.** O mantenedor autorizou (2026-12-03) o `npx supabase db reset` no
  Supabase **local**, porque ali só há dados de teste (risco 1 do plano). Se aparecerem dados que não sejam do
  seed (por exemplo, nomes reais), pare e pergunte.
- Máquina **sem outra tarefa pesada** durante as medições (a variação depende disso).

## 1. Fase A: linha de base e relatório (somente leitura)

```bash
npx supabase start
npx supabase db reset                              # só o Supabase LOCAL; autorizado (item 0)
npx tsx scripts/auditoria/massa-ficticia.ts        # ~200 pessoas, 8 ministérios, 100 informativos (só local)
npm run build                                      # build de PRODUÇÃO (com o servidor de dev parado)
```

Em **outro terminal**, subir o servidor com o registrador de chamadas e medir:

```bash
NODE_OPTIONS="--require ./scripts/auditoria/contar-chamadas.cjs" npm run start
npx tsx scripts/auditoria/medir-telas.ts --saida docs/auditoria/medicoes/linha-de-base.json
npx tsx scripts/auditoria/medir-telas.ts --texto   # grava o texto das telas em .auditoria-local/ (caracterização)
```

Banco, verificações e tamanho:

```bash
npx tsx scripts/auditoria/explicar-consultas.ts    # EXPLAIN das consultas das telas, com a massa fictícia
npx tsx scripts/auditoria/historico-ci.ts          # lê o GitHub (só leitura); rode JÁ, o histórico expira
npx tsx scripts/auditoria/medir-tamanho.ts         # linhas, dependências e peso de contexto por área
npx jscpd src tests                                 # pistas de duplicação (efêmero, não instala nada)
npx knip                                            # pistas de código e dependência sem uso (efêmero)
npx next analyze --output                           # tamanho dos pacotes (Turbopack)
```

Em produção (**sem login**, só duas páginas), com `medir-telas.ts --producao <url>`: `entrada` e `publica`,
**a frio** (≥ 15 min sem acesso) e **a quente**. Nenhuma conta, nenhum dado real, no máximo ~7 acessos por tela.

**Esperado**: `linha-de-base.json` com o `perfil` e, para **cada uma das 7 telas**, as métricas do contrato
([medicoes.md](contracts/medicoes.md), item 2), cada tempo com **≥ 5 repetições, mediana e faixa**; e
`relatorio.md` com as seções 1 a 5 e 8 preenchidas.

## 2. Conferir o relatório (critérios da Fase A)

- [ ] As **sete telas** têm tempo, requisições, bytes e consultas, **a frio e a quente**, com faixa (CS-001).
- [ ] A **separação código × plano gratuito** está explicada, com o critério usado (RF-006).
- [ ] **Todo achado** tem evidência, impacto em número, risco com razão, decisão proposta e motivo (CS-014).
- [ ] Os achados de desempenho e de verificações declaram a **causa**; os do plano vão para a seção 8.
- [ ] A seção de verificações traz tempo **por etapa**, contribuição de cada **grupo de testes**, testes
      **repetidos entre grupos** (camadas × duplicata), **intermitência**, **execuções repetidas** e **minutos**
      com a confirmação do limite (RF-009 a RF-011).
- [ ] O **peso de contexto** das cinco tarefas típicas está medido, e o **modelo** do caminho "antes" está
      declarado (RF-012).
- [ ] **Nada do app mudou**: `git diff develop -- src supabase .github playwright.config.ts` vazio na Fase A
      (as únicas mudanças são relatório, medições e `scripts/auditoria/`) (RF-001).
- [ ] **Sem dado real**: busca dos nomes de `dados-locais/` (lidos localmente, nunca copiados) em
      `docs/auditoria/` e em `scripts/auditoria/`: **0 ocorrências** (CS-016).
- [ ] Repetir a medição de **uma tela** por outra pessoa dá valor dentro da faixa registrada.

## 3. Portão: aprovar os achados

Abra o PR como **rascunho**. O mantenedor responde **no chat ou no PR** com a decisão de cada achado
([relatorio.md](contracts/relatorio.md), item 3). Quem implementa grava **decisão final e data** na tabela e
escreve os passos da Fase B no `tasks.md`. **Antes disso, nenhuma correção**: `git log` mostra só relatório,
medições e instrumentos.

## 4. Fase B: conferir um passo

Para **cada** passo ([protecoes-inalteraveis.md](contracts/protecoes-inalteraveis.md), item 3):

```bash
npm run lint && npm run typecheck && npm test      # sempre
npm run test:db && npm run test:integracao         # se tocou banco ou regra de acesso (ou na dúvida)
npm run test:e2e                                    # se tocou tela, consulta ou sessão (ou na dúvida)
npx tsx scripts/auditoria/medir-telas.ts --texto --comparar   # caracterização: deve dizer "igual"
npx tsx scripts/auditoria/medir-telas.ts --saida <temporario>.json && npx tsx scripts/auditoria/comparar.ts <antes>.json <temporario>.json
```

**Esperado**: tudo verde; caracterização **igual**; o ganho medido é maior que as duas faixas (ou o relatório
escreve "sem ganho medido"); o passo é **um commit** com o ID do achado.

Para passos de **CI**: abrir o PR em rascunho e conferir **duas execuções seguidas** do CI com o mesmo resultado
e tempos coerentes; um PR **só de documentos** (ponta a ponta dispensado) e um com código (ponta a ponta roda);
e, em *Settings → Branches*, a verificação **`verificar`** continua obrigatória.

## 5. Fase C: fechar

```bash
npx tsx scripts/auditoria/medir-telas.ts --saida docs/auditoria/medicoes/final.json     # MESMO perfil
npx tsx scripts/auditoria/historico-ci.ts --saida docs/auditoria/medicoes/final.json    # após execuções novas
npx tsx scripts/auditoria/medir-tamanho.ts --saida docs/auditoria/medicoes/final.json
npx tsx scripts/auditoria/comparar.ts docs/auditoria/medicoes/linha-de-base.json docs/auditoria/medicoes/final.json
```

- [ ] A **tabela de comparação** vem de `comparar.ts` (não digitada) e cobre tempo por tela, consultas por
      tela, tempo total e por etapa das verificações, código, dependências e peso de contexto (CS-001, CS-010).
- [ ] Para **cada uma das cinco áreas**: o que **melhorou**, o que **não melhorou** e **por quê** (RF-029).
- [ ] As lentidões **do plano gratuito** estão descritas com as **opções de custo zero** e a decisão do
      mantenedor (RF-030, CS-015). Medição de produção ainda dependente de migração: **"pendente"**.
- [ ] **Guia**: `docs/estrutura.md` ≤ 150 linhas. Teste de **cinco tarefas típicas**: uma pessoa (ou assistente)
      que só leu o guia chega aos arquivos certos nas cinco, em ≤ 5 min de leitura (CS-011); o peso de
      contexto caiu ≥ 30% por área, ou há justificativa aprovada (CS-010).
- [ ] **README e CONTRIBUTING**: seguir só o README em um clone **limpo** (`git clone` em outra pasta) até o app
      abrir em `localhost:3000` (CS-012). `docs/decisions/` **intacto** (RF-026).
- [ ] **ADR 0016** escrito e referenciando o relatório.
- [ ] **Reversibilidade**: em `git worktree` descartável, `git revert --no-commit` de **três passos** (um de CI e
      um de banco ou tela, se existirem), cada um sozinho: lint, tipos e unitários seguem verdes e os outros
      commits intactos (CS-008). Apagar a cópia depois.
- [ ] **Proteções**: pgTAP e integração rodaram **inteiros** no CI final; `verificar` obrigatório; fluxo de
      migrações com aprovação manual intocado (CS-005, CS-006, RF-018).
- [ ] `package.json` e `package-lock.json` sem dependência nova; **0** dependências comprovadamente sem uso
      remanescentes (CS-009).

## 6. Mapa: história da spec → onde conferir

| História | Conferir em |
|----------|-------------|
| 1. Linha de base e relatório | itens 1 e 2 |
| 2. Aprovação dos achados | item 3 |
| 3. Telas e banco mais rápidos | item 4 (passos de desempenho e de banco) |
| 4. Verificações mais rápidas | item 4 (passos de CI) e a lista de conferência do PR |
| 5. Código mais enxuto | item 4 (comprovação de "sem uso"; seção 7 do relatório) |
| 6. Mapa e documentação | item 5 (guia, README, ADR) |
| 7. Comparação antes e depois | item 5 (`comparar.ts`, cinco áreas, plano gratuito) |
