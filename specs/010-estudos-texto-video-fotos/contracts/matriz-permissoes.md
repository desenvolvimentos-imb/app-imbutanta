# Matriz de Permissões e Plano de Testes de Acesso: Estudos

Acesso e permissões estão entre as áreas de **teste obrigatório** (constituição IV). Os estudos têm **as mesmas linhas de
acesso** dos informativos, então esta matriz **reaproveita os 13 papéis e os ministérios da 007**
([matriz da 007](../../007-informativos-igreja-ministerios/contracts/matriz-permissoes.md)) e só troca os **recursos** e as
**operações**. Os conceitos de teste (papel e JWT por ator, mapa ✓/✗, controle positivo, teste do teste) estão explicados
na §8 da matriz da 007 e **valem aqui sem mudança**.

> **Regra do contrato**: o resultado esperado de cada célula é escrito **antes** do código. Onde a regra é a mesma dos
> informativos, a célula é a do **informativo equivalente** da matriz da 007; a diferença é só o que muda.

## 1. Atores (os mesmos 13 da 007)

| Sigla | Quem é |
|-------|--------|
| **ADM** | Administrador aprovado |
| **LX** / **LY** / **LXY** | Líder só de X / só de Y / de X e de Y |
| **PX** / **PY** | Participante comum de X / de Y |
| **REB** | Rebaixado de líder de X (hoje participante) |
| **EXP** | **Ex-participante** de X (saiu) |
| **ENT** | Entrou em X depois dos estudos serem publicados |
| **NM** | **Membro de fora**: aprovado, sem ministério |
| **PEN** | **Conta pendente** (login válido, não aprovada) |
| **REC** | Conta com o acesso removido, ainda constando como líder de X |
| **ANO** | Visitante sem login |
| PZ / LZ | Participante e líder do ministério **Z (desativado)** |

## 2. Recursos (10 estudos)

Cada um com o código `<escopo><número>`. Ministérios **X** e **Y** ativos, **Z** desativado.

| Código | Escopo | Estado | Conteúdo para o teste |
|--------|--------|--------|------------------------|
| **G1** | geral | rascunho | com capa |
| **G2** | geral | publicado | com capa, bloco de texto e bloco de fotos (2 fotos) |
| **G3** | geral | arquivado | só texto |
| **X1** | X | rascunho | com capa |
| **X2** | X | publicado | texto, vídeo (com pré-visualização) e fotos |
| **X3** | X | arquivado | com capa |
| **Y1** | Y | rascunho | só texto |
| **Y2** | Y | publicado | com fotos |
| **Z1** | Z | rascunho | só texto |
| **Z3** | Z | arquivado | só texto |

Massa em `supabase/tests/fixtures/estudos_matriz.inc` (decisão 14 do research), com **JPEG mínimo válido** nas imagens
e identificadores fixos por código. Relógio fixo `agora_sp() = 2026-12-10`.

## 3. Leitura: quem lê cada recurso

Resultado esperado para a **tabela `estudos`**, a **visão `estudos_leitura`**, os **blocos** e as **imagens** (as quatro
têm de coincidir: quem vê o estudo vê blocos e imagens, e quem não vê não vê **nada** deles). Ordem das colunas:
ADM LX LY LXY PX REB EXP ENT NM PY PEN REC ANO.

| Recurso | Quem lê |
|---------|---------|
| G1 | ADM |
| G2, G3 | ADM LX LY LXY PX REB EXP ENT NM PY (toda conta aprovada) |
| X1 | ADM LX LXY |
| X2, X3 | ADM LX LXY PX REB ENT |
| Y1 | ADM LY LXY |
| Y2 | ADM LY LXY PY |
| Z1 | ADM (LZ **não** lê: deixou de ser líder válido com o ministério desativado) |
| Z3 | ADM e **PZ** (participante de Z continua lendo o arquivado). **LZ**: a regra diz que quem lidera também participa, então deve ler; a 007 não fixou essa célula, e o teste a confirma (se divergir, este contrato é corrigido **antes** do código) |

PEN, REC e ANO **nunca** leem nada. Cada negação tem **controle positivo** (a mesma consulta como um ator que vê devolve
1 linha, provando que a massa existe).

## 4. Escrita: quem pode cada operação

Operações (todas por função): **criar**, **salvar** (editar conteúdo), **publicar**, **despublicar**, **arquivar**,
**desarquivar**, **excluir**, **guardar imagem pendente**. Escopos: **G** (geral), **X**, **Y**. Pode quem:

| Escopo | Pode gerenciar |
|--------|---------------|
| G | ADM |
| X | ADM LX LXY |
| Y | ADM LY LXY |

Todos os outros (PX REB EXP ENT NM PY PEN REC ANO, e LX em Y, LY em X, LX/LY em G) recebem **`sem_permissao`** em cada
operação e **nada muda** no banco (conferido por contagem antes e depois). `nao_encontrado` só aparece para ADM; para os
demais, id inexistente também dá `sem_permissao`. **Guardar imagem pendente** é permitido a quem gerencia **algum**
escopo (ADM, LX, LY, LXY) e recusado aos demais.

## 5. Mudanças no tempo (o mesmo estudo e a mesma pessoa, resultado diferente depois)

| Teste | Passo | Resultado esperado |
|-------|-------|--------------------|
| **T1** | PX sai de X | PX deixa de ver X2 e X3 (e blocos e imagens) |
| **T2** | NM entra em X | NM passa a ver X2 e X3 |
| **T3** | LX é rebaixado a participante | LX lê, mas **não gerencia** X |
| **T4** | PX é promovido a líder de X | PX passa a ver X1 (rascunho) e gerenciar X |
| **T5** | PEN é aprovado | PEN passa a ler G2 e G3 |
| **T6** | REC volta a ser aprovado | REC volta a ler e gerenciar X |
| **T7** | X é desativado (o gatilho) | X2 passa a **arquivado**; X1 continua rascunho; X3 continua arquivado; publicar/desarquivar em X dá `ministerio_inativo` |
| **T8** | X é reativado | Nada é republicado sozinho; `desarquivar_estudo` volta a funcionar |
| **T9** | ADM despublica G2 | Ninguém além de ADM lê G2; imagens de G2 também somem para os leitores |
| **T10** | ADM exclui X2 | Estudo, blocos, **capa, fotos e pré-visualização** deixam de existir (contagem zero nas três tabelas) |

## 6. Regras novas dos estudos (fora da matriz de papéis)

Cada linha é pelo menos um teste de banco (pgTAP) e, onde indicado, de tela.

| Id | Regra | Camada |
|----|-------|--------|
| **E1** | `salvar_estudo` é **atômica**: um bloco inválido no meio do JSON não grava nem o título, nem os outros blocos, nem move imagem pendente (contagens iguais antes e depois) | pgTAP |
| **E2** | A ordem do array é a ordem do estudo; reordenar e remover blocos reflete nas posições sem buracos; o `id` do bloco é mantido | pgTAP |
| **E3** | Foto sem descrição (ou só espaços) → `descricao_obrigatoria`; capa idem | pgTAP, tela |
| **E4** | Arquivo que não é JPEG, imagem acima do teto, miniatura faltando na capa, miniatura em foto → `imagem_invalida` | pgTAP |
| **E5** | Mais de 20 fotos (capa incluída) → `limite_fotos`; mais de 30 blocos → `limite_blocos`; mais de 50 pendentes → `limite_pendentes` | pgTAP |
| **E6** | Pendente de **outra pessoa**, pendente inexistente e imagem de **outro estudo** → `imagem_nao_encontrada` (nada é movido) | pgTAP |
| **E7** | Foto removida do bloco, capa trocada ou bloco removido apagam a(s) imagem(ns) (contagem) | pgTAP |
| **E8** | Pendentes com mais de 24 h são apagadas ao guardar outra imagem e ao salvar | pgTAP |
| **E9** | `editado_em` só muda na **atualização de conteúdo** de estudo que já foi publicado; criar, salvar rascunho nunca publicado, publicar, despublicar, arquivar e desarquivar **não** o mudam | pgTAP |
| **E10** | `publicado_em` é gravado na primeira publicação e **mantido** ao despublicar, publicar de novo, arquivar e desarquivar | pgTAP |
| **E11** | Publicar sem nenhum bloco → `estudo_sem_blocos`; salvar rascunho sem blocos é permitido | pgTAP |
| **E12** | Transições fora da tabela (por exemplo arquivar um rascunho) → `transicao_invalida` e nada muda | pgTAP |
| **E13** | O escopo não muda: `p_ministerio` diferente na atualização → `escopo_imutavel`; o gatilho recusa até update direto do dono do banco | pgTAP |
| **E14** | Texto com HTML, `javascript:`, `data:` ou só marcas → `texto_invalido` (mesmos textos hostis da 007) | pgTAP, unitário |
| **E15** | Bloco de vídeo com `video_id` fora do formato de 11 caracteres → `video_invalido` | pgTAP |
| **E16** | `criado_por` e `pendentes` **não** são legíveis por `authenticated` (permissão por coluna e por tabela); `anon` não recebe nada em nenhum objeto | pgTAP, API |
| **E17** | A visão `estudos_leitura` é `security_invoker` (sem isso mostraria tudo): uma conta que não pode ler o recurso recebe 0 linhas **pela visão** | pgTAP |
| **E18** | Busca por parte do título sem diferenciar maiúsculas nem acentos; `%`, `_` e `\` na busca valem como letras comuns | pgTAP, unitário |
| **E19** | Excluir a conta de quem criou o estudo mantém o estudo (`criado_por` nulo) | pgTAP |
| **E20** | Duas gravações simultâneas (`salvar_estudo`/`publicar_estudo`) não deixam estado misturado: sempre vence a última, o estudo nunca tem blocos de uma e imagens de outra | integração |
| **E21** | A rota de imagem responde **404 idêntico** (corpo e cabeçalhos) para quem não pode ler e para id inexistente; 200 com `immutable` para quem pode | integração, tela |
| **E22** | Ler um estudo com vídeo não gera **nenhuma** requisição a `youtube.com`, `youtube-nocookie.com` nem `ytimg.com` antes do toque; depois do toque, só a incorporação do vídeo escolhido | tela |

## 7. As três camadas

| Camada | Arquivos | O que cobre |
|--------|----------|-------------|
| **Banco (pgTAP)** | `097` a `105` em `supabase/tests/` (lista no [plan.md](../plan.md#estratégia-de-testes)) | Leitura (§3), escrita (§4), tempo (§5) e as regras E1 a E19, com o papel e o JWT de cada ator |
| **API real (Vitest)** | `tests/integration/estudos-acesso-api.test.ts`, `estudos-salvar-concorrente.test.ts` | Sessões reais do `supabase-js` (chave pública, **PEN com login válido**): leitura (§3) pela API, escrita (§4) e a corrida E20 |
| **Telas (Playwright, celular, axe)** | `tests/e2e/estudos-*.spec.ts` | Acesso pelas telas e por endereço direto (inclusive a rota de imagem e o redirecionamento do visitante), E21 e E22 |

**Teste do teste (antes do PR)**: tornar `pode_ler_estudo` sempre verdadeira, tornar `pode_gerir_estudo` sempre verdadeira,
tirar a checagem de conta aprovada e tirar a política herdada de `imagens_estudo` — cada sabotagem **deve** deixar
vermelhos os testes que a vigiam. O resultado vai nas notas de implementação do `tasks.md`, como na 007.

**Cobertura mínima aceita para fechar**: as quatro tabelas desta matriz (leitura 10 recursos × 13 atores nas quatro
origens, escrita 8 operações × 3 escopos × 13 atores, T1 a T10, E1 a E22) executadas **sem células omitidas**; qualquer
célula pulada precisa de justificativa no PR.
