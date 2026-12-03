# Matriz de Acesso Público e Plano de Testes

**Data**: 2026-12-03 | **Plano**: [../plan.md](../plan.md) | **Contratos**: [banco-rpc.md](banco-rpc.md), [rotas.md](rotas.md)

Este documento é a **prova do requisito**: *a regra de acesso sem login é a mais restrita possível e não abre
leitura geral nas tabelas existentes*. A matriz diz o resultado esperado de **cada célula** **antes** do código
(os testes são escritos a partir dela). Segue o estilo da matriz da 007
([`matriz-permissoes.md`](../../007-informativos-igreja-ministerios/contracts/matriz-permissoes.md)), mais
curta porque o visitante tem **uma regra só**.

## 1. Atores

| Código | Quem | Como entra no teste |
|--------|------|---------------------|
| **ANO** | visitante, sem login | API com a chave pública e **sem** JWT (papel `anon`); página sem sessão |
| **MEM** | membro aprovado, logado | API com **JWT de verdade** (papel `authenticated`); página com sessão ativa |
| **ADM** | administrador, logado | idem; é o que **cria, marca e publica** a massa |
| **PEN** | conta pendente de aprovação, logada | só na API e na página (confirma que "ver a página pública" não depende da conta) |

**A tese que a matriz prova**: o resultado de **cada recurso é o mesmo para os quatro atores**. O papel de quem
pede **não muda nada** na página pública (RF-009, RF-023).

## 2. Recursos: 14 informativos de teste (todos fictícios)

Os quatro primeiros **devem aparecer**; os dez seguintes **nunca**.

| Código | Informativo | Escopo / situação | Marcação "público" | Imagem | Esperado |
|--------|-------------|-------------------|:------------------:|:------:|:--------:|
| **P1** | geral publicado, editado depois de publicado | geral / publicado | ✔ | ✔ | **público** |
| **P2** | geral publicado e fixado | geral / publicado, fixado | ✔ | — | **público** |
| **P3** | geral publicado com validade futura | geral / publicado, validade amanhã | ✔ | ✔ | **público** |
| **P4** | geral que foi arquivado e voltou a publicar | geral / publicado | ✔ | ✔ | **público** |
| **R1** | rascunho marcado público | geral / rascunho | ✔ | ✔ | **não** |
| **R2** | rascunho não público | geral / rascunho | — | — | **não** |
| **G1** | geral publicado **não** marcado | geral / publicado | — | ✔ | **não** |
| **A1** | geral público arquivado | geral / arquivado | ✔ | ✔ | **não** |
| **V1** | geral público publicado com validade **vencida** | geral / publicado (efetiva: arquivado) | ✔ | ✔ | **não** |
| **X1** | de ministério, publicado | ministério X / publicado | ✗ (a 007 impede) | ✔ | **não** |
| **X2** | de ministério, rascunho | ministério X / rascunho | ✗ | — | **não** |
| **XA** | de ministério, arquivado | ministério X / arquivado | ✗ | ✔ | **não** |
| **D1** | excluído (o `id` já existiu) | — | — | (existia) | **não** (inexistente) |
| **N1** | `id` que nunca existiu | — | — | — | **não** (inexistente) |

Relógio: a massa fixa "hoje" (`2026-12-10`, São Paulo) como na 007 (`agora_sp()` redefinido na transação nos
testes pgTAP), para que **P3 (validade futura)** e **V1 (vencida)** sejam determinísticos.

## 3. Matriz de leitura (resultado esperado, igual para ANO, MEM, ADM e PEN)

Legenda: ✔ = o conteúdo é entregue; ∅ = nada (zero linhas, nulo ou 404 igual para todos); "—" = não se aplica
(sem imagem).

| Recurso | Lista | Leitura | Imagem `leitura` | Imagem `miniatura` | Página (HTTP) | Prévia do link |
|---------|:-----:|:-------:|:----------------:|:------------------:|:-------------:|----------------|
| P1 | ✔ | ✔ | ✔ | ✔ | 200 | título, trecho e imagem |
| P2 | ✔ (no topo) | ✔ | — (nulo) | — | 200 | título e trecho |
| P3 | ✔ | ✔ | ✔ | ✔ | 200 | título, trecho e imagem |
| P4 | ✔ | ✔ | ✔ | ✔ | 200 | título, trecho e imagem |
| R1 | ∅ | ∅ | ∅ | ∅ | 404 | genérica |
| R2 | ∅ | ∅ | — | — | 404 | genérica |
| G1 | ∅ | ∅ | ∅ | ∅ | 404 | genérica |
| A1 | ∅ | ∅ | ∅ | ∅ | 404 | genérica |
| V1 | ∅ | ∅ | ∅ | ∅ | 404 | genérica |
| X1 | ∅ | ∅ | ∅ | ∅ | 404 | genérica |
| X2 | ∅ | ∅ | — | — | 404 | genérica |
| XA | ∅ | ∅ | ∅ | ∅ | 404 | genérica |
| D1 | ∅ | ∅ | ∅ | ∅ | 404 | genérica |
| N1 | ∅ | ∅ | ∅ | ∅ | 404 | genérica |

**Regras de leitura da tabela**:

- **Indistinguibilidade (RF-013)**: o corpo e os cabeçalhos da resposta dos 10 recursos "não" são **idênticos
  entre si** (o teste compara o HTML normalizado e o status). Isso inclui D1 e N1: "não existe" e "existe, mas
  não é público" não podem ser diferenciados.
- **Controle positivo**: antes de afirmar que R1, G1, A1, V1 e X1 **não** aparecem, o teste confirma que **P1
  aparece** na mesma consulta (para não "passar" porque a consulta estava quebrada).
- **A lista** de ANO traz **exatamente** P1, P2, P3 e P4, nesta ordem: P2 (fixado), depois os demais por data de
  publicação (mais recente primeiro; desempate por `id`).
- **Campos**: a resposta de cada função tem **exatamente** as colunas de [banco-rpc.md](banco-rpc.md) (o teste lê o
  nome e o número das colunas): nada de `ministerio_id`, `situacao`, `validade`, `fixado`, `publico`, `criado_por`.

## 4. Acesso direto e escrita (a "leitura geral" que **não** pode existir)

Esperado **para ANO** (e, onde marcado, para os demais). "Negado" = `permission denied` no banco, ou 401/403 na API.

| # | Tentativa | ANO | MEM / ADM / PEN |
|---|-----------|-----|-----------------|
| A1 | `select` em `informativos` (qualquer coluna) | **negado** | como na 007 (RLS): MEM vê só o que lhe cabe; PEN vê 0 linhas; **sem mudança** |
| A2 | `select` em `informativos_leitura` (visão) | **negado** | como na 007 |
| A3 | `select` em `imagens_informativo` | **negado** | como na 007 |
| A4 | `select` nas colunas `publico` ou `criado_por` | **negado** | MEM/PEN negado; ADM só pelas funções de gestão (007) |
| A5 | `select` em **cada uma das demais tabelas** do esquema público (por exemplo `perfis`, `participacoes_ministerio`, `escalas`, `respostas_disponibilidade`, `regras_ministerio`) e nas colunas de `ministerios` fora das 4 da 002 | **negado** | como nas 001 a 006 |
| A6 | `insert` / `update` / `delete` em **qualquer** tabela | **negado** | só pelas funções de cada funcionalidade, como antes |
| A7 | chamar função de **gestão** da 007 (`listar_informativos_gestao`, `ler_informativo_gestao`, `ministerios_para_informativo`) | **negado** | MEM sem papel: `sem_permissao`; ADM: permitido |
| A8 | chamar função de **escrita** da 007 ou de outra funcionalidade | **negado** | conforme as regras de cada uma |
| A9 | chamar a função interna `informativo_esta_publico` | **negado** | **negado** |
| A10 | chamar `listar_informativos_publicos` / `ler_informativo_publico` / `ler_imagem_informativo_publica` | **permitido** | **permitido** |
| A11 | `p_limite` enorme (10000) na lista | devolve **no máximo 101** | idem |
| A12 | `p_tamanho` inválido na imagem | nulo | nulo |
| A13 | `select` nas **4 colunas** de `ministerios` da 002 | **permitido (como antes; não é usado pela página)** | idem |

Esta tabela é a **fotografia de privilégios**: o teste pgTAP `095` a reproduz **pelo catálogo do banco** (quem
tem permissão sobre o quê), e o teste de integração a reproduz **pela API real**.

## 5. Mudanças ao longo do tempo (o mesmo informativo, resultado diferente depois)

Cada passo confere **lista, leitura e imagem** logo depois da mudança (sem espera, pois a leitura é ao vivo):

| # | Passo | Antes | Depois |
|---|-------|-------|--------|
| T1 | ADM marca "público" em geral **publicado** (G1) | ∅ | ✔ na lista, leitura e imagem |
| T2 | ADM marca "público" em geral **rascunho** (R2); depois publica | ∅; depois ✔ | ∅ após marcar; ✔ após publicar |
| T3 | ADM **desmarca** "público" (P1) | ✔ | ∅ em lista, leitura e imagem |
| T4 | ADM **arquiva** (P3) | ✔ | ∅ |
| T5 | ADM **volta a publicar** o arquivado (P3 → mesmo link) | ∅ | ✔, **no mesmo `id`** (RF-008) |
| T6 | a validade de P3 **vence** (relógio vai para depois de amanhã) | ✔ | ∅ |
| T7 | ADM define **nova validade** ou remove a validade (P3, ao voltar a publicar) | ∅ | ✔ |
| T8 | ADM **exclui** (P2) | ✔ | ∅ e a imagem não existe mais (o `id` vira N1) |
| T9 | ADM **edita** título e texto de P1 | texto antigo | texto novo; "editado em" aparece; **mesmo link** |
| T10 | ADM **troca a imagem** de P1 | `imagem_versao` antiga | `imagem_versao` nova; a imagem nova é entregue |
| T11 | ADM **fixa** P3 | posição normal | P3 sobe ao topo; o campo `fixado` **não** aparece na resposta |
| T12 | alguém tenta tornar **público** um informativo de ministério (X1) | — | recusado pela 007 (`publico_so_geral`); continua ∅ |
| T13 | marcar público e **voltar a rascunho** (caso defensivo; a 007 não oferece, então forçado no banco) | ✔ | ∅ |
| T14 | **três** mudanças seguidas (marcar, arquivar, voltar a publicar) | — | o estado final reflete a última; nunca um estado intermediário |

## 6. Camadas de teste, arquivos e o que cada um cobre

| Camada | Arquivo | Cobre |
|--------|---------|-------|
| **1. Banco (pgTAP)** | `supabase/tests/092_regra_publico_informativos.test.sql` | os 14 recursos × (lista, leitura, imagem) e T1 a T14, **como o papel `anon`** (não como dono do banco) |
| | `093_listar_ler_publicos.test.sql` | colunas exatas, ordem, limite (A11), `trecho` de 400, fixado não vaza, `id` nulo |
| | `094_imagem_publica_informativos.test.sql` | imagem pública vs não pública, sem imagem, tamanho inválido (A12), imagem some com o informativo |
| | `095_anon_acesso_minimo.test.sql` | **a fotografia** (A1 a A13): privilégios de tabela, de coluna e de função do `anon` |
| **2. API real (Vitest)** | `tests/integration/informativos-publicos-api.test.ts` | ANO, MEM, ADM e PEN **pela API pública** (PostgREST) com chave pública e JWT de verdade: A1 a A13 e a matriz §3 |
| **3. Telas (Playwright, celular, axe)** | `informativos-publicos-lista.spec.ts` | US1: lista, ordem, trecho, miniatura, 10 por vez, "Carregar mais" sem repetir nem pular, vazio, nada de autor/ministério |
| | `informativos-publicos-leitura.spec.ts` | US2: informativo completo, "editado em", links abrem em nova aba, imagem com descrição, mesma tela para logado |
| | `informativos-publicos-indisponivel.spec.ts` | US2/US4: os 10 recursos "não" + `id` mal formado: **404 e HTML idênticos**; imagem 404 igual |
| | `informativos-publicos-previa.spec.ts` | US5: metadados no HTML sem JavaScript (título, trecho, `og:image` absoluta); genérica para não público |
| | `informativos-publicos-compartilhar.spec.ts` | US3: aviso novo e variantes, confirmação, "Copiar link público" (cópia e alternativa manual), botão ausente nos casos errados |
| | `informativos-publicos-retirada.spec.ts` | US4: desmarcar, arquivar, vencer, excluir: lista, link e imagem somem; link antigo volta ao republicar |
| | `informativos-publicos-privacidade.spec.ts` | RF-024/CS-007: **nenhum cookie**, nenhuma requisição a outro domínio |
| | `informativos-publicos-entradas.spec.ts` | US6: "Ver informativos públicos" na entrada, "Entrar", "Ir para o app" com login; ADM logado vê o mesmo que o visitante |
| | `informativos-publicos-desempenho.spec.ts` | CS-002: 200 públicos, lista utilizável em ≤ 3 s (como o teste da 007) |
| **4. Unitários (Vitest)** | `texto-hostil-publico.test.ts` | RF-025: amostras hostis desenhadas pelo componente: nada executável na saída |
| | `cache-imagem-publica.test.ts` | `max-age + s-maxage ≤ 300` (RF-015) |
| | `url-publica.test.ts` | validação do `id`, `limite`, caminho do link, base da requisição |

Os testes de tela da 007 que citam o aviso antigo de "público" são **atualizados no mesmo PR** (plano, risco 8).

## 7. Rigor dos testes (conceitos para quem está aprendendo, constituição IV)

1. **Testar como quem pede.** Os testes de banco entram com o papel `anon` (`set local role anon`), nunca como
   dono do banco, que **ignora** as regras de acesso e "passaria" por engano. Um teste confere, no próprio
   arquivo, que o papel ativo é mesmo `anon` (o "teste do papel").
2. **Controle positivo.** Toda negação tem, ao lado, uma leitura que **deve** dar certo (P1 aparece). Sem isso um
   teste de "não aparece" passa até quando a consulta está quebrada.
3. **Fotografia por inventário (095).** Em vez de provar que "a coisa X é negada" (lista infinita), prova-se que
   "a lista do que o visitante pode é **exatamente** esta". Qualquer porta nova **quebra o teste** e obriga a
   decidir de propósito. É o que dá segurança à frase "não abre leitura geral".
4. **Resposta única.** A negação por função é **zero linhas/nulo**, e por rota, **404**: sempre igual. O teste
   compara as respostas entre si; se uma delas mudar (mensagem, tamanho, cabeçalho), quebra.
5. **Teste do teste (sabotagem), antes do PR.** Estrago de propósito e vejo os testes quebrarem; depois desfaço:

   | Sabotagem | Teste que deve quebrar |
   |-----------|------------------------|
   | remover a condição `publico` da função interna | 092 (G1 aparece) |
   | remover a checagem de validade | 092 (V1 aparece) |
   | devolver `ministerio_id` na lista | 093 |
   | `grant select on informativos to anon` | 095 e integração A1 |
   | esquecer o `revoke` da função interna | 095 (A9) |
   | trocar o cliente sem sessão por `criarClienteServidor` | entradas (ADM logado vê diferente) |
   | subir o cache da imagem para 1 hora | unitário `cache-imagem-publica` |
   | adicionar `loading.tsx` em `[id]` | indisponível (status deixa de ser 404) |

## 8. Cobertura mínima para fechar a funcionalidade

- os 14 recursos × 5 saídas (lista, leitura, imagem `leitura`, imagem `miniatura`, página) para os 4 atores;
- T1 a T14;
- A1 a A13;
- todos os arquivos da §6 executados **sem célula omitida** (qualquer célula pulada precisa de justificativa no PR).
