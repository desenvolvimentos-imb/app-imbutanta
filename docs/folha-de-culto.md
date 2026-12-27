# Folha de culto: plano e decisões

Documento vivo da linha de funcionalidades que leva à folha de culto. **Leia antes de escrever o specify, o plan ou as tasks
das features 031 a 034**, e atualize-o quando uma decisão mudar. Depois que uma feature tiver spec em `specs/`, a spec vale
para ela; este arquivo continua valendo para o conjunto.

Última atualização: 27/12/2026.

## Objetivo

Uma folha por culto com tudo o que acontece nele: ordem do culto, pessoas escaladas em cada equipe, pregação e músicas.
Referência de mercado: Planning Center (PCO), de onde interessam o plano por culto, os modelos, as equipes com vagas e o
repertório. Modo ao vivo com cronômetro, arranjos por instrumento e controle de ensaios ficam para depois.

## Decisões tomadas

| Tema | Decisão |
|---|---|
| Quem vê a folha | **Só quem serve naquele culto** (escalado, quem prega ou é responsável por um momento), além de líderes das equipes que servem, ministério responsável e administradores. (Substitui a decisão anterior de "todos os membros".) |
| Quantos cultos | Um por domingo hoje, mas tudo pronto para mais de um: o culto é identificado por si mesmo, **nunca pela data**. |
| Quem monta a ordem do culto | O pastor ou o ministério de Liturgia (ainda não criado). O ministério responsável é uma **configuração**, sem nome fixo no código. |
| Equipes | Louvor, Liturgia, Mesa de Som, Câmera, Projeção, Recepção, Crianças, Escodistas. Todas existem na igreja. |
| Observações internas | Vistas por quem está escalado no culto e por quem organiza. |
| Roteiro de um domingo | Não há nada escrito. A ordem do culto parte de Adoração, Confissão, Oferta, Palavra e Avisos, tudo editável. |
| Geração do Louvor | Presume um culto por dia. Tratar só quando houver um segundo culto. Melhorar a geração é assunto à parte. |
| Quando a folha aparece | Na hora, sem rascunho. "Avisar a equipe" só notifica. |
| Quem escolhe as músicas | Administradores, líderes do Louvor e quem está escalado no culto como ministro(a). A biblioteca é dos administradores e dos líderes do Louvor. Desde a 035, "Louvor" aqui é o ministério com a função "Cuida das músicas". |
| Letras e cifras | Direito autoral: o repertório começa sem elas (título, autor, tom e link). |

## Plano

| Feature | Entrega | Situação |
|---|---|---|
| 031 O culto como centro | Página do culto, escalas e disponibilidade ligadas ao culto, pendências e conflitos | Implementada (specs/031-culto-como-centro, ADR 0044); falta publicar |
| 032 Ordem do culto e pregação | Momentos com ordem, duração e responsável; pregador, tema, texto base (Bíblia, 030) e série; modelos por tipo de culto e "copiar o anterior" | Implementada (ADR 0046); falta publicar |
| 033 Repertório de músicas | Biblioteca com tom e link, músicas do culto, histórico | Implementada (ADR 0046); falta publicar |
| 034 Folha do culto | Visão única, impressão/PDF, avisar a equipe | Implementada (ADR 0046); falta publicar |

As 032 a 034 foram feitas juntas, sem Spec Kit: não têm pasta em `specs/`; valem este arquivo e o ADR 0046.

Continua pendente a notificação de escala cancelada que não chegou a um testador (a investigar presencialmente).

## Ponto de partida no app

- A agenda (024) já tem eventos do tipo `culto` com ocorrências (`eventos`, `ocorrencias_evento`).
- Escalas (003) **não** são ligadas à agenda: `escalas.evento` é texto livre, com `data` e `horario`.
- Disponibilidade (004) é por data (`datas_consulta`, com rótulo), sem ligação com o culto.
- Hoje quem não participa de um ministério não vê a escala dele (regra da 003).
- Não existem ordem do culto, pregação nem músicas.

## Texto do specify da 031

```text
Funcionalidade: O culto como centro.

OBJETIVO

Fazer de cada culto um lugar único no app, onde quem serve nele vê quando e onde acontece e quem está em cada equipe, e onde
a liderança percebe o que ainda falta. É a base da futura folha de culto, que depois receberá a ordem do culto, a pregação e
as músicas.

DEFINIÇÕES

- Culto: cada ocorrência da agenda do tipo "culto". É identificado por si mesmo, nunca apenas pela data, de modo que possa
  haver mais de um no mesmo dia.
- Equipe: um ministério que serve nos cultos.
- Ministério responsável pelo culto: o ministério que, junto com os administradores, organiza os cultos.
- Escalado no culto: pessoa que está em uma escala publicada daquele culto e não recusou.
- Página do culto: a tela com as equipes e as observações de um culto.
- Observações para a equipe: anotações internas de um culto.

CONFIGURAÇÃO

1. Administradores marcam quais ministérios servem nos cultos. Nenhum vem marcado.
2. Administradores podem escolher o ministério responsável pelo culto. Enquanto não houver um, só os administradores
   organizam.

QUEM VÊ O QUÊ

1. Veem a página do culto: quem está escalado naquele culto, os líderes das equipes, o ministério responsável e os
   administradores.
2. As demais pessoas com conta aprovada continuam vendo o culto na agenda (título, data, horário, local e descrição), sem
   equipes, nomes ou observações. Quem tenta abrir a página pelo endereço recebe a mesma resposta de uma tela que não existe.
3. Quem vê a página vê nomes e funções das escalas publicadas de todas as equipes. Rascunhos, respostas, motivos de recusa e
   pedidos de troca continuam com a visibilidade de hoje.
4. O acesso acompanha a escala: quem recusa, é retirado ou passa a vaga em uma troca deixa de ver; quem entra passa a ver.
5. Visitantes e contas pendentes não veem nada.
6. Montar e alterar escalas continua sendo de cada líder. Organizar o culto não dá acesso às escalas dos outros ministérios.

A PÁGINA DO CULTO

1. Quem pode ver abre a página tocando no culto na agenda ou no cartão da tela inicial.
2. A página mostra título, data, horário, local, descrição e as equipes, cada uma com as pessoas escaladas e suas funções.
3. Equipe sem escala publicada aparece como "Ainda não definida".
4. Administradores e o ministério responsável podem marcar que uma equipe não serve naquele culto.
5. As observações para a equipe são escritas por administradores e pelo ministério responsável.
6. A tela inicial mostra o cartão "Você serve no próximo culto", com a função da pessoa, só para quem está escalado.
7. Dá para ir ao culto anterior e ao próximo entre os que a pessoa pode ver.

ESCALAS LIGADAS AO CULTO

1. Ao criar uma escala, o líder escolhe o culto, e data e horário vêm dele. Para o que não é culto (um ensaio, por exemplo),
   continua possível informar nome, data e horário.
2. Cada ministério tem no máximo uma escala por culto.
3. Se o horário ou a data do culto mudam, as escalas ligadas acompanham, e as pessoas escaladas recebem notificação.
4. Se o culto é cancelado, as escalas mostram "Culto cancelado" e as pessoas escaladas recebem notificação. Nada é apagado.
5. Excluir um culto da agenda não apaga escalas: elas ficam sem culto, e o app avisa antes de confirmar.
6. Escalas já existentes são ligadas automaticamente quando há exatamente um culto na mesma data e horário. As demais o
   líder liga quando quiser.
7. A geração automática do Louvor liga cada escala ao culto da data. Se houver mais de um no dia, não liga e pede que o
   líder escolha.

DISPONIBILIDADE POR CULTO

1. Ao criar uma consulta de disponibilidade, o líder escolhe os cultos de um período, sem digitar as datas. Datas avulsas
   continuam possíveis.
2. Quem responde vê o culto com data e horário.
3. Ao montar a escala de um culto, o líder vê as respostas daquele culto.

PENDÊNCIAS E CONFLITOS

1. Administradores e o ministério responsável veem, nos próximos cultos, quais equipes estão sem escala, com vagas vazias ou
   com respostas pendentes.
2. Ao escalar uma pessoa que já está em uma escala publicada de outra equipe no mesmo culto, o líder é avisado, a não ser que
   ela tenha recusado. O aviso não bloqueia.
3. Servir em dois cultos diferentes no mesmo dia é permitido, e o líder apenas é informado.

PRIVACIDADE

1. Os nomes das pessoas escaladas passam a ser vistos pelas demais pessoas que servem no mesmo culto e pelos líderes das
   equipes. A página de privacidade é atualizada para informar isso.
2. As observações para a equipe avisam para não registrar dados pessoais sensíveis, principalmente de crianças.
```

## Como a 031 ficou (o que as próximas precisam saber)

- O culto é a ocorrência da agenda (`ocorrencia_id`); a página é `/cultos/<ocorrencia>` e o acesso é `pode_ver_culto` no banco. A folha deve
  nascer dessa página e dessa função.
- O que é próprio do culto fica em tabelas novas com `ocorrencia_id` (como `detalhes_culto`, `equipes_fora_do_culto`).
- Líderes das equipes veem a página mesmo sem estar escalados (confirmado na spec da 031).
- Ministério não marcado como equipe, mas com escala publicada no culto, também aparece na página.
- Mudar o horário do culto zera as respostas das escalas; mudar a data apaga as respostas de disponibilidade daquela data.
- Culto de dia inteiro entra em consulta, mas não pode ser escolhido numa escala.
- Só eventos do tipo "culto" têm página. Um culto especial (Natal, Virada) é cadastrado como "culto".
