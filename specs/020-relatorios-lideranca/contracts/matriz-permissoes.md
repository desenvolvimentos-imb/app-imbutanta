# Matriz de permissões e testes de acesso (020)

Atores de teste (fictícios, `@teste.local`): **P** participante comum; **LA** líder só do ministério A; **LAB** líder de A e B; **ADM** administrador; **LX** ex-líder de A (liderança removida); mais o ministério **D** desativado.

| Ação | P | LA | LAB | ADM | LX |
|---|---|---|---|---|---|
| Resumo, pendências, disponibilidade, estudos de A | ❌ | ✅ | ✅ | ✅ | ❌ |
| Mesmos de B | ❌ | ❌ | ✅ | ✅ | ❌ |
| Mesmos de D (desativado) | ❌ | ❌ | ❌ | ❌ ou `nao_encontrado` | ❌ |
| Equilíbrio de A | ❌ | ✅ | ✅ | ✅ | ❌ |
| Visão geral (`p_ministerio` nulo) | ❌ | ❌ | ❌ | ✅ | ❌ |

## Regras de teste

- **R-T1** P recebe `sem_permissao` em todas as funções (e o mesmo erro para ministério inexistente).
- **R-T2** LA lê A e é recusado em B e na visão geral; LAB lê A e B.
- **R-T3** ADM lê qualquer ministério ativo e a visão geral.
- **R-T4** Perder a liderança (LX) ou desativar o ministério tira o acesso **na mesma transação**.
- **R-T5** `anon` não executa nenhuma função (permissão negada).
- **R-T6** `relatorio_equilibrio` devolve só `nome` e `vezes`, em ordem alfabética, inclusive com quem tem 0; recusar com `p_ministerio` nulo.
- **R-T7** Nenhuma função devolve coluna de sexo, telefone, motivo de recusa ou id de pessoa (varredura das colunas devolvidas).
- **R-T8** Estudos/trilhas/quiz com menos de 5 pessoas com acesso devolvem só `suficiente:false`; com 5 ou mais, os totais corretos; arquivados e rascunhos não entram.
- **R-T9** `saidas_ministerio` não tem coluna de pessoa e ninguém (nem ADM) lê a tabela direto pela API.
- **R-T10** `meus_dados()` devolve exatamente o mesmo que antes (nada novo); o teste do registro conhece a tabela nova como não pessoal.
- **R-T11** Contagens de escalas, vagas, respostas, trocas, pessoas, disponibilidade e visão geral conferem com os valores escritos no teste; percentual sem base é `null`; período de 367 dias é `periodo_invalido`.
- **R-T12** Mesmos números para LA e ADM no mesmo escopo e período.

## Sabotagens (o teste deve ficar vermelho)

- **S1** Trocar a porta por "qualquer autenticado" → R-T1/R-T2 falham.
- **S2** Remover a checagem de ministério ativo → R-T4 falha.
- **S3** Fazer `relatorio_equilibrio` devolver a ordem por `vezes` → R-T6 falha.
- **S4** Baixar o limiar de 5 para 1 em `relatorio_estudos` → R-T8 falha.
- **S5** Dar `grant select` de `saidas_ministerio` a `authenticated` → R-T9 falha.
