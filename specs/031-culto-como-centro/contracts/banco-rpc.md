# Contrato: funções do banco

Acesso decidido **no banco**. Quem não pode recebe nulo ou lista vazia (a tela responde 404).

| Função | Quem | Devolve / faz |
|---|---|---|
| `organizo_cultos()` | autenticado | verdadeiro para administrador ou participante do ministério responsável |
| `pode_ver_culto(oc)` | autenticado | organizador, líder de equipe (marcada ou com escala no culto) ou escalado sem recusa |
| `ler_culto(oc)` | quem vê | culto, equipes (pessoas e funções das escalas publicadas, sem quem recusou), observações, `organizo`, `anterior`, `proximo` |
| `meu_proximo_culto()` | autenticado | próximo culto não cancelado em que está escalado, com funções, ou nulo |
| `pendencias_cultos()` | organizador | próximos 35 dias: por equipe, `sem_escala`, `vagas_vazias`, `sem_resposta` |
| `salvar_observacoes_culto(oc, texto)` | organizador | grava; texto vazio apaga |
| `marcar_equipe_no_culto(oc, ministerio, serve)` | organizador | recusa `equipe_com_escala` se há escala publicada |
| `ler_configuracao_culto()` / `configurar_culto(equipes[], responsavel)` | administrador | equipes e responsável |
| `cultos_para_escala()` | líder ou administrador | cultos de hoje em diante, não cancelados, com horário |
| `criar_escala_de_culto(ministerio, oc, evento, observacao)` | gestor do ministério | rascunho ligado; `culto_ja_tem_escala`, `culto_invalido` |
| `ligar_escala_ao_culto(escala, oc null)` | gestor da escala | liga (data e horário do culto) ou desliga |
| `cultos_das_escalas(ids[])` | quem lê a escala | culto ligado e se está cancelado |
| `contar_escalas_do_evento(evento)` | quem gere o evento | total de escalas ligadas |
| `inserir_datas_consulta` (interna) | — | aceita `{"ocorrencia_id": …}` |
| `alertas_para_vaga` | interna | novos tipos `outra_equipe_no_culto` e `outro_culto_no_dia` (informativo) |
