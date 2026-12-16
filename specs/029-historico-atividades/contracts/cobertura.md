# Cobertura do histórico: tabela × tratamento

Fonte de verdade no repositório: `src/lib/historico/cobertura.ts` (o teste de catálogo compara com o banco e com os argumentos dos gatilhos). Três tratamentos:

- **registrada**: gatilho próprio (`historico_cobrir`), com área, tipo de item, coluna do nome, coluna do ministério, colunas ignoradas/ocultas/de pessoa e transições de ação;
- **no_pai**: sem gatilho; a mudança aparece no registro da tabela-pai (nome da tabela-pai na coluna "Pai");
- **nao_registrada**: sem gatilho, com **motivo** obrigatório.

Áreas (códigos): `escalas`, `louvor`, `disponibilidade`, `estudos`, `quiz`, `trilhas`, `informativos`, `agenda`, `ministerios_equipe`, `contas`, `perfil`, `notificacoes`, `relatorios`.

| Tabela | Tratamento | Área | Item | Ministério | Observações |
|---|---|---|---|---|---|
| `perfis` | registrada | contas | conta (sem nome; `alvo`=id) | — | ignora `email_verificado`, `cadastro_completo`, `decidido_*`; oculta `email`; `transicoes.situacao`: aprovada=`aprovou`, recusada=`recusou`; `papel` aparece em `mudancas` |
| `dados_pessoais` | registrada | perfil | dados da conta (`alvo`=perfil) | — | oculta `sexo`, `telefone_e164`, `telefone_pais`, `maioridade_confirmada_em`: só "alterou o telefone / o sexo" |
| `downloads_meus_dados` | registrada | perfil | cópia dos dados | — | `acao_fixa`=`baixou`; só `INSERT` |
| `administradores_iniciais` | nao_registrada | — | — | — | e-mails semente da instalação; só migração/seed, fora do app |
| `ministerios` | registrada | ministerios_equipe | ministério | o próprio | nome=`nome`; `transicoes.ativo` |
| `participacoes_ministerio` | registrada | ministerios_equipe | participação (`alvo`=pessoa) | `ministerio_id` | liderança e entrada/saída em `mudancas`; em lote quando o ministério é criado |
| `pedidos_entrada_ministerio` | registrada | ministerios_equipe | pedido de entrada | `ministerio_id` | `transicoes`: aprovado=`aprovou`, recusado=`recusou`, cancelado=`cancelou` |
| `funcoes_ministerio` | registrada | ministerios_equipe | função | `ministerio_id` | nome=`nome` |
| `aptidoes` | registrada | ministerios_equipe | aptidão (`alvo`=pessoa) | `ministerio_id` | |
| `saidas_ministerio` | nao_registrada | — | — | — | contagem anônima derivada; a saída já consta em `participacoes_ministerio` |
| `escalas` | registrada | escalas | escala | `ministerio_id` | `transicoes` de publicação e cancelamento; nome = data/rótulo |
| `vagas_escala` | registrada | escalas | vaga (`alvo`=pessoa) | via escala | em geração de escala: **lote** (um resumo) |
| `respostas_escala` | registrada | escalas | resposta à escala (`alvo`=pessoa) | via escala | |
| `pedidos_troca` | registrada | escalas | pedido de troca | via escala | transições aprovado/recusado/cancelado |
| `consultas_disponibilidade` | registrada | disponibilidade | consulta | `ministerio_id` | abertura, alteração, fechamento |
| `datas_consulta` | no_pai | disponibilidade | — | — | pai: `consultas_disponibilidade` |
| `restricoes_mes`, `excecoes_acumulo`, `excecoes_do_lider` | registrada | disponibilidade | restrição/exceção | `ministerio_id` | `alvo`=pessoa |
| `respostas_disponibilidade`, `observacoes_disponibilidade` | nao_registrada | — | — | — | uso pessoal da própria pessoa (como reações); abertura/fechamento da consulta ficam registrados |
| `grupos_familiares`, `integrantes_grupo`, `dependencias_pessoas` | registrada | louvor | grupo/dependência | `ministerio_id` | `alvo`=pessoa quando houver |
| `geracoes_escala` | registrada | louvor | geração de escala | `ministerio_id` | `acao_fixa`=`gerou`; **lote** ("35 vagas") |
| `limitacoes_geracao` | no_pai | louvor | — | — | pai: `geracoes_escala` |
| `versoes_regras` | registrada | louvor | versão de regras | `ministerio_id` | transição `publicada`=`publicou` |
| `regras_ministerio` | registrada | louvor | regra | `ministerio_id` | |
| `estudos` | registrada | estudos | estudo | `ministerio_id` (se for de um ministério) | nome=`titulo`; limite de texto; `publicou`/`cancelou`/arquivar por `transicoes` |
| `blocos_estudo`, `imagens_estudo` | no_pai | estudos | — | — | pai: `estudos` |
| `imagens_pendentes_estudo`, `imagens_pendentes_quiz` | nao_registrada | — | — | — | fila técnica de envio de imagem, sem conteúdo próprio |
| `quizzes` | registrada | quiz | quiz | via estudo | |
| `perguntas_quiz`, `alternativas_quiz`, `gabaritos_quiz`, `imagens_quiz` | no_pai | quiz | — | — | pai: `quizzes`; o gabarito nunca é copiado |
| `tentativas_quiz` | nao_registrada | — | — | — | privado (respostas e tentativas); no máximo contagem |
| `conclusoes_estudo` | nao_registrada | — | — | — | privado (conclusões) |
| `trilhas` | registrada | trilhas | trilha | `ministerio_id` (se houver) | |
| `passos_trilha` | no_pai | trilhas | — | — | pai: `trilhas` |
| `avisos` | registrada | informativos | aviso | `ministerio_id` | nome=`titulo`; `publicou`/`cancelou`/arquivou por `transicoes` |
| `imagens_aviso` | no_pai | informativos | — | — | pai: `avisos` |
| `eventos` | registrada | agenda | evento | `ministerio_id` | nome=`titulo` |
| `ocorrencias_evento` | no_pai | agenda | — | — | pai: `eventos` |
| `reacoes_evento`, `presencas_evento` | nao_registrada | — | — | — | privado (reações, presenças); no máximo contagem |
| `notificacoes`, `entregas_notificacao` | nao_registrada | — | — | — | cada envio não é registrado (RF-012); ficam as configurações e as rotinas |
| `preferencias_notificacao`, `configuracoes_notificacao` | registrada | notificacoes | preferências (`alvo`=pessoa) | — | |
| `aparelhos_notificacao` | registrada | notificacoes | aparelho | — | oculta `endpoint`, `chave_p256dh`, `chave_auth` |
| `instalacao_contadores` | nao_registrada | — | — | — | contadores anônimos |
| `paises_telefone` | nao_registrada | — | — | — | tabela de apoio, só muda por migração |

**Ações sem tabela** (`ACOES_EXPLICITAS`): `entrou` (`historico_registrar_entrada`), `baixou` do histórico (`historico_exportar`), `baixou` do relatório (`historico_registrar_download_relatorio`), `limpou` (`historico_limpar`, Sistema).

**Regra para o futuro**: tabela nova no esquema `public` sem linha aqui **derruba o teste** `historico-cobertura`. Ação nova que não grava em tabela coberta deve entrar em `ACOES_EXPLICITAS` com sua função `historico_registrar_*` e um teste.
