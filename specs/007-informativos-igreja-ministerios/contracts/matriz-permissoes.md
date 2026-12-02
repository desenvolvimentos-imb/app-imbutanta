# Matriz de Permissões e Plano de Testes de Acesso: Informativos

Esta é a primeira funcionalidade em que **a mesma tabela mostra linhas diferentes a pessoas diferentes**
(geral × ministério, líder × membro). Aqui está **o resultado esperado de cada combinação** e **como cada
camada de teste a cobre**. É a fonte de verdade dos testes `077` a `091` do banco, dos testes de API real e
dos testes de tela. Regra e motivos: [research, decisões 1 e 11](../research.md);
dados e funções: [data-model.md](../data-model.md) e [banco-rpc.md](banco-rpc.md).

> **Como ler**: ✓ = permitido / aparece; ✗ = negado / não aparece. Negar **leitura** significa **0 linhas**
> (a RLS some com a linha, sem erro, como se não existisse); negar **escrita** significa erro
> `sem_permissao`; negar **imagem** pela tela significa **404**.

## 1. Os 13 papéis de teste ("atores")

Cada um é uma pessoa de teste com conta própria e situação própria. Os quatro marcados com ★ são os que a
exigência de teste pede explicitamente.

| Sigla | Quem é | Situação da conta | Vínculo com o ministério **X** |
|-------|--------|-------------------|--------------------------------|
| **ADM** | administrador | aprovada | (tudo) |
| **LX** | líder de X | aprovada | líder de X |
| ★ **LY** | **líder de outro ministério** | aprovada | líder de Y; sem vínculo com X |
| **LXY** | líder de X e de Y | aprovada | líder de X e de Y |
| **PX** | participante comum de X | aprovada | participante de X |
| **REB** | **rebaixado**: era líder de X, hoje participante | aprovada | participante de X |
| ★ **EXP** | **ex-participante** de X (saiu depois que os informativos foram publicados) | aprovada | participação **removida** |
| **ENT** | entrou em X **depois** de os informativos serem publicados | aprovada | participante de X (nova) |
| ★ **NM** | **membro de fora**: sem ministério nenhum | aprovada | nenhum |
| **PY** | participante só de Y (de fora de X) | aprovada | nenhum com X |
| ★ **PEN** | **conta pendente** (tem login válido!) com participação em X gravada | `pendente` | participante de X (inserido direto) |
| **REC** | conta com acesso removido, que consta como líder de X | `acesso_removido` | líder de X (inserido direto) |
| **ANO** | visitante sem login | (sem conta) | nenhum |

PEN e REC existem para provar que **não basta ter vínculo no ministério**: a conta precisa estar
aprovada. Uma pessoa pendente consegue entrar no app (vê a tela "aguardando aprovação") e, com o login dela,
chama a API; é exatamente aí que a regra precisa segurar.

## 2. Os recursos de teste (massa criada pelo teste)

Ministérios: **X** e **Y** (ativos) e **Z** (desativado; tem participante **PZ**, ator extra só desta
matriz, e um líder que perdeu a gestão porque Z está desativado).

| Código | Escopo | Situação guardada | Situação efetiva | Tem imagem |
|--------|--------|-------------------|------------------|:----------:|
| G1 | geral | rascunho | rascunho | ✓ |
| G2 | geral | publicado (fixado) | publicado | ✓ |
| G3 | geral | arquivado | arquivado | |
| G4 | geral | publicado, validade **ontem** | arquivado (vencido) | |
| X1 | X | rascunho | rascunho | ✓ |
| X2 | X | publicado (fixado) | publicado | ✓ |
| X3 | X | arquivado | arquivado | ✓ |
| X4 | X | publicado, validade **ontem** | arquivado (vencido) | |
| Y1 | Y | rascunho | rascunho | |
| Y2 | Y | publicado | publicado | ✓ |
| Z1 | Z | rascunho | rascunho | |
| Z3 | Z | arquivado (ao desativar) | arquivado | |

O relógio é fixado (`agora_sp()` redefinida na transação do teste), então "ontem" e "7 dias" são exatos.

## 3. Leitura: quem vê cada informativo

Vale para a tabela, para a visão `informativos_leitura` **e** para a imagem (a imagem segue a linha: quem
não vê o informativo não vê a imagem).

| Recurso | ADM | LX | LY | LXY | PX | REB | EXP | ENT | NM | PY | PEN | REC | ANO |
|---------|:---:|:--:|:--:|:---:|:--:|:---:|:---:|:---:|:--:|:--:|:---:|:---:|:---:|
| **G1** geral, rascunho | ✓ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ |
| **G2** geral, publicado | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✗ | ✗ | ✗ |
| **G3 / G4** geral, arquivado ou vencido | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✗ | ✗ | ✗ |
| **X1** de X, rascunho | ✓ | ✓ | ✗ | ✓ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ |
| **X2** de X, publicado | ✓ | ✓ | ✗ | ✓ | ✓ | ✓ | ✗ | ✓ | ✗ | ✗ | ✗ | ✗ | ✗ |
| **X3 / X4** de X, arquivado ou vencido | ✓ | ✓ | ✗ | ✓ | ✓ | ✓ | ✗ | ✓ | ✗ | ✗ | ✗ | ✗ | ✗ |
| **Y1** de Y, rascunho | ✓ | ✗ | ✓ | ✓ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ |
| **Y2** de Y, publicado | ✓ | ✗ | ✓ | ✓ | ✗ | ✗ | ✗ | ✗ | ✗ | ✓ | ✗ | ✗ | ✗ |
| **Z1** de Z (desativado), rascunho | ✓ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ |
| **Z3** de Z, arquivado | ✓ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ |

Linha extra: em **Z3**, o participante **PZ** de Z também vê (✓); o líder de Z não vê **Z1** (rascunho),
pois deixou de ser líder válido com o ministério desativado.

Pontos que a tabela fixa (cada um já gerou erro em sistemas parecidos):

- **LX não vê o rascunho geral (G1)**: ser líder de um ministério não dá poder sobre o escopo geral.
- **PX e REB não veem o rascunho X1**: participante comum e quem deixou de liderar não leem rascunhos.
- **EXP não vê nada de X**, nem os informativos que **já tinha lido** quando participava (RF-033).
- **ENT vê tudo de X que já estava publicado ou arquivado**, inclusive o que saiu antes de ele entrar.
- **PY e NM veem só os gerais** (e PY, o Y2).
- **PEN e REC não veem nada**, nem os gerais, mesmo constando como participante/líder.

### Em qual lista aparece (para quem pode ler)

| Situação efetiva | Lista principal | "Arquivados" |
|------------------|:---------------:|:------------:|
| publicado (G2, X2, Y2) | ✓ | |
| arquivado (G3, X3) | | ✓ |
| vencido (G4, X4) | | ✓ |
| rascunho | **nunca** aparece para leitores; só na gestão (de quem gere) | |

## 4. Escrita: quem gerencia (vale para cada operação)

Operações: **criar**, **editar**, **publicar**, **arquivar**, **voltar a publicar**, **excluir**,
**fixar** (por `editar`), **salvar imagem**, **remover imagem** e **ler pela gestão**
(`listar_informativos_gestao`, `ler_informativo_gestao`). Todas dependem **só do escopo** do informativo
(o resultado é o mesmo para cada operação; os casos especiais ficam na seção 5):

| Informativo | ADM | LX | LY | LXY | PX | REB | EXP | ENT | NM | PY | PEN | REC | ANO |
|-------------|:---:|:--:|:--:|:---:|:--:|:---:|:---:|:---:|:--:|:--:|:---:|:---:|:---:|
| **geral** | ✓ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ |
| **de X** | ✓ | ✓ | ✗ | ✓ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ |
| **de Y** | ✓ | ✗ | ✓ | ✓ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ |

- Negado, para quem não é administrador, é sempre `sem_permissao`, **igual** para informativo que existe e
  que não existe (não revela existência). O visitante (ANO) recebe `permission denied` do banco (nem chega à
  função).
- **Leitura de gestão** negada devolve **vazio**, não erro.
- **Criar** só tem a coluna do escopo informado (`p_ministerio` nulo = geral).

## 5. Casos especiais (cada um é um teste próprio)

| # | Caso | Resultado esperado |
|---|------|--------------------|
| E1 | ADM marca **público** em geral (G2) | ✓; `editado_em` **não** muda |
| E2 | ADM marca **público** em informativo de X | `publico_so_geral` |
| E3 | LX / LXY marca público no X2, ou cria X com público | `sem_permissao` |
| E4 | LX **desmarca** público (ou tenta alterá-lo) em geral | `sem_permissao` |
| E5 | (teste `087`) Banco: inserir direto `publico = true` com `ministerio_id` preenchido (como dono do banco) | recusado pela restrição (CHECK) |
| E6 | (teste `087`) Tentar mudar `ministerio_id` depois de criado (como dono do banco) | recusado pelo gatilho (escopo imutável) |
| E7 | ADM publica / volta a publicar em ministério **desativado** (Z) | `ministerio_inativo` |
| E8 | ADM edita, arquiva ou exclui em Z (desativado) | ✓ |
| E9 | Líder de Z tenta qualquer operação em Z | `sem_permissao` |
| E10 | Arquivar rascunho; publicar o já publicado; voltar a publicar o publicado | `transicao_invalida` |
| E11 | Publicar com validade vencida sem nova validade; com nova validade válida | `validade_vencida`; ✓ |
| E12 | Fixar o 4º no escopo; fixar em escopo **outro** com vaga | `limite_fixados`; ✓ |
| E13 | Arquivar/vencer/excluir um fixado libera a vaga | próxima fixação ✓ |
| E14 | Texto com `<script>`, `<img onerror>` ou link `javascript:` por chamada **direta** | `texto_invalido` |
| E15 | Imagem que não é JPEG, ou > 500 KB, ou sem descrição | `imagem_invalida` / `descricao_obrigatoria` |
| E16 | Chamar `salvar_imagem_informativo` em informativo que a pessoa só **lê** (PX em X2) | `sem_permissao` |
| E17 | Leitor lê `publico` ou `criado_por` direto na tabela, ou pela visão | negado (sem permissão de coluna) / coluna inexistente na visão |
| E18 | Leitor tenta `insert`, `update` ou `delete` direto na tabela (inclusive do próprio informativo) | `permission denied` |
| E19 | Visitante (ANO) consulta tabela, visão e imagem, e chama qualquer função | `permission denied` em todos |

## 6. Mudanças ao longo do tempo (o **mesmo** informativo, a **mesma** pessoa)

| # | Antes → Depois | Resultado esperado |
|---|----------------|--------------------|
| T1 | PX **sai** de X | deixa de ver X2 e X3 **na hora** (próxima consulta) |
| T2 | NM **entra** em X | passa a ver X2 (principal) e X3 (arquivados); não vê X1 |
| T3 | LX é **rebaixado** a participante | continua lendo X2, **perde** a gestão e o acesso aos rascunhos |
| T4 | PX é **promovido** a líder de X | passa a gerir X e ver X1 |
| T5 | PEN é **aprovado** | passa a ver os gerais e os de seus ministérios |
| T6 | PX tem o acesso **removido** (`acesso_removido`) | deixa de ver tudo, inclusive os gerais |
| T7 | Administrador **desativa** X com X2 publicado | X2 vira arquivado (efetivo e guardado); X1 continua rascunho; participantes ainda leem X2 em "Arquivados" |
| T8 | Administrador **reativa** X | X2 continua arquivado (**nada republica sozinho**); só `publicar_informativo` o traz de volta |
| T9 | X2 tem validade **hoje**; o relógio avança 1 dia | hoje X2 ainda está na lista principal; no dia seguinte **sai** dela e aparece em "Arquivados" (e libera a vaga de fixado) |
| T10 | Conta do **autor** é excluída | o informativo permanece (`criado_por` nulo) |

## 7. Como cada camada de teste cobre a matriz

| Camada | Arquivo | Cobre |
|--------|---------|-------|
| **1. Banco (pgTAP)** | `supabase/tests/077_rls_informativos.test.sql` | seção 3 inteira: para cada recurso, o **mapa dos 13 atores** → ✓/✗, via tabela, visão e imagem; mais E17 a E19 (colunas, escrita direta e visitante) |
| | `078_visibilidade_informativos.test.sql` | listas principal/arquivados, situação efetiva, validade, "Novo", ordem, fixados no topo, filtros |
| | `079_gestao_permissoes_informativos.test.sql` | seção 4, parte 1: **6 operações** (criar, editar, publicar, fixar, salvar e remover imagem) × 3 escopos, mapa dos 13 atores em cada uma (18 asserções) |
| | `088_gestao_permissoes_situacao.test.sql` | seção 4, parte 2: **3 operações** (arquivar, voltar a publicar, excluir) × 3 escopos (9 asserções); com `086` (ler pela gestão) fecham as 10 operações |
| | `080_casos_especiais_informativos.test.sql` | E11, E14, E15, E16 |
| | `091_publico_informativos.test.sql` | E1 a E4 |
| | `087_restricoes_informativos.test.sql` | E5 e E6 (restrições e gatilho da tabela) |
| | `081_ciclo_informativos.test.sql`, `089_arquivar_excluir_informativos.test.sql` | transições, `publicado_em` só na 1ª vez, `editado_em`, E10 |
| | `082_fixados_informativos.test.sql` | limite de 3 por escopo, escopos independentes, vaga liberada (E12 e E13) |
| | `083_mudancas_participacao_informativos.test.sql` | seção 6 (T1 a T10) e E7 a E9, mais regressão de `desativar_ministerio` |
| | `084_imagem_informativos.test.sql` | imagem: limites, assinatura, descrição, troca, cascata, `editado_em` |
| | `085_texto_informativos.test.sql` | restrições do texto e dos links (rede de segurança do banco) |
| | `086_gestao_leitura_informativos.test.sql`, `090_listar_gestao_informativos.test.sql` | `ler_informativo_gestao`, `ministerios_para_informativo` e `listar_informativos_gestao` (vazio, nunca erro, para quem não gere) |
| **2. API real** | `tests/integration/informativos-acesso-api.test.ts` | os atores ADM, LX, LY, PX, EXP, NM, **PEN** e **ANO** com **login e JWT de verdade** pelo PostgREST: seções 3, 4 e E17 a E19 |
| | `tests/integration/informativos-fixados-concorrentes.test.ts` | duas sessões fixando o último lugar ao mesmo tempo (CS-006) |
| **3. Telas** | `tests/e2e/informativos-acesso.spec.ts` | ADM, LX, LY, PX, EXP, NM e PEN no navegador: lista, **endereço direto** do informativo, **rota da imagem** (404), tela de gestão (redirecionamento) |
| | `tests/e2e/informativos-leitura.spec.ts`, `-gestao.spec.ts`, `-imagem.spec.ts`, `-fixados-validade.spec.ts`, `-publico.spec.ts` | histórias 1 a 7 da spec |
| | `tests/e2e/acessibilidade.spec.ts` (ajustado) | telas novas sem violações (axe) |

## 8. Como os testes de banco funcionam (explicação didática, constituição IV)

1. **Cada teste pgTAP é uma transação que termina em `rollback`**: nada fica no banco. Ele cria a massa
   (ministérios, pessoas, informativos), executa e confere.
2. **Fingir ser uma pessoa**: o teste grava o identificador da pessoa no "JWT" da sessão
   (`set_config('request.jwt.claims', …)`) e troca para o papel `authenticated` (`set local role`). Daí em
   diante o banco responde **exatamente como responderia àquela pessoa**. Para o visitante, o papel é `anon`.
3. **Armadilha 1: testar como dono do banco.** O dono ignora a RLS. Se o teste esquecer de trocar de papel,
   tudo "passa". A função auxiliar `como(ator)` **confere** `current_user = 'authenticated'` e o `sub` do JWT
   antes de qualquer asserção.
4. **Armadilha 2: o teste "negativo" que passa por engano.** "Fulano vê 0 linhas" também é verdade se a
   massa não foi criada. Por isso cada recurso é conferido **como um mapa** que contém ✓ e ✗, e antes disso o
   teste confere que a massa existe (como administrador, contagem igual à esperada).
5. **Mapa por asserção**: uma função auxiliar monta, para um recurso, a lista `ator → ✓/✗` e a asserção
   `results_eq` a compara com a lista esperada, que é **a tabela deste documento copiada para dentro do
   teste**. Se alguém mudar uma regra, o teste mostra **qual ator × qual recurso** mudou.
6. **Escrita por ator sem estragar a massa**: a operação roda num sub-bloco que **sempre desfaz** (levanta de
   propósito um erro `ok_desfazer` no fim). Quando o resultado é `ok_desfazer`, a operação **teria dado
   certo**; qualquer outro texto é o erro devolvido (`sem_permissao`, `limite_fixados` …). Assim os 13 atores
   repetem a mesma operação sobre os mesmos dados.
7. **Teste do teste (sabotagem)**: antes do PR, a regra é quebrada de propósito (por exemplo,
   `pode_ler_informativo` passa a devolver `true`) e a suíte **precisa** ficar vermelha. Anotar o resultado
   no PR. Sem isso, não há prova de que os testes pegariam um erro de verdade.
8. **O banco local do teste e o de produção usam as mesmas migrações** (workflow `migracoes.yml`, ADR 0005).
   Nenhum teste altera o relógio do app: só redefine `agora_sp()` **dentro da transação**.

## 9. Invariantes de segurança (devem valer para sempre; cada um tem teste)

1. Ninguém lê um informativo que a regra da seção 3 não permite, **por nenhum caminho**: tabela, visão, imagem,
   lista, endereço direto ou função.
2. Ninguém escreve fora da seção 4, **por nenhum caminho**: o app, a API ou uma chamada direta de função.
3. Quem não pode ler recebe a **mesma resposta** de um informativo que não existe.
4. Conta que não é `aprovado` **nunca** lê nem gere, mesmo com vínculo.
5. Nenhum texto executável é gravado, e nenhum chega a ser executado ao exibir.
6. O limite de fixados nunca é ultrapassado, nem com ações simultâneas.
7. Nenhuma ação parcial: informativo publicado sempre tem `publicado_em`; imagem sempre tem informativo.
