# ADR 0049: O mês do Louvor em uma tela, e regra que vale ao salvar

**Situação**: aceita (28/12/2026). **Origem**: feature 037, feita sem Spec Kit, a pedido. Substitui o fluxo de telas da 005 (conferir, gerar, resultado) e o
da 006 (editar, testar, publicar, exportar e importar regras). Encerra a ADR 0012.

## Contexto

Para montar o mês, o líder passava por várias telas, lia o mesmo texto em mais de uma e não via o mês inteiro em nenhuma. Mudar o número de vezes que cada
pessoa serve exigia abrir uma edição, salvar, testar e publicar. O gerador fazia uma única tentativa e, às vezes, passava do limite sem precisar.

## Decisão

1. **O mês é uma tabela** (`MesDoLouvor`): datas nas colunas e funções nas linhas; no celular, uma linha por culto que abre. Embaixo, "Para você resolver"
   e "Participações no mês". Quem participa vê a mesma tabela, só com o publicado e sem pendências.
2. **Tocar no nome troca a pessoa** (`candidatos.ts`): quem pode entrar, quantas vezes serviria e o que a troca desfaz; quem não pode, com a razão. O aviso
   nunca bloqueia: a decisão é do líder.
3. **Montar tem uma tela e um botão.** Datas vêm da consulta e horário vem da agenda. Quem ministra pode ser dito por data, só pelos nomes ou deixado para o
   app. "Só neste mês" guarda os combinados daquele mês. Montar de novo avisa antes de refazer um rascunho; a escala publicada nunca muda.
4. **O gerador tenta várias combinações** e fica com a de menor custo. Continua sem sorteio: os mesmos dados dão sempre o mesmo resultado.
5. **Só culto conta.** Escala de culto é a ligada a um culto da agenda ou, sem ligação, a que tem "culto" no nome ou vaga de Ministro de Louvor. Ensaio não
   soma participação, não faz a data ser pulada e não é apagado ao montar.
6. **Regras em frases, nos Ajustes, que valem ao salvar** (`aplicar_regra`). Cada salvamento é uma versão publicada; "Ver mudanças anteriores" mostra o que
   mudou e deixa voltar (`voltar_regras`), criando uma versão nova. O que não tem número para mudar fica em "O que sempre vale", só para ler.
7. **Sem exportar nem importar regras.** A tela já diz tudo em frases, e o caminho pela IA era difícil para o líder.
8. **Publicar o mês** publica de uma vez os rascunhos de culto de hoje em diante (`publicar_mes`): todos ou nenhum.

## Consequências

- Uma edição de regras deixada aberta pela tela antiga é descartada no primeiro salvamento: ela nunca valeu.
- As funções de edição da 006 continuam no banco, usadas por dentro das novas; as telas antigas redirecionam para os Ajustes.
- Dois cultos no mesmo dia continuam fora: uma escala por data.
- O teste de equivalência com a 005 passa a rodar com uma tentativa só: prova que apenas a busca mudou.
