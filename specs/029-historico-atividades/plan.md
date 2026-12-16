# Plano de Implementação: Histórico de atividades

**Branch**: `029-historico-atividades` | **Data**: 2026-12-16 | **Especificação**: [spec.md](spec.md)

## Resumo

O histórico nasce **no banco**, não nas telas: um **gatilho genérico** em cada tabela de conteúdo e de configuração grava o registro **na mesma transação** da ação (se o registro falha, a ação desfaz, RF-007) e vale também para acesso direto à API. O autor vem do login do banco (`auth.uid()`; vazio = "Sistema"), a hora é `now()` do servidor, e o antes/depois vem da comparação linha a linha, com colunas sensíveis só marcadas como "alterou". A tabela do histórico **não tem permissão para ninguém** (leitura só por funções que aplicam admin/líder), e um gatilho de bloqueio impede alterar, apagar ou truncar, **inclusive pelo `service_role`**; só duas funções de manutenção (limpeza de 24 meses e anonimização na exclusão de conta) passam, por pertencerem a um papel de banco dedicado.

Por cima: a tela **Histórico de atividades** (`/historico`, lista por dia, detalhe, filtros combináveis pelo endereço, paginação por cursor), o botão **"Ver histórico deste item"** nas gestões, a **planilha CSV** (só administradores, o download vira registro), a seção do histórico em **Meus dados**, a **página de privacidade** e uma **verificação automática de cobertura** (`src/lib/historico/cobertura.ts` × catálogo do banco) que falha se uma tabela nova não for coberta nem justificada.

Decisões e alternativas em [research.md](research.md); modelo em [data-model.md](data-model.md); contratos em [contracts/](contracts/); ADR 0039.

## Contexto Técnico

**Linguagem/Versão**: TypeScript, Next.js 16 (App Router; `params` e `searchParams` são Promises), React 19; SQL/PL/pgSQL no Postgres do Supabase.
**Dependências principais**: as de sempre; **nenhuma biblioteca nova**. Extensões do Postgres já incluídas no plano gratuito do Supabase: `unaccent` e `pg_trgm` (busca por texto do item sem acento), `pg_cron` (já usada na 015).
**Armazenamento**: uma tabela nova `historico_atividades` (só acrescenta); a cobertura não vira tabela: mora no repositório e nos argumentos dos gatilhos. Estimativa: ≤ 300 B por registro útil e ≈ 50 a 200 registros por dia, ou seja, < 25 MB em 24 meses, dentro dos 500 MB gratuitos.
**Testes**: pgTAP (estrutura, imutabilidade, autor, atomicidade, privacidade, acesso, cursor/filtros, anonimização, limpeza), integração pela API (cada papel; tentativa de alterar/apagar/criar pelo `service_role` e por administrador; varredura de privacidade), Vitest (frase, rótulos, filtros, CSV, dispositivo, cobertura), Playwright e2e no build de produção (admin, líder, participante; celular e computador). Conceitos explicados abaixo.
**Plataforma**: PWA responsivo; celular primeiro.
**Tipo de projeto**: aplicação web única.
**Metas**: primeira página < 2 s com 50 mil registros; custo extra por ação gravada < 0,3 s (um `INSERT` por ação); nenhuma consulta extra nas telas que não são o histórico.
**Restrições**: nenhuma largura de contêiner fora de `padroes/` e `casco/`; nenhum `loading.tsx` (ADR 0032); só tokens de cor; **migração aplicada nunca se edita** (todas novas); o histórico não guarda IP, texto do navegador, valor de telefone, sexo, senha, código, chave, nem reação, presença, conclusão ou resposta de quiz.
**Escala**: ~65 tabelas classificadas (≈ 40 com gatilho), 7 migrações, 1 tela + detalhe, 1 rota de planilha, ~7 botões "Ver histórico deste item".

## Verificação da Constituição

| Princípio | Resultado |
|---|---|
| I. Usabilidade, mobile-first e computador | Atende: cartões e folha de filtros no celular; tabela com filtros fixos ao lado no computador; testes em 360 e 1280 px |
| II. Simplicidade | Atende com uma justificativa: o gatilho genérico configurado por argumentos evita ~40 funções iguais e vale também para acesso direto à API; a alternativa (chamar um registrador em cada ação do app) deixaria buracos (research D1) |
| III. Robustez | Atende: registro e ação na mesma transação; mensagem clara quando o registro falha; limites de tamanho do que se grava |
| IV. Testes | Atende: o histórico é segurança/permissão, então os testes vêm **antes ou junto**; testes de sabotagem (tentar quebrar cada regra) |
| V. Privacidade | Atende: finalidade declarada; entra em `registro.ts`, em `meus_dados()` e na página de privacidade **no mesmo PR**; só admin/líder leem; 24 meses; anonimização na exclusão de conta; valores sensíveis nunca gravados (varredura automática) |
| VI. Custo zero | Atende: Postgres do plano gratuito, < 25 MB; sem serviço novo |
| VII. Documentação | ADR 0039; `docs/estrutura.md`, `CONTRIBUTING.md`, `docs/navegacao-e-padroes.md` (item de menu e botão), `registro.ts`; relatório final |

Reavaliada após o desenho: sem violações. **Complexidade a justificar**: o papel de banco `historico_manutencao` (necessário para que só a limpeza e a anonimização consigam mexer em registros, sem depender de um segredo no app) e as extensões `unaccent`/`pg_trgm` (busca sem acento sobre o nome do item).

## Estrutura do Projeto

### Documentação

```text
specs/029-historico-atividades/
├── spec.md, plan.md, research.md, data-model.md, quickstart.md
├── contracts/banco-rpc.md              # funções, argumentos, erros, gatilho genérico
├── contracts/cobertura.md              # tabela × tratamento (registrada, no pai, não registrada + motivo)
├── contracts/matriz-permissoes.md      # quem lê, grava, altera; sabotagens
├── checklists/requirements.md
└── tasks.md                            # /speckit-tasks
```

### Código-fonte (o que muda)

```text
supabase/migrations/
  20261216130001_historico_tabela.sql       # extensões, papel historico_manutencao, tabela, índices, bloqueio de UPDATE/DELETE/TRUNCATE, sem permissões
  20261216130002_historico_gravar.sql       # historico_gravar (interna), historico_gatilho (genérico), historico_cobrir(...), modo lote
  20261216130003_historico_cobertura.sql    # aplica historico_cobrir a cada tabela, conforme contracts/cobertura.md
  20261216130004_historico_acoes.sql        # historico_registrar_entrada e historico_registrar_download_relatorio
  20261216130007_historico_consulta.sql     # exigir_acesso_historico, historico_listar, _detalhe, _inicio, _opcoes, _exportar
  20261216130005_historico_privacidade.sql  # anonimização em perfis, limpeza de 24 meses (pg_cron), meus_dados() com "atividades"
  20261216130006_historico_lotes.sql        # RPCs em lote (geração de escalas, estudos/quiz salvos) com resumo único
supabase/tests/179…18x_historico_*.test.sql

src/lib/historico/   tipos.ts, cobertura.ts, rotulos.ts, frase.ts, filtro.ts, consultas.ts, csv.ts, dispositivo.ts, erros.ts, acesso.ts
src/app/(app)/historico/            page.tsx (lista), [id]/page.tsx (detalhe), planilha/route.ts, acoes.ts (entrada)
src/components/historico/           ListaDoHistorico, CartaoDeAtividade, TabelaDoHistorico, FiltrosDoHistorico, FolhaDeFiltros, DetalheDaAtividade, BotaoHistoricoDoItem
src/lib/navegacao/definicao.ts      # item de menu, rota, esqueleto
src/lib/auth/permissoes.ts          # /historico: quem decide
src/lib/meus-dados/                 # registro.ts (nova tabela), secoes.ts, documento.ts (seção "Atividades")
src/app/(legal)/privacidade/        # texto
tests/unit/historico/, tests/integration/historico-*.test.ts, tests/e2e/historico-*.spec.ts
.github/mapa-de-areas.json          # área "historico"
CONTRIBUTING.md, docs/estrutura.md, docs/decisions/0039-historico-de-atividades.md
```

**Decisão de estrutura**: a regra mora no banco; `src/lib/historico/` só **lê, filtra e escreve a frase** em português. `cobertura.ts` é a lista única no repositório (como `registro.ts`) e é conferida contra o catálogo e contra os argumentos reais dos gatilhos.

## Conceitos de teste (para quem está aprendendo)

- **pgTAP**: teste escrito em SQL que roda dentro do banco; aqui prova que o histórico não pode ser alterado e que cada papel vê só o que deve.
- **Teste de integração pela API**: entra como uma pessoa de verdade (administrador, líder, participante, `service_role`) e tenta a ação pelo mesmo caminho que um invasor usaria.
- **Teste de sabotagem**: de propósito tenta quebrar a regra (apagar um registro, gravar um registro falso) e exige que falhe; se passar, o teste avisa.
- **Teste de catálogo (cobertura)**: compara a lista do repositório com o que de fato existe no banco; falha se uma tabela nova não estiver coberta nem justificada.
- **Varredura de privacidade**: faz muitas ações com valores "armadilha" (telefone, senha, reação) e confere que nada disso aparece em nenhum registro.
- **e2e**: o navegador de teste abre as telas em celular e computador e faz o que uma pessoa faria.

## Ordem de entrega

1. Banco: tabela, bloqueio, gravação, cobertura (com pgTAP junto).
2. Leitura (funções) e acesso, privacidade (anonimização, limpeza, Meus dados).
3. Biblioteca TypeScript, tela e detalhe, filtros, botões de item, planilha, entrada no app.
4. Cobertura no repositório, docs, e2e, privacidade, ajustes de mapa de áreas.
