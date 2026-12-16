# Relatório final: Histórico de atividades (029)

## O que foi entregue

- **Banco**: tabela `historico_atividades` só de leitura (nem o `service_role` altera ou apaga), gatilhos genéricos por tabela (`historico_cobrir`), registro na mesma transação da ação (falhou o registro, a ação não acontece), lotes viram um registro-resumo, filhas viram "alterou o conteúdo" do pai, exclusão de conta anonimiza o autor, limpeza automática de 24 meses (pg_cron), consulta só por funções (`historico_listar/detalhe/inicio/opcoes/exportar`) com a mesma resposta para "sem permissão" e "não existe".
- **App**: tela `/historico` (cartões no celular, tabela com filtros fixos no computador, folha de filtros), detalhe com antes e depois, "Ver histórico deste item" nas gestões (estudo, aviso, trilha, evento, escala, ajustes do ministério), planilha CSV só para administrador (o download é registrado), entrada no app registrada no login (senha e Google) com só a categoria do aparelho, download da planilha dos relatórios registrado.
- **Privacidade**: seção "Histórico das suas atividades" em Meus dados, `historico_atividades` classificada no registro de dados pessoais, página de privacidade atualizada.
- **Cobertura**: `src/lib/historico/cobertura.ts` + teste de catálogo que falha se uma tabela nova não for coberta ou marcada "não registrada" com motivo; regra em `CONTRIBUTING.md` e `docs/estrutura.md`.

## Testes (o que cada um prova)

| Camada | Arquivos | Prova |
|---|---|---|
| pgTAP | 179–183 | imutabilidade (inclui dono comum e service_role), gravação (autor, papel, valores ocultos, transições, cascata, memória por transação), consulta e alcance do líder, privacidade (anonimização, limpeza), lotes (geração de escala = um registro) |
| Integração | `historico-api`, `historico-cobertura`, `registro-dados-pessoais` | pela API com o papel de cada pessoa: sem alterar/apagar/ler direto, participante recebe `sem_permissao`, líder só vê o ministério dele, varredura de valores armadilha (telefone), concorrência (12 ações simultâneas = 12 registros), catálogo × cobertura (e sabotagens) |
| Unitários | `historico-lib` e ajustes de Meus dados/menu | categoria do aparelho, frases, filtros, CSV (fórmulas neutralizadas) |
| e2e (produção) | `historico-acesso/layout/item/filtros/fluxo` | acesso por papel, 320–1920 px sem rolagem horizontal, botão do item, filtros, fluxo entrada → detalhe |

## Medidas (SC-006)

Com 50 000 registros: primeira página 10 ms (sem filtro), 1–5 ms com filtros (área+ação, texto, período), no banco local.

## Diferenças em relação ao plano

- Ao testar a cascata verificou-se que `pg_trigger_depth()` não enxerga as exclusões por `ON DELETE CASCADE`; foi criada `historico_e_cascata()` (pai já inexistente = efeito, não ação).
- Gatilhos de filhas são adiados (`CONSTRAINT TRIGGER … DEFERRABLE INITIALLY DEFERRED`); o teste 143 ganhou `set constraints all immediate` antes de um `ALTER TABLE` do próprio teste.
- A opção `toque` foi removida das configurações (gerava registro em "salvar sem alterar").
- Nova migração `…130008_historico_catalogo.sql` (função só do `service_role`, usada pelo teste de cobertura).

## Fechamento da convergência

- `historico_falhou` agora tem mensagem clara nos tradutores de auth, agenda, estudos, trilhas e quiz (teste `historico-falhou-mensagem`).
- Atalhos "Últimos 7/30/90 dias" na tela; script `scripts/auditoria/medir-historico.ts` (50 mil registros: 0,4 a 6 ms por página).
- Conferência no navegador: a tabela estava apertada com a lateral do app; os filtros fixos passaram a aparecer só a partir de 1024 px (abaixo, folha), e a tabela junta "Área e ministério" numa coluna. Tema escuro não foi conferido visualmente (a tela só usa tokens do tema; o emulador de esquema de cor não troca o tema do app).
