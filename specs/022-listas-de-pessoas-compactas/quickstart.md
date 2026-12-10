# Guia de Validação: Listas de Pessoas Compactas (022)

**Pré-requisitos**: `npm install`, Supabase local no ar (`supabase start`), `npm run dev`.

1. **Testes unitários**: `npx vitest run tests/unit/pessoas-lista.test.ts tests/unit/resumo-ministerio.test.ts` — esperado: tudo passa.
2. **Tipos e lint**: `npx tsc --noEmit && npm run lint`.
3. **Ponta a ponta**: `npx playwright test listas-de-pessoas participantes papeis meus-ministerios aprovacao funcoes-aptidoes disponibilidade-preencher` — esperado: tudo passa em celular e computador.
4. **Conferência manual** (ministério com ~60 pessoas criado pelo teste):
   - "Meus ministérios": cartões com a mesma altura, resumo com líderes e "e mais N".
   - Participantes no celular (360 px): linhas compactas, "Ações" abre a folha, Esc fecha e devolve o foco, sem rolagem lateral.
   - Participantes no computador (1280 e 1920 px): tabela com cabeçalho fixo, sem faixas vazias.
   - Busca, "Líderes", "Mostrar mais"; participante comum não vê ações nem contato.
   - Usuários, Pedidos e aprovações, Sexo dos participantes, Aptidões e Respostas: mesma conferência.
5. **CI local**: `node scripts/ci/verificar-mapa.mjs`.

Contratos: [ui-listas.md](contracts/ui-listas.md). Modelo: [data-model.md](data-model.md).
