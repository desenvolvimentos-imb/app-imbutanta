# Checklist de Qualidade da Especificação: Quiz dos Estudos

**Finalidade**: Validar a completude e a qualidade da especificação antes do planejamento
**Criado em**: 2026-12-04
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

- Validado na primeira iteração, sem marcadores de esclarecimento: o texto de entrada definiu acesso, estados, privacidade, limites e fluxos; as lacunas foram fechadas por padrão e estão em "Premissas".
- Decisões tomadas por padrão que merecem conferência antes do planejamento:
  1. **Versão do quiz**: qualquer alteração exige voltar a rascunho e republicar; republicar, mesmo sem mudar nada, invalida as respostas em andamento (a pessoa recomeça).
  2. **Média do resumo**: proporção de acertos, só da última tentativa de cada pessoa e só da versão atual do quiz; abaixo de três pessoas nem a quantidade aparece.
  3. **Pontuações antigas** ficam como foram registradas ("X de Y" da época); a "melhor" é a de maior proporção.
  4. **Sem rever a correção depois**: como o app não guarda as alternativas marcadas, a correção só aparece no momento do envio; depois, só última e melhor pontuação.
  5. **Respostas em andamento** ficam só no aparelho e são apagadas ao sair da conta, ao enviar e quando o quiz muda.
  6. **Limites sugeridos**: enunciado 300, alternativa 150 e explicação 500 caracteres; alternativas repetidas na mesma pergunta são recusadas; texto simples, sem formatação.
  7. **Ministério desativado**: publicar quiz de estudo desse ministério é recusado, como nos estudos; o quiz de estudo arquivado segue disponível.
  8. Quem gerencia e também lê o estudo gera tentativa normal fora da prévia.
- A branch `011-quiz-estudos` ainda não foi criada: não há hook de branch configurado, e a branch atual (`010-estudos-texto-video-fotos`) ainda não foi mesclada. Pela constituição, a nova branch deve sair de `develop`.
