# ADR 0048: Função principal primeiro, e só ajustes que funcionam

**Situação**: aceita (27/12/2026). **Origem**: feature 036, feita sem Spec Kit, a pedido. Primeira de três entregas da repaginação do Louvor (depois:
regras em frases editáveis e o mês numa tela só). Muda o RF-018 da 005 e o FR-004 da 003, que tratavam aptidão principal e secundária como iguais.

## Contexto

O líder cadastra em que funções cada pessoa é apta, como principal ou secundária, mas a geração não usava a diferença. Além disso, quatro ajustes da
tela de regras e uma regra inteira podiam ser mudados sem nenhum efeito na escala.

## Decisão

1. **Quem tem a função como principal entra primeiro.** A secundária só entra quando ninguém da principal puder ocupar a vaga respeitando as regras.
2. **Posição na ordem de prioridade**: depois de preencher as vagas e do limite de participações, antes do equilíbrio. Então ninguém passa do limite só
   para evitar uma secundária, e uma pessoa da principal entra mesmo tendo mais participações do que a da secundária.
3. **A secundária nunca deixa vaga vazia.** Vale também para as vagas complementares (Áudio 2 e Vocal 3) e para qualquer ordem que o líder escolher.
4. **Não é ajustável**: faz parte de "Quem pode ser escalada", que é essencial.
5. **O que não muda a geração sai da tela** (`semEfeito` e `foraDaTela` em `tipos-regra.ts`): "Função que não completa o grupo", "Não passar do limite só
   para a segunda vaga", a função de "Dependente no Áudio" e a regra "Instrumento antes do Áudio", que já é consequência da ordem de prioridade. Os
   valores gravados continuam aceitos e preservados, sem migração: as versões publicadas e os arquivos exportados seguem válidos.
6. **O cartão "Resultado do mês" segue o mês em montagem** (`mesEmMontagem`): o do rascunho futuro mais próximo; sem rascunho, o da próxima escala; sem
   nenhuma, o mês de hoje. O endereço `/resultado` sem mês continua no mês de hoje.

## Consequências

- A comparação com a "fotografia" da 005 passa a usar todas as aptidões como principais: prova que só esta preferência mudou.
- O limite por função (Vocal 3) continua valendo para quem tem a função como principal **ou** secundária.
- O relatório e a conferência explicam a ausência com o motivo novo: "as vagas ficaram com quem tem a função como principal", em vez de citar o equilíbrio.
