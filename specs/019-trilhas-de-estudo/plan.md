# Plano de Implementação: Trilhas de Estudo

**Branch**: `019-trilhas-de-estudo` | **Data**: 2026-12-09 | **Status**: Planejada | **Spec**: [spec.md](spec.md)

**Entrada**: Especificação em `specs/019-trilhas-de-estudo/spec.md`

## Resumo

Décima nona funcionalidade do app IM Butantã: a igreja e os ministérios organizam estudos **já existentes** em **trilhas** (caminhos ordenados de 1 a 30 passos). O leitor vê suas trilhas na aba **Trilhas** da área Estudos, o progresso
("3 de 6") **derivado das conclusões da 017**, o botão **Continuar** e um aviso na página do estudo. A administração destaca uma trilha da igreja como **Comece por aqui** na tela inicial (dispensável só no aparelho). A liderança vê
**apenas totais** (limiar de 5), nunca quem segue ou concluiu.

A stack **não muda** (Next.js 16 + Supabase + Vercel), **nenhuma dependência e nenhum serviço novo**. O padrão é o da 010 (acesso decidido no banco), da 011 (escrita só por funções) e da 017 (visões `security_invoker`, totais com limiar).

> **O centro do desenho é: (1) trilhas **não guardam nada sobre pessoas** (nem inscrição, nem lista, nem coluna de autoria); (2) nenhum título de estudo ilegível aparece em trilha, lista, aviso ou total; (3) só quem gerencia o escopo
> escreve, no banco.** O plano trata o **vazamento de título** (R1) e o **dado pessoal novo** (R2) como riscos principais.

Pontos centrais (detalhes em [research.md](research.md)):

- **2 tabelas de conteúdo** (D1): `trilhas` e `passos_trilha`; RLS fechada, leitura por `pode_ler_trilha`, **sem escrita direta**.
- **Escrita por 6 funções** (D6/D7) com **versão** para edição simultânea (`conflito_versao`, o formulário nunca perde o texto), escopo conferido no banco e limites (30 passos, 20 trilhas por escopo).
- **Progresso sem copiar regra de acesso** (D4): visões `security_invoker` sobre `estudos` e `conclusoes_estudo`; estudo em rascunho/arquivado/ministério perdido some e volta sozinho; nenhum conteúdo de estudo é lido.
- **Aviso no estudo** (D5): `trilhas_do_estudo()` com `row_number()`/`lead()` só entre os passos disponíveis.
- **Comece por aqui** (D7/D8): uma só marca (índice único parcial); dispensar por `localStorage` com assinatura `id:versao`, sem servidor.
- **Totais** (D9): `totais_conclusao_trilha` com o limiar da 017 e só `{suficiente:false}` abaixo dele.
- **Privacidade** (D11): classificar as tabelas como conteúdo da igreja; `meus_dados()` não muda; uma frase na página de privacidade.
- **Prova do acesso em três camadas** (pgTAP 154–160, API, e2e): regras **T1 a T14** e **6 sabotagens** ([contracts/matriz-permissoes.md](contracts/matriz-permissoes.md)).

## Contexto Técnico

**Linguagem/Versão**: TypeScript 5.x em Node.js 22 LTS; SQL (Postgres 17 do Supabase), igual às anteriores

**Dependências principais**: as da 001 a 018. **Nenhuma dependência nova.**

**Armazenamento**: Supabase Postgres: 2 tabelas novas (`trilhas`, `passos_trilha`), 1 tipo, 3 visões, 8 funções novas (ver [data-model.md](data-model.md)). **4 migrações novas** (`20261212120001` a `…0004`). `meus_dados()` **não** é redefinida.

**Testes**: Vitest (ordem subir/descer, textos, limites espelhados, assinatura de dispensar, registro de dados pessoais), pgTAP via `supabase test db` (154 a 160), Vitest com sessões reais (acesso pela API, concorrência),
Playwright (criar/publicar, seguir, aviso no estudo, Comece por aqui, totais, celular emulado, axe, teclado).

**Plataforma alvo**: navegadores móveis modernos e desktop; PWA

**Tipo de projeto**: aplicação web única (Next.js com o Supabase como backend)

**Metas de desempenho** (CS-008): a abertura de `/estudos` e de `/estudos/[id]` não passa de **+10%** do que era; a lista de trilhas é **uma** consulta à visão (contagens indexadas) e o aviso no estudo é **uma** chamada
(`trilhas_do_estudo`); nada lê blocos ou texto dos estudos.

**Restrições**: custo zero; pt-BR; WCAG AA; mobile-first (360 px sem rolagem lateral); nenhum dado novo de pessoa; nenhuma migração existente editada; sem nota, certificado, ranking ou inscrição.

**Escala/Escopo**: dezenas de trilhas, ≤ 30 passos cada: poucos milhares de linhas (< 1 MB). 7 telas novas (2 de leitura, 4 de gestão, mais a prévia), ~8 componentes novos, 4 telas existentes ajustadas (estudo, início, navegação, privacidade).

### Limites gratuitos e o que acontece ao ultrapassar (constituição VI)

Nenhum serviço novo; os limites da 001 continuam valendo.

| Serviço | Limite relevante | Impacto desta funcionalidade |
|---------|------------------|------------------------------|
| Supabase Postgres (500 MB) | espaço | 20 trilhas × (1 + 30 passos) por escopo, dezenas de escopos: < 1 MB |
| Supabase (saída, 5 GB/mês) | banda | respostas de poucos bytes (nomes, contagens, títulos) |
| Vercel Hobby | tempo das funções | 1 consulta leve por tela; o aviso no estudo é 1 chamada |

## Verificação da Constituição

*Portão: deve passar antes da Fase 0. Reavaliado após o design da Fase 1.*

| Princípio | Avaliação | Como o plano atende |
|-----------|-----------|---------------------|
| I. Mobile-first, PWA, pt-BR, WCAG AA | ✅ | Trilhas como aba de Estudos (3 toques), cartão em 1 toque; "Subir/Descer" no lugar de arrastar; botões ≥ 48 px; progresso com texto + símbolo e `role="progressbar"` com texto equivalente; computador com progresso e passos lado a lado; teclado e foco que acompanha o item movido; teste axe |
| II. Simplicidade e YAGNI | ✅ | 2 tabelas, sem contador materializado, sem inscrição, sem "despublicar" (não pedido); dispensar usa `localStorage`; sem biblioteca de arrastar |
| III. Robustez onde importa | ✅ | Versão otimista com aviso que preserva o texto; gravação atômica de dados e passos; publicação confere antes; falha de rede mostra erro e mantém o formulário |
| IV. Testes automatizados | ✅ | Permissões são área obrigatória: matriz, **T1 a T14**, **6 sabotagens**, concorrência; testes atuais rodam sem alteração (CS-010) |
| V. Privacidade/LGPD | ✅ | **Nenhum dado pessoal novo**; ninguém vê quem segue/concluiu; totais com limiar; dispensar só no aparelho; registro classificado e teste de varredura; frase na página de privacidade no mesmo PR |
| VI. Custo zero | ✅ | Nenhum serviço novo |
| VII. Documentação pt-BR | ✅ | ADR 0028; `docs/estrutura.md` (linha da área e tarefa "Trilhas"); matriz de permissões; comentários com o porquê |
| Migrações automatizadas (constituição 1.3.0) | ✅ | 4 migrações novas pelo `migracoes.yml`; nenhuma existente editada |
| Fluxo de branches | ✅ | Branch `019-trilhas-de-estudo` saiu de `develop` (já com a 018, PR #33). Nada em `main` |
| Fluxo Spec Kit | ✅ | specify → **plan** (este) → tasks → analyze → implement → converge → PR |

**Resultado do portão**: aprovado, sem violações e sem pontos abertos.

**Reavaliação pós-design (Fase 1)**: mantida a aprovação. Nenhuma peça fora do padrão.

## Estratégia de testes

Conceitos (para o mantenedor que está aprendendo, constituição IV), os mesmos da 011 e da 017:

- **pgTAP** testa dentro do banco **como cada pessoa** (papel e JWT do ator), nunca como dono do banco.
- **RLS não dá erro, ela some com as linhas**: cada negação tem **controle positivo**.
- **Teste do teste (sabotagem)**: estragar de propósito a regra (6 sabotagens) e ver o teste **ficar vermelho**.
- **Teste de igualdade**: trilha inexistente e trilha proibida devolvem o **mesmo erro**.
- **Teste de concorrência**: duas gravações com a mesma versão → uma passa, a outra recebe `conflito_versao`, sem perder dados.

Camadas: unitários (`tests/unit/trilhas-*.test.ts`), banco (`supabase/tests/154…160`), API (`tests/integration/trilhas-*.test.ts`), ponta a ponta (`tests/e2e/trilhas-*.spec.ts`).
**CI** (ADR 0027): nova área `trilhas` no mapa (`codigo` e `e2e`); `node scripts/ci/verificar-mapa.mjs`.

## Estrutura do código

```text
supabase/migrations/20261212120001_trilhas_tabelas.sql      # tipo, tabelas, RLS, pode_ler_trilha, limites
supabase/migrations/20261212120002_trilhas_escrita.sql      # salvar/publicar/arquivar/reativar/excluir, marcar_comece_por_aqui
supabase/migrations/20261212120003_trilhas_leitura.sql      # trilhas_leitura, passos_trilha_leitura/gestao, trilhas_do_estudo
supabase/migrations/20261212120004_trilhas_totais.sql       # totais_conclusao_trilha
supabase/tests/154…160_*.test.sql
src/lib/trilhas/{limites,validacao,erros,consultas,texto,ordem,dispensar}.ts
src/app/(app)/estudos/trilhas/{page.tsx,acoes.ts,[id]/page.tsx,gerenciar/…}
src/components/{ItemTrilha,ProgressoTrilha,ListaPassosTrilha,FormularioTrilha,SeletorEstudosTrilha,AcoesTrilha,TotaisTrilha,AvisoTrilhas,CartaoComecePorAqui}.tsx
docs/decisions/0028-trilhas-de-estudo.md · docs/estrutura.md · .github/mapa-de-areas.json
```

## Complexidade e riscos

| Risco | Como é tratado |
|-------|----------------|
| **R1** Título de estudo ilegível em trilha, aviso, lista ou total | Tudo parte de `estudos` pela RLS (`security_invoker`); o escopo é validado no banco; T3, T9, T10, S1, S3 |
| **R2** Dado pessoal novo (quem segue o caminho do batismo) | Nenhuma coluna de pessoa; progresso só derivado; dispensar só no aparelho; T13 e teste do registro |
| **R3** Escrita fora do escopo (tela ou API direta) | Funções conferem `pode_gerir_estudo` antes de tudo; sem permissão de escrita nas tabelas; T1, T7, S2, S6 |
| **R4** Edição simultânea perde texto | Versão otimista; erro tratado sem limpar o formulário; T6, S4 |
| **R5** Identificação por totais pequenos | Limiar de 5 com só `{suficiente:false}` abaixo; T12, S5 |
| **R6** Peso das telas | Visões sem blocos; índices; medição junto ao desempenho de estudos (CS-008) |
