# Relatório final — Conclusão e progresso dos estudos (017)

## Resultado dos testes
- Unitários: 1331 passando. Lint e typecheck: limpos.
- pgTAP: 153 arquivos (147–153 são desta feature), todos passando após `db reset`.
- Integração: `progresso-acesso-api`, `progresso-concorrencia` e a cobertura do registro de dados pessoais passando. Dois testes antigos (`informativos-fixados-concorrentes`, `quiz-imagens-acesso-api`) falharam sob carga na suíte inteira e passaram isolados.
- E2E: 516 testes; 511 passaram de primeira. Os 5 que falharam (aprovação, avisos, entrar, informativos públicos, acessibilidade) eram efeito de dados do seed alterados por execuções interrompidas anteriores; após `db reset` passaram. Os e2e do progresso (13) passam.

## Sabotagens (T050)
| Sabotagem | Teste que ficou vermelho |
|---|---|
| S1 política sem `pessoa_id = auth.uid()` | pgTAP 147 (testes 2, 3, 4) |
| S2 `marcar` sem checar situação e leitura | pgTAP 148 (testes 5, 6) |
| S3 limiar de 5 para 1 | pgTAP 151 (testes 2, 13) |
| S4 sem `on delete cascade` no estudo | pgTAP 150 |
| S5 `meus_dados()` sem `pode_ler_estudo` | pgTAP 152 (testes 8, 9) |
Todas desfeitas com `db reset`; suíte de banco verde depois.

## Achados no caminho
- Sem internet, o botão de concluir derrubava a página; agora mostra o erro e mantém o estado (corrigido, com e2e).
- Execuções de e2e interrompidas deixam o seed alterado: rode `npx supabase db reset` antes de repetir.
