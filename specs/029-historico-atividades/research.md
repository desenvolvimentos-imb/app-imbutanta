# Pesquisa e decisões: Histórico de atividades

Formato: **Decisão**, **Motivo**, **Alternativas**.

## D1. Onde registrar: gatilhos no banco, na mesma transação

**Decisão**: um gatilho genérico por tabela (`AFTER INSERT/UPDATE/DELETE`, por linha) grava o registro. Quem aciona (tela, RPC, API direta, rotina) não importa.
**Motivo**: (1) RF-007: o `INSERT` do registro está na transação da ação; se falha, tudo desfaz. (2) A segurança do histórico "vale também por acesso direto ao servidor" (a regra de acesso do app já vive no banco). (3) Nenhuma ação do app depende de lembrar de chamar um registrador: o teste de cobertura confere os gatilhos.
**Alternativas**: registrar em cada ação do app (TypeScript): esquece caminhos, não vê a API direta, não é atômico entre duas chamadas; descartada. Triggers com tabelas de transição (por comando): não permitem juntar linha antiga e nova sem chave comum e uma tabela por vez; descartada.

## D2. Autor, papel e hora

**Decisão**: autor = `auth.uid()` (a identidade do JWT continua dentro de funções `security definer`); sem identidade (agendador, `service_role`, migração) = "Sistema". Papel da hora = `administrador` se `perfis.papel` for administrador, `lider` se lidera algum ministério ativo, senão `membro` (vazio para o Sistema). Hora = `now()` na coluna padrão; nenhuma função aceita hora de fora.
**Motivo**: RF-002 e RF-008; não há como o aparelho informar autor nem hora.

## D3. Antes e depois, sensíveis e textos longos

**Decisão**: o gatilho compara `to_jsonb(OLD)` com `to_jsonb(NEW)` coluna a coluna e grava `mudancas` = lista de `{campo, antes, depois}`. Por tabela, os argumentos dizem: colunas **ignoradas** (técnicas: `id`, `versao`, carimbos), colunas **ocultas** (guardam só `{campo, oculto: true}`: telefone, sexo, senha, código, chave), colunas **de pessoa** (guardam o id; o nome é lido da conta ao consultar) e **limite de texto** (valor com mais de 160 caracteres vira `{campo, texto: true}`, o "alterou o texto"). Se nada além de colunas ignoradas mudou, **não há registro** (RF-009).
**Motivo**: RF-004, RF-009, RF-011. Ocultar por lista explícita por tabela, e não por regex, é o único jeito auditável; a varredura de privacidade confere.
**Alternativas**: guardar o JSON inteiro e esconder na tela: vazaria na planilha e por acesso direto; descartada.

## D4. Quem é a "pessoa" nos registros (privacidade e exclusão de conta)

**Decisão**: o registro guarda **ids** (`autor_id`, `alvo_id`), nunca o nome da pessoa; o nome vem de `perfis` na consulta, e a ausência da conta vira "Conta excluída". Na exclusão da conta, um `BEFORE DELETE` em `perfis` chama `historico_anonimizar(id)`, que zera `autor_id`/`alvo_id` e troca `pessoa` nas mudanças por nulo. Itens que são uma pessoa (a conta) não guardam o nome no `nome_item`.
**Motivo**: RF-027 sem copiar dados pessoais; o nome atual aparece sempre correto. **Limite assumido**: texto digitado por um líder numa descrição que cite alguém pelo nome não é varrido (o app não consegue saber); a página de privacidade diz isso.

## D5. Imutabilidade, mesmo para administradores e `service_role`

**Decisão**: (1) `REVOKE ALL` da tabela para `anon`, `authenticated` e `service_role`; (2) RLS ligada sem políticas; (3) gatilho `BEFORE UPDATE OR DELETE` por linha e `BEFORE TRUNCATE` que **falha sempre**, exceto quando `current_user = 'historico_manutencao'`; (4) esse papel é `NOLOGIN`, dono apenas de `historico_limpar()` e `historico_anonimizar(uuid)` (`security definer`), e ninguém recebe `SET ROLE` nele; (5) a inserção só pelas funções internas, sem `EXECUTE` para ninguém além do dono.
**Motivo**: RF-021 e RF-022. O `current_user` dentro de uma função `security definer` é o dono dela, então um gatilho consegue distinguir "a limpeza" de "qualquer outro", sem segredo no app nem variável de sessão que alguém possa ligar. **Limite**: o dono do banco (superusuário) sempre pode desligar gatilhos; isso é do provedor e fica fora do app (registrado no ADR).
**Alternativas**: variável de sessão `historico.liberado=on`: qualquer chamada poderia ligá-la; descartada. Só RLS: o `service_role` ignora RLS; descartada.

## D6. Lotes e cascatas viram um registro

**Decisão**: (a) **Lote declarado**: as RPCs de lote (gerar escala, salvar estudo/quiz com muitos blocos, limpar notificações) ligam `set_config('historico.lote', ..., true)` (vale só na transação) e gravam **um** registro-resumo no fim; os gatilhos das tabelas-filhas veem o sinal e não gravam. (b) **Cascata**: em `DELETE`, se `pg_trigger_depth() > 1` (a linha saiu por `on delete cascade`), o gatilho não grava; o registro da exclusão do item principal conta o que foi junto. (c) Tabelas-filhas puras (blocos do estudo, perguntas do quiz) são **"resumidas no pai"**: sem gatilho próprio; o gatilho do pai registra a alteração (a RPC de salvar já atualiza o pai).
**Motivo**: RF-006. Um sinal local à transação não vaza entre sessões.

## D7. Cobertura verificada automaticamente

**Decisão**: `src/lib/historico/cobertura.ts` classifica **toda tabela** do esquema `public` em `registrada` (com argumentos do gatilho), `no_pai` (com o pai) ou `nao_registrada` (com o **motivo**). O teste de integração lê o catálogo (`pg_class`, `pg_trigger` e os argumentos do gatilho) e falha se: há tabela sem classificação; `registrada` sem gatilho (ou gatilho sem classificação); `nao_registrada` sem motivo; argumento do gatilho diferente do arquivo. **Ações sem tabela** (entrada no app, baixar planilha do histórico) ficam numa lista fechada `ACOES_EXPLICITAS` conferida contra as funções `historico_registrar_*` existentes.
**Motivo**: RF-028, no mesmo molde de `registro.ts` (014).

## D8. Entrada no app

**Decisão**: depois do login (formulário e retorno do Google), o servidor chama `historico_registrar_entrada(p_aparelho)` com `celular`, `computador` ou `desconhecido`, deduzido do `User-Agent` **no servidor**, que descarta o texto original. Renovar a sessão não chama a função. Se registrar a entrada falhar, o login **não vale**, por RF-007 ("nada é feito sem deixar rastro"): o login é desfeito (`signOut`) e a pessoa vê "Não foi possível entrar agora. Tente de novo."
**Motivo**: coerência com RF-007; a função é leve e confiável.

## D9. Download de "Meus dados" e da planilha

**Decisão**: o download de Meus dados já grava em `downloads_meus_dados`; o gatilho dessa tabela cobre (ação `baixou`). A planilha do histórico usa `historico_exportar(filtros)`, que **grava o registro de download e devolve as linhas na mesma chamada** (atômico).
**Motivo**: RF-005 e RF-018; impossível baixar sem rastro.

## D10. Leitura: funções, nunca a tabela

**Decisão**: `historico_listar(filtros, cursor, limite)`, `historico_detalhe(id)`, `historico_inicio()` (data do primeiro registro e prazo) e `historico_exportar(filtros)`. Todas começam por `exigir_acesso_historico()`: administrador aprovado vê tudo; líder válido vê **só** `ministerio_id` entre `ministerios_que_lidero()`; os demais recebem o **mesmo** erro `sem_permissao` que um registro inexistente (RF-023). O filtro por pessoa de um líder só enxerga autores das linhas que ele já pode ver.
**Motivo**: espelha a 020 (`exigir_acesso_relatorio`), com perda de liderança valendo na próxima chamada (lê do banco a cada vez).

## D11. Paginação, busca e período

**Decisão**: paginação por **cursor** (`criado_em`, `id`), 30 por página, "Mostrar mais"; período padrão = últimos 30 dias, com atalhos (7 dias, 30 dias, 90 dias, tudo) e datas livres. Busca por texto do item em `nome_busca` (minúsculas, sem acento) com índice `pg_trgm`. Índices: `(criado_em desc, id desc)`, `(ministerio_id, criado_em desc)`, `(autor_id, criado_em desc)`, `(tipo_item, item_id, criado_em desc)`.
**Motivo**: SC-006 com 50 mil registros; "recente primeiro e resto sob demanda" (RF-031).

## D12. Frase em português montada na consulta

**Decisão**: o banco guarda dados estruturados (ação, tipo de item, nome do item, alvo); o texto "Maria Souza excluiu o estudo 'Romanos 8'" é montado em TypeScript (`frase.ts`) com rótulos (`rotulos.ts`). Mudar a redação não exige migração, e a planilha usa a mesma frase.
**Alternativas**: gravar a frase pronta: congela erros de redação e nomes.

## D13. Retenção

**Decisão**: `historico_limpar()` (diária, `pg_cron`, 03:30 de Brasília) apaga `criado_em < now() - interval '24 months'` e grava um registro do Sistema ("removeu N registros com mais de 24 meses"). `historico_inicio()` devolve o primeiro registro existente para a tela dizer "histórico desde".
**Motivo**: RF-026 e RF-020.

## D14. Interface

**Decisão**: rota `/historico` (item de menu "Histórico de atividades" depois de "Relatórios", mesma regra "quem decide"); detalhe em `/historico/[id]` (link no cartão e na linha da tabela); no celular, os filtros ficam numa `FolhaDeAcoes` aberta por "Filtros" (peça existente) com `SeletorDeFiltro` para cada filtro de lista (padrão 028); no computador, coluna de filtros fixa à esquerda e `EnvelopeDeTabela`/tabela à direita; esqueleto pela forma em `forma-esqueleto.ts`; botão "Ver histórico deste item" (`BotaoHistoricoDoItem`) leva a `/historico?item=<tipo>:<id>`.

## D15. Falha do registro: mensagem

**Decisão**: `historico_gravar` captura qualquer erro e levanta `historico_falhou`; o app traduz para "Não foi possível registrar esta atividade, então nada foi alterado. Tente de novo." no tradutor de erros compartilhado das ações. O teste de atomicidade força a falha (coluna inválida) e confere que nada mudou.

## D16. Disponibilidade e outros dados pessoais de uso

**Decisão**: respostas de disponibilidade e observações são uso pessoal (como reações); ficam `nao_registradas` com motivo. A abertura e o fechamento das consultas, datas, restrições e exceções do líder são registrados.
