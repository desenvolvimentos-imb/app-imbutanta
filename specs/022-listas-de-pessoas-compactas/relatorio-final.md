# Relatório Final: Listas de Pessoas Compactas (022)

**Data**: 2026-12-10

## Resultado das verificações

- `npx eslint src tests`: sem erros nem avisos; `tsc --noEmit`: limpo.
- `npx vitest run`: todos os testes unitários passam (inclui `pessoas-lista` e `resumo-ministerio`, escritos antes e vermelhos antes da implementação).
- `node scripts/ci/verificar-mapa.mjs`: mapa de áreas ok (área "ministerios" ampliada).
- Banco: nenhuma mudança (`git diff 021-nova-identidade-visual --stat -- supabase` vazio). Teste `sem-larguras-proprias` ajustado no código (larguras fixas, não colunas).
- e2e completo (celular e computador), com Supabase local: 568 passaram; as 14 falhas da primeira rodada foram investigadas: 10 eram testes que dependiam de cartões ou de texto duplicado (atualizados) e 1 era um defeito real (a fila de "Preencher respostas" sem `<li>`, achado pelo axe e corrigido). Reexecutadas as áreas afetadas, tudo passa, **exceto 3 falhas que também falham sem as mudanças desta funcionalidade** (conferido com `git stash`): `navegacao-menu.spec.ts › Conta mostra o botão Voltar…` e os dois testes de teclado de `avisos-acessibilidade*` (o sino acumula "9+ não lidos" no banco local de teste). Não são causadas por esta funcionalidade.
- A suíte completa não foi reexecutada do zero depois das últimas correções; só as áreas afetadas.

## Conferência visual (capturas)

Participantes a 1280 px (busca, filtro, contagem), folha de ações no celular (390 px) e "Meus ministérios" com cartões-resumo, vistos por captura de tela. Não foi feita conferência manual em aparelho real nem em 1920 px por imagem (1920 px coberto por teste automático de largura e rolagem).

## Cobertura da especificação

RF-001 a RF-023: telas do [inventário](inventario-telas.md) alteradas (linhas 1 a 11; a 12 foi avaliada e mantida, por já ser compacta). Decisão de desenho: [ADR 0031](../../docs/decisions/0031-listas-de-pessoas-compactas.md).

## Pontos de atenção

- Em "Usuários", o erro de uma ação aparece acima da lista (a folha fecha quando a lista é atualizada, o que o servidor faz mesmo na falha).
- `ListaDePessoas` exige lista estável entre renderizações (`useMemo`), senão a folha fecha sozinha.
