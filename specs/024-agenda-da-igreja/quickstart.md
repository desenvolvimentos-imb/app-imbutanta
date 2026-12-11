# Guia de validação: Agenda da Igreja

Roteiro para provar, de ponta a ponta, que a funcionalidade funciona. Detalhes de regra: [contracts/banco-rpc.md](contracts/banco-rpc.md) e [contracts/matriz-permissoes.md](contracts/matriz-permissoes.md). Só dados **fictícios** ("Pessoa NN", `@teste.local`); o `seed.sql` traz o administrador e o ministério de teste.

## Preparação

```bash
npx supabase start && npx supabase db reset
npm run dev
```

Entre como administrador, um líder, um participante e um membro (contas do seed). Para o celular: largura 360 px; computador: 1280 px.

## Automatizado

```bash
npm run lint && npm run typecheck && npm test
npm run test:db            # pgTAP 168–176 (rode `supabase db reset` antes)
npm run test:integracao    # acesso pela API, concorrência, espelhos
npm run test:e2e -- agenda
node scripts/ci/verificar-mapa.mjs
```

## Cenários manuais

1. **Navegação (US1)**: barra com 5 destinos; "Igreja" abre a Agenda; abas Agenda e Informativos; `/informativos` e os informativos abertos seguem iguais. Início mostra "Próximos eventos" e "Ver agenda".
2. **Criar e ver (US4, US1)**: como administrador, "Novo evento" (culto de domingo, toda semana, 12 semanas): contador "Serão criadas 12 ocorrências"; Prévia; salvar. Como membro, a lista mostra "Hoje/Amanhã" e depois as datas; "Carregar mais" e "Anteriores" funcionam.
3. **Mês (US2)**: computador abre em Mês, celular em Lista; alternar lembra a escolha; marcas com símbolo e número; "+N"; setas, Enter e foco visível; no celular, tocar no dia abre a lista abaixo; sem rolagem lateral em 360 px.
4. **Detalhe e `.ics` (US3)**: link `https` na descrição vira link; `<script>` aparece como texto; baixar o `.ics` e importar no calendário: data e hora de Brasília; evento 22h–1h termina no dia seguinte.
5. **Acesso (A3, A4)**: criar evento "Só liderança"; membro não o vê na lista e o endereço direto responde como inexistente; líder e administrador veem.
6. **Escopo do líder (A6)**: líder A tenta criar para "Igreja toda" ou para o ministério B (tela e chamada direta): recusado.
7. **Repetição (US5)**: cancelar "Só esta ocorrência" de uma semana: as outras seguem; mudar horário em "Todas": ocorrências futuras mudam, a passada e as reações dela ficam; encurtar a data final avisa quantas reações saem.
8. **Reações (US6)**: reagir, trocar, retirar, falha de rede simulada (estado anterior + "Tentar de novo"); desligar reações; cancelar o evento (reações bloqueadas).
9. **Presença (US7)**: "Vou"/"Não vou"; membro vê totais, não nomes; líder A vê nomes; líder B não.
10. **Avisos (US8)**: salvar sem "Avisar a igreja": nenhum aviso; com a opção: aviso no sino de quem pode ver (nunca de quem salvou); preferências mostram "Agenda" com "No app" ligado e "No aparelho" desligado; lembrete de véspera rodando `select public.gerar_lembretes_agenda('2026-12-20 08:30-03')` com uma presença "Vou" para o dia 21.
11. **Privacidade (US9)**: "Meus dados" lista reações e presenças com título e data; baixar a cópia; excluir o evento e a conta e conferir que nada resta; página de privacidade cita a agenda.
12. **Acessibilidade**: só teclado, leitor de tela (nome de cada reação), "reduzir movimento", zoom 200%; esqueleto de carregamento ao abrir `/agenda` com rede lenta.

## Critério de pronto

Todos os comandos acima verdes, os 12 cenários conferidos, ADR 0033 e `docs/estrutura.md` atualizados, `registro-dados-pessoais` verde, e as telas verificadas em 360 px e 1280 px.
