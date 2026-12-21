# Guia de validação: Folha do culto

Roteiro para provar, ponta a ponta, que a funcionalidade atende ao [spec](spec.md). Não traz código nem migrações; os detalhes estão em [data-model.md](data-model.md) e em
[contracts/](contracts/). **Só dados fictícios** ("Pessoa NN", `@teste.local`); nada real vai para o Git.

> **Onde rodar.** Tudo abaixo, exceto a última seção ("Produção"), é para **ambiente de teste ou local com dados fictícios**: os cenários publicam, cancelam, trocam o tipo do evento e apagam dados. **Nada disto roda em produção.** A verificação em produção é só de leitura e está na seção "Produção: verificação de leitura (release)", e só acontece com a autorização separada de Arthur (publicar/merge não vêm da autorização para implementar).

## Pré-requisitos

```bash
npx supabase start
npx supabase db reset          # aplica as migrações 20261220120001 a 20261220120005 e o seed
npm ci
```

Personagens (criados pelas fixtures de teste, ver `supabase/tests/fixtures/` e `tests/e2e/apoio/`): administrador; **Pessoa 01** (escalada, ministério A); **Pessoa 02** (escalada, ministério B);
**Pessoa 03** (membro sem escala); **Pessoa 04** (líder de A, sem vaga); **Pessoa 05** (escalada só em rascunho); **Pessoa 06** (recusou a escala, ainda tem vaga).
Culto X: culto semanal da Agenda, ocorrência de domingo, com escala publicada de A (Pessoa 01, 06) e de B (Pessoa 02), ambas **ligadas** a X. Culto Z: culto marcado "só liderança", com escala publicada de A (Pessoa 01) ligada a ele. **Catálogo da Bíblia**: uma fixture **sintética publicada** (versão fictícia, só para o teste) para o cenário do link; o cenário "sem catálogo" roda com o catálogo vazio. **Culto típico**: 10 momentos (títulos de até 40 caracteres, observações de até 120) e 4 escalas.

## Verificações automáticas (nesta ordem)

| Comando | Prova |
|---|---|
| `npm run test:db` (depois de `supabase db reset`) | pgTAP 191–195: RLS fechada, matriz de acesso (F1–F9), escrita da ordem (F10–F14), ligação (F15–F17), histórico e privacidade (F18) |
| `npm run test:integracao` | acesso pela API com cada perfil, tentativa direta nas tabelas, concorrência de `salvar_ordem_culto`, cobertura do histórico, registro de dados pessoais |
| `npm test` | validação de momentos, divergência, modelo de visão (mesmas informações em tela, papel e telão), navegação da apresentação |
| `npm run lint` e `npm run typecheck` | — |
| `npm run test:e2e` | consulta (celular e computador), edição da ordem, dois builds de teste para catálogo sintético publicado e catálogo vazio, impressão (contagem de páginas), apresentação, acesso, acessibilidade |
| `node scripts/ci/verificar-mapa.mjs` | a área `folha-culto` está no mapa de áreas |

## Cenários manuais (`npm run build && npm start`)

1. **Consultar (História 1).** Entre como Pessoa 01. A partir do **Início**, para o próximo culto: Início → Escalas → cartão do culto X → "Ver folha do culto" (3 toques). Confira: nome, data e horário; as escalas de **A e B** com funções e
   nomes; nenhuma resposta nem motivo; vaga em aberto escrita como "Vaga em aberto"; sua vaga marcada "Você". Repita pela Agenda (detalhe do evento → "Folha do culto"; 3 toques desde o Início) e pelo detalhe da escala (atalho, fora da contagem). Com a Pessoa 01 no culto **Z** (só liderança): o evento **não** aparece na Agenda (404), mas "Minhas escalas" e o detalhe da escala levam à folha.
2. **Sem acesso.** Entre como Pessoa 03 e como Pessoa 04 e abra o endereço `/agenda/<id do culto X>/folha`, `/folha/imprimir` e `/folha/apresentar`: a mesma página "Folha do culto
   indisponível", com status 404 e sem revelar nada. Faça o mesmo com um id inventado e com um id malformado: **a mesma resposta** nas três rotas. Pessoa 05 (só rascunho): sem acesso; publique a escala e ela passa a abrir. Pessoa 06 (recusou): abre.
3. **Ordem em edição (História 2).** Como administrador, abra a folha de X, **Copiar de outro culto**, edite dois momentos, adicione "Leitura: João 3:16" (vira link para a Bíblia; "João 99:1" fica
   texto comum), escolha um responsável entre os escalados e digite outro nome (o editor mostra o aviso do que escrever e do que não escrever). Os cenários automatizados usam dois builds de teste, com versão sintética publicada e com catálogo vazio, sem gravar no catálogo do Supabase. Com o catálogo vazio, "João 3:16" fica texto comum, sem erro. Retire a vaga de um responsável escolhido (cancele a escala dele) e edite **outro** momento: o vínculo continua, o editor marca "não está mais escalada" e nada vira texto; escolher essa mesma pessoa de novo em outro momento é recusado. **Salvar** sem publicar: Pessoa 01 vê as escalas e o aviso "A ordem do culto ainda não foi publicada".
   **Publicar**: Pessoa 01 vê a ordem. **Salvar** outra edição: Pessoa 01 recarrega e vê a versão nova **sem nova publicação**. **Despublicar**: a ordem some para Pessoa 01.
4. **Conflito.** Abra a ordem em duas abas; salve na primeira; salve na segunda: mensagem de conflito, dados da segunda aba preservados.
5. **Ligar escalas (História 3).** Crie uma escala do ministério A escolhendo o culto no campo "Culto" (a data e o horário são sugeridos); publique; ela aparece na folha. Edite uma escala antiga
   (sem culto) e ligue. Uma escala sem culto **não** aparece em nenhuma folha.
6. **Culto muda (História 3, cenários 4 e 5).** Na Agenda, mude a data do culto X: a folha mostra "Data/horário diferente do culto"; a escala **mantém** data, horário e as respostas; o líder A vê o aviso de
   divergência na escala e na lista. Ajuste a escala para a nova data (ou volte o culto): o aviso some. Ligue uma escala a um culto de **outra data**: o aviso aparece sem remarcação nenhuma. Cancele o culto: a folha e a escala mostram "Cancelado". Troque o tipo do evento para "Reunião": a folha deixa de existir e a escala continua; volte a "Culto": volta.
7. **Imprimir e PDF (História 4).** Em `/folha/imprimir` use "Imprimir" → "Salvar como PDF": uma página A4 para o **culto típico** (10 momentos, 4 escalas), as mesmas informações da tela (confira lado a lado), fundo branco **com o tema do app em escuro** (escolhido em Conta, não só o tema do sistema). Com 25 momentos: segunda página, sem cortar momento ao meio.
8. **Apresentar.** Em `/folha/apresentar` numa TV ou monitor a ~3 m: o texto é legível; → e ← percorrem os momentos; "3 de 9" muda; momento com observação longa rola e não sai da tela; "Sair" volta à folha.
9. **Histórico.** Como administrador, em `/historico` apareçam: criar, salvar, publicar, despublicar, copiar a ordem e ligar a escala; **nenhum** nome digitado ou título de momento nos registros.
10. **Privacidade.** A página de privacidade explica quem vê os nomes na folha, o que o administrador pode digitar, a escolha de pessoa como responsável e o texto livre; "Meus dados" continua igual (Q3-A).
11. **Tempo de montagem (SC-003).** Como administrador, com um culto novo (sem ordem) e uma ordem anterior de 8 a 10 momentos: cronometre desde abrir a folha do culto novo até a ordem copiada, com **dois momentos editados e publicada**. Registre no PR o tempo, o número de momentos e quem executou. Passa se for **≤ 5 minutos**.
12. **Reedição da ligação (A04).** Edite uma escala ligada a um culto **já passado ou cancelado** mudando só a observação: o vínculo continua. Troque de culto com falha simulada na ligação: a tela diz que a escala continua ligada ao culto anterior. Escolha "Sem culto" de propósito: desliga.
13. **Exclusão e série.** Em ambiente de teste, exclua um culto com ordem e escalas ligadas, e encurte a repetição de outro: os avisos aparecem antes, a ordem some, as escalas ficam sem culto, e o histórico traz só o registro do evento.

## Produção: verificação de leitura (release)

Só depois do merge e da migração em produção, **com autorização separada de Arthur**, e **somente leitura**: nenhum cenário acima (publicar, cancelar, trocar tipo, excluir, ligar, copiar) é executado em produção. Identidade: a conta real do próprio Arthur, como administrador; nenhum dado novo é criado.

1. A migração aparece aplicada e a simulação listou só as `2026122012000[1-5]` (T084/T085).
2. Como administrador, abrir `/agenda/<id>/folha` de **um culto que já existe**: a página carrega, sem editar nada (ordem pode estar vazia).
3. Abrir um id inventado em `/agenda/<id inventado>/folha`: página de indisponível, status 404.
4. A página de privacidade já descreve a folha. Qualquer problema: registrar e corrigir com migração **nova** (nunca editar migração aplicada).

## Resultado esperado de cada verificação de segurança (sabotagens)

Para cada sabotagem da [matriz](contracts/matriz-permissoes.md) §3 (por exemplo, `pode_ver_folha` aceitando rascunho), o teste correspondente **deve ficar vermelho**; restaure a regra e confirme
verde. Registre cada uma, com o resultado e a data, no relatório de validação da entrega.

## O que registrar no PR

Cenários verificados e resultados (inclusive o tempo cronometrado do cenário 11); verificações omitidas e motivo (por exemplo, leitura de legibilidade a distância só manual); riscos residuais (R3, R5, R6 do [plano](plan.md)); capturas de tela em
celular (360 px) e computador (1280 px) da folha, da impressão e da apresentação.
