# Contrato do Banco: Funções (RPC): Regras Editáveis do Louvor

Interface entre o app Next.js e o Supabase. Segue as convenções da 001–005
([banco-rpc.md da 005](../../005-geracao-escalas-louvor/contracts/banco-rpc.md)): funções
`security definer` com `search_path` fixo, que **validam `auth.uid()` por dentro**; erros com código
estável na mensagem; cada função tem teste pgTAP (constitution IV). O app chama com
`supabase.rpc('<nome>', {...})`.

**O banco NÃO valida o conteúdo das regras** (parâmetros de cada tipo): isso é do catálogo no app
([motor-regras.md](motor-regras.md), [Decisão 2](../research.md#decisao-2)). O banco cuida de **acesso,
integridade, numeração e atomicidade**; confere só o formato geral (objeto JSON, tipo e classificação
válidos, tamanho, código no formato) e as regras que protegem o histórico.

**Papéis**: "gestor" = administrador aprovado **ou** líder válido do ministério (`eh_gestor_de`,
`exigir_gestor_ministerio`). **Toda** função abaixo exige gestor; as de escrita exigem também
ministério ativo (`ministerio_inativo`) e com regras (`geracao_sem_regras`). Quem não é gestor recebe
`sem_permissao` (escrita) ou `null` (leitura), sem revelar existência.

**Trava**: toda escrita sobre versões faz `select ... from ministerios where id = p_ministerio for
update` antes de qualquer outra coisa (como o `salvar_geracao` da 005).

## Novos códigos de erro

Somam-se aos da 001–005.

| Código | Significado | Mensagem ao usuário |
|--------|-------------|---------------------|
| `edicao_inexistente` | não há versão em edição | "Não há versão em edição. Comece uma edição primeiro." |
| `regra_inexistente` | o código não existe na versão em edição | "Essa regra não existe mais na versão em edição." |
| `regra_alterada` | a revisão da regra mudou desde que a tela abriu (RF-016) | "Esta regra foi alterada por outra pessoa. Recarregue a página antes de salvar." |
| `regra_invalida` | formato geral inválido (não é objeto, tipo ou classificação desconhecidos, tamanho) | "A regra tem um formato inválido. Confira os campos e tente de novo." |
| `regra_essencial` | tentativa de desativar uma regra essencial | "Esta regra é essencial para a geração e não pode ser desativada." |
| `codigo_invalido` | código fora do formato ou já usado no ministério | "Não foi possível criar a regra. Tente de novo." |
| `conjunto_cheio` | mais de 60 regras | "O conjunto tem regras demais (máximo 60)." |
| `versao_editada` | a revisão da edição mudou depois de validada (a publicação confere) | "A versão em edição mudou. Confira os erros e tente publicar de novo." |
| `versao_inexistente` | número de versão que não existe (restaurar, ler) | "Essa versão não existe." |
| `versao_publicada` | tentativa de alterar regra de versão publicada (gatilho) | "Versões publicadas não podem ser alteradas." |
| `nota_invalida` | nota com mais de 300 caracteres | "A nota pode ter no máximo 300 caracteres." |
| `regras_desatualizadas` | as regras vigentes mudaram durante a geração | "As regras mudaram enquanto você gerava. Gere de novo." |

## Leitura

### `ler_conjunto_regras(p_ministerio uuid)` → jsonb
Devolve **a vigente e a versão em edição** (ou `null` no campo `edicao`), numa chamada:

```json
{
  "vigente": { "id": "…", "numero": 3, "publicada_em": "…", "publicada_por_nome": "…", "nota": "…",
               "regras": [ { "codigo": "limite_mensal", "tipo": "limite_participacoes",
                             "classificacao": "preferencia", "parametros": {…}, "ordem": 6,
                             "ativa": true, "essencial": false, "observacao": null, "revisao": 1 } ] },
  "edicao": null
}
```

Com edição, `edicao` traz `id`, `base_numero`, `revisao`, `criada_em`, `criada_por_nome` e `regras`
(**todas**, ativas e desativadas). `vigente.regras` também traz as desativadas (a tela as mostra).
Não gestor: `null`.

### `listar_regras(p_ministerio uuid)` → jsonb  *(substituída)*
Mesma resposta da 005 (regras **ativas**, em ordem), agora lidas **da vigente**. Continua usada pela
geração e pela leitura simples.

### `ler_historico_regras(p_ministerio uuid)` → jsonb
Lista das versões **publicadas**, da mais recente para a mais antiga:
`[ { numero, publicada_em, publicada_por_nome, nota } ]`. Não gestor: `null`.

### `ler_versao_regras(p_ministerio uuid, p_numero integer)` → jsonb
`{ versao: {numero, publicada_em, publicada_por_nome, nota, regras:[…]}, anterior: {…mesmo formato…} | null }`.
A **anterior** é a de número imediatamente menor (para mostrar "o que mudou"; o app calcula as
diferenças com `diferencas.ts`). Erro `versao_inexistente`.

### `ler_codigos_regras(p_ministerio uuid)` → jsonb
Lista de todo código de regra já usado em **qualquer** versão do ministério (publicada ou em edição). A importação a usa para
recusar um código novo que repita um antigo. Não gestor: `null`. *(Migração `20261201120006_regras_codigos.sql`.)*

### `ler_dados_louvor(p_ministerio uuid, p_mes date)` → jsonb  *(substituída)*
O retrato da 005, com `regras` lidas **da vigente** e o campo novo
`versao_regras: { id, numero, publicada_em }`. O teste de regras usa **este mesmo retrato** e troca só
as regras.

### `ler_ultima_geracao(p_ministerio uuid)` → jsonb  *(substituída)*
Acrescenta `versao_regras: { numero, publicada_em } | null`.

## Edição

### `criar_edicao(p_ministerio uuid)` → jsonb
Se já existe edição, devolve `{ criada: false, id, revisao }`. Senão copia as regras da vigente para
uma versão nova **sem número**, com `base_numero` = número da vigente, e devolve
`{ criada: true, id, revisao: 1 }`.

### `descartar_edicao(p_ministerio uuid)` → void
Apaga a edição e as regras dela. Erro `edicao_inexistente`. A vigente e o histórico não mudam.

### `salvar_regra_edicao(p_ministerio uuid, p_codigo text, p_classificacao classificacao_regra, p_parametros jsonb, p_ativa boolean, p_observacao text, p_revisao_regra integer)` → jsonb
Atualiza a regra **da edição**. Se `revisao` da regra ≠ `p_revisao_regra`: `regra_alterada`. Se a regra
é essencial e `p_ativa` é falso: `regra_essencial`. Incrementa a revisão da regra e a da versão.
Devolve `{ revisao_regra, revisao_versao }`. O app já validou o conteúdo (catálogo); o banco confere
só o formato geral. Erros: `edicao_inexistente`, `regra_inexistente`, `regra_alterada`,
`regra_invalida`, `regra_essencial`.

### `criar_regra_edicao(p_ministerio uuid, p_tipo tipo_regra, p_prefixo_codigo text, p_classificacao classificacao_regra, p_parametros jsonb, p_observacao text)` → jsonb
Cria regra **na edição**, com código `p_prefixo_codigo` + `_N`, o menor `N` ≥ 1 **nunca usado em
nenhuma versão do ministério**. `ordem` = maior ordem + 1. Devolve `{ codigo, revisao_regra }`. Erros:
`edicao_inexistente`, `regra_invalida`, `codigo_invalido`, `conjunto_cheio`.

### `substituir_edicao(p_ministerio uuid, p_regras jsonb, p_confirmar_substituir boolean)` → jsonb
Usada pela **importação**. `p_regras` é a lista já validada (código, tipo, classificação, parâmetros,
ordem, ativa, observação). Se há edição **e** `p_confirmar_substituir` é falso, devolve
`{ substituida: false, confirmacao_necessaria: true }` sem alterar nada. Senão cria (ou esvazia e
reaproveita) a edição com `base_numero` = número da vigente e as regras do arquivo; a flag `essencial`
é herdada **por código** da vigente (um código essencial que chega desativado causa `regra_essencial`
e nada muda). Devolve `{ substituida: true, revisao }`. Atômica: tudo ou nada.

### `restaurar_versao(p_ministerio uuid, p_numero integer, p_confirmar_substituir boolean)` → jsonb
Igual a `substituir_edicao`, com as regras da versão publicada `p_numero`. **Não altera a vigente.**
Erros: `versao_inexistente` e os de `substituir_edicao`.

## Publicação

### `publicar_edicao(p_ministerio uuid, p_revisao_validada integer, p_nota text, p_confirmar_base_mudada boolean)` → jsonb
Em uma transação, sob a trava:
1. Sem edição: `edicao_inexistente`. Nota com mais de 300 caracteres: `nota_invalida`.
2. Se a `revisao` da edição ≠ `p_revisao_validada`: `versao_editada` (o conteúdo mudou depois da
   validação do app).
3. Se `base_numero` ≠ número da vigente e `p_confirmar_base_mudada` é falso: devolve
   `{ publicada: false, base_mudou: true, base_numero, vigente_numero }` **sem publicar**.
4. Senão: `numero = max(numero) + 1` do ministério; grava `publicada_em`, `publicada_por = auth.uid()`
   e `nota`; devolve `{ publicada: true, numero }`. A edição **deixa de existir** (é a publicada). A
   vigente anterior continua guardada.

## Geração (alteradas)

### `salvar_geracao(p_ministerio, p_consulta, p_resultado jsonb, p_versao text, p_versao_regras uuid, p_substituir boolean)` → jsonb  *(assinatura nova)*
Como na 005, mais: sob a trava, se `p_versao_regras` não for a vigente: `regras_desatualizadas` (nada
é gravado). Ao gravar, guarda `versao_regras_id` em `geracoes_escala`. A assinatura antiga é removida
na migração ([Decisão 7](../research.md#decisao-7)).

### `registrar_excecao_lider(p_escala uuid, p_perfil uuid, p_regra text)` → void  *(substituída)*
Em vez da lista fixa de dois códigos, confere que `p_regra` é o código de uma regra **ativa e
obrigatória** da vigente, do tipo limite por função ou "uma função por culto". Senão:
`regra_desconhecida`.

## Internas (sem acesso do app)

`versao_vigente_id(p_ministerio)`, `copiar_regras_para_versao(p_origem, p_destino)`,
`semear_regras_louvor(p_ministerio)` *(substituída: cria a versão 1 completa e é idempotente)*,
`exigir_ministerio_com_regras(p_ministerio)` *(substituída: exige regras ativas na vigente)* e
`ministerio_tem_geracao(p_ministerio)` *(substituída)*. `revoke execute` de `public`, `anon` e
`authenticated`, como as da 005.

## Testes pgTAP previstos (numeração a partir de 066)

| Arquivo | Cobre |
|---------|-------|
| `066_versoes_regras_acesso` | RLS sem política; participante, líder de outro ministério e visitante não leem nem escrevem; funções devolvem `null` ou `sem_permissao` |
| `067_migracao_versao_1` | regras da 005 viram a versão 1 (uma vigente por Louvor); a geração existente aponta a versão 1; idempotência; `semear_regras_louvor` cria a versão 1 sem violar o gatilho de imutabilidade; sem dados de pessoa; **excluir a conta de quem criou ou publicou mantém a versão e zera o campo** (LGPD) |
| `068_criar_descartar_edicao` | cópia da vigente; segunda chamada devolve a mesma; índice parcial impede duas; descartar não toca a vigente |
| `069_salvar_regra_edicao` | atualiza; `regra_alterada` por revisão; `regra_essencial`; `versao_publicada` pelo gatilho; revisões incrementam |
| `070_criar_regra_edicao` | código gerado `_N` sem reuso (inclusive de regra desativada e de versão antiga); `conjunto_cheio` |
| `071_publicar_edicao` | numeração sequencial; `versao_editada`; `base_mudou`; confirmar; atomicidade com erro forçado; vigente muda só aqui |
| `072_historico_restaurar` | histórico em ordem; `ler_versao_regras` com anterior; restaurar cria edição, não muda a vigente; `confirmacao_necessaria` |
| `076_substituir_edicao` | importação: cria ou substitui a edição; `confirmacao_necessaria` sem alterar nada; herança de `essencial` por código; `regra_essencial` atômica; a vigente nunca muda |
| `073_geracao_com_versao` | `salvar_geracao` grava a versão; `regras_desatualizadas` quando a vigente mudou; `ler_dados_louvor` e `ler_ultima_geracao` trazem a versão |
| `074_excecao_lider_regras` | `registrar_excecao_lider` aceita só regra obrigatória elegível da vigente |
| `075_teste_nao_grava` | roda o fluxo de leitura do teste e conta linhas de escalas, gerações, limitações e exceções: nada muda |
| `057_regras_padrao` (ajustado) | passa a conferir a versão 1 |

Integração (Vitest + Supabase local): `louvor-regras-padrao` (constante do código = versão 1 do
banco) e **`regras-publicacao-concorrente`** (duas publicações ao mesmo tempo: uma vence, a outra
recebe `base_mudou`, números sem repetição).
