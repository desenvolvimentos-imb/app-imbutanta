# Pesquisa e decisões: Folha do culto

Fontes lidas no código real (nada aqui vem só do spec): `supabase/migrations/20261214120002..4` (Agenda), `20261123120002..7` (escalas), `20261216130001..6` (histórico),
`src/lib/historico/cobertura.ts` e `rotulos.ts`, `src/lib/meus-dados/registro.ts`, `src/lib/agenda/`, `src/lib/escalas/consultas.ts`, `src/components/biblia/TextoComReferencias.tsx`,
`src/app/(impressao)/`, `src/components/ImpressaoRelatorio.tsx`, `src/lib/auth/permissoes.ts`, `.github/mapa-de-areas.json`. Nenhum item ficou como "NEEDS CLARIFICATION" no
Contexto Técnico; o que depende de decisão do mantenedor está em **Decisões em aberto** (fim do arquivo).

## O que já existe e será reutilizado

| Necessidade | O que existe | Uso |
|---|---|---|
| Identificar "uma ocorrência" de culto | `ocorrencias_evento` (uma linha por data, `id` estável; "Todas" edita no lugar), `eventos.tipo = 'culto'`, `cancelada` | Chave da folha |
| Quem é administrador/aprovado | `papel_aprovado_atual()`, `exigir_administrador()`, `hoje_sp()`, `agora_sp()` | Regra de acesso e de escrita |
| Ler nomes sem abrir `perfis` | Padrão de `ler_escala` (join interno, retorno jsonb, `null` para quem não pode) | `ler_folha_culto` |
| Travar e conferir edição simultânea | `versao` + erro `conflito_versao` na Agenda; `for update` em `exigir_gestor_escala` | `salvar_ordem_culto` |
| Gravar "lista inteira" de filhas de uma vez | Padrão de estudos/blocos (`blocos_estudo` filha de `estudos`) | `momentos_culto` filha de `ordens_culto` |
| Histórico | `historico_cobrir`, `historico_cobrir_filho`, `historico_lote_iniciar/resumir`, `historico_gravar`; `COBERTURA` em `cobertura.ts` | Ordem, momentos, cópia, ligação |
| Link da Bíblia | `TextoComReferencias`, `catalogoPublicado()`, `LinkReferencia` (030) | Título e observação do momento |
| Impressão | Grupo `(impressao)` (branco/preto/fonte do sistema), `BotaoImprimir`, `ImpressaoRelatorio` (020), `@media screen` só no tema escuro (`globals.css`) | Rota `/imprimir` |
| Padrões de tela | `LeituraComLateral`, `GradeDeCartoes`, `DataEmQuadrado`, `Etiqueta`, `EstadoVazio`, `not-found.tsx` por segmento (`notificacoes/[id]`) | Folha e estados |
| Testes | pgTAP 001–190; `tests/integration/*-acesso-api.test.ts`; `tests/e2e/ajuda/`, `apoio/` | Seguir a numeração 191–195 |

## Decisões

### D1. Chave do culto: `ocorrencias_evento.id`
- **Decisão**: a folha, a ordem e a ligação apontam para o `id` da **ocorrência**, não do evento. Só vale quando `eventos.tipo = 'culto'` (conferido na leitura e na escrita).
- **Por quê**: o spec exige "uma ocorrência" (a ordem de uma semana não aparece na seguinte); a Agenda já materializa cada data e preserva o `id` ao editar "Todas" (comentário em
  `20261214120002`). Dois cultos no mesmo dia têm ids diferentes.
- **Alternativas**: `(evento_id, data)` (mais frágil: a data pode mudar); chave própria `cultos` (tabela duplicada da Agenda, contra YAGNI).

### D2. Ligação = coluna `escalas.culto_ocorrencia_id`
- **Decisão**: `uuid null references ocorrencias_evento(id) on delete set null`, índice parcial onde não nulo. "No máximo um culto por escala" fica garantido pela própria coluna.
- **Por quê**: relação 1 escala → 0..1 culto; tabela de ligação só serviria para N:N. `set null` cumpre "o culto sai da Agenda e a escala continua escala sem culto".
- **Alternativas**: tabela `escala_culto` (join desnecessário); guardar `evento_id + data` na escala (duplica a Agenda e desatualiza).
- **Cuidado**: o gatilho de histórico de `escalas` não pode registrar a coluna como mudança crua (uuid), pois a ligação tem registro explícito (D9). Entra em `ignorar`.
- **Privacidade**: coluna técnica (`tec`) em `registro.ts`.

### D3. Ligar por função nova, sem mexer em `criar_escala`/`editar_escala`
- **Decisão**: `ligar_escala_culto(p_escala, p_ocorrencia)` (`null` desliga). A ação do servidor chama `criar_escala`/`editar_escala` e, em seguida, `ligar_escala_culto` quando o campo
  "Culto" existe/mudou.
- **Por quê**: as duas funções têm testes, assinaturas e regras (`data_passada`) que não queremos tocar; trocar a assinatura exigiria `drop` e recriação (migração perigosa) e
  `editar_escala` não tem como distinguir "não mexer" de "desligar". A ligação tem regra própria (gestor, escala editável, culto válido e não cancelado).
- **Consequência**: não é atômico com a criação (R4); a escala sem ligação é estado válido e o erro é mostrado.
- **Edição não desliga por engano**: a ação do servidor distingue campo omitido/igual ao gravado (não chama a função), troca, desligamento deliberado (`null`) e criação. O formulário carrega o vínculo real (inclusive cancelado/passado, como opção extra) e só sugere data e horário quando a pessoa escolhe o culto de propósito, porque `editar_escala` apaga as respostas de escala publicada quando data ou horário mudam. Falha na segunda chamada conserva o vínculo anterior e a tela informa o estado persistido. Detalhe em [contracts/rotas-e-telas.md](contracts/rotas-e-telas.md) §7.
- **Alternativa rejeitada**: adicionar `p_culto default null` às duas funções (ambiguidade de sobrecarga se a antiga não for removida; risco nos testes 020–039).
- **Quem pode ligar**: o gestor do ministério da escala (administrador ou líder) — é "quem criou" no spec, e o mesmo que edita a escala. Escala cancelada ou encerrada (passada)
  recusa (`escala_cancelada`, `escala_somente_leitura`), igual à edição.

### D4. Ordem = duas tabelas fechadas; "em edição" é só um indicador
- **Decisão**:
  - `ordens_culto` (`ocorrencia_id` PK/FK `on delete cascade`, `situacao` em {`em_edicao`, `publicada`}, `versao`, carimbos);
  - `momentos_culto` (`id`, `ocorrencia_id` FK `on delete cascade`, `posicao`, `titulo`, `duracao_minutos`, `responsavel_perfil_id` **ou** `responsavel_texto`, `observacao`).
  A pessoa escalada vê os momentos **somente se** `situacao = 'publicada'`. Salvar altera os mesmos momentos; publicar/despublicar só muda o indicador.
- **Por quê**: o spec diz que salvar uma ordem publicada vale na hora (FR-014) e que a pessoa escalada nunca vê a ordem em edição (FR-007): há **um** conjunto de momentos, visível
  quando publicada. Versões paralelas (rascunho × publicada) criariam o caso "editei e esqueci de republicar" que o spec rejeitou.
- **Salvar**: `salvar_ordem_culto(p_ocorrencia, p_versao, p_momentos jsonb)` substitui a lista inteira numa transação (padrão de estudos), com `for update` na ordem e conferência de
  `versao`. Ordem inexistente = versão 0 (cria). Reordenar = mudar `posicao`. A posição única é `deferrable initially deferred`.
- **Limites** (no banco **e** em `limites.ts`): 40 momentos; título 1–80; duração 1–600 min; responsável texto ≤ 80; observação ≤ 600. Responsável: `perfil` **ou** texto, nunca os dois.
- **Responsável pessoa**: o banco confere, **na hora de salvar**, que a pessoa ocupa vaga em escala publicada ligada ao culto (`responsavel_invalido` senão). Depois, se ela sair da escala, o
  momento continua mostrando o **nome atual da conta** (FR-023); se a conta for excluída, `set null` deixa o momento sem responsável (exclusão LGPD, sem cópia de nome).
- **Publicar** exige pelo menos um momento (`ordem_sem_momentos`). Despublicar volta a `em_edicao`.
- **Versão e travas**: `versao` começa em 1 no primeiro salvamento/primeira cópia e soma 1 em toda mudança efetiva (salvar, publicar, despublicar, copiar sobre o destino); repetir o estado é no-op. Todas as funções de escrita travam a ocorrência e depois a ordem, nessa ordem, e conferem a versão lida. **Cópia** recebe a versão esperada do destino (`p_versao_destino`) para a confirmação de "substituir" não valer sobre ordem que mudou; copiar sobre destino publicado o devolve a `em_edicao`. Contrato em [contracts/banco-rpc.md](contracts/banco-rpc.md) §3.
- **Lacuna conhecida (Q9, pendente)**: a conferência `responsavel_invalido` vale para pessoa recém-escolhida. O que acontece com a pessoa já gravada que perdeu a vaga quando a lista é salva de novo **não está decidido** (ver Q9).
- **Alternativas rejeitadas**: duas cópias de momentos (D4 acima); `jsonb` único na ordem (perderia a coluna `responsavel_perfil_id` com chave estrangeira e o `set null`).

### D5. Acesso: uma regra única no banco, leitura única por função
- **Decisão**: `pode_ver_folha(p_ocorrencia)` (`security definer`, `stable`) =
  conta aprovada **e** culto válido (`tipo = 'culto'`) **e** (administrador **ou** existe `vagas_escala.perfil_id = auth.uid()` em escala `publicada` com `culto_ocorrencia_id = p_ocorrencia`).
  `ler_folha_culto` e **toda** função de escrita/leitura da folha chamam essa regra. As tabelas novas não têm permissão para ninguém (RLS ligada + `revoke all`), como as escalas.
- **Recusa de escala**: `respostas_escala` não entra na regra; recusar não remove a vaga, então o acesso continua (FR-025) sem código especial.
- **Privilégios**: tabelas sem nada para `public`, `anon`, `authenticated` e `service_role` (como o histórico 029); funções com `revoke execute` de todos e `grant` só a `authenticated` onde o contrato diz; `eh_culto` é interna e sem `grant`. Tabela por objeto em [contracts/banco-rpc.md](contracts/banco-rpc.md).
- **Resposta única**: `ler_folha_culto` devolve `null` tanto para "não existe" quanto para "sem acesso"; a página usa o mesmo `not-found.tsx` com mensagem clara ("Esta folha não está
  disponível para você…"). Atende "mensagem clara" sem revelar a existência (padrão da Agenda).
- **Sem cache de acesso**: nada se guarda (nenhuma coluna "pode ver"); a regra é calculada a cada leitura. Perder a vaga ou a publicação revoga ao reabrir (spec, Casos de Borda).
- **Alternativas rejeitadas**: políticas RLS por linha nas tabelas (os nomes e a seleção de escalas exigem montar jsonb em função de qualquer jeito; duas fontes de verdade);
  guardar a lista de pessoas com acesso numa tabela (fica desatualizada, é o risco R1).

### D6. Conteúdo da folha (o que `ler_folha_culto` devolve)
- **Culto**: título, data, hora início/fim, dia inteiro, local, cancelado, ministério do evento (nome). **Não** devolve `descricao`, `link`, `criado_por` nem reações/presenças.
- **Escalas**: só `publicada` ligadas ao culto. Por escala: ministério, evento, data, horário, indicador `divergente`, e as vagas (função, rótulo, nome da pessoa ou "em aberto",
  e `minha`). **Sem** resposta, motivo, `observacao` da escala nem id de pessoa (FR-004/005). O `minha` serve para destacar "sua parte" (calculado no banco; não expõe nada de outros).
- **Ordem**: se publicada (ou administrador), com momentos e responsável por **nome**. Para o administrador, também `situacao`, `versao`, ids dos momentos e a lista de pessoas
  escaladas (`{id, nome}`) para escolher o responsável.
- **Ordenação**: escalas por horário e ministério; vagas por `ordem` (como em `ler_escala`).

### D7. Impressão e PDF pelo navegador
- **Decisão**: rota `.../folha/imprimir` no grupo `(impressao)` (já força branco, preto e fonte do sistema; o tema escuro só existe em `@media screen`), com `BotaoImprimir` e CSS de papel
  (`@page { size: A4; margin: 12mm }`, `break-inside: avoid`, duas colunas no papel: ordem e escalas). "Salvar em PDF" é uma opção do diálogo de impressão.
- **Por quê**: custo zero e sem dependência (princípios II e VI); é como a 020 já imprime. O modelo de visão é o mesmo da tela (`montarFolha`), então "mesmas informações" (FR-018)
  é estrutural, e testável.
- **Alternativas**: gerar PDF no servidor (biblioteca nova, ADR, mais memória na hospedagem gratuita); `@media print` na própria tela do app (carrega casco, abas e menus no papel).
- **Prova de "uma página"**: e2e gera o PDF com `page.pdf({ format: "A4" })` e conta as páginas para o culto típico (10 momentos, 4 escalas) e para uma ordem longa (2 páginas, sem cortar
  um momento ao meio).

### D8. Modo de apresentação
- **Decisão**: grupo novo `(apresentacao)` com layout limpo (sem casco), rota `.../folha/apresentar`. Componente de cliente recebe os momentos já montados (servidor) e guarda só a
  posição na memória (e `?m=N` no endereço, para atualizar sem perder o lugar). **Um momento por tela**: título grande, responsável e duração, observação (rolável se longa). Primeira tela:
  nome, data e horário do culto; última: "Fim da ordem". Controles: ← → / PageUp PageDown / espaço / toque nos botões grandes; `Esc` e botão "Sair" voltam à folha; "Tela cheia" usa a
  Fullscreen API quando houver. Indicador textual "3 de 9" (nunca só cor).
- **Referências bíblicas** na apresentação aparecem como **texto**, sem link (um clique no telão não pode tirar a projeção da tela).
- **Tema**: usa os tokens do app (nada de cor nova); contraste AA; texto em `clamp()` com `vw`, legível a alguns metros (SC-005). `prefers-reduced-motion` respeitado (sem transição).
- **Acesso**: mesma regra da folha (FR-020): a página chama `ler_folha_culto` e responde `notFound()` igual.
- **Alternativas**: sobrepor `fixed inset-0` dentro do casco (o casco continua montado, atalhos e foco vazam); avanço automático por tempo (fora do spec).
- **Fora de escopo**: manter a tela acordada (Wake Lock) e atualização ao vivo (R6).

### D9. Histórico (029)
- **`ordens_culto`**: `historico_cobrir` com área `agenda`, tipo `ordem_culto` (novo rótulo "a ordem do culto"), `id = ocorrencia_id`, nome pela ocorrência (`via` → `ocorrencias_evento`,
  `"{data}"`), transição `situacao: { publicada: "publicou" }`; despublicar sai como "alterou" com a mudança de situação.
- **`momentos_culto`**: `historico_cobrir_filho` (aparece como "alterou o conteúdo" na ordem, igual aos blocos de estudo). Não grava título, responsável nem texto digitado (só a
  mudança de conteúdo), então **nenhum nome digitado** entra no histórico.
- **Cópia**: `copiar_ordem_culto` liga `historico_lote_iniciar('copia_ordem')` e fecha com `historico_lote_resumir('agenda','criou','ordem_culto',…, {copiada_de: <data do culto de origem>, momentos: n})`:
  um registro, não 10.
- **Ligação**: área **`escalas`**, item = **a escala** (o histórico fica no item certo e a coluna sai do gatilho cru). `ligar_escala_culto` grava `historico_gravar('escalas','alterou','escala', …, resumo {culto: "<título> <data>", ligacao: "ligou" | "trocou" | "desligou"})`. A coluna entra em
  `ignorar` na configuração de `escalas` para não duplicar.
- **Cópia sobre destino com ordem**: `criou` quando o destino não tinha ordem; `alterou` (resumo `substituiu: true`) quando substitui momentos existentes.
- **Cascata**: excluir evento ou encurtar a série apaga ordem/momentos e zera `culto_ocorrencia_id`; pela regra da 029 (`historico_e_cascata`) isso **não gera registro próprio**: vale o registro do evento. O pgTAP 195 afirma exatamente isso.
- **Assinatura**: `historico_lote_resumir(p_area, p_acao, p_tipo_item, p_item_id text, p_nome_item, p_ministerio_id uuid, p_resumo jsonb)` (conferida em `20261216130002_historico_gravar.sql`); a T016 usa as 7 posições.
- **`area`/`acao`**: reutilizar as existentes. Novas áreas/ações exigiriam alterar `check` de `historico_atividades` (migração delicada); o rótulo "Agenda" serve.
- **Cobertura**: `ordens_culto: reg("agenda")`, `momentos_culto: filho("ordens_culto")` em `cobertura.ts`, no mesmo PR (o teste `historico-cobertura` falha se faltar).
- **A conferir na implementação (pgTAP 195)**: como `frase.ts` exibe `resumo` com as chaves novas (acrescentar a frase se necessário) e se o nome do item pela data basta (R10).

### D10. Privacidade e "Meus dados"
- **Novo quanto à visibilidade**: a pessoa escalada vê nome e função de gente de **outros** ministérios do mesmo culto. É o que o spec pede; fica registrado em ADR e na página de privacidade.
- **Classificação em `registro.ts`** (todas as colunas):
  - `ordens_culto`: `ocorrencia_id`, `situacao`, `versao`, carimbos → técnicas; `criado_por` → `nao(AUTORIA)`.
  - `momentos_culto`: `id`, `ocorrencia_id`, `posicao`, `duracao_minutos` → técnicas; `titulo` e `observacao` → `nao(TEXTO_DE_GESTAO)` (texto **livre** do administrador: pode conter nome ou outro dado sem o sistema saber; "técnica" não descreveria esse risco); `responsavel_perfil_id` → **Q3 decidido** (`nao`:
    "atribuição operacional feita pelo administrador para montar a ordem do culto; não é informada nem de uso da pessoa", como `aptidoes`); `responsavel_texto` → `nao(TEXTO_DE_GESTAO)`
    (texto livre do administrador, não ligado a conta).
  - `escalas.culto_ocorrencia_id` → `tec`.
- **Página de privacidade**: parágrafo curto sobre (a) quem vê os nomes na folha, (b) nomes digitados pelo administrador, (c) a escolha de pessoa como responsável e (d) texto livre de título e observação. FR-022 e a seção "Dados pessoais e privacidade" do spec.
- **Tela do editor**: texto fixo dizendo para que serve o responsável e pedindo só o nome (sem telefone, e-mail nem dado sensível); contador de caracteres já limita o tamanho.
- **Exclusão de conta**: `responsavel_perfil_id` e `criado_por` caem em `set null`. Nome digitado e nome copiado como texto são texto do administrador (não somem com a conta, mas não são vínculo; o spec aceita). Quando um nome vira texto na cópia da ordem, o vínculo se perde e o texto permanece.
- **Fundamento da exclusão de "Meus dados" (Q3)**: o vínculo é atribuição operacional do administrador, como `aptidoes`; a pessoa não o informa nem o usa.
- **Base legal e política de correção/retirada de texto livre**: **pendentes de decisão do mantenedor (Q10)**; ver abaixo.

### D11. Divergência de data e horário
- **Definição** (condição **atual**, calculada **no banco**, não duplicada na tela; não é um registro de "mudou"): a escala diverge do culto quando `escala.data <> ocorrencia.data` **ou** (`ocorrencia.dia_inteiro` é falso e
  `escala.horario <> ocorrencia.hora_inicio`). Culto `dia_inteiro` compara só a data. Como mede a situação de agora, o aviso aparece também quando a escala foi ligada a culto de outra data (Q6) e some quando uma remarcação ou ajuste faz os dois coincidirem. Texto: "Data/horário diferente do culto".
- **Onde aparece**: `culto_da_escala(p_escala)` (tela da escala, para o líder e para quem a lê), `divergencias_do_ministerio(p_ministerio)` (lista de escalas do ministério: o líder vê o
  aviso sem abrir cada uma) e, na folha, o selo `divergente` por escala e "Cultos cancelado/alterado" no cabeçalho (FR-017). A escala **nunca é alterada** pelo sistema (FR-024).
- **Por quê funções novas e não mexer em `ler_escala`/`listar_escalas_ministerio`**: seus retornos são tipados e testados; recriar 100+ linhas de função para acrescentar um campo é
  risco sem ganho. Consequência: a tela junta os dois resultados no servidor.
- **Mudança de culto vs. respostas**: como a escala não é editada, `editar_escala` (que apagaria as respostas ao mudar data/horário) **não** é acionado: o líder decide se ajusta.

### D12. Pontos de entrada (SC-001, FR-002)
- **Minhas escalas**: `cultos_das_minhas_escalas()` devolve `(escala_id, ocorrencia_id, culto_cancelado, divergente)` para as escalas da pessoa; o cartão ganha "Ver folha do culto".
  Início → Escalas → cartão = 3 toques.
- **Escala**: a tela de detalhe mostra "Ver folha do culto" quando a pessoa tem acesso (via `culto_da_escala`, que devolve `pode_ver_folha`).
- **Agenda**: o detalhe da ocorrência mostra "Folha do culto" quando `pode_ver_folha` **e** a pessoa vê o evento (todo administrador em qualquer culto; escalados no seu). Início → cartão da Agenda → evento → folha = 3 toques. O detalhe da Agenda responde 404 a quem não vê o evento (Q2: culto "só liderança" para a pessoa escalada); nesse caso o botão não existe e a entrada é a escala ou "Minhas escalas". Não mudamos a visibilidade do evento.
- **Formulário de escala**: `listar_cultos_para_escala(p_ministerio)` devolve os cultos **não cancelados, de hoje em diante** (até 90 dias, no máximo 30 linhas) com título, data e hora para um
  `select`; ao escolher, o formulário sugere data e horário (o líder pode manter outros: Q6).
- **Ordens para copiar**: `listar_ordens_para_copiar()` (administrador) lista as últimas 20 ordens com momentos, mais recentes primeiro, com título e data do culto.

### D13. Rotas e esqueleto
- Rotas filhas do detalhe da Agenda: o `ocorrenciaId` já é a identidade. Sem item de menu; entradas contextuais. `permissoes.ts` **não muda**: qualquer conta aprovada chega à rota, o banco decide
  (mesma lógica de estudos e avisos). Entradas no mapa de rotas de `definicao.ts` (rótulo "Folha do culto", área "igreja", pai o detalhe da Agenda) e uma forma de esqueleto em
  `forma-esqueleto.ts`; **nunca `loading.tsx`**. `/imprimir` e `/apresentar` ficam fora do casco, então não têm esqueleto.

### D14. Mapa de áreas e CI
- Nova área `folha-culto` em `.github/mapa-de-areas.json`: `codigo` = as pastas acima; `banco` = `supabase/tests/191`…`195`; `e2e` = `tests/e2e/folha-culto-*`. Como a migração é
  "global", ela roda tudo (comportamento atual do mapa). Rodar `node scripts/ci/verificar-mapa.mjs`. Prefira banco/integração a e2e (regra do projeto): e2e só para o que depende do navegador
  (impressão, apresentação, layout, acessibilidade).

## Decisões em aberto e decisões registradas

**Q1. Autorização de escopo.** Constituição, "Fluxo de Desenvolvimento": a especificação deve registrar a origem da aprovação e o escopo antes de implementar. O `spec.md` diz "ainda
não registrada". Este plano **não** a registra. Arthur decide (depois de ler o plano, as perguntas abaixo e o `tasks`). **Pendente.**

**Q2. Culto "só liderança" na Agenda × folha.** **Decidido:** pessoa escalada em culto 'só liderança' abre a folha. `eventos.so_lideranca` esconde o evento de quem não lidera. O spec dá à pessoa escalada acesso à folha (FR-006) sem citar isso.
- A) **A folha ignora `so_lideranca`**: quem foi escalado precisa saber do culto; esconder a folha contradiz o objetivo. Efeito: a pessoa vê a folha mas não o evento na Agenda
  (a entrada é "Minhas escalas" e a escala; o botão do detalhe da Agenda só existe para quem vê o evento, e a visibilidade do evento não muda).
- B) Exigir `pode_ver_evento` também: a escalada de um culto restrito não abre a folha.

**Q3. "Meus dados" e o responsável do momento.** **Decidido:** responsável do momento NÃO entra em 'Meus dados'.
- A) **Não entra**: atribuição operacional do administrador; sem `meus_dados()` novo.
- B) Entra ("momentos de que você é responsável: título e data"): exige migração de `meus_dados()`, `documento.ts`, `secoes.ts` e teste de cópia.

**Q4. Ordem de culto passado.** **Decidido:** administrador edita ordem de culto já passado. A) **o administrador edita sempre** (corrige registro histórico, impressão posterior) · B) trava no dia seguinte (como a escala, 003/FR-007).

**Q5. Culto que deixa de ser do tipo culto.** **Decidido:** mantém ligação e ordem dormentes e reversíveis. A) **ordem e ligação ficam dormentes** (o spec diz "voltam a funcionar como escalas sem culto, sem perder dados", e voltar ao tipo
restaura) · B) apagar a ligação e a ordem (irreversível; mais simples de explicar).

**Q6. Escala ligada a culto de outra data.** **Decidido:** ligar escala a culto de outra data é permitido com aviso. A) **permitir, com aviso de divergência** (cobre o culto remarcado depois) · B) só mesma data (impede o caso "escala feita antes do
culto ser remarcado" de existir, mas não resolve o que já foi ligado).

**Q7. Líder do ministério vê a folha?** **Decidido:** líder sem vaga não vê a folha. O spec diz que não (a menos que esteja escalado). O líder liga a escala a um culto e não consegue conferir o resultado. A) **manter o spec e
reavaliar depois do uso** · B) liberar ao líder de ministério com escala publicada ligada ao culto (muda `pode_ver_folha`, a matriz e o spec).

**Q8. PDF.** **Decidido:** PDF pelo diálogo de imprimir do navegador, sem biblioteca nova. A) **impressão do navegador, "Salvar como PDF"** (custo zero) · B) gerar PDF no servidor (biblioteca nova e ADR; princípio VI e II).

**Q9. Responsável por pessoa que perdeu a vaga, quando a lista é salva de novo.** **PENDENTE — decisão de produto do mantenedor; não adivinhada.** Hoje o banco confere a vaga ao salvar e a leitura mostra o nome atual da conta (FR-023). Se a pessoa perde a vaga e o administrador edita **outro** momento, a lista inteira é regravada e a conferência a recusaria.
- A) **Conservar o vínculo já gravado**: só pessoa recém-escolhida (ou trocada) é conferida; a que já estava no momento continua, com o nome atual da conta, até o administrador trocá-la. Renomear a conta muda o nome exibido; excluir a conta deixa o momento sem responsável. Mínimo de efeitos novos; exige o banco distinguir "mantida" de "nova seleção" comparando com a lista gravada.
- B) **Converter em texto no momento da perda da vaga**: congela o nome na época. Renomear ou excluir a conta deixa de afetar o momento; o nome da pessoa passa a persistir como texto mesmo depois da exclusão (pior para a privacidade e precisa de gatilho nas escalas).
- C) **Converter em texto só ao salvar a lista**: o vínculo vira texto na primeira regravação depois da perda. Mistura A e B e deixa o resultado depender de quando o administrador salva.
- **Recomendação: A** (simples, coerente com FR-023 e com a exclusão de conta). Depois da decisão: ajustar FR-023 se for B ou C, `salvar_ordem_culto`, e acrescentar o teste de "salvar outro momento depois da perda da vaga" no pgTAP 193 (F13).

**Q10. Base legal e política de retirada dos dados de atribuição.** **PENDENTE — decisão de produto/jurídica do mantenedor; não adivinhada.** A constituição (princípio V) pede finalidade, quem vê e **base legal** na especificação antes de coletar o nome digitado como responsável, o vínculo pessoa–momento e a ampliação da visibilidade de nomes entre ministérios. Finalidade e visibilidade já estão no spec; falta a base legal e a política de correção/retirada de texto livre (um nome digitado permanece quando a conta com o mesmo nome é excluída).
- A) **Execução da finalidade declarada** (composição e organização do culto, como a 013 fez para sexo e telefone), com aviso na tela e na privacidade; pedidos de correção ou retirada atendidos pelo administrador, que edita o texto. Revisão jurídica do detalhe fica como pendência registrada, como na 013.
- B) **Legítimo interesse** (LGPD, art. 7º, IX) da igreja na organização do culto, com o mesmo aviso e a mesma política. Exige registrar o teste de necessidade/balanceamento.
- C) **Consentimento específico** de cada pessoa escalada (como na 030): o mais protetor, mas inviável para voluntários que só foram escalados e que travaria a folha.
- **Recomendação: A** (consistente com 013 e 024; sem fricção para quem serve), mais a política "o administrador corrige ou apaga o texto a pedido da pessoa". Até a decisão, a escolha de responsável por pessoa e por nome digitado não é implementada (a folha, a ordem sem responsável e as escalas não dependem disso). Depois da decisão: registrar no spec, na página de privacidade, no ADR 0044 e em `registro.ts`.
