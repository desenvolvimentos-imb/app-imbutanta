# Modelo de Dados: Notificações, Lembretes e Avisos no Celular

Cinco tabelas novas, dois tipos novos, funções internas e públicas e nenhuma coluna nova em tabelas existentes. Detalhe das funções em [contracts/banco-rpc.md](contracts/banco-rpc.md).

## Tipos novos

- `categoria_aviso`: `escalas_trocas`, `disponibilidade`, `informativos`, `estudos`, `gestao`.
- `canal_aviso`: `app`, `aparelho`. (WhatsApp entra acrescentando um valor, sem mudar o resto: RF-041.)
- `tipo_aviso` (lista fechada; cada tipo pertence a uma categoria e diz se **pede ação**):

| Tipo | Categoria | Pede ação | Link |
|---|---|---|---|
| `escala_incluida` | escalas_trocas | sim (responder à escala) | `/minhas-escalas` |
| `escala_alterada` | escalas_trocas | sim (se ainda não respondeu) | `/minhas-escalas` |
| `escala_cancelada` | escalas_trocas | não | `/minhas-escalas` |
| `escala_retirada` | escalas_trocas | não | `/minhas-escalas` |
| `troca_pedida` | escalas_trocas | sim (aceitar ou recusar) | `/pedidos-de-troca` |
| `troca_resultado` | escalas_trocas | não | `/pedidos-de-troca` |
| `troca_para_aprovar` | escalas_trocas | sim (aprovar ou recusar) | `/pedidos-de-troca` |
| `lembrete_escala_vespera` | escalas_trocas | não | `/minhas-escalas` |
| `lembrete_escala_resposta` | escalas_trocas | sim (responder) | `/minhas-escalas` |
| `consulta_aberta` | disponibilidade | sim (responder) | `/disponibilidade` |
| `lembrete_consulta_prazo` | disponibilidade | sim (responder) | `/disponibilidade` |
| `informativo_novo` | informativos | não | `/informativos/<id>` |
| `estudo_novo` | estudos | não | `/estudos/<id>` |
| `pedido_entrada` | gestao | não (a pendência cuida) | `/aprovacoes` |
| `conta_nova` | gestao | não | `/aprovacoes` |

## Tabela `avisos`

| Coluna | Tipo | Regra |
|---|---|---|
| `id` | `uuid` | chave, `gen_random_uuid()` |
| `perfil_id` | `uuid` | `not null`, `references perfis (id) on delete cascade` (exclusão da conta apaga, RF-046) |
| `categoria` | `categoria_aviso` | `not null` |
| `tipo` | `tipo_aviso` | `not null` |
| `dados` | `jsonb` | `not null default '{}'`; só `evento`, `data`, `horario`, `ministerio`, `titulo`; `check` de tamanho (≤ 500 bytes); **nunca** pessoa, sexo ou telefone |
| `link` | `text` | `not null`; `check (link ~ '^/[A-Za-z0-9/_-]*$')` (só caminho interno) |
| `ministerio_id` | `uuid` | nulo ou `references ministerios (id) on delete restrict`; escopo de leitura (D16) |
| `escala_id`, `consulta_id`, `informativo_id`, `estudo_id`, `pedido_troca_id`, `pedido_entrada_id` | `uuid` | todos nulos ou **um** preenchido, cada um `references … on delete cascade` (RF-044); `check` de no máximo um |
| `chave` | `text` | `not null`; `unique (perfil_id, chave)` (D3) |
| `criado_em` | `timestamptz` | `not null default now()` |
| `lido_em` | `timestamptz` | nulo = não lido (só se guarda isso e quando: RF-048) |
| `resolvido_em` | `timestamptz` | nulo = não resolvido; só tipos que pedem ação |

- Índices: `(perfil_id, criado_em desc, id desc)` para a lista; parcial `(perfil_id) where lido_em is null and resolvido_em is null` para a contagem; um por chave
  estrangeira de conteúdo (cascata sem varredura).
- **Leitura**: RLS ligada; política de `select` = dono **e** (`ministerio_id` nulo ou participa do ministério). **Sem política** de escrita e sem `insert/update/delete`
  para `anon` e `authenticated`: só funções escrevem.
- Retenção: apagado com mais de 90 dias (D15).

## Tabela `preferencias_aviso`

| Coluna | Tipo | Regra |
|---|---|---|
| `perfil_id` | `uuid` | `references perfis (id) on delete cascade` |
| `categoria` | `categoria_aviso` | |
| `canal` | `canal_aviso` | |
| `ligado` | `boolean` | `not null` |

- Chave `(perfil_id, categoria, canal)`. **Só guarda o que a pessoa mudou**; ausência = padrão (D6).
- Padrões: `app` ligado em todas; `aparelho` ligado em `escalas_trocas`, `disponibilidade`, `gestao`; desligado em `informativos`, `estudos`.
- Restrição: a categoria `gestao` só aceita escrita de quem decide (administrador ou líder de algum ministério), conferida na função.
- Leitura própria por política; escrita só pela função `salvar_preferencia_aviso`.

## Tabela `configuracoes_aviso`

| Coluna | Tipo | Regra |
|---|---|---|
| `perfil_id` | `uuid` | chave, `references perfis (id) on delete cascade` |
| `lembrete_escala` | `text` | `check in ('vespera','tres_dias','ambos')`, padrão `'ambos'` |
| `convite_dispensado_em` | `timestamptz` | nulo = nunca dispensou |
| `convite_recusado` | `boolean` | `not null default false` ("Não quero") |

- Convite aparece se a pessoa não tem aparelho, não recusou e (nunca dispensou **ou** dispensou há 30 dias ou mais). Ativar um aparelho encerra o convite.

## Tabela `aparelhos_aviso` (fechada)

| Coluna | Tipo | Regra |
|---|---|---|
| `id` | `uuid` | chave |
| `perfil_id` | `uuid` | `references perfis (id) on delete cascade` |
| `nome` | `text` | `check (char_length(btrim(nome)) between 1 and 60)`, por exemplo "iPhone, Safari" |
| `ativado_em` | `timestamptz` | `not null default now()` |
| `estado` | `text` | `check in ('ativo','desativado')` |
| `endpoint` | `text` | **dado técnico**; `unique`; `check (endpoint ~ '^https://')` |
| `chave_p256dh`, `chave_auth` | `text` | **dados técnicos** |
| `ultimo_teste_em` | `timestamptz` | limite de 1 teste por minuto |

- **Fechada**: RLS ligada, sem política, `revoke all` de `anon` e `authenticated` (padrão do ADR 0021). Só funções `security definer` e o `service_role` leem.
- Limite de **5 linhas por pessoa**, conferido na ativação com trava por pessoa. Índice `(perfil_id)`.

## Tabela `entregas_aviso` (fechada)

| Coluna | Tipo | Regra |
|---|---|---|
| `aviso_id` | `uuid` | `references avisos (id) on delete cascade` |
| `canal` | `canal_aviso` | `check (canal <> 'app')` |
| `enviar_apos` | `timestamptz` | resultado de `entrega_apos_de` (D10) |
| `enviada_em` | `timestamptz` | nulo = pendente; preenchido por `reservar_entregas_aviso` |

- Chave `(aviso_id, canal)`. Índice parcial `(enviar_apos) where enviada_em is null`. Fechada como a anterior. Linhas enviadas há mais de 7 dias são apagadas com os avisos antigos.

## Transições de estado

- **Aviso**: criado (não lido) → lido (ao abrir ou "Marcar todos como lidos") ; criado → resolvido (a pessoa age; só tipos que pedem ação); lido → resolvido (também). Nunca volta a não lido.
- **Aparelho**: `ativo` ⇄ `desativado` (por `sincronizar_aparelho_aviso`, quando a permissão é tirada ou devolvida); removido (pela pessoa, pela saída da conta, por 404/410 ou por troca de dono).
- **Entrega**: pendente → enviada (reserva atômica). Não há "falhou": falha é registrada no servidor e não repete (D9).

- `conta_nova` não tem chave de origem: se a conta nova for excluída, o aviso do administrador permanece apontando para `/aprovacoes` até ser apagado aos 90 dias (efeito inofensivo, aceito).

## Relações com o que já existe

`avisos` ← gatilhos de `escalas`, `vagas_escala`, `respostas_escala`, `pedidos_troca`, `consultas_disponibilidade`, `respostas_disponibilidade`, `informativos`, `estudos`,
`pedidos_entrada_ministerio`, `perfis`. Nada nessas tabelas muda de forma; só ganham gatilhos novos (cada um em migração nova, com nome iniciado por `avisos_`).
