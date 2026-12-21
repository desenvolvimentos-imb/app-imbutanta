# Contrato do banco: Folha do culto

Todas as funções são `security definer`, `set search_path = public`, `revoke execute … from public, anon`, `grant execute … to authenticated`. O erro é a **mensagem** da exceção
(código curto, traduzido para português em `src/lib/folha-culto/erros.ts`, como nas escalas). Datas e horas locais de Brasília. Tabelas e colunas em
[../data-model.md](../data-model.md).

Códigos de erro desta funcionalidade: `sem_permissao`, `nao_encontrado`, `culto_invalido`, `culto_cancelado`, `conflito_versao`, `limite_momentos`, `momento_invalido`,
`responsavel_invalido`, `ordem_sem_momentos`, `ordem_ja_existe`, `ordem_origem_vazia`, `escala_cancelada`, `escala_somente_leitura`, `ministerio_inativo`.
(Os três últimos já existem nas escalas e mantêm a mensagem.)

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
`grant` a `authenticated` (a tela usa para mostrar ou esconder o botão; esconder **não** é segurança).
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
    "responsaveis": [ { "posicao", "perfil_id" } ]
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
Divergência: `escala.data <> ocorrencia.data` OU (`not dia_inteiro` E `escala.horario <> hora_inicio`).

### `divergencias_do_ministerio(p_ministerio uuid) returns table (escala_id uuid, ocorrencia_id uuid, culto_cancelado boolean, divergente boolean)`
`stable`. Só gestor do ministério (administrador ou líder). Escalas **não canceladas e de hoje em diante** com culto válido e (`divergente` ou `culto_cancelado`). Alimenta o aviso do líder na lista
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
1. `exigir_administrador()`; `eh_culto` (senão `culto_invalido`); trava a ocorrência e a ordem (`for update`).
2. Ordem inexistente: `p_versao` tem de ser `0` (cria `em_edicao`); existente: `p_versao` tem de ser igual à atual (senão `conflito_versao`, nada gravado).
3. Valida `p_momentos` (array de `{titulo, duracao_minutos?, responsavel_perfil_id?, responsavel_texto?, observacao?}`, na ordem desejada): 0 a 40 itens (`limite_momentos`), textos e
   duração nos limites, no máximo um responsável (`momento_invalido`); `responsavel_perfil_id` precisa ocupar vaga em escala **publicada** ligada ao culto (`responsavel_invalido`).
4. Substitui os momentos (`posicao` 1..n pela ordem recebida) e soma 1 em `versao`; `atualizado_em = now()`. **Não** altera `situacao`: se estava publicada, a nova versão já vale (FR-014).

Salvar `[]` numa ordem **em edição** é permitido (esvazia); numa ordem **publicada** com `[]` é recusado (`ordem_sem_momentos`: despublique antes).

### `publicar_ordem_culto(p_ocorrencia uuid, p_versao integer, p_publicar boolean) returns integer`
Só administrador. Confere `versao` (`conflito_versao`). `p_publicar = true`: exige ≥ 1 momento (`ordem_sem_momentos`) e marca `publicada` com `publicada_em`; `false`: volta a `em_edicao`. Idempotente
(repetir o mesmo estado não soma versão nem registra no histórico). Devolve a versão.

### `copiar_ordem_culto(p_destino uuid, p_origem uuid, p_substituir boolean default false) returns integer`
Só administrador. Copia **os momentos** de `p_origem` para `p_destino` (ambos cultos válidos, origem diferente do destino).
- Origem sem momentos: `ordem_origem_vazia`. Destino que já tem momentos e `p_substituir = false`: `ordem_ja_existe` (a tela pede confirmação).
- Cópia de **texto**: título, duração, observação e posição; o responsável **pessoa** vira `responsavel_texto` com o nome atual; o responsável texto é copiado. A ordem de destino nasce
  `em_edicao` (nunca publicada). A origem **não muda**.
- Histórico: `historico_lote_iniciar('copia_ordem')` … `historico_lote_resumir('agenda','criou','ordem_culto', <destino>, …, {copiada_de, momentos})`.
- Devolve a versão da ordem de destino.

### `ligar_escala_culto(p_escala uuid, p_ocorrencia uuid) returns public.escalas`
Gestor do ministério da escala (usa `exigir_gestor_escala`, que trava a escala). `p_ocorrencia = null` **desliga**.
- Escala cancelada: `escala_cancelada`; escala encerrada (passada): `escala_somente_leitura` (via `exigir_escala_editavel`); ministério desativado: `ministerio_inativo`.
- Culto: `eh_culto` (`culto_invalido`); culto cancelado (`culto_cancelado`). Ligar ao culto a que já está ligada é idempotente.
- Grava só `escalas.culto_ocorrencia_id`. **Não** altera data, horário, observação, vagas, respostas, situação nem pedidos de troca (nem `atualizada_em`).
- Histórico: registro explícito ("ligou a escala ao culto «título data»" / "desligou"), com o gatilho de `escalas` ignorando a coluna.

## 4. Gatilhos e efeitos de outras funções (sem mudar essas funções)

| Evento | Efeito na folha |
|---|---|
| `publicar_escala` / `cancelar_escala` | a escala entra/sai da folha na próxima leitura; o acesso de quem só tinha essa vaga muda na hora |
| `remover_vaga` / `salvar_vaga` | idem; quem perde a última vaga perde o acesso |
| `desativar_ministerio` (cancela escalas futuras) | idem |
| `editar_evento` mudando data/horário | escala **não** muda; `divergente` passa a verdadeiro |
| `editar_evento` mudando `tipo` para outro | `eh_culto` falso: folha some, ordem e ligação ficam dormentes |
| `cancelar_ocorrencias` | `cancelada` aparece na folha; nada mais muda |
| `editar_evento` encurtando série / `excluir_evento` | ocorrência apagada: ordem cai em cascata; `culto_ocorrencia_id` vira nulo |
| exclusão de conta | `responsavel_perfil_id`, `criado_por` e vagas viram nulo/aberto (nada de nome sobra, exceto texto digitado) |

## 5. Estado interno e performance

`ler_folha_culto` faz poucas leituras indexadas: `escalas_culto_idx`, `vagas_escala_ordem_idx`, a PK de `ordens_culto` e `momentos_culto (ocorrencia_id, posicao)`. Nada é cacheado.
