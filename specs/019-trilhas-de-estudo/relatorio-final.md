# Relatório final — Trilhas de estudo (019)

## O que foi entregue
- Banco: `trilhas` e `passos_trilha` (sem nenhuma coluna de pessoa), visões de leitura e gestão, funções de escrita com concorrência otimista, `totais_conclusao_trilha` com limiar de 5, marca "Comece por aqui". Migrações `20261212120001..4`.
- Telas: aba "Trilhas" em Estudos, lista, leitura, gestão (criar, editar com subir/descer, prévia, publicar, arquivar, reativar, excluir, totais), aviso no estudo e cartão na tela inicial (dispensar só no aparelho).
- Privacidade: uma frase na página; `registro.ts` classifica as tabelas como conteúdo da igreja; "Meus dados" não mudou.
- CI: área `trilhas` no mapa. ADR 0028 e `docs/estrutura.md` atualizados.

## Verificações rodadas
- `npm run typecheck`, `npm run lint`, `npm test` (1401+ testes unitários) verdes.
- pgTAP 147–160 verdes; integração `trilhas-acesso-api`, `trilhas-concorrencia` e `registro-dados-pessoais` verdes.
- e2e `trilhas-*` (gerenciar, seguir, manter, totais, acessibilidade no computador) verdes; regressão de progresso, navegação, páginas legais e leitura de estudos verde.

## Limites desta entrega (ditos com franqueza)
- **Desempenho (CS-008)**: não houve medição antes/depois; foi garantido por teste estático que o código das trilhas não lê blocos, imagens nem texto dos estudos.
- **Sabotagens S1–S6** da matriz de permissões não foram rodadas uma a uma; os testes pgTAP 154–160 e a integração cobrem os mesmos cenários.
- `trilhas-mudancas-de-acesso` e `trilhas-comece-por-aqui` ficaram dentro de `trilhas-manter` e `trilhas-seguir`; o caso "pessoa sai do ministério" está no pgTAP 159.
- Migrações aplicadas direto no banco local; convém `supabase db reset` antes de qualquer outro uso.
- Suíte e2e completa e pgTAP inteiro (`test:db`) não foram rodados de ponta a ponta aqui; a CI os roda no PR.
