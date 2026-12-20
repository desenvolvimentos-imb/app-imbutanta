# Contrato de banco, sincronização e privacidade

Aplica-se às entidades do [modelo](../data-model.md). Implementação futura em migrações novas, com testes de acesso diretos à API. B-02 bloqueia uso com dados reais.

## Matriz de acesso

| Operação | Visitante | Titular autenticado, qualquer situação | Outro membro, líder ou administrador |
|---|---|---|---|
| Catálogo/corpus aprovado | Ler | Ler | Ler |
| Janela em texto permitido pela área | Ler; preferência local | Ler; preferência pessoal | Ler sem dados de terceiros |
| Leitura completa `/biblia` | Convite para entrar | Permitida | Somente como titular da própria conta |
| Estado/marcações pessoais | Negado | Ler/escrever próprios via RPC | Negado para dados alheios |
| Exportar/apagar | Negado | Próprios, mesmo conta recusada/removida | Negado para terceiros |
| Editar anotações de um conteúdo | Regra original da área | Regra original da área | Sem novas permissões |

RLS em todas as tabelas públicas; políticas de SELECT pessoais usam `pessoa_id = auth.uid()`. Revogar escrita direta de `anon`/`authenticated`; apenas RPCs com validação. Funções de escrita `SECURITY DEFINER` com `search_path` fixo, nomes qualificados, grants explícitos e rejeição de `auth.uid()` nulo. Nunca recebem id de titular. Nenhum endpoint usa `service_role` para atender leitura pessoal. Administrador do app não é superusuário operacional do banco; o desenho não promete esconder dados de quem opera a infraestrutura.

## RPCs

### `biblia_ler_estado(p_geracao, p_desde, p_cursor)`

Autenticada. Primeira chamada aceita geração nula e revisão zero; assegura linha pessoal apenas após autorização da coleta. Retorna `geracao`, `revisao_ate`, `hora_servidor`, estado pessoal quando alterado, até 500 marcações/tombstones e `proximo_cursor`. Geração divergente retorna `reiniciar = true`, sem aceitar fila velha.

Sem mudanças, retorna só controle de revisão/hora. Incremental usa `revisao > p_desde` até limite superior fixado `revisao_ate`; cursor ordena por revisão e PK, validado no servidor, nunca SQL livre. Cliente só avança `p_desde` ao consumir todas as páginas. Linhas movidas por alteração concorrente para além do limite superior entram no próximo ciclo; nenhuma mudança é perdida. Exclusão global invalida paginação pela geração. Cursor de geração antiga ou intervalo inválido é rejeitado.

### `biblia_aplicar_operacoes(p_geracao, p_operacoes)`

Lote de 1 a 100 operações, até 64 KiB. Operação contém `id`, `tipo`, `momento`, `sequencia` e valor:

| Tipo | Valor |
|---|---|
| `definir_marcacao` | versão, livro, capítulo, versículo, `marcada` boolean |
| `definir_posicao` | versão, livro, capítulo |
| `definir_preferencia` | versão publicada |

Validar tipos, tamanho, UUID, instante, capítulo/versículo no catálogo e geração antes de aplicar; nenhum texto bíblico ou id de outra pessoa é aceito. Lote inválido falha inteiro. Bloquear linha do estado da pessoa com lock transacional; todas as escritas e limpeza usam o mesmo lock. Comparar cada operação à última do mesmo alvo; preferências e posição têm relógios independentes. Incrementar revisão somente para mudanças aceitas e atribuí-la às linhas alteradas.

Retorno: geração, revisão, hora do servidor e resultado por operação `aplicada`, `repetida` (mesmo último id/valor) ou `superada`. Reenvio de operação já ultrapassada retorna superada, sem reconstruir histórico; isso continua idempotente. Cliente conserva id, valor e instante entre tentativas e não reutiliza id para outra intenção. Não executar uma operação “toggle” em retry.

### `biblia_limpar_meus_dados()`

Sem argumento de pessoa. Autenticada, com confirmação destacada e autenticação recente reaproveitada de Meus dados; wrapper de aplicação aceita apenas POST da mesma origem e não usa GET para mutação. A condição de autenticação recente também precisa ser verificada no caminho RPC, para a API direta não contornar o requisito. Limpa tudo conforme modelo e retorna nova geração. Corrida entre limpar/salvar se resolve pelo lock: gravação anterior é apagada; posterior com geração velha é rejeitada. Um retry pode limpar novamente sem ressuscitar dados.

### `meus_dados()` existente

Acrescentar seção Bíblia preservando as demais seções, formato de exportação, segurança e autenticação recente já existentes. Respostas pessoais sempre `Cache-Control: no-store`; não usar cache compartilhado ou service worker. Exportar nunca aceita pessoa de parâmetro nem usa caminho administrativo.

## Ordem de conflito

1. Instante de ação em UTC calculado no aparelho com diferença entre hora do servidor e ponto médio do pedido/resposta; continuar monotonicamente durante a sessão e preservar o valor já enfileirado após nova calibração.
2. Comparar `(momento, sequencia, operacao_id)` lexicograficamente; maior vence. Sequência cresce no aparelho; UUID desempata operações concorrentes com mesmo instante/contador. Empate não promete cronologia física.
3. Instante superior a hora do servidor + 5 minutos é erro `relogio_invalido`. A ação fica pendente e a pessoa é avisada para corrigir relógio/repetir a intenção; não alterar silenciosamente seu instante. Sem limite inferior curto, para aceitar filas de longos períodos offline.
4. Relógios offline arbitrariamente errados não permitem conhecer a última ação física. SC-005 e FR-023 são verificados com relógios calibrados, reordenação de entrega, atrasos e desempates; essa limitação deve ficar visível no registro de decisão, sem declarar solução absoluta.

Desmarcação conserva tombstone false. Limpeza muda geração e elimina tombstones/referências antigas; nunca “atualizar” a geração de uma operação anterior para reenvio.

## Protocolo cliente

- Ao entrar/retomar conexão, validar a conta atual e ler geração antes de enviar fila ou reexibir estado privado antigo. Geração divergente limpa estado e fila locais; recebe snapshot novo.
- Cada ação grava estado otimista e fila numa transação IndexedDB. Só confirmar visualmente persistência após sucesso local; pendência de rede tem indicador separado.
- Enviar imediatamente quando houver rede; consultar alterações a cada 20 segundos com app visível e ao recuperar foco/conexão. Retry em 1, 2, 5, 10 e no máximo 20 segundos, com jitter. Após 60 segundos sem confirmação, manter aviso e botão “Tentar novamente”. Não duplicar envios entre abas; coordenar líder local, mas servidor continua idempotente.
- Mensagens de `BroadcastChannel` avisam logout/limpeza/conta alterada; toda aba invalida memória e IndexedDB privado. Fila não passa de uma conta para outra. Saída limpa dados locais antes de terminar navegação, ainda que haja pendência, informando a perda de ações não enviadas.
- Em suspensão do navegador a meta de um minuto passa a ser medida após retomar execução. Aparelho offline não pode receber exclusão remota; reconexão aplica geração antes de reenvio. Não prometer apagar um aparelho desligado em tempo real.
- Anônimo não cria fila, marcações ou posição. Troca de versão de visitante só altera preferência local.

## Erros de domínio

| Código | Tratamento |
|---|---|
| `nao_autenticado` | Pedir entrada; não atribuir fila a outra conta |
| `coleta_nao_liberada` | Desativar persistência real por B-02, sem criar dados |
| `geracao_obsoleta` | Descartar fila anterior à limpeza e recarregar estado |
| `referencia_invalida` / `versao_indisponivel` | Manter estado anterior, explicar que o alvo não existe/está indisponível |
| `relogio_invalido` | Preservar pendência, orientar correção; não forçar timestamp atual |
| `lote_invalido` / `cursor_invalido` | Rejeitar pedido sem escrita parcial |
| Rede/serviço indisponível | Preservar fila, retry e aviso após 60 segundos |
| Armazenamento local indisponível | Não afirmar que salvou; permitir nova tentativa |

Nenhum erro inclui payload sensível em logs ou ferramentas de observação. Não adicionar telemetria de livro/capítulo/versículo. Testes de banco e API verificam acesso alheio por todos os papéis, escrita direta, grants, exclusão/replay, ausência de histórico e exportação apenas do titular.
