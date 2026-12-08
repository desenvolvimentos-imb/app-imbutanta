# Contrato do banco: funções, permissões, matriz de acesso e sabotagens

Tudo em migrações novas (`20261209120001` em diante, por assunto). Funções `security definer` com `search_path` fixo e `revoke` explícito de `public`, `anon` e do que não deve executar.
Modelo em [../data-model.md](../data-model.md).

## 1. Funções internas (ninguém de fora executa)

| Função | O que faz |
|---|---|
| `criar_aviso(p_perfil, p_tipo, p_dados jsonb, p_link, p_chave, p_ministerio, p_origem...)` | **Único** caminho de criação. Recusa (sem erro, retorna) quando: a pessoa é quem agiu (`auth.uid()`); a conta não está `aprovado`; "No app" da categoria está desligado; a chave já existe. Senão insere o aviso e, se "No aparelho" está ligado, uma linha em `entregas_aviso` com `enviar_apos = entrega_apos_de(now())` |
| `preferencia_efetiva(p_perfil, p_categoria, p_canal)` | preferência gravada ou o padrão (RF-024) |
| `entrega_apos_de(p_instante timestamptz)` | 22h–6h59 em São Paulo → 7h; senão o próprio instante (D10) |
| `destinatarios_*` (um por situação) | listas de pessoas por regra: participantes de um ministério, líderes, administradores aprovados, pessoas escaladas em uma escala |
| `gerar_lembretes(p_agora timestamptz default now())` | lembretes de escala e de prazo (história 4); só age se `p_agora` está entre 8h e 9h59 de São Paulo; o parâmetro existe para testar com datas fixas |
| `limpar_avisos_antigos(p_agora timestamptz default now())` | apaga avisos com mais de 90 dias e entregas com mais de 7 dias |
| `disparar_envio_avisos()` | se há entrega vencida e o Vault tem endereço e segredo, chama a rota de envio por `pg_net`; senão não faz nada |
| gatilhos `avisos_*` | os da seção 3 |

Todas: `revoke execute ... from public, anon, authenticated` (o `postgres` do agendador e os gatilhos as usam).

## 2. Funções públicas (pessoa logada, `authenticated`)

Todas usam `auth.uid()`; **nenhuma tem parâmetro "de quem"**.

| Função | Entrada | Saída | Erros |
|---|---|---|---|
| `abrir_aviso(p_id)` | id | `link` (marca `lido_em` se ainda nulo); nulo se não existir, for de outra pessoa ou não estiver visível | — |
| `marcar_todos_avisos_lidos()` | — | quantidade marcada | — |
| `ler_preferencias_avisos()` | — | `jsonb`: por categoria (só as que cabem à pessoa) `{app, aparelho}`, `lembrete_escala`, `tem_aparelho`, convite | — |
| `salvar_preferencia_aviso(p_categoria, p_canal, p_ligado)` | | preferências atualizadas | `categoria_invalida` (gestão para quem não decide) |
| `salvar_lembrete_escala(p_valor)` | `vespera`/`tres_dias`/`ambos` | — | `valor_invalido` |
| `dispensar_convite_avisos(p_recusar boolean)` | | — | — |
| `listar_aparelhos_aviso()` | — | `id, nome, ativado_em, estado` (**nunca** endpoint nem chaves) | — |
| `ativar_aparelho_aviso(p_endpoint, p_p256dh, p_auth, p_nome)` | | aparelho | `limite_aparelhos` (já tem 5), `aparelho_invalido` |
| `remover_aparelho_aviso(p_id)` | | — | (nada se não for dela) |
| `remover_aparelho_pelo_endpoint(p_endpoint)` | usada ao sair | — | — |
| `sincronizar_aparelho_aviso(p_endpoint, p_permissao)` | `granted`/`denied`/`default` | estado atual (`ativo`, `desativado` ou `inexistente`) | — |
| `reservar_teste_aviso(p_endpoint)` | | chaves do aparelho **só para o servidor chamador** | `aparelho_nao_encontrado`, `teste_muito_frequente` |

A **lista** e a **contagem** não têm função: leitura direta de `avisos`, sob a política de linha (D14, D12).

## 3. Gatilhos (o que cria, resolve e ignora)

| Origem | Quando | Quem recebe | Tipo / observação |
|---|---|---|---|
| `escalas` UPDATE | `situacao` rascunho→publicada | pessoas nas vagas | `escala_incluida` |
| `escalas` UPDATE | publicada e `data` ou `horario` mudou | pessoas nas vagas | `escala_alterada`; chave com a nova data/hora |
| `escalas` UPDATE | publicada→cancelada | pessoas nas vagas | `escala_cancelada` |
| `vagas_escala` INSERT/UPDATE `perfil_id` | escala publicada; entrou alguém | quem entrou | `escala_incluida` |
| `vagas_escala` UPDATE `perfil_id` | escala publicada; saiu alguém | quem saiu | `escala_retirada` — **exceto** quando há pedido de troca pendente de quem sai para quem entra nessa vaga (D5) |
| `pedidos_troca` INSERT | `aguardando_indicada` | a indicada | `troca_pedida` |
| `pedidos_troca` UPDATE | → `aguardando_lider` | quem pediu (`troca_resultado`, "aceito") e quem decide (`troca_para_aprovar`) | quem decide = líderes do ministério e administradores aprovados |
| `pedidos_troca` UPDATE | → `aprovado`, `recusado_indicada`, `recusado_lider` | quem pediu | `troca_resultado` |
| `consultas_disponibilidade` INSERT | `fechada = false` | participantes do ministério | `consulta_aberta` |
| `informativos` / `estudos` UPDATE ou INSERT | `publicado_em` de nulo para preenchido **e** situação publicado | geral: todas as contas aprovadas; de ministério: participantes | `informativo_novo`, `estudo_novo`; rascunho, edição, despublicar, arquivar e republicar **não** geram |
| `pedidos_entrada_ministerio` INSERT | `pendente` | líderes do ministério | `pedido_entrada` |
| `perfis` INSERT/UPDATE | passa a (`pendente`, e-mail verificado, cadastro completo) | administradores aprovados | `conta_nova` |
| `respostas_escala` INSERT/UPDATE | a pessoa responde | a própria | resolve `escala_incluida`, `escala_alterada` e `lembrete_escala_resposta` daquela escala |
| `pedidos_troca` UPDATE | sai de `aguardando_indicada` / `aguardando_lider` | indicada / quem decide | resolve `troca_pedida` / `troca_para_aprovar` daquele pedido |
| `respostas_disponibilidade` INSERT | resposta a qualquer data da consulta | a pessoa dona da resposta | resolve `consulta_aberta` e `lembrete_consulta_prazo` da consulta |
| `participacoes_ministerio` DELETE | sai do ministério | — | nada a gravar: a política de leitura já esconde (D16) |

Regras comuns: nunca a pessoa que agiu (`auth.uid()`); só contas `aprovado`; só se "No app" da categoria está ligado; chave de deduplicação (D3).

## 4. Para o `service_role` (só a rota de envio)

| Função | O que faz |
|---|---|
| `reservar_entregas_aviso(p_limite int)` | marca `enviada_em = now()` nas entregas vencidas (`for update skip locked`) e devolve, por aviso, `tipo` e `aviso_id` e a lista de aparelhos **ativos** da pessoa naquele instante (`aparelho_id, endpoint, p256dh, auth`). **Não devolve título, dados nem mensagem** |
| `remover_aparelhos_inalcancaveis(p_ids uuid[])` | apaga os aparelhos que o serviço de entrega recusou (404/410) |

`anon` e `authenticated` **não** executam: teste de API confere.

## 5. Matriz de acesso

| Ator | Ler `avisos` | Ler `preferencias_aviso`/`configuracoes_aviso` | Tabelas `aparelhos_aviso` e `entregas_aviso` | Escrever direto |
|---|---|---|---|---|
| Visitante (`anon`) | nada | nada | nada | nada |
| Pessoa logada | **só as suas**, e as de ministério só se ainda participa | só as suas | nada (só pelas funções) | nada (só pelas funções) |
| Líder / administrador | **só as suas** | **só as suas** | nada | nada |
| `service_role` | tudo | tudo | tudo | tudo |

## 6. Sabotagens (cada uma deve fazer ao menos um teste falhar)

1. Tirar `perfil_id = auth.uid()` da política de `avisos`: o teste "outra pessoa não lê" e o de API falham.
2. Deixar de excluir quem agiu em `criar_aviso`: o teste "ator não recebe" falha.
3. Remover a checagem de conta aprovada: o teste de pendente/recusada/sem acesso falha.
4. Remover o `unique (perfil_id, chave)` ou o `on conflict`: o teste de repetir a rotina de lembretes e o de salvar escala duas vezes falham.
5. Gerar aviso a partir de rascunho ou de republicação: os testes de informativo e estudo falham.
6. Escrever o título do conteúdo no texto do aparelho: o teste de texto genérico (varredura) falha.
7. Conceder `select` em `aparelhos_aviso` a `authenticated`: o teste de API falha.
8. Chamar `reservar_entregas_aviso` duas vezes seguidas: a segunda precisa devolver vazio (teste de reserva única, inclusive com duas conexões).
9. Trocar 22h por 23h em `entrega_apos_de`: os testes de fronteira (21h59, 22h00, 6h59, 7h00) falham.
10. Esquecer o limite de cinco: o teste do sexto aparelho falha.
11. Remover a cascata de `escala_id`: o teste "excluir a escala remove os avisos" falha.
12. Mostrar avisos de ministério a quem saiu dele: o teste de saída falha.
