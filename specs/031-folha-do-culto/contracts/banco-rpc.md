# Contrato do banco: Folha do culto

Todas as funções são `security definer` e `set search_path = public`. Os privilégios são **por objeto** (tabela abaixo); a autorização por papel (administrador, gestor, pessoa escalada) é decidida **dentro** de cada função. O erro é a **mensagem** da exceção
(código curto, traduzido para português em `src/lib/folha-culto/erros.ts`, como nas escalas). Datas e horas locais de Brasília. Tabelas e colunas em
[../data-model.md](../data-model.md).

Códigos de erro desta funcionalidade: `sem_permissao`, `nao_encontrado`, `culto_invalido`, `culto_cancelado`, `conflito_versao`, `limite_momentos`, `momento_invalido`,
`responsavel_invalido`, `ordem_sem_momentos`, `ordem_ja_existe`, `ordem_origem_vazia`, `escala_cancelada`, `escala_somente_leitura`, `ministerio_inativo`.
(Os três últimos já existem nas escalas e mantêm a mensagem.)

### Privilégios por objeto (a migração e o pgTAP 191 seguem esta tabela)

| Objeto | `public` | `anon` | `authenticated` | `service_role` |
|---|---|---|---|---|
| Tabelas `ordens_culto` e `momentos_culto` | nada | nada | nada | nada (como o histórico 029; o app não usa a chave de serviço aqui) |
| `eh_culto` (**interna**: só chamada por outras funções `security definer`) | sem execute | sem execute | sem execute | sem execute |
| `pode_ver_folha`, `ler_folha_culto`, `culto_da_escala`, `cultos_das_minhas_escalas` | sem execute | sem execute | **execute** | sem execute |
| `listar_cultos_para_escala`, `divergencias_do_ministerio`, `listar_ordens_para_copiar` | sem execute | sem execute | **execute** (a função devolve vazio a quem não é gestor/administrador) | sem execute |
| `salvar_ordem_culto`, `publicar_ordem_culto`, `copiar_ordem_culto`, `ligar_escala_culto` | sem execute | sem execute | **execute** (a função recusa com `sem_permissao` a quem não é administrador, ou gestor da escala) | sem execute |

O Supabase concede execute a `anon`, `authenticated` e `service_role` por padrão em funções novas do esquema `public`; por isso a migração faz `revoke execute … from public, anon, authenticated, service_role` em **todas** e depois o `grant` só onde a tabela diz. O pgTAP 191 prova a tabela inteira com `has_table_privilege` e `has_function_privilege` para os quatro papéis.

## 1. Regra de acesso (interna e exposta)

### `eh_culto(p_ocorrencia uuid) returns boolean`
`stable`. Verdadeiro se a ocorrência existe e `eventos.tipo = 'culto'`. Interna (sem `grant` ao app).

### `pode_ver_folha(p_ocorrencia uuid) returns boolean`
`stable`. **A regra única** (research D5):

```text
papel_aprovado_atual() não nulo
E eh_culto(p_ocorrencia)
E ( papel_aprovado_atual() = 'administrador'
    OU existe vaga: vagas_escala.perfil_id = auth.uid()
                    em escalas com situacao = 'publicada' e culto_ocorrencia_id = p_ocorrencia )
```
`grant` a `authenticated` conforme a tabela de privilégios (a tela usa para mostrar ou esconder o botão; esconder **não** é segurança).
Não olha `respostas_escala` (quem recusou mantém a vaga e o acesso), nem `eventos.so_lideranca` (Q2-A), nem o ministério da vaga.

## 2. Leitura

### `ler_folha_culto(p_ocorrencia uuid) returns jsonb`
`stable`. **`null`** se `not pode_ver_folha(p_ocorrencia)` (inexistente e proibido dão a mesma resposta). Senão:

```jsonc
{
  "culto": { "ocorrencia_id", "titulo", "data", "hora_inicio", "hora_fim", "dia_inteiro", "local", "cancelada", "ministerio_nome" },
  "papel": "administrador" | "escalada",
  "escalas": [            // só situacao = 'publicada'; ordem: horario, ministerio, evento
    { "id", "ministerio_id", "ministerio", "evento", "data", "horario", "divergente": true|false,
      "vagas": [ { "funcao", "rotulo", "pessoa": { "nome" } | null, "em_aberto": true|false, "minha": true|false } ] }   // ordem de v.ordem
  ],
  "ordem": null | {       // administrador: sempre que existir; pessoa escalada: só se situacao = 'publicada'
    "situacao": "em_edicao" | "publicada",
    "momentos": [ { "posicao", "titulo", "duracao_minutos", "observacao",
                    "responsavel": { "tipo": "pessoa" | "texto", "nome" } | null, "meu": true|false } ]
  },
  "ordem_publicada": true|false,   // para a pessoa escalada saber se mostra o aviso "ainda não publicada" (ordem nula + false)
  "edicao": null | {               // SÓ administrador
    "versao": 3, "momentos_ids": [ ... ], "pessoas": [ { "id", "nome" } ],
    "responsaveis": [ { "posicao", "perfil_id", "escalada": true|false } ]   // escalada = false: a pessoa gravada perdeu a vaga (Q9-A); o editor mostra "não está mais escalada" e a conserva
  }
}
```

Garantias (testadas por varredura de chaves): **nunca** `resposta`, `motivo`, `observacao` da escala, telefone, sexo, e-mail, `criado_por`, `descricao`/`link` do evento, nem `id` de
pessoa fora do bloco `edicao` (administrador). `pessoas` = quem ocupa vaga em escala publicada ligada ao culto (candidatos a responsável).

### `culto_da_escala(p_escala uuid) returns jsonb`
`stable`. `null` se a pessoa não pode ler a escala (mesma visibilidade de `ler_escala`) ou a escala não tem culto **válido** (culto apagado, ou que deixou de ser culto: Q5-A).

```jsonc
{ "ocorrencia_id", "titulo", "data", "hora_inicio", "dia_inteiro", "cancelado": true|false,
  "divergente": true|false, "pode_ver_folha": true|false }
```
Divergência (condição **atual**, não histórico): `escala.data <> ocorrencia.data` OU (`not dia_inteiro` E `escala.horario <> hora_inicio`). Vale tanto para o culto remarcado quanto para a escala ligada a culto de outra data (Q6), e some quando os dois coincidem de novo.

O **editor** da escala usa `ocorrencia_id` para mostrar o vínculo atual como opção do seletor mesmo quando o culto já não está na janela de `listar_cultos_para_escala` (cancelado, passado, mais de 90 dias). Culto dormente (Q5) devolve `null`: a tela o trata como "sem culto" e **não** altera a ligação gravada se a pessoa não mexer no campo.

### `divergencias_do_ministerio(p_ministerio uuid) returns table (escala_id uuid, ocorrencia_id uuid, culto_cancelado boolean, divergente boolean)`
`stable`. Só gestor do ministério (administrador ou líder). Escalas **não canceladas e de hoje em diante** com culto válido e (`divergente` ou `culto_cancelado`; "divergente" é a condição atual). Alimenta o aviso do líder na lista
de escalas sem alterar `listar_escalas_ministerio`. Vazio para os demais.

### `cultos_das_minhas_escalas() returns table (escala_id uuid, ocorrencia_id uuid, culto_cancelado boolean, divergente boolean)`
`stable`. Para cada escala **publicada** em que a pessoa ocupa vaga e que tem culto válido. A tela de "Minhas escalas" faz o encontro por `escala_id`. Vazio sem login ou conta não aprovada.

### `listar_cultos_para_escala(p_ministerio uuid) returns table (ocorrencia_id uuid, titulo text, data date, hora_inicio time, dia_inteiro boolean)`
`stable`. Só gestor do ministério. Cultos **não cancelados**, `data >= hoje_sp()` e até 90 dias à frente, no máximo 30, por data e hora. Não depende de `pode_ver_evento` (o líder liga a
escala mesmo a culto "só liderança").

### `listar_ordens_para_copiar() returns table (ocorrencia_id uuid, titulo text, data date, momentos integer, situacao public.situacao_ordem_culto)`
`stable`. Só administrador. As 20 ordens com ≥ 1 momento mais recentes por data, de cultos existentes.

## 3. Escrita

### `salvar_ordem_culto(p_ocorrencia uuid, p_versao integer, p_momentos jsonb) returns integer`
Só administrador. Devolve a **nova versão**. Em uma transação:
1. `exigir_administrador()`; `eh_culto` (senão `culto_invalido`); trava a **ocorrência** e depois a **ordem** (`for update`, nessa ordem; ver data-model, "Ordem de travas").
2. Ordem inexistente: `p_versao` tem de ser `0` (cria `em_edicao` com `versao = 1`); existente: `p_versao` tem de ser igual à atual (senão `conflito_versao`, nada gravado).
3. Valida `p_momentos` (array de `{id?, titulo, duracao_minutos?, responsavel_perfil_id?, responsavel_texto?, observacao?}`, na ordem desejada; `id` é o do momento existente, devolvido em `edicao.momentos_ids`): 0 a 40 itens (`limite_momentos`), textos e
   duração nos limites (título 1–80, observação até 600, responsável em texto 1–100 caracteres, duração 1–600 minutos), no máximo um responsável (`momento_invalido`); `responsavel_perfil_id` precisa ocupar vaga em escala **publicada** ligada ao culto (`responsavel_invalido`). **Q9 = A (atribuição mantida × nova seleção)**: a conferência da vaga vale só para **nova seleção**. É **atribuição mantida** o item que traz o `id` de um momento já gravado nesta ordem cujo `responsavel_perfil_id` gravado é **o mesmo** enviado: o vínculo é conservado sem conferir a vaga (a pessoa pode ter perdido a vaga) e o momento mantém o `id`. É **nova seleção** qualquer outro caso (item sem `id`, `id` de outro momento, outra pessoa no mesmo momento, mesma pessoa copiada para outro momento): exige vaga em escala publicada ligada, senão `responsavel_invalido`. Assim salvar outro momento depois da perda da vaga **não falha** e **não converte** nada em texto; trocar ou limpar o responsável é decisão do administrador. Renomear a conta muda o nome exibido; excluir a conta deixa o momento sem responsável (`set null`).
4. Substitui os momentos (`posicao` 1..n pela ordem recebida; momentos com `id` reaproveitam o `id`) e soma 1 em `versao` (devolve o novo valor); `atualizado_em = now()`. **Não** altera `situacao` nem `publicada_em`: se estava publicada, a nova versão já vale (FR-014).

Salvar `[]` numa ordem **em edição** é permitido (esvazia); numa ordem **publicada** com `[]` é recusado (`ordem_sem_momentos`: despublique antes).

### `publicar_ordem_culto(p_ocorrencia uuid, p_versao integer, p_publicar boolean) returns integer`
Só administrador. Em uma transação: `exigir_administrador()`, `eh_culto`, trava a **ocorrência** e depois a **ordem** (`for update`); ordem inexistente = `nao_encontrado`; confere `p_versao` com a atual (`conflito_versao`, nada gravado). `p_publicar = true`: exige ≥ 1 momento (`ordem_sem_momentos`) e marca `publicada` com `publicada_em = now()`; `false`: volta a `em_edicao` e zera `publicada_em`. **Transição efetiva soma 1 em `versao`** (e devolve o novo valor). Se o estado já for o pedido (e a versão conferir), é um no-op: devolve a versão atual, sem somar nem registrar no histórico.

### `copiar_ordem_culto(p_destino uuid, p_origem uuid, p_versao_destino integer, p_substituir boolean default false) returns integer`
Só administrador. Copia **os momentos** de `p_origem` para `p_destino` (ambos cultos válidos, origem diferente do destino). `p_versao_destino` é a versão do destino que a tela leu (`0` se o destino não tinha ordem); é o que impede a confirmação de "substituir" de valer sobre uma ordem que mudou depois.
- Travas: a **ocorrência de destino**, depois a **ordem de destino** (`for update`), como `salvar`; a origem só é lida. Versão do destino diferente da atual: `conflito_versao`, nada gravado.
- Origem sem momentos: `ordem_origem_vazia`. Destino que já tem momentos e `p_substituir = false`: `ordem_ja_existe` (a tela pede confirmação e reenvia com `p_substituir = true` e a mesma versão).
- Cópia de **texto**: título, duração, observação e posição; o responsável **pessoa** vira `responsavel_texto` com o nome atual inteiro (até 100 caracteres, como `perfis.nome`); o responsável texto é copiado. A ordem de destino nasce
  `em_edicao` (nunca publicada). **Destino já publicado**: com `p_substituir = true` os momentos são substituídos, a situação volta a `em_edicao` e `publicada_em` é zerado; as pessoas escaladas deixam de ver a ordem até nova publicação (decisão: o resultado da cópia fica em edição). A origem **não muda**.
- Versão do destino: criação = `1`; sobre ordem existente soma 1.
- Histórico: `historico_lote_iniciar('copia_ordem')` … `historico_lote_resumir(p_area => 'agenda', p_acao => 'criou' (destino sem ordem) ou 'alterou' (substituiu), p_tipo_item => 'ordem_culto', p_item_id => <destino>::text, p_nome_item => 'Culto de <data>', p_ministerio_id => <ministério do evento>, p_resumo => {copiada_de, momentos, substituiu})` (7 argumentos, conferido em `20261216130002_historico_gravar.sql`).
- Devolve a versão da ordem de destino.

### `ligar_escala_culto(p_escala uuid, p_ocorrencia uuid) returns public.escalas`
Gestor do ministério da escala (usa `exigir_gestor_escala`, que trava a escala). `p_ocorrencia = null` **desliga**.
- Escala cancelada: `escala_cancelada`; escala encerrada (passada): `escala_somente_leitura` (via `exigir_escala_editavel`); ministério desativado: `ministerio_inativo`.
- Culto: `eh_culto` (`culto_invalido`); culto cancelado (`culto_cancelado`). Trava a escala e lê a ocorrência com `for share`. Ligar ao culto a que já está ligada é idempotente (no-op, sem histórico). Trocar de culto grava o novo; `null` desliga. O chamador (a ação do servidor) só chama esta função quando o campo foi **alterado de propósito** (ver rotas-e-telas §7); omitido ou igual ao gravado = não chama.
- Grava só `escalas.culto_ocorrencia_id`. **Não** altera data, horário, observação, vagas, respostas, situação nem pedidos de troca (nem `atualizada_em`).
- Histórico: registro explícito na **área `escalas`, item = a escala** ("ligou a escala ao culto «título data»" / "trocou" / "desligou"), com o gatilho de `escalas` ignorando a coluna.

## 4. Gatilhos e efeitos de outras funções (sem mudar essas funções)

| Evento | Efeito na folha |
|---|---|
| `publicar_escala` / `cancelar_escala` | a escala entra/sai da folha na próxima leitura; o acesso de quem só tinha essa vaga muda na hora |
| `remover_vaga` / `salvar_vaga` | idem; quem perde a última vaga perde o acesso |
| `desativar_ministerio` | cancela as escalas do ministério com `data >= hoje_sp()` (rascunho ou publicada), **nunca as passadas**: o acesso se perde só nos cultos de hoje em diante cuja única vaga era dessas escalas; cultos passados seguem pelas vagas atuais |
| `editar_evento` mudando data/horário | escala **não** muda; `divergente` passa a verdadeiro (e volta a falso se coincidirem de novo) |
| `editar_evento` mudando `tipo` para outro | `eh_culto` falso: folha some, ordem e ligação ficam dormentes |
| `cancelar_ocorrencias` | `cancelada` aparece na folha; nada mais muda |
| `editar_evento` encurtando série / `excluir_evento` | ocorrência apagada: ordem e momentos caem em cascata; `culto_ocorrencia_id` vira nulo. O histórico guarda só o registro do evento (regra de cascata da 029); a ordem apagada e a ligação zerada não geram registro próprio |
| exclusão de conta | `responsavel_perfil_id`, `criado_por` e vagas viram nulo/aberto (nada de nome sobra, exceto texto digitado) |

## 5. Estado interno e performance

`ler_folha_culto` faz poucas leituras indexadas: `escalas_culto_idx`, `vagas_escala_ordem_idx`, a PK de `ordens_culto` e `momentos_culto (ocorrencia_id, posicao)`. Nada é cacheado.
