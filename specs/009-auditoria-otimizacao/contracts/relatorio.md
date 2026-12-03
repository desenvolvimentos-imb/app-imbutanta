# Contrato: Relatório de auditoria, ficha de achado e aprovação

**Plano**: [../plan.md](../plan.md) | **Pesquisa**: decisões 1, 2 e 17 em [../research.md](../research.md) |
**Modelo**: [../data-model.md](../data-model.md)

Define **a estrutura de `docs/auditoria/relatorio.md`**, **a ficha de cada achado** e **como o mantenedor
aprova**. O objetivo é que dois relatórios de duas pessoas (ou de duas auditorias) tenham o mesmo formato, e
que o portão seja verificável (RF-004, RF-013, RF-029).

## 1. Estrutura do relatório

```text
# Relatório de auditoria: <data>

## 1. Resumo               # 10 linhas: o que se descobriu, o que se propõe, o que ficou de fora
## 2. Método               # perfil de medição, massa fictícia, ambientes, limites do método
## 3. Linha de base        # tabelas por área (geradas de linha-de-base.json)
## 4. Achados              # uma ficha por achado, agrupadas por área (item 2)
## 5. Tabela de decisões   # uma linha por achado; completada no portão (item 3)
## 6. Passos executados    # Fase B: por passo, o que foi feito e provado (item 4)
## 7. Testes removidos ou unificados   # "nenhum" quando for o caso
## 8. Limites dos planos gratuitos      # causa, opções de custo zero, decisão do mantenedor
## 9. Comparação antes e depois         # Fase C: tabela de comparar.ts + por área
```

**Regras**: pt-BR; **só dados fictícios**; seções sem conteúdo dizem "nenhum", não somem; cada número cita o `id`
de medição de onde veio; sem nomes de pessoas além de "Pessoa NN" e contas `@teste.local`.

## 2. Ficha de achado

```markdown
### DES-01 — <título em uma frase>

- **Área**: desempenho | banco | código | verificações | contexto
- **Causa**: código | plano gratuito   (critério: <como se separou>)
- **Evidência**: <ids de medição, ou exemplo com caminho:linhas>
- **Impacto estimado**: <número e unidade>, por exemplo "−3 chamadas seguidas na tela inicial (≈ −120 ms com 40 ms por chamada)"
- **Risco**: baixo | médio | alto — <qual regra, permissão ou teste está perto>
- **Proposta**: <o que seria feito, em uma ou duas frases, sem código>
- **Decisão proposta**: corrigir agora | adiar | não corrigir — <motivo>
- **Decisão final**: <preenchida no portão> (<data>)
- **Condição de revisão**: <só para adiar/não corrigir, quando fizer sentido>
```

**Regras de validade da ficha**:

1. **Evidência obrigatória.** Sem medição ou exemplo concreto, a decisão proposta **não** pode ser "corrigir
   agora" (RF-004).
2. **Impacto em número**, com unidade (tempo, bytes, chamadas, linhas, linhas lidas ou, para contexto, linhas
   que deixam de ser lidas). "Melhora a leitura" sozinho não vale.
3. **Risco com razão.** "Alto" cita a regra de acesso, a permissão, o teste crítico ou a migração em produção
   que está perto.
4. **Achado de desempenho ou de verificações** declara a **causa** (`código` ou `plano gratuito`) e **como** foi
   separada. Se for do plano gratuito, a decisão proposta é **não corrigir no código**, e a ficha vai também
   para a seção 8 (limites), com as opções de custo zero e a decisão do mantenedor.
5. **Achado que enfraqueceria uma regra de acesso ou um teste de regra crítica** tem decisão proposta "não
   corrigir", com o motivo (ganho de velocidade não justifica).
6. **IDs**: prefixo da área (`DES`, `BD`, `COD`, `CI`, `CTX`) + número sequencial; **nunca reutilizado**, mesmo
   que o achado seja retirado.

## 3. Tabela de decisões e o portão

```markdown
| ID | Área | Resumo | Impacto | Risco | Proposta | Decisão final | Data |
|----|------|--------|---------|-------|----------|---------------|------|
| DES-01 | desempenho | … | −120 ms | baixo | corrigir agora | corrigir agora | 2026-12-05 |
```

**Como o mantenedor aprova**: revisa o relatório (no chat ou no PR em rascunho) e responde de uma destas
formas: (a) "aprovo todas as propostas"; (b) uma lista de trocas por ID ("DES-03: adiar; CI-02: corrigir agora");
(c) comentários por achado. Quem implementa **grava a decisão final e a data** na tabela e **só então**
escreve os passos da Fase B no `tasks.md`. **Sem a coluna "Decisão final" preenchida, a Fase B não começa**
(RF-013).

**O que o portão NÃO decide por padrão**: mudança em configuração fora do repositório (conta ou plano de
serviço): fica na seção 8 e exige decisão explícita à parte.

## 4. Passos executados (Fase B)

```markdown
### Passo CI-01 — <título> (commit <hash curto>)

- **Achado**: CI-01
- **Verificação**: lint ✔ · tipos ✔ · unitários ✔ · pgTAP ✔ · integração ✔ · e2e ✔ · caracterização igual
- **Antes → depois**: `ci.etapa.e2e` 754 s → 420 s (faixas: 740–770 s → 410–435 s)   ← valores ilustrativos
- **Reversível**: sim
- **Observações**: <se algo ficou de fora, em uma linha>
```

**Regras**: um passo por ficha; só entra aqui depois de **verificado**; "sem ganho medido" é um resultado
**válido** e fica registrado; passo desfeito vira nota ("revertido: motivo") na ficha do achado.

## 5. Testes removidos ou unificados

```markdown
| Teste removido/unificado | Regra que cobria | Teste que continua cobrindo | Commit |
|--------------------------|------------------|-----------------------------|--------|
```

Só entra aqui o que for **duplicata exata** (mesma regra, mesmo nível, mesmo dado) **dentro do mesmo grupo**.
Camadas diferentes (banco, API, tela) **não** são duplicata. Sem remoção: "nenhum".

## 6. Comparação final (Fase C)

Tabela gerada por `comparar.ts` para: tempo de carregamento por tela, consultas por tela, tempo total e por
etapa das verificações, tamanho do código, dependências e peso de contexto das áreas principais. Para
**cada uma das cinco áreas**, três linhas obrigatórias: **melhorou**, **não melhorou** e **por quê**
(RF-029). Medição que só existe em produção e ainda **não** foi refeita (por exemplo, depois de uma migração
aguardando aprovação manual) aparece como **"pendente"**, com o que falta.
