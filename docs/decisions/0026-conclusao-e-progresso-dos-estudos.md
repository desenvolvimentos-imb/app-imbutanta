# 0026 — Conclusão e progresso dos estudos

- **Data**: 2026-12-11
- **Situação**: Aceita
- **Origem**: plano de `017-conclusao-progresso-estudos` ([research](../../specs/017-conclusao-progresso-estudos/research.md))

## Contexto

Cada pessoa quer marcar os estudos que terminou e ver "X de Y". Isso é dado pessoal (o que se estuda pode indicar a vida de fé): só a própria pessoa o vê; a liderança vê apenas totais,
sem nomes. O padrão já existe nas tentativas do quiz (ADR 0019).

## Decisão

1. **Tabela `conclusoes_estudo`** com chave (estudo, pessoa): no máximo uma conclusão por pessoa e estudo, o que resolve toque duplo e dois aparelhos. Cascata ao excluir estudo ou conta.
2. **Só a dona lê** (RLS `pessoa_id = auth.uid()`); ninguém escreve direto. Escrita por `marcar_conclusao_estudo`, `desmarcar_conclusao_estudo` e `limpar_meu_progresso`; marcar exige
   estudo publicado que a pessoa pode ler, e todo motivo de recusa dá o mesmo erro (`estudo_indisponivel`).
3. **Progresso calculado na leitura**, pela visão `estudos_com_progresso` (`security_invoker`) e por `resumo_progresso()`: o que a pessoa não pode ler nunca entra na conta nem aparece.
   Conclusão de ministério deixado fica guardada e volta a contar se a pessoa voltar.
4. **Totais da liderança**: `totais_conclusao_estudo` (só quem gerencia o estudo), sem nomes e com limiar de 5 pessoas com acesso (`limiar_totais_conclusao()`), abaixo do qual devolve só
   `suficiente: false`. Sem contador guardado: a consulta é uma contagem indexada.
5. **Botão otimista só depois de guardar**: mostra "Salvando…" e só troca de estado quando o banco responde; falha, inclusive de rede, mostra o erro e mantém o estado anterior.
6. **Meus dados e privacidade**: `meus_dados()` inclui as conclusões (título só se a pessoa ainda pode ler o estudo); registro de dados pessoais, seção da página de privacidade e
   "Limpar meu progresso" com confirmação entram no mesmo PR.

## Alternativas descartadas

- **Contador materializado por estudo**: dado a mais para manter sem ganho nesta escala.
- **Concluir automaticamente ao responder o quiz ou rolar a página**: contraria a decisão de que a conclusão é sempre da pessoa.
- **Líder ver quem concluiu**: dado pessoal; fora de escopo.
