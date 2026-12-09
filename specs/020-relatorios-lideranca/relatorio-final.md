# Relatório final — 020 Relatórios para a liderança

## O que foi entregue
- **Banco** (migrações `20261213120001`–`0005`): tabela anônima `saidas_ministerio` (só ministério e data, RLS fechada, por gatilho), `exigir_acesso_relatorio` (administrador ou líder; mesma recusa para
  quem não pode e para ministério inexistente), `relatorio_resumo`, `relatorio_pendencias`, `relatorio_equilibrio`, `relatorio_disponibilidade`, `relatorio_estudos`, `relatorio_visao_geral`.
- **Telas e rotas**: `/relatorios` (404 para quem não decide), `/relatorios/dados` (blocos resumo e detalhes), `/relatorios/planilha` (CSV), `/relatorios/imprimir` (fora do casco do app).
- **Privacidade**: parágrafo novo na página de privacidade; `saidas_ministerio` classificada como não pessoal em `registro.ts`; ADR 0029; área `relatorios` no mapa da CI.

## Verificações
- pgTAP 161–167: todos verdes (3998 testes no total); unitários 1444 verdes; lint e tipos limpos.
- Integração: `relatorios-acesso-api` e `registro-dados-pessoais` verdes. **4 testes de `avisos-envio` falham também na `develop`** (independem desta feature).
- e2e `relatorios-*`: 13 verdes (celular e computador), incluindo axe, ausência de nomes na planilha e na impressão, e falha de consulta que mantém a tela.

## Decisões e pontos de atenção
- `saidas_ministerio` é a **única** exceção a "não guardar nada novo"; conta saídas só a partir da ativação.
- O limiar de 5 pessoas do quiz vale por cima do limiar de 3 já existente em `resumo_quiz`.
- O pgTAP 153 foi editado para acomodar a nova tabela na checagem de usos das conclusões.
- Pessoa que saiu do ministério mas teve escalas no período continua no equilíbrio daquele período.
- `bloco=detalhes` com escopo "todos" devolve listas vazias (a visão geral vem no resumo).
- **Desempenho**: `tests/integration/relatorios-tempo.test.ts` confirma resumo de 12 meses e visão geral em até 2 s na base local (não testado com base grande).
