# Matriz de Permissões e Plano de Testes de Acesso: Quiz dos Estudos

Quiz é **área de teste obrigatória** (constituição IV), junto de permissões e escalas, e aqui os dois se juntam: o quiz
herda o acesso do estudo **e** guarda dados de pessoas (pontuações). A matriz **reaproveita os 13 atores e os 10 estudos
da 010** ([matriz da 010](../../010-estudos-texto-video-fotos/contracts/matriz-permissoes.md), por sua vez baseada na
[007](../../007-informativos-igreja-ministerios/contracts/matriz-permissoes.md)); só acrescenta **quizzes**, **tentativas** e
**operações novas**. Os conceitos de teste (papel e JWT por ator, mapa ✓/✗, controle positivo, teste do teste) estão na §8
da matriz da 007 e valem aqui sem mudança.

> **Regra do contrato**: o resultado esperado de cada célula é escrito **antes** do código.

## 1. Atores

Os mesmos da 010: **ADM**, **LX**, **LY**, **LXY**, **PX**, **PY**, **REB** (rebaixado em X), **EXP** (ex-participante de X),
**ENT** (entrou em X depois), **NM** (aprovado sem ministério), **PEN** (pendente), **REC** (acesso removido), **ANO**
(visitante), mais **PZ** e **LZ** (ministério Z, desativado).

## 2. Recursos: 8 quizzes sobre os estudos da 010

| Quiz | Estudo | Estado do estudo | Estado do quiz | Para provar |
|------|--------|------------------|----------------|-------------|
| **QG1** | G1 (geral) | rascunho | rascunho | rascunho de rascunho: só ADM |
| **QG2** | G2 (geral) | publicado | publicado | leitura geral, tentativas |
| **QG3** | G3 (geral) | arquivado | publicado | estudo arquivado continua respondível (RF-009) |
| **QX1** | X1 (X) | **rascunho** | publicado | estudo em rascunho esconde o quiz publicado (RF-008) |
| **QX2** | X2 (X) | publicado | publicado | escopo de ministério |
| **QX3** | X3 (X) | arquivado | publicado | arquivado de ministério |
| **QY2** | Y2 (Y) | publicado | **rascunho** | quiz em rascunho: só quem gerencia (RF-007) |
| **QZ3** | Z3 (Z) | arquivado | publicado | ministério desativado: leitura mantida, publicar recusado |

Cada quiz de teste tem 3 perguntas × 3 alternativas, com gabarito e explicação fixos, e **versão fixa**. Massa em
`supabase/tests/fixtures/quiz_matriz.inc`, que **inclui** `estudos_matriz.inc` (mesmos ids dos atores e estudos) e acrescenta
os quizzes e **tentativas fictícias** de ADM, PX, LX e NM para a matriz de privacidade. Relógio fixo `agora_sp()` da 010.

## 3. Ver e responder: quem lê cada quiz

`✓` = enxerga a linha em `quizzes` (e perguntas e alternativas) **e** consegue enviar tentativa; `✗` = 0 linhas / `sem_permissao`.
(Quem gerencia também **vê** o quiz em rascunho, mas só pode **enviar tentativa** se o quiz estiver publicado: no rascunho
ele usa a prévia.)

| Ator | QG1 | QG2 | QG3 | QX1 | QX2 | QX3 | QY2 | QZ3 |
|------|-----|-----|-----|-----|-----|-----|-----|-----|
| ADM | ✓ ver / prévia | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ ver / prévia | ✓ |
| LX | ✗ | ✓ | ✓ | ✓ ver (gestor; **sem enviar**: estudo em rascunho não é "lido") | ✓ | ✓ | ✗ | ✗ |
| LY | ✗ | ✓ | ✓ | ✗ | ✗ | ✗ | ✓ ver / prévia | ✗ |
| LXY | ✗ | ✓ | ✓ | ✓ ver | ✓ | ✓ | ✓ ver / prévia | ✗ |
| PX, REB, ENT | ✗ | ✓ | ✓ | ✗ | ✓ | ✓ | ✗ | ✗ |
| PY | ✗ | ✓ | ✓ | ✗ | ✗ | ✗ | ✗ (quiz é rascunho) | ✗ |
| EXP, NM | ✗ | ✓ | ✓ | ✗ | ✗ | ✗ | ✗ | ✗ |
| PZ | ✗ | ✓ | ✓ | ✗ | ✗ | ✗ | ✗ | ✓ |
| LZ | ✗ | ✓ | ✓ | ✗ | ✗ | ✗ | ✗ | ✓ |
| PEN, REC | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ |
| ANO | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ |

Notas: **(a)** a leitura de quem não é gestor decorre de `pode_ler_estudo` (010) **mais** quiz publicado; nada aqui repete a
regra de ministério. **(b)** REB e ENT leem como participantes **hoje**; EXP não lê mais. **(c)** quem gerencia (LX, LXY, e ADM) **vê** o quiz publicado de um estudo em rascunho (QX1) por gerenciar o estudo, mas
**não envia tentativa** nele: o envio exige quiz `publicado` **e** estudo legível **como leitor** (publicado ou arquivado);
com o estudo em rascunho, quem gerencia usa a prévia. Esta é a regra **Q4** abaixo. Em QG1 e QY2 (quiz em rascunho) o
mesmo vale: ver e prévia, nunca enviar.

## 4. Gestão: quem faz o quê

`✓` = permitido; `✗` = negado. Vale para `salvar_quiz`, `ler_quiz_para_edicao`, `publicar_quiz`, `despublicar_quiz`,
`excluir_quiz`, `corrigir_previa_quiz` e `resumo_quiz` (a regra é a de `pode_gerir_estudo`, da 010).

| Ator | Estudo geral (G*) | Estudo de X | Estudo de Y | Estudo de Z (desativado) |
|------|-------------------|-------------|-------------|--------------------------|
| ADM | ✓ | ✓ | ✓ | ✓ (**publicar** recusa: `ministerio_inativo`; ler e salvar passam) |
| LX | ✗ | ✓ | ✗ | ✗ |
| LY | ✗ | ✗ | ✓ | ✗ |
| LXY | ✗ | ✓ | ✓ | ✗ |
| LZ | ✗ | ✗ | ✗ | ✗ (líder de ministério **desativado** não é líder válido: `eh_lider_de` exige ministério ativo, regra da 010 provada no teste 098) |
| PX, PY, PZ, REB, EXP, ENT, NM | ✗ | ✗ | ✗ | ✗ |
| PEN, REC, ANO | ✗ | ✗ | ✗ | ✗ |

Em quiz **publicado**, `salvar_quiz` falha com `quiz_publicado` **para todos**, inclusive ADM (controle positivo: após
`despublicar_quiz`, o mesmo `salvar_quiz` passa).

## 5. Resultados e privacidade (a parte nova e mais sensível)

Cenário fixo: em **QG2** há tentativas de **ADM**, **PX**, **LX** e **NM** (4 pessoas) e em **QX2** só de **PX** e **LX** (2 pessoas).

| Quem consulta | `tentativas_quiz` de QG2 | Pontuações próprias (`minhas_pontuacoes_quiz`) | `resumo_quiz` |
|---------------|--------------------------|-----------------------------------------------|---------------|
| ADM | **só as dele** (nunca as de PX, LX, NM) | só as dele | G2: `suficiente = true`, 4 pessoas |
| LX | **só as dele** | só as dele | (X2: `suficiente = false`, **sem quantidade nem média**) |
| PX | só as dele | só as dele | `sem_permissao` |
| NM | só as dele | só as dele | `sem_permissao` |
| EXP, PY, PEN, REC | nenhuma | nenhuma | `sem_permissao` |
| ANO | `permission denied` | `permission denied` | `permission denied` |

E, para **todos** os atores sem exceção:

- `select` direto em `gabaritos_quiz` → **negado** (`permission denied`);
- `insert`/`update`/`delete` direto em `tentativas_quiz`, `quizzes`, `perguntas_quiz`, `alternativas_quiz` → **negado**;
- **não existe coluna** com alternativas marcadas em nenhuma tabela (teste lê o catálogo do banco).

## 6. Regras novas (Q1 a Q24) e como cada uma é provada

| Id | Regra | Camada |
|----|-------|--------|
| **Q1** | Um quiz por estudo (segundo `salvar_quiz` reaproveita o quiz; o `unique` impede duplicar por qualquer caminho) | pgTAP |
| **Q2** | Quiz nasce em rascunho; `publicar_quiz` exige quiz completo (cada falha com seu `campo`: sem pergunta, enunciado vazio ou só espaços, alternativa vazia, menos de duas, alternativas iguais, zero ou duas corretas) | pgTAP + unitário (`editor.ts` com os **mesmos casos**) |
| **Q3** | Limites: 20 perguntas, 5 alternativas, 300/150/500 caracteres | pgTAP |
| **Q4** | Enviar tentativa exige quiz `publicado` **e** estudo legível por `pode_ler_estudo` **como leitor**; gestor em estudo rascunho não envia (usa a prévia) | pgTAP |
| **Q5** | `enviar_tentativa_quiz` com versão diferente, ou quiz despublicado, devolve `quiz_mudou` e **grava nada** | pgTAP + integração |
| **Q6** | Perda de acesso depois de abrir (sair do ministério, estudo despublicado, conta removida): envio recusado, **nada gravado** | pgTAP (mudanças no tempo) |
| **Q7** | Idempotência: dois envios do mesmo `p_tentativa` = 1 linha; **simultâneos** também | pgTAP + integração concorrente |
| **Q8** | Mesmo `p_tentativa` de **outra pessoa** → `tentativa_invalida`; nada vaza (nem pontuação) | pgTAP |
| **Q9** | Resposta incompleta, pergunta repetida, pergunta de fora ou alternativa de outra pergunta: recusado, nada gravado | pgTAP |
| **Q10** | Pontuação certa: 0, parcial e total, **calculada só pelo banco**; os `itens` trazem marcada, correta e explicação | pgTAP + unitário (exemplos fixos) |
| **Q11** | O gabarito e a explicação **não** estão em nada que o leitor consegue ler antes do envio (tabelas, visões, respostas de funções de leitura) | pgTAP + integração (API como cada ator) |
| **Q12** | `corrigir_previa_quiz` só para gestor, em qualquer estado, e **não muda** nenhuma linha (conta as linhas antes e depois) | pgTAP |
| **Q13** | `resumo_quiz`: com 0, 1 e 2 pessoas, só `suficiente = false` (**sem número**); com 3, número; só **versão atual**; só **última** de cada pessoa; ignora prévia | pgTAP |
| **Q14** | Nenhum papel, nem ADM, lê tentativa de outra pessoa (tabela, visão, função) | pgTAP + integração |
| **Q15** | Excluir o estudo apaga quiz, perguntas, gabaritos e tentativas (cascata); excluir o quiz apaga as tentativas; recriar começa **sem** resultados | pgTAP |
| **Q16** | Excluir a **conta** apaga as tentativas da pessoa e **mantém** o quiz e as dos outros | pgTAP |
| **Q17** | Estudo arquivado (inclusive por desativação do ministério): quiz continua legível e respondível; **publicar** quiz de ministério desativado → `ministerio_inativo`; despublicar e excluir continuam | pgTAP |
| **Q18** | Voltar o **estudo** a rascunho esconde o quiz publicado de quem não gerencia; publicar de novo o devolve | pgTAP |
| **Q19** | `salvar_quiz` não toca em `estudos` (`editado_em` e `atualizado_em` iguais antes e depois) | pgTAP |
| **Q20** | Corrida: envio × `despublicar_quiz` simultâneos → ou conta inteiro antes, ou recusa depois | integração concorrente |
| **Q21** | Cada `salvar_quiz`, `publicar_quiz` e `despublicar_quiz` muda a `versao` | pgTAP |
| **Q22** | Melhor e última pontuação (visão): empate, totais diferentes, nenhuma tentativa | pgTAP + unitário (`pontuacao.ts`) |
| **Q23** | Resposta uniforme: quiz inexistente, de outro ministério ou em rascunho dão a **mesma** resposta (`sem_permissao`, ou `nao_encontrado` só ao ADM) | pgTAP + integração |
| **Q24** | Funções internas não executáveis por ninguém; `anon` não executa nenhuma função do quiz | pgTAP |

## 7. Mudanças no tempo (T)

| Id | Mudança | Esperado |
|----|---------|----------|
| **T1** | PX sai de X enquanto responde QX2 e envia | `sem_permissao`; nada gravado (Q6) |
| **T2** | LX despublica QX2 enquanto PX responde; PX envia | `quiz_mudou` (Q5) |
| **T3** | LX salva, publica de novo sem mudar nada; PX envia a versão antiga | `quiz_mudou` |
| **T4** | O estudo X2 volta a rascunho; PX envia | `sem_permissao` (Q6, Q18) |
| **T5** | X2 é arquivado; PX envia a versão atual | aceito (Q17) |
| **T6** | Ministério X é desativado (X2 → arquivado); PX abre o quiz | continua disponível (Q17) |
| **T7** | PX reenvia a tentativa após falha, com o mesmo id | 1 linha, mesma pontuação (Q7) |
| **T8** | A conta de PX é excluída | tentativas dele somem; resumo recalcula sem elas (Q16) |
| **T9** | O quiz QX2 é excluído e recriado | começa sem tentativas (Q15) |
| **T10** | Administrador exclui o estudo X2 | quiz, perguntas, gabaritos e tentativas somem (Q15) |

## 8. Prova em camadas e teste do teste

| Camada | O que prova | Onde |
|--------|-------------|------|
| **pgTAP** (dentro do banco, **como cada pessoa**, com papel e JWT do ator) | Tudo de §3 a §7 | `supabase/tests/106_…` a `112_…` |
| **Integração** (`supabase-js` com sessão real de cada ator, pela API) | Gabarito inalcançável, privacidade, corrida e idempotência pela API | `tests/integration/quiz-*.test.ts` |
| **Ponta a ponta** (Playwright, celular) | Telas: o leitor não vê gabarito antes do envio (nem na rede), resultado, recusas, editor | `tests/e2e/quiz-*.spec.ts` |

**Teste por sabotagem** antes do PR (cada uma deve deixar vermelho o que a vigia): (1) conceder `select` em
`gabaritos_quiz` a `authenticated`; (2) tirar a comparação de `versao` em `enviar_tentativa_quiz`; (3) trocar o `on conflict
do nothing` por inserção simples; (4) tirar o limite de três pessoas de `resumo_quiz`; (5) acrescentar uma política de leitura
de `tentativas_quiz` para administradores; (6) trocar `pode_ler_estudo` por `true` na política de `quizzes`; (7) fazer
`corrigir_previa_quiz` gravar uma tentativa.
