# Checklist de Qualidade da Especificação: Auditoria e Otimização do Projeto

**Finalidade**: Validar a completude e a qualidade da especificação antes do planejamento
**Criado em**: 2026-12-03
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

- Validado na primeira iteração, sem marcadores de esclarecimento: o texto de entrada já definia as cinco áreas, o que cada achado deve ter, o portão de aprovação do mantenedor, as proteções que não podem ser enfraquecidas e a comparação final.
- Esta é uma funcionalidade de manutenção do próprio projeto; por isso o "usuário" das histórias é o mantenedor e quem trabalha no repositório (pessoa nova ou assistente de IA), e quem usa o app aparece como beneficiário da velocidade. Os termos do ofício que o texto de entrada já usava (verificações automáticas do GitHub, migrações, commit, regras de acesso por linha) foram mantidos; nomes de frameworks, ferramentas de teste e serviços de hospedagem ficaram de fora.
- Como o valor atual das medições é desconhecido, os critérios de sucesso usam metas relativas (20% por tela, 30% nas verificações, 30% de leitura por área) e permitem substituir a meta por uma justificativa aprovada pelo mantenedor. Isso está em "Premissas" e merece conferência antes do planejamento.
- Decisões tomadas por padrão (estão em "Premissas" e merecem conferência): (1) telas que exigem login são medidas só em ambiente local ou de desenvolvimento, com dados fictícios, e produção só para telas sem login; (2) "histórico recente" são as últimas 20 execuções; (3) ao menos cinco repetições por medição; (4) mudanças em contas de serviços de terceiros só são descritas, nunca aplicadas sem decisão do mantenedor; (5) as regras do quiz passam a valer quando ele existir.
- A observação de que as verificações levam cerca de 15 minutos e rodam duas vezes por alteração vem de execuções recentes do GitHub e está marcada como preliminar, não como linha de base.
- O limite mensal de minutos do GitHub pode nem se aplicar, porque o repositório é público (ADR 0004); a auditoria confirma isso (RF-009).
- A numeração sequencial colocou esta funcionalidade como 009; estudos e quiz passam a ser numerados depois dela.
- Branch `009-auditoria-otimizacao` criada manualmente a partir de `origin/develop` (onde a 008 já está integrada, PR #21), pois não há hook de branch configurado.

## Fechamento (2026-12-04)

Fases A, B e C feitas; o relatório (`docs/auditoria/relatorio.md`) tem o detalhe. **Pendente, e por quê:**

- **Medição online "depois"** (CS-001, CS-002, parte de CS-004): **feita em 2026-12-04 no `develop`, visita quente** (relatório, 9.2): `entrada` e `publica` sem diferença; telas logadas com LCP de 1,08 a 1,17 s e ≈ 0,044 s por chamada ao banco (era ≈ 0,29 s), quase tudo pela região `pdx1` que o mantenedor aplicou. **Não há "antes" online das telas logadas**: o ganho do PR nelas segue **estimativa** (≈ 0,04 a 0,22 s por tela). Faltam a produção e a visita fria.
- **CI "depois"** (CS-004, CS-007): a execução do `push` do merge ficou verde (516 s, ponta a ponta 323 s); faltam 9 das 10 execuções seguintes. Local, o ponta a ponta caiu de 598,5 s para 269–325 s; a prova no CI do PR e as 10 execuções seguintes fecham a conta.
- **CS-002 (20% por tela)** não se confirma pelas medições locais (o banco local responde em ≈ 0 ms) e só se aproxima, pela estimativa online, em início (≈ −18%), início de administrador (≈ −31%) e Louvor (≈ −37%); nas demais telas o ganho é de uma chamada em fila. O relatório atribui o resto à região e ao início a frio (plano gratuito): a meta, ou a justificativa, **precisa da aprovação do mantenedor**.
- **CS-009**: o código do aplicativo (`src/`) tem saldo zero de linhas e as dependências não mudaram; o total do repositório sobe 145 linhas só por documentação nova (guia e ADR).
- **CS-012** foi verificado em parte: clone limpo, `npm ci`, build e servidor responderam; o `supabase start` do README não foi repetido (havia um Supabase local nas mesmas portas).
- **Proteção de branch**: não existia antes (nem em `develop` nem em `main`) e continua sem existir; a sugestão está em 8.3.

