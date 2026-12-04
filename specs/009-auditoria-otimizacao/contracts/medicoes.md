# Contrato: Método e formato das medições

**Plano**: [../plan.md](../plan.md) | **Pesquisa**: decisões 3, 4, 5, 6, 8 e 11 em [../research.md](../research.md) |
**Modelo**: [../data-model.md](../data-model.md)

Este contrato fixa **o que se mede, com que método e em que formato**, para que a medição de **antes** e a de
**depois** sejam comparáveis (RF-002, RF-028). Quem alterar o método **invalida** a comparação: o `comparar.ts`
recusa juntar medições de perfis diferentes.

> Todos os valores nos exemplos abaixo são **ilustrativos e fictícios**. Os números reais saem da Fase A.

## 1. Perfil de medição (gravado em cada JSON)

```json
{
  "perfil": {
    "dispositivo": "Pixel 7",
    "rede": { "descidaKbps": 1600, "subidaKbps": 750, "latenciaMs": 150 },
    "cpu": 4,
    "repeticoes": 5,
    "node": "22.x", "next": "16.4.6", "playwright": "1.65.1", "supabaseCli": "3.2.0",
    "massa": { "pessoas": 200, "ministerios": 8, "escalas": 220, "informativos": 100 },
    "data": "2026-12-04"
  }
}
```

- O perfil é **o mesmo** na linha de base e no final. Se o Playwright ou o Next forem atualizados no meio do
  caminho, o relatório **registra** e decide se refaz a linha de base.
- **Repetições**: ≥ 5 por tela e por etapa. A faixa é `{min, max}` das repetições; o valor é a **mediana**.
- **Melhoria só conta** se a diferença entre as medianas for **maior que as duas faixas**; caso contrário o
  relatório escreve "sem ganho medido".

## 2. Telas principais: o que se mede e em qual rota

| `tela` | Rota medida | Quem entra | Ambiente(s) |
|--------|-------------|------------|-------------|
| `inicio` | `/inicio` | membro e administrador (seed) | local |
| `escalas` | `/minhas-escalas` (membro) e `/ministerios/<id>/escalas` (líder) | membro e líder | local |
| `disponibilidade` | `/disponibilidade` | membro | local |
| `louvor` | `/ministerios/<id>/louvor` | líder do Louvor | local |
| `informativos` | `/informativos` | membro | local |
| `publica` | `/informativos-publicos` | visitante | **local e produção** |
| `entrada` | `/entrar` | visitante | **local e produção** |

**Por tela**, para os estados `fria` (primeiro acesso: servidor recém-iniciado, ou, em produção, ≥ 15 min sem
acesso) e `quente` (acessos seguintes):

| Métrica | Unidade | Origem |
|---------|---------|--------|
| `ttfb` | ms | `PerformanceNavigationTiming.responseStart` |
| `fcp` | ms | `PerformanceObserver` (`first-contentful-paint`) |
| `lcp` | ms | `PerformanceObserver` (`largest-contentful-paint`) |
| `carga` | ms | `loadEventEnd` |
| `requisicoes` | nº | requisições do navegador até a carga |
| `bytes` | bytes | transferência total; `bytesJs` à parte |
| `chamadas.total`, `.auth`, `.tabelas`, `.funcoes` | nº | registrador do servidor (item 4) |
| `chamadas.sequenciais` | nº | profundidade sequencial (item 4) |
| `chamadas.repetidas` | nº | mesma chamada mais de uma vez na mesma requisição |

**Sobre o ambiente `local`**: servidor de **produção** (`next build` + `next start`), **servidor de desenvolvimento
parado** (compartilham `.next`), Supabase local com a **massa fictícia**, sem outra tarefa pesada rodando. A
latência do banco local é ~0: a **distância** só aparece no ambiente `producao`.

**Sobre o ambiente `producao`**: apenas `publica` e `entrada` (sem login). **Nunca** conta ou dado real; no máximo
~7 acessos por tela por sessão de medição; **nunca** provocar de propósito pausa por inatividade.

**Modelo de estimativa** (só para telas com login; declarado como **estimativa**, nunca como medição):

```text
tempo estimado em produção ≈ tempo local + chamadas.sequenciais × latência por chamada
                                           (latência = diferença produção − local da página pública, por chamada)
```

## 3. Banco (por consulta de tela)

Com a massa fictícia, como papel `authenticated` e usuário simulado (administrador, líder, membro):

| Medição | Unidade |
|---------|---------|
| `banco.<tela>.<consulta>.tempo` (`EXPLAIN ANALYZE`) | ms |
| `banco.<tela>.<consulta>.linhasLidas` | nº |
| `banco.varreduras` (tabelas com varredura completa relevante) | lista |
| `banco.politicas.funcaoPorLinha` (políticas cuja função roda por linha) | lista |

## 4. Registrador de chamadas ao Supabase

`scripts/auditoria/contar-chamadas.cjs`, carregado **só durante a medição**
(`NODE_OPTIONS="--require ./scripts/auditoria/contar-chamadas.cjs" npm run start`). Para cada chamada:
`{ metodo, caminho, inicio, fim }`, gravado em um arquivo da pasta temporária, **sem corpo e sem cabeçalhos**
(nenhum token entra no registro). Derivados por tela:

- `auth` = chamadas em `/auth/v1/…`; `tabelas` = `/rest/v1/<tabela>`; `funcoes` = `/rest/v1/rpc/<nome>`.
- `sequenciais` = maior **cadeia** de chamadas sem sobreposição de tempo (uma começa depois de a anterior
  terminar), dentro de **uma** requisição de página.
- `repetidas` = chamadas com o mesmo método, caminho **e** consulta (parâmetros), mais de uma vez na requisição.

**Plano B** se a pré-carga não funcionar no Next 16: conferir pelos logs do gateway local; só em último caso
instrumentar `src/lib/supabase/server.ts`, **temporariamente e revertido antes do commit** (RF-001).

## 5. Código e dependências

| Medição | Unidade | Origem |
|---------|---------|--------|
| `codigo.<area>.linhas` / `.bytes` | linhas, bytes | `medir-tamanho.ts` (`src/`, `tests/`, `supabase/`, `scripts/`, `docs/`, `specs/`) |
| `codigo.dependencias.producao` / `.desenvolvimento` | nº | `package.json` |
| `codigo.maioresArquivos` | lista (caminho, linhas) | `medir-tamanho.ts` |
| `codigo.pistas.duplicacao` / `.semUso` | lista | `npx jscpd`, `npx knip` (efêmeros) |
| `codigo.pacotes.primeiroCarregamento` | bytes | `next analyze` |

As **pistas** (`duplicacao`, `semUso`) **não** são achados: só viram achado depois da leitura e, para remoção, da
comprovação (RF-022; pesquisa, decisão 7).

## 6. Verificações automáticas

Origem: `scripts/auditoria/historico-ci.ts` (`gh`, só-leitura). Janela: **últimas 20 execuções verdes** do fluxo
"CI" (ou todas, se menos) e as do fluxo "Migrações" à parte.

| Medição | Unidade |
|---------|---------|
| `ci.total` (job `verificar`) | s |
| `ci.espera` (criação → início) | s |
| `ci.etapa.<nome>` (`npm-ci`, `lint`, `tipos`, `unitarios`, `supabase-start`, `pgtap`, `integracao`, `navegador`, `e2e`) | s |
| `ci.grupo.<unitarios\|pgtap\|integracao\|e2e>.participacao` | % do total |
| `ci.intermitencia.taxa` (falhas do teste ou do ambiente que passaram ao reexecutar ÷ execuções) | % |
| `ci.intermitencia.causas` | lista (do teste, do ambiente) |
| `ci.repetidas` (mesmo conteúdo verificado mais de uma vez) | nº |
| `ci.minutos.<mes>` (por job arredondado ao minuto) | min |
| `ci.minutos.limiteAplicavel` | `sim` / `nao` / `a-confirmar` (+ a fonte) |

Só números, nomes de etapa e identificadores de execução: **nada** de mensagem de commit ou de pessoas.
O histórico do GitHub é limitado no tempo: ler e gravar **já na Fase A**.

## 7. Peso de contexto

Origem: `medir-tamanho.ts` com as **áreas** e as **cinco tarefas típicas** de `scripts/auditoria/lib/`.

| Medição | Unidade |
|---------|---------|
| `contexto.tarefa.<nome>.antes` e `.depois` (`arquivos`, `linhas`, `bytes`, `tokensEstimados`) | nº |
| `contexto.guia.linhas` | nº (≤ 150) |

`tokensEstimados` = caracteres ÷ 4, **só para comparar**.

## 8. Formato dos arquivos

```json
{
  "perfil": { "...": "item 1" },
  "medicoes": [
    {
      "id": "tela.publica.quente.lcp",
      "area": "desempenho",
      "unidade": "ms",
      "ambiente": "local-producao",
      "valor": 1800,
      "faixa": { "min": 1700, "max": 1950 },
      "repeticoes": 5,
      "exata": false
    },
    {
      "id": "tela.inicio.quente.chamadas.sequenciais",
      "area": "desempenho",
      "unidade": "chamadas",
      "ambiente": "local-producao",
      "valor": 5,
      "repeticoes": 1,
      "exata": true
    }
  ]
}
```

- `linha-de-base.json` é gravado na **Fase A, antes de qualquer commit de correção**; `final.json` na **Fase C**,
  com o **mesmo** perfil e os **mesmos `id`**.
- `comparar.ts linha-de-base.json final.json` imprime a tabela do relatório e **recusa** perfis diferentes e `id`
  ausentes dos dois lados (marcando-os como "não repetida", com o motivo).
- Números do relatório vêm **desta** tabela, nunca de digitação.

## 9. O que os testes automatizados cobrem (e o que não)

Cobertos por **Vitest** (lógica pura, sem rede): mediana e faixa; recusa de perfis diferentes; comparação;
cadeia sequencial a partir de chamadas com início e fim; soma por área; classificação de intermitência;
arredondamento de minutos por job. **Não cobertos** (validados pelo quickstart): Playwright, `gh`, `psql`,
`next start`, `next analyze`.
