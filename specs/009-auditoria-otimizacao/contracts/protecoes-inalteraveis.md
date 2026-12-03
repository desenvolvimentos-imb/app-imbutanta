# Contrato: Proteções que nenhum passo pode enfraquecer, e o modelo de passo

**Plano**: [../plan.md](../plan.md) | **Pesquisa**: decisões 9, 13 e 14 em [../research.md](../research.md) |
**Spec**: RF-014 a RF-024 em [../spec.md](../spec.md)

Este é o **contrato de segurança** da funcionalidade. Vale para **todo** passo da Fase B. Se um passo precisar
violar uma linha desta tabela, a decisão do achado é **"não corrigir"**, não "corrigir com exceção".

## 1. Invariantes (o que não muda)

| # | Invariante | Como se confere |
|---|-----------|-----------------|
| I1 | **Regras de acesso** (quem lê e quem altera cada informação) idênticas | pgTAP e integração **inteiros** passam **sem alteração**; nenhum teste de acesso é editado para passar; se o passo abre caso novo, acrescenta teste no **mesmo** passo |
| I2 | **Regras de negócio, textos da interface e fluxos** idênticos | testes ponta a ponta + **teste de caracterização** (item 4) |
| I3 | **Testes** só saem se forem **duplicata exata** do mesmo grupo | registro na seção 7 do relatório (regra + teste que a mantém) |
| I4 | **Escalas e acesso** (e **quiz**, quando existir) rodam **inteiros em toda verificação** | o `ci.yml` não tem condição alguma sobre pgTAP e integração |
| I5 | O **ponta a ponta** só é dispensado quando **todo** arquivo alterado está na lista de caminhos inofensivos (documentos); **na dúvida, roda** | condição **dentro** do job `verificar`, lista explícita, testada com um PR de exemplo só de documentos e outro com código |
| I6 | **Verificação completa obrigatória** em todo PR para `main` (publicação em produção) | nenhuma condição de dispensa vale para `main` |
| I7 | **Proteção da branch** mantida: PR obrigatório e **testes passando antes do merge**; o **nome** da verificação (`verificar`) e sua obrigatoriedade não mudam | o job final continua se chamando `verificar` e depende de **todos** os demais; conferir em *Settings → Branches* depois de qualquer mudança de CI |
| I8 | **Migrações em produção** continuam exigindo a **aprovação manual** (ambiente `producao`) e a concorrência por branch | `migracoes.yml` **intocado**, ou alterado só com revisão explícita deste item |
| I9 | **Migração aplicada nunca é editada**; mudanças de banco = migração **nova**, compatível com o código anterior | revisão do diff: nenhum arquivo existente em `supabase/migrations/` aparece como modificado |
| I10 | **Comentários de intenção e de porquê** mantidos (RF-021) | revisão do diff: o que sai são comentários que repetem a linha |
| I11 | **Dados reais fora do repositório** (ADR 0010); só fictícios (RF-031) | busca por nomes reais antes de cada commit de relatório/medição; `dados-locais/` nunca lido |
| I12 | **Custo zero** mantido | nenhum serviço, plano ou dependência nova |

## 2. Quem decide o que cada passo precisa rodar

| O passo tocou… | Roda, **no mínimo**, além de `lint`, `typecheck` e unitários |
|----------------|---------------------------------------------------------------|
| só documentos (`*.md`, `docs/`, `specs/`) | nada além do que o CI dispensa pela regra I5; `lint` do Markdown, se existir |
| `scripts/auditoria/` (instrumentos) | os unitários novos; o quickstart da medição |
| consulta, sessão ou tela (`src/`) | **ponta a ponta completo** + **teste de caracterização** (item 4) + pgTAP e integração se a consulta chama função do banco |
| regra de acesso (política, função, permissão) | **pgTAP e integração inteiros** + os testes de acesso do ponta a ponta + **teste novo** para qualquer caso novo (RF-019) |
| banco (índice, política, migração nova) | pgTAP e integração inteiros + `EXPLAIN` do antes e do depois + conferência de compatibilidade com o **código anterior** (rodar os testes do `develop` contra o banco migrado) |
| CI (`ci.yml`, `playwright.config.ts`) | o CI do PR, **duas execuções** seguidas, mesmo resultado e tempo coerente (plano, item 5) |
| dependência (`package.json`) | `npm ci`, build, **todos** os testes, e a comprovação de que não era usada (RF-022) |

Na dúvida sobre o que o passo tocou: **rodar tudo** (o custo de rodar a mais é minutos; o de não rodar pode ser
uma regra quebrada).

## 3. Modelo de passo (a "receita" que toda correção segue)

1. **Entrada**: achado com decisão final "corrigir agora" gravada e datada ([relatorio.md](relatorio.md), item 3).
2. **Antes de mexer**: confirmar a medição do achado (baseline ainda válida?) e, se for mexer em tela ou
   consulta, **gravar o texto das telas** (caracterização).
3. **Uma mudança só.** O diff contém **apenas** a correção do achado (sem "aproveitar para…").
4. **Verificar** conforme a tabela do item 2; registrar o resultado de cada conjunto.
5. **Medir** o achado com o mesmo método; comparar com a **faixa** (melhoria menor que a faixa = "sem ganho
   medido").
6. **Commit próprio**, em pt-BR, Conventional Commits, com o ID: `perf(DES-01): …`, `chore(CI-02): …`,
   `refactor(COD-03): …`, `docs(CTX-01): …`. Corpo: o quê e **por quê**, a medição e os testes que rodaram.
7. **Registrar** o passo no relatório (seção 6) **e** marcar o achado como `verificado` na tabela de decisões.
8. **Se algo falhar**: desfazer ou refazer o passo. **Nunca** alterar um teste só para fazê-lo passar
   (exceção: unificação de duplicata exata, registrada).

**Ordem dos passos**: aceleradores do CI primeiro; depois banco e telas; depois código; por último documentos.
Se um passo depender de outro, declarar `depende-de: <ID>`; se não puderem ser separados, são **um** passo,
explicado na ficha.

## 4. Teste de caracterização (nada mudou na tela)

- `medir-telas.ts --texto` grava, em `.auditoria-local/` (ignorada pelo git), o **texto visível** e os **endereços
  dos links** de cada tela principal, com a massa fictícia, para **administrador** e **membro**, com o relógio do
  navegador **fixo**.
- Roda **antes** do primeiro passo que mexa em consulta, sessão ou tela, e **depois de cada** passo desse tipo.
- **Qualquer diferença** interrompe o passo. Só se aceita ruído **excluído por nome** (por exemplo, um campo com
  hora atual), registrado no próprio script: nunca "ignorar o que mudar".
- Não entra no CI (aumentaria o tempo que se quer reduzir): vale por passo, local.

## 5. Mudanças de CI: cuidados específicos

1. **Uma mudança de CI por passo**, para poder desfazer sozinha.
2. **O job obrigatório continua único e com o mesmo nome** (`verificar`). Se o trabalho for dividido em jobs
   paralelos, `verificar` vira o job **final** que depende de **todos** (`needs`) e **falha se qualquer um
   falhar ou for pulado por engano**.
3. **Condições ficam dentro do job**, nunca em filtro de caminho do fluxo: um fluxo que não roda **nunca**
   reporta, e o PR obrigatório fica preso.
4. **Cache** só com chave que muda quando as dependências mudam; **resultado de teste nunca é reaproveitado**.
5. Valida-se no GitHub: PR em rascunho, **duas execuções seguidas**, e uma execução de PR **só de documentos**
   e outra com código, para provar a regra I5 nos dois lados.
6. Reverter é sempre `git revert` do commit do passo.

## 6. Reversibilidade comprovada (CS-008)

No fechamento, em **cópia de trabalho descartável** (`git worktree`), para **uma amostra de ao menos três
passos** (incluindo o de CI e um de banco ou de tela, se existirem): `git revert --no-commit <commit>`, rodar
`lint`, `typecheck` e unitários, e conferir que **os demais passos seguem intactos** (a lista de commits e o
diff dos outros não mudam). O resultado entra no relatório. A cópia descartável é apagada em seguida.

## 7. Lista de conferência do PR (para quem revisa)

- [ ] Nenhum arquivo existente de `supabase/migrations/` modificado.
- [ ] `migracoes.yml` intocado (ou item I8 revisado).
- [ ] Todo passo tem commit próprio, com o ID do achado, e ficha na seção 6 do relatório.
- [ ] Nenhum teste removido fora da seção 7 do relatório.
- [ ] pgTAP e integração rodaram **inteiros** no CI do PR.
- [ ] A verificação `verificar` continua obrigatória e com o mesmo nome (conferido nas configurações da branch).
- [ ] Relatório, JSON e ADR só com dados fictícios (busca por nomes reais feita).
- [ ] `package.json` e `package-lock.json` sem dependência nova (ou sem dependência a mais).
