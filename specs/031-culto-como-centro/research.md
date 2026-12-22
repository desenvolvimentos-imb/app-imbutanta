# Decisões de desenho: O culto como centro

| # | Decisão | Por quê | Descartado |
|---|---|---|---|
| D1 | O culto é a própria `ocorrencias_evento` (tipo `culto`); nenhuma tabela "culto" nova | a agenda já materializa cada data com `id` estável, inclusive ao editar "todas" (024) | tabela `cultos` espelhada |
| D2 | Equipes e responsável são colunas de `ministerios` (`serve_no_culto`, `organiza_culto`, índice único parcial) | sem tabela de configuração; o histórico já cobre `ministerios` | tabela de linha única |
| D3 | Escala liga por `escalas.ocorrencia_id` (`on delete set null`), única por ministério entre as não canceladas | excluir culto nunca apaga escala; o banco garante a regra mesmo em corrida | checagem só na função |
| D4 | Data e horário do culto são **copiados** para a escala por gatilho | tudo o que já lê `escalas.data/horario` (lembretes, conflitos, relatórios, notificação de mudança) continua valendo | calcular na leitura |
| D5 | Mudança de data/horário do culto zera respostas e pedidos de troca, como a edição manual (003, FR-015) | mesma regra para o mesmo fato | manter confirmações |
| D6 | Cancelar culto não altera a escala; a tela mostra "Culto cancelado", cria a notificação `culto_cancelado` e suprime lembretes e pendências | nada é apagado e desfazer o cancelamento volta ao normal | cancelar as escalas |
| D7 | Data de consulta ganha `ocorrencia_id`; `data` e `rotulo` ("19h00 · Culto") são preenchidos pelo banco | as telas atuais já mostram data e rótulo, então "ver o culto com data e horário" não exige mudar leituras | novo campo em todas as leituras |
| D8 | Mudar a **data** de um culto apaga as respostas de disponibilidade dele; mudar só o horário mantém | resposta sobre outro dia é errada; "sem resposta" é honesto (004) | manter respostas |
| D9 | Página em rota própria `/cultos/[id]`, com o detalhe da agenda junto; `/agenda/[id]` redireciona quem pode ver | a página precisa dar 404 a quem não serve, e a agenda continua aberta a todos | tela única |
| D10 | Aviso "outro culto no mesmo dia" é informativo (não pede confirmação) | a spec diz que o líder apenas é informado | mais um aviso com "continuar mesmo assim" |
| D11 | Geração do Louvor: a leitura do mês junta consultas por data (uma linha por dia) e, com mais de um culto, gera sem ligar | o motor presume um culto por dia (decisão de 21/12/2026) | mudar o motor |
| D12 | Culto de dia inteiro não recebe escala (não há horário) | `escalas.horario` é obrigatório | inventar horário |
