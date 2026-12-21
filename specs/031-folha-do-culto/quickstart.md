# Guia de validação: Folha do culto

Roteiro para provar, ponta a ponta, que a funcionalidade atende ao [spec](spec.md). Não traz código nem migrações; os detalhes estão em [data-model.md](data-model.md) e em
[contracts/](contracts/). **Só dados fictícios** ("Pessoa NN", `@teste.local`); nada real vai para o Git.

## Pré-requisitos

```bash
npx supabase start
npx supabase db reset          # aplica as migrações 20261220120001 a 20261220120005 e o seed
npm ci
```

Personagens (criados pelas fixtures de teste, ver `supabase/tests/fixtures/` e `tests/e2e/apoio/`): administrador; **Pessoa 01** (escalada, ministério A); **Pessoa 02** (escalada, ministério B);
**Pessoa 03** (membro sem escala); **Pessoa 04** (líder de A, sem vaga); **Pessoa 05** (escalada só em rascunho); **Pessoa 06** (recusou a escala, ainda tem vaga).
Culto X: culto semanal da Agenda, ocorrência de domingo, com escala publicada de A (Pessoa 01, 06) e de B (Pessoa 02), ambas **ligadas** a X.

## Verificações automáticas (nesta ordem)

| Comando | Prova |
|---|---|
| `npm run test:db` (depois de `supabase db reset`) | pgTAP 191–195: RLS fechada, matriz de acesso (F1–F9), escrita da ordem (F10–F14), ligação (F15–F17), histórico e privacidade (F18) |
| `npm run test:integracao` | acesso pela API com cada perfil, tentativa direta nas tabelas, concorrência de `salvar_ordem_culto`, cobertura do histórico, registro de dados pessoais |
| `npm test` | validação de momentos, divergência, modelo de visão (mesmas informações em tela, papel e telão), navegação da apresentação |
| `npm run lint` e `npm run typecheck` | — |
| `npm run test:e2e` | consulta (celular e computador), edição da ordem, impressão (contagem de páginas), apresentação, acesso, acessibilidade |
| `node scripts/ci/verificar-mapa.mjs` | a área `folha-culto` está no mapa de áreas |

## Cenários manuais (`npm run build && npm start`)

1. **Consultar (História 1).** Entre como Pessoa 01. Início → Escalas → cartão do culto X → "Ver folha do culto" (3 toques). Confira: nome, data e horário; as escalas de **A e B** com funções e
   nomes; nenhuma resposta nem motivo; vaga em aberto escrita como "Vaga em aberto"; sua vaga marcada "Você". Repita pela Agenda (detalhe do evento → "Folha do culto") e pelo detalhe da escala.
2. **Sem acesso.** Entre como Pessoa 03 e como Pessoa 04 e abra o endereço `/agenda/<id do culto X>/folha`, `/folha/imprimir` e `/folha/apresentar`: a mesma página "Folha do culto
   indisponível", sem revelar nada. Faça o mesmo com um id inventado: **a mesma resposta**. Pessoa 05 (só rascunho): sem acesso; publique a escala e ela passa a abrir. Pessoa 06 (recusou): abre.
3. **Ordem em edição (História 2).** Como administrador, abra a folha de X, **Copiar de outro culto**, edite dois momentos, adicione "Leitura: João 3:16" (vira link para a Bíblia; "João 99:1" fica
   texto comum), escolha um responsável entre os escalados e digite outro nome. **Salvar** sem publicar: Pessoa 01 vê as escalas e o aviso "A ordem do culto ainda não foi publicada".
   **Publicar**: Pessoa 01 vê a ordem. **Salvar** outra edição: Pessoa 01 recarrega e vê a versão nova **sem nova publicação**. **Despublicar**: a ordem some para Pessoa 01.
4. **Conflito.** Abra a ordem em duas abas; salve na primeira; salve na segunda: mensagem de conflito, dados da segunda aba preservados.
5. **Ligar escalas (História 3).** Crie uma escala do ministério A escolhendo o culto no campo "Culto" (a data e o horário são sugeridos); publique; ela aparece na folha. Edite uma escala antiga
   (sem culto) e ligue. Uma escala sem culto **não** aparece em nenhuma folha.
6. **Culto muda (História 3, cenários 4 e 5).** Na Agenda, mude a data do culto X: a folha mostra "Data/horário alterados"; a escala **mantém** data, horário e as respostas; o líder A vê o aviso de
   divergência na escala e na lista. Cancele o culto: a folha e a escala mostram "Cancelado". Troque o tipo do evento para "Reunião": a folha deixa de existir e a escala continua; volte a "Culto": volta.
7. **Imprimir e PDF (História 4).** Em `/folha/imprimir` use "Imprimir" → "Salvar como PDF": uma página A4 para 10 momentos e 4 escalas, as mesmas informações da tela, fundo branco **mesmo com o app no
   tema escuro**. Com 25 momentos: segunda página, sem cortar momento ao meio.
8. **Apresentar.** Em `/folha/apresentar` numa TV ou monitor a ~3 m: o texto é legível; → e ← percorrem os momentos; "3 de 9" muda; momento com observação longa rola e não sai da tela; "Sair" volta à folha.
9. **Histórico.** Como administrador, em `/historico` apareçam: criar, salvar, publicar, despublicar, copiar a ordem e ligar a escala; **nenhum** nome digitado ou título de momento nos registros.
10. **Privacidade.** A página de privacidade explica quem vê os nomes na folha e o que o administrador pode digitar; "Meus dados" continua igual (Q3-A).

## Resultado esperado de cada verificação de segurança (sabotagens)

Para cada sabotagem da [matriz](contracts/matriz-permissoes.md) §3 (por exemplo, `pode_ver_folha` aceitando rascunho), o teste correspondente **deve ficar vermelho**; restaure a regra e confirme
verde. Registre cada uma, com o resultado e a data, no relatório de validação da entrega.

## O que registrar no PR

Cenários verificados e resultados; verificações omitidas e motivo (por exemplo, leitura de legibilidade a distância só manual); riscos residuais (R3, R5, R6 do [plano](plan.md)); capturas de tela em
celular (360 px) e computador (1280 px) da folha, da impressão e da apresentação.
