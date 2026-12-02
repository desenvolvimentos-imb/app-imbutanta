# Checklist de Qualidade da Especificação: Regras Editáveis do Ministério de Louvor

**Finalidade**: Validar a completude e a qualidade da especificação antes do planejamento
**Criado em**: 2026-12-01
**Funcionalidade**: [spec.md](../spec.md)

## Qualidade do Conteúdo

- [x] Sem detalhes de implementação (linguagens, frameworks, APIs)
- [x] Focada no valor para o usuário e nas necessidades da igreja
- [x] Escrita para público não técnico
- [x] Todas as seções obrigatórias preenchidas

## Completude dos Requisitos

- [x] Nenhum marcador [NEEDS CLARIFICATION] restante
- [x] Requisitos testáveis e sem ambiguidade
- [x] Critérios de sucesso mensuráveis
- [x] Critérios de sucesso independentes de tecnologia
- [x] Todos os cenários de aceitação definidos
- [x] Casos limite identificados
- [x] Escopo claramente delimitado
- [x] Dependências e premissas identificadas

## Prontidão da Funcionalidade

- [x] Todos os requisitos funcionais têm critérios de aceitação claros
- [x] Os cenários de usuário cobrem os fluxos principais
- [x] A funcionalidade atende aos resultados mensuráveis dos Critérios de Sucesso
- [x] Nenhum detalhe de implementação vaza para a especificação

## Notas

- Nenhuma pergunta de esclarecimento foi necessária: as lacunas foram resolvidas com padrões razoáveis, registrados em **Premissas**.
- "JSON" aparece na spec porque faz parte do pedido (formato do arquivo de regras); é tratado como requisito do usuário, não como escolha de implementação.
- Decisões tomadas por padrão que merecem confirmação do mantenedor antes do `/speckit-plan`:
  1. Descartar a versão em edição foi incluído (RF-005), pois o texto original só previa criar, restaurar e publicar.
  2. Regras essenciais no ponto de partida: elegibilidade, "uma função por culto" e a ordem de prioridade em caso de conflito; a lista final fica para o planejamento.
  3. "Regras obrigatórias" fica sempre em primeiro lugar na lista de prioridades em caso de conflito.
  4. Observações e parâmetros de texto são recusados se trouxerem o nome de um participante do ministério (RF-015), para o arquivo exportado nunca vazar dados de pessoas.
  5. Conflito na publicação: o app mostra as diferenças e exige confirmação; não mescla automaticamente.
  6. O teste de regras não pede lista de ministros (o app sugere) e não guarda o resultado depois que o líder sai da tela.
  7. O código de uma regra nova é gerado pelo app (tipo + número), e não digitado pelo líder.
- Ajustes feitos na spec durante o `/speckit-plan` (2026-12-01), por achados no código da 005: (a) a classificação só pode ser trocada nos limites de participações (decisão do mantenedor); (b) regras novas só do tipo "limite por função", porque as regras padrão já ocupam todos os demais tipos; (c) o motor da 005 é ajustado, com teste de equivalência. Ver `research.md`, Decisões 3 e 4.
