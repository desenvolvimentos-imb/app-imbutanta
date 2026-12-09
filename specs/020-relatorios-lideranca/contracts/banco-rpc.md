# Contrato do banco: funções de relatório (020)

Todas: `security definer`, `set search_path = public`, `revoke execute … from public, anon`, `grant execute … to authenticated`. Todas começam por `exigir_acesso_relatorio(p_ministerio)` e `validar_periodo_relatorio` (quando há período).

## Porta de acesso

`exigir_acesso_relatorio(p_ministerio uuid)`:
- sem `auth.uid()` → `sem_permissao`;
- `p_ministerio is null` (visão geral): só administrador aprovado; senão `sem_permissao`;
- ministério informado: administrador aprovado **ou** `eh_lider_de(p_ministerio)` (que já exige ministério ativo e conta aprovada); senão `sem_permissao`;
- ministério inexistente, inativo ou alheio: **o mesmo** `sem_permissao` (sem distinguir), para o participante e o líder; o administrador recebe `nao_encontrado` para id inexistente (como na 019).

`validar_periodo_relatorio(p_de, p_ate)`: `periodo_invalido` se algum for nulo, `p_de > p_ate` ou `p_ate - p_de > 366`.

## Funções

| Função | Parâmetros | Retorno |
|---|---|---|
| `relatorio_resumo` | `p_ministerio uuid, p_de date, p_ate date` | `jsonb` `{escalas:{publicadas,canceladas,rascunho}, vagas:{total,preenchidas,sem_pessoa,percentual}, respostas:{confirmadas,pendentes,recusadas,confirmadas_pct,pendentes_pct,recusadas_pct}, trocas:{feitos,resolvidos,em_aberto,recusados}, pessoas:{ativos,pedidos_pendentes,entradas,saidas,saidas_desde}}`; percentuais `null` sem base; `saidas_desde` = menor `saiu_em` registrado ou `null` |
| `relatorio_pendencias` | `p_ministerio uuid` | linhas `{escala_id, ministerio_id, data, horario, evento, vagas_sem_pessoa, respostas_pendentes}` ordenadas por data e horário, no máximo 100 |
| `relatorio_disponibilidade` | `p_ministerio uuid, p_de date, p_ate date` | linhas `{consulta_id, titulo, aberta, percentual_respondido, faltam}` (`faltam` nulo nas encerradas), no máximo 100 |
| `relatorio_estudos` | `p_ministerio uuid` | `jsonb` `{estudos:[{id,titulo,total}], trilhas:[{id,nome,total}], quizzes:[{estudo_id,titulo,total}]}`; `total` = `{suficiente:false}` ou `{suficiente:true, concluiram, com_acesso}` (quiz: `{suficiente:true, pessoas, media_percentual}`); só publicados; no máximo 100 de cada |
| `relatorio_equilibrio` | `p_ministerio uuid` (obrigatório), `p_de, p_ate` | linhas `{nome, vezes}` ordenadas por nome sem acento; **nenhuma outra coluna** |
| `relatorio_visao_geral` | `p_de date, p_ate date` | linhas `{ministerio_id, nome, vagas_preenchidas, vagas_total, respostas_pendentes, trocas_em_aberto}` ordenadas por nome; só administrador |

## Erros (códigos estáveis, mensagens em português na tela)

`sem_permissao`, `nao_encontrado`, `periodo_invalido`. Falha de rede ou de banco → "Não foi possível carregar o relatório agora".

## Garantias

- Nenhuma função lê `dados_pessoais` (sexo, telefone), `respostas_disponibilidade.perfil_id` para devolver pessoa, nem o motivo de recusa.
- Nenhuma função escreve (exceto o gatilho de saídas, que não é função chamável).
