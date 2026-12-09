# Modelo de Dados: Conclusão e Progresso dos Estudos

Uma tabela nova, uma visão, cinco funções novas e uma função redefinida. Tudo nasce **fechado** (RLS ligada, sem permissão); a leitura entra por política e a escrita só por funções.

## `conclusoes_estudo`

| Coluna | Tipo | Regra |
|---|---|---|
| `estudo_id` | uuid not null → `estudos(id)` **on delete cascade** | exclusão do estudo apaga as conclusões (RF-014) |
| `pessoa_id` | uuid not null → `perfis(id)` **on delete cascade** | exclusão da conta apaga as conclusões (RF-016) |
| `concluido_em` | timestamptz not null default `now()` | data da conclusão; **a primeira vale** (marcar de novo não a muda) |

Chave primária `(estudo_id, pessoa_id)`: no máximo uma conclusão por pessoa e estudo. Índice `(pessoa_id, concluido_em desc)` para "Meu progresso" e filtros.
**Permissão**: `grant select` para `authenticated`; **nenhum** grant de escrita. **Política** `conclusoes_estudo_ler` (select): `pessoa_id = auth.uid()` (sem exceção para administrador ou líder).
Nada além disso: sem tempo de leitura, sem nota, sem origem do aparelho.

## Visão `estudos_com_progresso` (`security_invoker = true`)

Colunas de `estudos_leitura` (id, ministerio_id, ministerio_nome, titulo, resumo, situacao, publicado_em, editado_em, novo, capa_id, capa_alt, gerenciavel) **mais** `concluido_em` (left join com `conclusoes_estudo` pela própria pessoa).
A RLS de `estudos` e a de `conclusoes_estudo` valem por baixo, com a identidade de quem consulta. `grant select` só para `authenticated`; `estudos_leitura` não é alterada.

## Funções

| Função | Tipo | O que faz |
|---|---|---|
| `marcar_conclusao_estudo(p_estudo uuid) → timestamptz` | definer, `authenticated` | exige estudo publicado e `pode_ler_estudo`; `insert ... on conflict do nothing`; devolve a data da conclusão que ficou. Erro `estudo_indisponivel` (igual para inexistente e proibido) |
| `desmarcar_conclusao_estudo(p_estudo uuid) → void` | definer, `authenticated` | apaga a conclusão **da própria pessoa**; sem erro se não existia |
| `limpar_meu_progresso() → integer` | definer, `authenticated` | apaga todas as conclusões da própria pessoa; devolve quantas |
| `resumo_progresso() → jsonb` | **invoker**, stable, `authenticated` | `{"total": n, "concluidos": m}` sobre `estudos_com_progresso` publicados |
| `totais_conclusao_estudo(p_estudo uuid) → jsonb` | definer, `authenticated` | só `exigir_gestor_estudo`; `{"suficiente": false}` com < 5 pessoas com acesso; senão `{"suficiente": true, "concluiram": n, "com_acesso": m}` |
| `meus_dados()` | definer (redefinida) | como hoje **mais** `progresso: {conclusoes: [{estudo, concluido_em}]}`; título só do estudo que a pessoa ainda pode ler |

Nenhuma função devolve conclusões de outra pessoa. Todas as de escrita usam só `auth.uid()`.

## Estados e ciclo de vida

| Evento | Efeito nas conclusões |
|---|---|
| Pessoa marca um estudo publicado que pode ler | linha criada (ou mantida); repetir não duplica |
| Pessoa desmarca | linha apagada |
| "Limpar meu progresso" | todas as linhas da pessoa apagadas |
| Estudo volta a rascunho / é arquivado | linhas **mantidas**; o estudo sai da lista e do cálculo (RLS / filtro de situação); se voltar a publicado, volta a contar |
| Estudo excluído | cascata apaga as linhas |
| Pessoa deixa o ministério | linhas **mantidas**; estudos exclusivos saem da lista e do cálculo; voltando, o progresso volta |
| Conta excluída | cascata apaga as linhas |
| Estudo editado depois de concluído | linha mantida; a tela compara `editado_em` com `concluido_em` e mostra o aviso |

## Registro de dados pessoais
`conclusoes_estudo` → local pessoal, `secao: "progresso"`: `concluido_em` entra na cópia; `estudo_id` e `pessoa_id` são técnicas. Nova seção "Estudos concluídos" em "Meus dados", na cópia (leitura e estruturada) e na página de privacidade.
