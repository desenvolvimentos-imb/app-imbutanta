-- Feature 029: liga o histórico às tabelas do app, conforme specs/029-historico-atividades/contracts/cobertura.md e o espelho em
-- `src/lib/historico/cobertura.ts` (o teste de catálogo compara os dois com os gatilhos de verdade). Nome de pessoa e e-mail NUNCA vão ao histórico
-- (ficam "ocultas": só "alterou o nome"); quem é a pessoa vem do id, lido da conta na hora de consultar.

-- ---- Contas, perfil e privacidade ------------------------------------------------------------------------------------------------------------------
select public.historico_cobrir('perfis', '{"area":"contas","tipo":"conta","alvo":"id","ocultas":["nome","email"],"ignorar":["email_verificado","cadastro_completo"],
  "transicoes":{"situacao":{"aprovado":"aprovou","recusado":"recusou"}},"aninhado":true}');
select public.historico_cobrir('dados_pessoais', '{"area":"perfil","tipo":"dados_conta","id":"perfil_id","alvo":"perfil_id",
  "ocultas":["sexo","telefone_e164","telefone_pais","maioridade_confirmada_em"],"aninhado":true}');
select public.historico_cobrir('downloads_meus_dados', '{"area":"perfil","tipo":"copia_dados","alvo":"perfil_id","acao_fixa":"baixou"}');

-- ---- Ministérios e equipe --------------------------------------------------------------------------------------------------------------------------
select public.historico_cobrir('ministerios', '{"area":"ministerios_equipe","tipo":"ministerio","nome":"{nome}","ministerio":"id"}');
select public.historico_cobrir('participacoes_ministerio', '{"area":"ministerios_equipe","tipo":"participacao","id":["ministerio_id","perfil_id"],
  "ministerio":"ministerio_id","alvo":"perfil_id","ignorar":["desde"]}');
select public.historico_cobrir('pedidos_entrada_ministerio', '{"area":"ministerios_equipe","tipo":"pedido_entrada","ministerio":"ministerio_id","alvo":"perfil_id",
  "ignorar":["origem_cadastro"],"transicoes":{"situacao":{"aceito":"aprovou","recusado":"recusou","cancelado":"cancelou"}}}');
select public.historico_cobrir('funcoes_ministerio', '{"area":"ministerios_equipe","tipo":"funcao","nome":"{nome}","ministerio":"ministerio_id"}');
select public.historico_cobrir('aptidoes', '{"area":"ministerios_equipe","tipo":"aptidao","id":["funcao_id","perfil_id"],"alvo":"perfil_id",
  "via":{"tabela":"funcoes_ministerio","fk":"funcao_id","pk":"id","ministerio":"ministerio_id","nome":"{nome}"}}');

-- ---- Escalas ---------------------------------------------------------------------------------------------------------------------------------------
select public.historico_cobrir('escalas', '{"area":"escalas","tipo":"escala","nome":"{evento} {data}","ministerio":"ministerio_id",
  "transicoes":{"situacao":{"publicada":"publicou","cancelada":"cancelou"}}}');
select public.historico_cobrir('vagas_escala', '{"area":"escalas","tipo":"vaga","alvo":"perfil_id","pessoas":["perfil_id"],
  "via":{"tabela":"escalas","fk":"escala_id","pk":"id","ministerio":"ministerio_id","nome":"{evento} {data}"}}');
select public.historico_cobrir('respostas_escala', '{"area":"escalas","tipo":"resposta_escala","id":["escala_id","perfil_id"],"alvo":"perfil_id","ocultas":["motivo"],
  "via":{"tabela":"escalas","fk":"escala_id","pk":"id","ministerio":"ministerio_id","nome":"{evento} {data}"}}');
select public.historico_cobrir('pedidos_troca', '{"area":"escalas","tipo":"pedido_troca","alvo":"solicitante_id","pessoas":["indicada_id"],
  "via":{"tabela":"escalas","fk":"escala_id","pk":"id","ministerio":"ministerio_id","nome":"{evento} {data}"},
  "transicoes":{"situacao":{"aprovado":"aprovou","recusado_indicada":"recusou","recusado_lider":"recusou","cancelado":"cancelou"}}}');

-- ---- Disponibilidade -------------------------------------------------------------------------------------------------------------------------------
select public.historico_cobrir('consultas_disponibilidade', '{"area":"disponibilidade","tipo":"consulta","nome":"{titulo}","ministerio":"ministerio_id"}');
select public.historico_cobrir_filho('datas_consulta', '{"area":"disponibilidade","tipo":"consulta","campo":"datas","fk":"consulta_id",
  "pai":{"tabela":"consultas_disponibilidade","pk":"id","ministerio":"ministerio_id","nome":"{titulo}"}}');
select public.historico_cobrir('restricoes_mes', '{"area":"disponibilidade","tipo":"restricao","ministerio":"ministerio_id","alvo":"perfil_id"}');

-- ---- Louvor ----------------------------------------------------------------------------------------------------------------------------------------
select public.historico_cobrir('excecoes_acumulo', '{"area":"louvor","tipo":"excecao_acumulo","ministerio":"ministerio_id","alvo":"perfil_id"}');
select public.historico_cobrir('excecoes_do_lider', '{"area":"louvor","tipo":"excecao_lider","ministerio":"ministerio_id","alvo":"perfil_id"}');
select public.historico_cobrir('grupos_familiares', '{"area":"louvor","tipo":"grupo","ministerio":"ministerio_id","ocultas":["nome"]}');
select public.historico_cobrir('integrantes_grupo', '{"area":"louvor","tipo":"integrante_grupo","id":["grupo_id","perfil_id"],"ministerio":"ministerio_id","alvo":"perfil_id"}');
select public.historico_cobrir('dependencias_pessoas', '{"area":"louvor","tipo":"dependencia","id":["ministerio_id","dependente_id","requerida_id"],
  "ministerio":"ministerio_id","alvo":"dependente_id","pessoas":["requerida_id"]}');
select public.historico_cobrir('geracoes_escala', '{"area":"louvor","tipo":"geracao","id":"ministerio_id","nome":"{mes}","ministerio":"ministerio_id","acao_fixa":"gerou",
  "ignorar":["consulta_id","datas","evento","horario","ministros","resumo","versao_regras_id"]}');
select public.historico_cobrir_filho('limitacoes_geracao', '{"area":"louvor","tipo":"geracao","campo":"limitacoes","fk":"ministerio_id",
  "pai":{"tabela":"geracoes_escala","pk":"ministerio_id","ministerio":"ministerio_id","nome":"{mes}"}}');
select public.historico_cobrir('versoes_regras', '{"area":"louvor","tipo":"versao_regras","nome":"Versão {numero}","ministerio":"ministerio_id","ignorar":["base_numero"],
  "transicoes":{"publicada_em":{"__preenchido":"publicou"}}}');
select public.historico_cobrir_filho('regras_ministerio', '{"area":"louvor","tipo":"versao_regras","campo":"regras","fk":"versao_id",
  "pai":{"tabela":"versoes_regras","pk":"id","ministerio":"ministerio_id","nome":"Versão {numero}"}}');

-- ---- Avisos (antes "informativos"), estudos, quiz, trilhas e agenda --------------------------------------------------------------------------------
select public.historico_cobrir('avisos', '{"area":"avisos","tipo":"aviso","nome":"{titulo}","ministerio":"ministerio_id","ignorar":["imagem_versao"],
  "transicoes":{"situacao":{"publicado":"publicou","arquivado":"arquivou"}}}');
select public.historico_cobrir_filho('imagens_aviso', '{"area":"avisos","tipo":"aviso","campo":"imagem","fk":"aviso_id",
  "pai":{"tabela":"avisos","pk":"id","ministerio":"ministerio_id","nome":"{titulo}"}}');

select public.historico_cobrir('estudos', '{"area":"estudos","tipo":"estudo","nome":"{titulo}","ministerio":"ministerio_id",
  "transicoes":{"situacao":{"publicado":"publicou","arquivado":"arquivou"}}}');
select public.historico_cobrir_filho('blocos_estudo', '{"area":"estudos","tipo":"estudo","campo":"conteudo","fk":"estudo_id",
  "pai":{"tabela":"estudos","pk":"id","ministerio":"ministerio_id","nome":"{titulo}"}}');
select public.historico_cobrir_filho('imagens_estudo', '{"area":"estudos","tipo":"estudo","campo":"conteudo","fk":"estudo_id",
  "pai":{"tabela":"estudos","pk":"id","ministerio":"ministerio_id","nome":"{titulo}"}}');

select public.historico_cobrir('quizzes', '{"area":"quiz","tipo":"quiz","via":{"tabela":"estudos","fk":"estudo_id","pk":"id","ministerio":"ministerio_id","nome":"{titulo}"},
  "transicoes":{"situacao":{"publicado":"publicou"}}}');
select public.historico_cobrir_filho('perguntas_quiz', '{"area":"quiz","tipo":"quiz","campo":"perguntas","fk":"quiz_id",
  "pai":{"tabela":"quizzes","pk":"id","via":{"tabela":"estudos","fk":"estudo_id","pk":"id","ministerio":"ministerio_id","nome":"{titulo}"}}}');
select public.historico_cobrir_filho('alternativas_quiz', '{"area":"quiz","tipo":"quiz","campo":"perguntas","fk":"pergunta_id",
  "pai":{"tabela":"perguntas_quiz","pk":"id","subir":{"fk":"quiz_id","tabela":"quizzes","pk":"id",
    "via":{"tabela":"estudos","fk":"estudo_id","pk":"id","ministerio":"ministerio_id","nome":"{titulo}"}}}}');
select public.historico_cobrir_filho('gabaritos_quiz', '{"area":"quiz","tipo":"quiz","campo":"perguntas","fk":"pergunta_id",
  "pai":{"tabela":"perguntas_quiz","pk":"id","subir":{"fk":"quiz_id","tabela":"quizzes","pk":"id",
    "via":{"tabela":"estudos","fk":"estudo_id","pk":"id","ministerio":"ministerio_id","nome":"{titulo}"}}}}');
select public.historico_cobrir_filho('imagens_quiz', '{"area":"quiz","tipo":"quiz","campo":"imagens","fk":"quiz_id",
  "pai":{"tabela":"quizzes","pk":"id","via":{"tabela":"estudos","fk":"estudo_id","pk":"id","ministerio":"ministerio_id","nome":"{titulo}"}}}');

select public.historico_cobrir('trilhas', '{"area":"trilhas","tipo":"trilha","nome":"{nome}","ministerio":"ministerio_id",
  "transicoes":{"situacao":{"publicado":"publicou","arquivado":"arquivou"}}}');
select public.historico_cobrir_filho('passos_trilha', '{"area":"trilhas","tipo":"trilha","campo":"estudos","fk":"trilha_id",
  "pai":{"tabela":"trilhas","pk":"id","ministerio":"ministerio_id","nome":"{nome}"}}');

select public.historico_cobrir('eventos', '{"area":"agenda","tipo":"evento","nome":"{titulo}","ministerio":"ministerio_id"}');
select public.historico_cobrir_filho('ocorrencias_evento', '{"area":"agenda","tipo":"evento","campo":"datas","fk":"evento_id",
  "pai":{"tabela":"eventos","pk":"id","ministerio":"ministerio_id","nome":"{titulo}"}}');

-- ---- Notificações e preferências (só a configuração; cada envio NÃO é registrado) ---------------------------------------------------------------------
select public.historico_cobrir('preferencias_notificacao', '{"area":"notificacoes","tipo":"preferencias","id":["perfil_id","categoria","canal"],"alvo":"perfil_id"}');
select public.historico_cobrir('configuracoes_notificacao', '{"area":"notificacoes","tipo":"preferencias","id":"perfil_id","alvo":"perfil_id"}');
select public.historico_cobrir('aparelhos_notificacao', '{"area":"notificacoes","tipo":"aparelho","alvo":"perfil_id",
  "ocultas":["endpoint","chave_p256dh","chave_auth","nome"]}');
