# Quickstart: validar os relatórios (020)

Pré-requisitos: `npx supabase start`, `npx supabase db reset`, `npm run dev`. Contas de teste do `seed.sql` (administrador) e as criadas pelos testes e2e (`Pessoa NN`, `@teste.local`).

1. **Banco**: `npm run test:db` (pgTAP 161 a 166: acesso, contagens, equilíbrio, estudos, visão geral, sem pessoas).
2. **Unitários**: `npm test` (períodos, CSV, percentuais, escolha lembrada, "planilha não importa equilíbrio").
3. **API**: `npm run test:integracao` (`relatorios-acesso-api`: participante e líder alheio recusados com sessão real).
4. **Ponta a ponta**: `npm run test:e2e -- relatorios` (abrir como líder e administrador, trocar período, planilha, impressão, celular 360 px, axe, teclado).
5. **À mão (2 min)**: entrar como líder fictício → menu da pessoa → **Relatórios**; trocar o período e ver os números mudarem sem recarregar; conferir "Equilíbrio das escalas" em ordem alfabética; **Baixar planilha** (sem nomes); **Imprimir** (sem nomes); abrir `/relatorios` como participante (deve parecer página inexistente).
6. **CI**: `node scripts/ci/verificar-mapa.mjs` e `node scripts/ci/decidir-escopo.mjs --simular --base origin/develop --head HEAD`.

Esperado: tudo verde; 0 nomes na planilha e na impressão; `meus_dados()` igual ao de antes.
