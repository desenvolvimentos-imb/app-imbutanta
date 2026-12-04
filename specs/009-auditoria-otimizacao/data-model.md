# Modelo de Dados: Auditoria e Otimização do Projeto

**Data**: 2026-12-03 | **Plano**: [plan.md](plan.md) | **Spec**: [spec.md](spec.md)

Esta funcionalidade **não cria tabelas nem colunas no banco**. Os "dados" são **documentos e arquivos do
repositório**: o relatório (Markdown), as medições (JSON) e o guia (Markdown). Este modelo descreve **o que cada
um contém, como se relacionam e quais regras de validade** valem, para que o relatório seja comparável entre
quem o escreve e entre a medição de antes e a de depois.

O formato exato dos arquivos está em [contracts/relatorio.md](contracts/relatorio.md) e
[contracts/medicoes.md](contracts/medicoes.md).

> **Banco**: se um achado de índice ou de política for aprovado, ele entra como **migração nova**
> (`supabase/migrations/<data>_<nome>.sql`), descrita no próprio achado. Nenhuma migração existente é editada
> (RF-020). Não há migração prevista hoje: só a Fase A diz se haverá.

## Visão geral

```text
Relatório de auditoria (1)
 ├── Perfil de medição (1)         # o "mesmo método", gravado uma vez
 ├── Medição (N)                   # antes e depois, por tela/etapa/área
 ├── Achado (N)                    # cada um aponta para as medições que o provam
 │    └── Passo de correção (0..1) # só se aprovado "corrigir agora"
 └── Comparação (1)                # Fase C: antes × depois, por área

Guia de estrutura (1)              # docs/estrutura.md, independente do relatório
Registro de decisão (1)            # docs/decisions/0016-…, aponta para o relatório
```

## Entidades

### 1. Relatório de auditoria

Documento único e versionado: `docs/auditoria/relatorio.md` (RF-001, RF-003).

| Parte | Conteúdo | Quando |
|-------|----------|--------|
| Método | o perfil de medição, a massa fictícia, o que foi (e o que não foi) medido em cada ambiente, os limites do método | Fase A |
| Linha de base | tabelas por área, geradas de `linha-de-base.json` | Fase A |
| Achados | uma ficha por achado (entidade 3) | Fase A |
| Tabela de decisões | ID, área, resumo, decisão proposta, **decisão final**, **data** | Fase A; completada no portão |
| Passos executados | por passo: ID do achado, commit, antes/depois, testes que rodaram | Fase B |
| Testes removidos ou unificados | por teste: regra que cobria e teste que a mantém (vazio se nenhum) | Fase B |
| Comparação | antes × depois, e por área: melhorou, não melhorou e por quê | Fase C |
| Limites dos planos gratuitos | causa, opções dentro do custo zero, decisão do mantenedor (RF-030) | Fases A e C |

**Regras**: só dados fictícios (RF-031); cada número aponta para o JSON de onde veio; seções vazias dizem
"nenhum" (não são omitidas).

### 2. Medição

Um valor registrado com o método que o produziu. Mora em `docs/auditoria/medicoes/*.json`
([contracts/medicoes.md](contracts/medicoes.md)). Há **uma "antes" e uma "depois"** para cada medição.

| Campo | Significado |
|-------|-------------|
| `id` | identificador estável, **igual** na linha de base e no final (é o que permite comparar). Ex.: `tela.inicio.fria`, `ci.etapa.e2e`, `contexto.tarefa.escalas` |
| `area` | `desempenho`, `banco`, `codigo`, `verificacoes` ou `contexto` |
| `valor` | mediana das repetições |
| `unidade` | `ms`, `bytes`, `chamadas`, `s`, `linhas`, `arquivos`, `dependencias`, `tokens-estimados` |
| `repeticoes` | quantas vezes foi medido (≥ 5 para tempo; contagens exatas usam 1 e `exata: true`) |
| `faixa` | `{ min, max }` das repetições |
| `ambiente` | `local-producao`, `producao`, `desenvolvimento`, `repositorio` ou `github` |
| `exata` | `true` para contagens (consultas, linhas, dependências) que não variam |

**Regras de validade**: tempo e bytes de tela só valem com ≥ 5 repetições e com `faixa` (RF-002); a diferença
entre antes e depois só é **melhoria** se maior que a faixa do antes **e** da faixa do depois; `comparar.ts`
**recusa** juntar medições de perfis diferentes (a comparação seria inválida); o primeiro acesso após
inatividade (`fria`) **nunca** é misturado com os acessos seguintes (`quente`) (RF-006).

#### Tipos de medição por área

| Área | O que se mede (resumo; detalhes em `medicoes.md`) |
|------|----------------------------------------------------|
| Desempenho | por tela principal (início, escalas, disponibilidade, Louvor, informativos, página pública, entrada): TTFB, FCP, LCP, carga; nº de requisições e bytes (com JS à parte); chamadas ao Supabase (total, por tipo, sequenciais, repetidas) |
| Banco | por consulta de tela: tempo e linhas lidas no `EXPLAIN`; tabelas com varredura completa; políticas que chamam função por linha |
| Código | linhas e bytes por área; nº de dependências (produção e desenvolvimento); maiores arquivos; trechos duplicados e itens sem uso (pistas e comprovados) |
| Verificações | tempo total e por etapa; espera; tempo por grupo de testes; falhas intermitentes; execuções repetidas; minutos por mês |
| Contexto | por tarefa típica: arquivos, linhas, bytes e tokens estimados do caminho de leitura, antes e depois |

### 3. Achado

Ponto de excesso ou lentidão com evidência. Uma **ficha** no relatório ([contracts/relatorio.md](contracts/relatorio.md)).

| Campo | Regra |
|-------|-------|
| `id` | `DES-nn`, `BD-nn`, `COD-nn`, `CI-nn` ou `CTX-nn` (prefixo da área; número sequencial; **nunca reutilizado**) |
| `area` | uma das cinco |
| `titulo` | uma frase, em pt-BR, sem jargão desnecessário |
| `evidencia` | **obrigatória**: id(s) de medição, ou exemplo concreto com o caminho do arquivo e as linhas. Sem evidência, o achado **não** pode ter decisão "corrigir agora" (RF-004) |
| `impacto` | ganho estimado **em número** (tempo, bytes, chamadas, linhas, linhas lidas), com a unidade |
| `risco` | `baixo`, `medio` ou `alto`, **com a razão** (qual regra, permissão ou teste está perto) |
| `causa` | `codigo` ou `plano-gratuito` (para os de desempenho e de verificações), com o critério usado (RF-006) |
| `decisao_proposta` | `corrigir-agora`, `adiar` ou `nao-corrigir`, **com o motivo** |
| `decisao_final` | preenchida **no portão**; igual à proposta ou trocada pelo mantenedor |
| `data_decisao` | data em que o mantenedor decidiu |
| `condicao_de_revisao` | para `adiar` (e, quando fizer sentido, `nao-corrigir`): o que faria reavaliar |

**Estados de um achado**:

```text
proposto ──(portão)──► corrigir-agora ──► executado ──► verificado
                  ├──► adiar            └──(teste falha)──► revertido ──► refeito ou nao-corrigir
                  └──► nao-corrigir
```

- `executado` → `verificado` exige o passo concluído **com os testes do passo passando** e a medição de depois.
- Um passo que falha é **desfeito ou refeito**; nenhum teste é alterado só para ele passar, **exceto** unificação de
  duplicata exata, registrada (RF-016).
- Um achado `adiar` ou `nao-corrigir` é um resultado **válido** da auditoria (spec, casos limite).

### 4. Passo de correção

Uma correção aprovada, pequena e independente, com **commit próprio** (RF-014). Não é um arquivo: é um commit
descrito no relatório.

| Campo | Regra |
|-------|-------|
| `achado` | o ID do achado que o originou (1 passo ↔ 1 achado, salvo dependência declarada) |
| `commit` | hash curto; mensagem em Conventional Commits pt-BR com o ID (`perf(DES-01): …`) |
| `verificacao` | lista dos conjuntos de teste que rodaram e o resultado ([contracts/protecoes-inalteraveis.md](contracts/protecoes-inalteraveis.md)) |
| `antes` / `depois` | as medições do achado, com faixa |
| `caracterizacao` | `igual`, `diferente` (e então o passo não prossegue) ou `nao-se-aplica` |
| `reversivel` | `sim` (desfazer só este commit deixa o resto intacto e passando) ou `depende-de: <ID>` |

**Regras**: nenhuma regra de negócio, permissão, texto ou fluxo muda (RF-015); migração só nova e compatível com o
código anterior (RF-020); um passo que toque regra de acesso reaproveita os testes de acesso existentes e
acrescenta novos se necessário (RF-019).

### 5. Perfil de medição

O "mesmo método" gravado **uma vez** em cada JSON: dispositivo (`Pixel 7`), rede (1,6 Mbps de descida, 750 kbps
de subida, 150 ms de ida e volta), fator de CPU (4×), versão do Node, do Next, do Playwright e do Supabase CLI,
tamanho da massa fictícia (pessoas, ministérios, escalas, informativos) e a data. Duas medições com perfis
diferentes **não se comparam** (`comparar.ts` recusa).

### 6. Área e tarefa típica (definições do peso de contexto)

Definidas **uma vez**, em `scripts/auditoria/lib/`, e usadas nas duas medições:

| Entidade | Conteúdo |
|----------|----------|
| **Área** | nome (login e papéis, ministérios, escalas, disponibilidade, Louvor, informativos, página pública, banco, CI) e os caminhos que a compõem (código, testes, migrações, especificação) |
| **Tarefa típica** | nome (as cinco do item 11 da pesquisa), a área e a lista de arquivos que compõem o **caminho de leitura "antes"** (sem mapa) e o **caminho "depois"** (guia + o que o guia manda ler) |

### 7. Guia de estrutura

`docs/estrutura.md`, ≤ 150 linhas ([research.md, decisão 12](research.md)). Não tem estado; tem **seções fixas**:
mapa de pastas; por área; "para esta tarefa, leia isto"; "o que NÃO precisa ler"; constituição, ADRs e fluxo.

**Regra de validade**: toda tarefa típica do item 6 deve ser **resolvida só com o guia** (teste CS-011): quem
usa o guia chega aos arquivos certos sem procurar no repositório inteiro.

### 8. Registro de decisão

`docs/decisions/0016-auditoria-e-otimizacao.md`, com **Data, Situação, Origem, Contexto, Decisão e
Consequências** (o formato das ADRs 0001 a 0015). Aponta para o relatório (fonte dos números) e lista os passos
executados e os "não corrigir" (RF-027).

## Regras de integridade entre os documentos

- Cada **achado** aponta para ≥ 1 **medição** ou um exemplo com caminho e linhas; cada **passo** aponta para um
  **achado**; cada achado `corrigir-agora` aprovado termina com um **passo** (ou com `revertido` e o motivo).
- Os **mesmos IDs de medição** existem em `linha-de-base.json` e em `final.json` (uma medição que só existe no
  "antes" é registrada como "não repetida" com o motivo).
- O **relatório** e o **ADR** não contradizem os JSON: números do relatório vêm de `comparar.ts`, não de
  digitação.
- Nenhum documento desta funcionalidade contém **nome real** de membro (RF-031, CS-016).
