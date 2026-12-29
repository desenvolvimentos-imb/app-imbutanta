# Ministério como lugar de trabalho (035)

Situação: implementada para teste, em 27/12/2026 ([ADR 0047](decisions/0047-ministerio-lugar-de-trabalho.md)). O desenho foi aprovado para teste, não como forma final: ajustar depois de usar.

## Regras

```text
Funcionalidade: Ministério como lugar de trabalho.

OBJETIVO

Fazer de cada ministério o lugar onde a sua equipe encontra e faz tudo o que precisa para os próximos cultos, sem procurar em
outras áreas. A agenda e a folha do culto continuam como visão geral para todos os que já podem vê-las.

DEFINIÇÕES

- Função do ministério: algo que um administrador atribui a um ministério e que decide o que aparece nele.
- Item do culto: uma parte do culto que cabe ao ministério, com a sua situação (por exemplo, "Músicas: falta escolher").
- Ferramentas: o que o ministério usa sem ser de um culto específico, como os modelos de culto.

FUNÇÕES DO MINISTÉRIO

1. Nos Ajustes de cada ministério, administradores ligam ou desligam:
   - Serve nos cultos: aparece como equipe na folha do culto.
   - Monta a ordem e a pregação.
   - Cuida das músicas.
2. As duas últimas pertencem a um ministério por vez. Ao ligar em um, o app avisa de qual ministério a função sairá e pede
   confirmação.
3. Em quem monta a ordem e a pregação, o administrador escolhe quem pode editar: "Só os líderes" ou "Toda a equipe". Isso vale
   para tudo o que o ministério responsável já faz no culto: ordem, pregação, observações, modelos, equipes que não servem e
   avisar a equipe. Com "Só os líderes", o restante da equipe continua vendo a folha, sem editar.
4. Líderes veem as funções do seu ministério, sem poder mudar.
5. O que já está configurado é mantido: "Toda a equipe" começa marcada e o Louvor começa cuidando das músicas. A partir daí,
   mudar o nome de um ministério não tira nem dá função.
6. A tela "Equipes e responsável" deixa de existir, porque os Ajustes a substituem.

A ABA CULTOS

1. Nos ministérios que têm ao menos uma função, a aba "Escalas" passa a se chamar "Cultos". Nos demais, nada muda.
2. A aba mostra os cultos das próximas cinco semanas, em ordem de data. O próximo vem aberto, com os seus itens. Os seguintes
   vêm resumidos, com o que falta, e abrem ao toque.
3. Os itens de cada culto dependem das funções do ministério:
   - Serve nos cultos: a escala do ministério.
   - Monta a ordem e a pregação: a ordem do culto, a pregação e o que falta nas outras equipes.
   - Cuida das músicas: as músicas e quem está escalado para escolhê-las.
4. Tocar em um item abre direto a tela em que ele é feito. Se a escala ainda não existe, abre a criação com o culto já
   escolhido. Ao salvar ou voltar, a pessoa retorna ao ministério.
5. Quem não pode editar um item vê a situação dele, sem a ação. Para quem não é líder, escala em rascunho e escala inexistente
   aparecem do mesmo jeito: "Ainda não publicada".
6. Escalas que não são de culto, como ensaios, entram na mesma lista, na sua data.
7. Culto cancelado aparece como "Culto cancelado", sem pendências. Se o ministério não serve em um culto, a escala dele aparece
   como "Não serve neste culto".
8. As escalas passadas continuam acessíveis pela aba.
9. Quem pode ver a folha do culto encontra o link para ela em cada culto.

FERRAMENTAS

1. No fim da aba, cada ministério mostra só o que usa:
   - Todos: consultas de disponibilidade e escala para outro evento.
   - Monta a ordem e a pregação: modelos de culto.
   - Cuida das músicas: biblioteca de músicas.
   - Com geração de escalas, a aba é o mês inteiro numa tabela (ADR 0049); montar e publicar ficam nela, não nas ferramentas.
2. Cada ferramenta aparece só para quem já pode usá-la.

TELA INICIAL

1. "Precisa de você" passa a mostrar, a partir de sete dias antes do culto:
   - "Montar a ordem do culto", enquanto não houver ordem.
   - "Definir quem prega", enquanto não houver pregador.
   - "Escolher as músicas", enquanto não houver músicas.
2. Ordem e pregação aparecem para os líderes do ministério responsável e para quem ele escalou naquele culto, se puder editar.
   Sem ministério responsável, aparecem para os administradores.
3. Músicas aparecem para os líderes do ministério que cuida delas e para quem está escalado para escolhê-las. Sem ministério
   que cuide delas, aparecem para os administradores.
4. Tocar leva à aba Cultos do ministério. Quando não há ministério com a função, leva à página do culto.

AGENDA E FOLHA DO CULTO

1. A folha do culto mantém os botões de editar para quem já pode usá-los. São as mesmas telas abertas pelo ministério.
2. "Organizar cultos" sai da Agenda para o ministério responsável, que passa a ver o mesmo conteúdo na aba Cultos.
   Administradores continuam com a tela em "Gerenciar agenda".
```

## Decisões que tomei

- **Uma função, um ministério** (ordem e músicas): evita duas equipes responsáveis pela mesma coisa. "Serve nos cultos" vale para vários.
- **Lembrete só para líderes e escalados**, mesmo com "Toda a equipe" podendo editar: lembrete para todos vira lembrete de ninguém.
- **Sete dias antes**: cobre a semana do culto sem encher a tela inicial.
- **"Equipes e responsável" sai**: dois lugares para a mesma configuração repetiriam a confusão que esta funcionalidade resolve.
- **Quem escolhe as músicas não muda**: administradores, líderes e quem está escalado como ministro(a). A função "Ministro(a)" da
  escala continua sendo reconhecida pelo nome.

## O que observar no teste

1. Alguém da Liturgia consegue montar o domingo sem perguntar onde fica?
2. A aba "Cultos" fica clara para quem também tem ensaios?
3. Sobra ou falta algum item no culto aberto?
