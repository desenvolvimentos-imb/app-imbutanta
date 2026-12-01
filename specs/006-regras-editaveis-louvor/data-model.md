# Modelo de Dados: Regras Editáveis do Ministério de Louvor

Complementa o [modelo de dados da 005](../005-geracao-escalas-louvor/data-model.md). Motivos de cada
escolha em [research.md](research.md). **Nenhuma tabela é lida ou escrita direto pelo app**: tudo
passa por funções que exigem gestor do ministério (líder ou administrador), como na 005. Nenhuma
migração traz dados de pessoas (repositório público, ADR 0004).

## Visão geral

```text
ministerios 1 ──< versoes_regras 1 ──< regras_ministerio        (cada regra pertence a UMA versão)
                       │
                       └── geracoes_escala.versao_regras_id     (qual versão gerou a última geração)
```

- **Versão publicada**: tem `numero`. **Imutável** depois de publicada.
- **Versão em edição**: sem `numero`; no máximo uma por ministério.
- **Vigente**: a publicada de **maior** `numero` do ministério (não há coluna nem ponteiro).

## Tabela nova: `versoes_regras`

| Campo | Tipo | Observações |
|-------|------|-------------|
| `id` | uuid, PK | |
| `ministerio_id` | uuid, FK `ministerios` | `on delete restrict` |
| `numero` | integer, nulo | 1, 2, 3...; **nulo = versão em edição** |
| `base_numero` | integer, nulo | número da vigente quando a edição nasceu (ou foi restaurada/importada); usado para detectar "a base mudou". Nulo só na versão 1 |
| `criada_em`, `criada_por` | timestamptz, uuid (FK `perfis`, `set null`) | quem começou a edição |
| `publicada_em`, `publicada_por` | timestamptz, uuid (FK `perfis`, `set null`) | nulos enquanto em edição; `publicada_por` nulo na versão 1 |
| `nota` | text, nulo | nota da publicação, até 300 caracteres |
| `revisao` | integer, default 1 | contador da **versão**: sobe a cada escrita nas regras ou na lista de regras; a publicação confirma que validou esta revisão |

Restrições:

- `unique (ministerio_id, numero)`: numeração sem repetição (a última barreira, além da trava).
- Índice único **parcial** `(ministerio_id) where numero is null`: **uma única** versão em edição.
- `unique (id, ministerio_id)`: alvo da chave estrangeira composta das regras.
- `check ((numero is null) = (publicada_em is null))`: só publicada tem número e data.
- `check (numero is null or numero >= 1)`, `check (char_length(nota) <= 300)`.

Acesso: RLS ligada, **sem nenhuma política**, `revoke all` de `anon` e `authenticated` (igual às
tabelas da 005).

## Tabela alterada: `regras_ministerio` (as regras de uma versão)

Campos que já existem (005): `id`, `ministerio_id`, `codigo`, `tipo`, `classificacao`, `parametros`,
`ordem`, `ativa`.

| Mudança | Detalhe |
|---------|---------|
| `versao_id` uuid **não nulo** | chave estrangeira **composta** `(versao_id, ministerio_id)` → `versoes_regras (id, ministerio_id)`, `on delete cascade` (descartar a edição apaga só as regras dela; versão publicada nunca é apagada por função alguma) |
| unicidade | **sai** `unique (ministerio_id, codigo)`; **entra** `unique (versao_id, codigo)` (o mesmo código existe em várias versões) |
| `observacao` text, nulo | até 500 caracteres; sem nomes de participantes (conferido no app) |
| `essencial` boolean, default false | marcado nas 5 regras essenciais; **`check (not essencial or ativa)`**: o banco impede desativar uma essencial |
| `revisao` integer, default 1 | contador da **regra**: a tela de edição manda o que viu; se mudou, a função recusa (`regra_alterada`) |
| `codigo` | passa a ter `check (codigo ~ '^[a-z][a-z0-9_]{1,59}$')` |

Regras de integridade que o banco aplica por **gatilho** (`regras_versao_publicada_imutavel`):
inserir, alterar ou apagar regra de uma versão **publicada** é recusado (`versao_publicada`). Na
criação da versão 1, as regras são inseridas **antes** de a versão receber número (a versão nasce em
edição e é publicada em seguida, na mesma migração ou função).

`codigo` é estável e **nunca reutilizado dentro do ministério**: a função que cria regra confere todas
as versões (uma restrição única simples não serviria, pois o mesmo código existe em várias versões).

## Tabela alterada: `geracoes_escala`

| Mudança | Detalhe |
|---------|---------|
| `versao_regras_id` uuid, nulo | FK `versoes_regras`, `on delete restrict`; preenchida por `salvar_geracao`. A migração preenche a geração existente com a **versão 1** do ministério (as regras eram as da 005) |

## Restrição relaxada: `excecoes_do_lider`

O `check (regra in ('vocal3_complementar','uma_funcao_por_culto'))` é **trocado** por
`check (regra ~ '^[a-z][a-z0-9_]{1,59}$')`. A conferência da regra passa para a função
`registrar_excecao_lider`: o código precisa ser de uma regra **obrigatória** de limite por função ou
"uma função por culto" **da vigente** (erro `regra_desconhecida` caso contrário). Motivo: o limite por
função agora admite várias regras com códigos próprios ([Decisão 4](research.md#decisao-4)).

## Estados e transições

```text
                      criar_edicao                         publicar_edicao
 (sem edição) ───────────────────────► EM EDIÇÃO ───────────────────────────► PUBLICADA (nº N+1, vigente)
      ▲     restaurar_versao / substituir_edicao ─┘ │  (antes vigente: continua guardada, N)
      │                                             │
      └──────────── descartar_edicao ◄──────────────┘
```

- **Criar edição**: cópia da vigente; `base_numero` = número da vigente. Se já existe, devolve a
  existente.
- **Restaurar versão K**: cria (ou, com confirmação, **substitui**) a edição com as regras de K;
  `base_numero` = número da vigente atual. A vigente **não muda**.
- **Importar**: igual à restauração, mas com o conteúdo validado do arquivo.
- **Publicar**: confere a revisão validada; se `base_numero` ≠ número da vigente, devolve `base_mudou`
  sem publicar até o líder confirmar; dá o número `max + 1`; a edição deixa de existir (vira a
  publicada).
- **Descartar**: apaga a edição e as regras dela, com confirmação na tela.
- O que **nunca** acontece: alterar versão publicada; apagar versão publicada; ter duas edições; ter
  duas versões com o mesmo número.

## Regras de validação do conteúdo (feitas no app, a partir do catálogo)

A validação roda sobre o **conjunto inteiro** e devolve erros com **código da regra, campo e
mensagem em português**. Uma versão só é testada ou publicada com **zero erros**.

| Verificação | Exemplo de mensagem |
|-------------|---------------------|
| Tipo e classificação conhecidos e **permitidos** para o tipo | "Esta regra é sempre obrigatória: a composição vocal não pode virar preferência." |
| Parâmetros do tipo (obrigatórios, números inteiros dentro dos limites do catálogo) | "Limite de participações por pessoa no mês: informe um número de 0 a 10." |
| Funções citadas existem **e estão ativas** no ministério | "Vagas que não ocupa: a função “Contrabaixo” não existe neste ministério." |
| Vagas citadas existem no modelo de escala | "Vagas da composição: “Vocal 4” não é uma vaga das escalas do Louvor." |
| Composição: feminino + masculino = número de vagas | "A composição deve somar 3 vagas (hoje soma 4)." |
| Áudio: desejado ≥ mínimo | "O mínimo de pessoas no Áudio não pode ser maior que o desejado." |
| Ordem de conflito: cada um dos 5 termos exatamente uma vez, "regras obrigatórias" em primeiro | "A lista de prioridades repete “limite e equilíbrio”." |
| Essenciais presentes e **ativas** | "A elegibilidade é essencial e não pode ser desativada." |
| Chave que admite **uma** regra só: não há duas ativas | "Já existe uma regra de composição vocal. Edite a existente." |
| Limite por função: não há dois ativos para a **mesma** função | "Já existe um limite de participações para a função “Vocal 3”." |
| Códigos únicos e no formato | "O código “Limite 2” é inválido: use letras minúsculas, números e sublinhado." |
| Observação até 500 caracteres e **sem nomes de participantes** | "A observação cita o nome de um participante. Remova-o: as regras não podem trazer nomes de pessoas." |
| Tamanho do conjunto: até 60 regras | "O conjunto tem regras demais (máximo 60)." |

O catálogo define os **limites numéricos** e é o único lugar onde eles ficam
([motor-regras.md](contracts/motor-regras.md)).

## Parâmetros por tipo (somente o que muda em relação à 005)

| Chave | Parâmetros (novos em **negrito**) |
|-------|-----------------------------------|
| `limite_participacoes/funcao` | `escopo:"funcao"`, `funcao`, `maximo_por_mes`, `nao_ocupa_vagas`, `completa_composicao:false`, **`vaga_opcional`** (boolean; padrão `true`, que reproduz o Vocal 3 da 005), **`pode_ultrapassar_para`** (lista; usada só quando a classificação é preferência; padrão `[]`) |
| `limite_participacoes/pessoa` | os da 005; a **classificação** passa a ser lida pelo motor |
| demais | iguais à 005 |

Valores padrão são aplicados ao **ler** a regra, então as regras já gravadas continuam válidas, e
são escritos explicitamente ao **salvar** e ao **exportar** (o arquivo nunca depende de padrão
implícito).

## Dados sem pessoas

`versoes_regras` guarda só números, datas e uma nota; `regras_ministerio` guarda só códigos, tipos,
parâmetros (números, nomes de funções, listas de prioridade) e observações **sem nomes** (conferidas).
As referências a pessoas são apenas os identificadores de quem criou e de quem publicou (perfis que já
existem no app); excluir a conta faz esses campos virarem nulos (`set null`), sem apagar a versão.
