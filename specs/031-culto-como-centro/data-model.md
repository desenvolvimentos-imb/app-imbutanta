# Modelo de dados

| Objeto | Mudança | Regras |
|---|---|---|
| `ministerios` | `serve_no_culto`, `organiza_culto` (boolean, padrão falso) | no máximo um `organiza_culto`; só administrador altera (`configurar_culto`); arquivado não conta |
| `escalas` | `ocorrencia_id uuid null` → `ocorrencias_evento` (`set null`) | única por (ministério, culto) quando não cancelada; ligada, a data e o horário são os do culto |
| `datas_consulta` | `ocorrencia_id uuid null` (`set null`), `de_culto boolean` | data avulsa única por ministério; culto único por ministério; avulsa e culto não dividem o mesmo dia |
| `detalhes_culto` (nova) | `ocorrencia_id` (PK, cascata), `observacoes` (1 a 1000), `atualizado_em` | sem autoria; fechada a acesso direto |
| `equipes_fora_do_culto` (nova) | (`ocorrencia_id`, `ministerio_id`) | cascata; fechada a acesso direto |
| `tipo_notificacao` | valor `culto_cancelado` | categoria "Escalas e trocas" |

Estados de uma equipe na página: `definida` (há escala publicada), `indefinida` ("Ainda não definida"), `nao_serve`.
