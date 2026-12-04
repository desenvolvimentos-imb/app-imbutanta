# Checklist de Qualidade da Especificação: Estudos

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

- Validado na primeira iteração, sem marcadores de esclarecimento: o texto de entrada definiu escopo, estados, permissões, leitura e privacidade, e a lógica de gestão reaproveita a dos informativos (007).
- Decisões tomadas por padrão estão em "Premissas" e merecem conferência antes do planejamento:
  1. **Imagem de pré-visualização do vídeo**: o app a obtém ao adicionar o vídeo e a guarda com o estudo, para que ler o estudo não gere nenhuma conexão com o YouTube antes do toque (RF-023). A alternativa mais simples, carregar a imagem direto do YouTube, abriria contato com o YouTube ao exibir o estudo.
  2. **Despublicar** mantém a data da primeira publicação; ao publicar de novo não há novo "Novo".
  3. **Título do vídeo** é escrito por quem gerencia, não lido do YouTube.
  4. O estudo é **salvo por inteiro**, sem salvamento automático de rascunho parcial; a tela avisa antes de sair com alterações não salvas.
  5. Sem "fixado", validade nem "público" nos estudos; a tela inicial ganha só o atalho, sem resumo.
  6. Limites sugeridos (título 120, resumo 300, texto 10.000 caracteres, 30 blocos, 20 fotos por estudo, 10 MB por foto antes da redução). O plano deve conferir o armazenamento gratuito, porque 20 fotos de até 500 KB por estudo consomem a cota mais rápido que os informativos.
  7. Ao desativar um ministério, os estudos publicados passam a arquivados e os rascunhos continuam (mesma lógica dos informativos).
- A branch `010-estudos-texto-video-fotos` ainda não foi criada: não há hook de branch configurado. Pela constituição, ela deve sair de `develop`.
