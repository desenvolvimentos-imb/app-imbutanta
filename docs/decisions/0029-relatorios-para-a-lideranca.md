# 0029 — Relatórios para a liderança: números agregados, sem avaliar pessoas

- **Data**: 2026-12-09
- **Situação**: Aceita
- **Origem**: `020-relatorios-lideranca` ([research](../../specs/020-relatorios-lideranca/research.md))

## Contexto

Administradores e líderes precisam ver como o ministério anda sem montar planilhas. Relatórios facilmente viram ranking ou vigilância de pessoas, o que a igreja não quer.

## Decisão

1. **Só consultas sobre o que já existe.** Funções `relatorio_*` (`security definer`, `stable`/volatile só onde reaproveita funções existentes) devolvem totais. O acesso é decidido no **banco**
   (`exigir_acesso_relatorio`: administrador ou líder do ministério); participante, líder de outro ministério e ministério inexistente recebem a **mesma** recusa, que a rota transforma em 404.
2. **Única exceção ao "nada novo"**: a tabela `saidas_ministerio` (só `ministerio_id` e `saiu_em`, **sem pessoa**, RLS fechada, alimentada por gatilho) para contar saídas. Conta só a partir da
   ativação. Classificada em `registro.ts` como dado não pessoal.
3. **Equilíbrio das escalas isolado** em `src/lib/relatorios/equilibrio.ts`: só nome e quantidade, ordem alfabética, só em tela. Planilha e impressão **nunca importam** esse módulo (teste unitário garante).
4. **Limiar de 5 pessoas** nos totais de estudos, trilhas e quiz (acima do limiar de 3 do `resumo_quiz`).
5. **Sem registro de consulta**: nenhuma rota grava ou loga escopo, pessoa ou período.
6. **Período** de no máximo 12 meses validado no banco; a escolha lembrada fica só no aparelho (`localStorage`), e é ignorada se a pessoa perdeu o acesso.
7. **Visão geral** em ordem alfabética, com ordenação por escolha de quem consulta e aviso de que os números não comparam o valor dos ministérios.

## Consequências

- A privacidade ganhou um parágrafo; "Meus dados" não muda.
- Novo relatório = nova função `relatorio_*` com teste de acesso; nunca devolver identificação por pessoa fora do equilíbrio.
