# Quickstart: validar a reorganização do ministério

Pré-requisitos: `npx supabase start`; contas do seed (administrador, líder e participante do Louvor).

1. `npm run typecheck && npm run lint && npm test` (inclui `navegacao-rotas` e `ministerio-organizacao`).
2. `npm run build && npm start`, depois entrar como **líder do Louvor** (celular 360 px e computador 1280 px):
   - Abrir o ministério: aba **Escalas**, faixa de atenção só se houver pendência, um único "Nova escala"; no Louvor ele oferece as duas formas.
   - "Gerar a partir da disponibilidade": a consulta aberta mais recente já vem escolhida (SC-007).
   - **Equipe**: lista compacta; tocar numa pessoa, mudar uma aptidão, salvar, ver a etiqueta atualizada (SC-002); abrir um pedido de entrada; criar um grupo familiar para a pessoa.
   - **Resultado do mês**: alternar conferência, relatório e limitações.
   - **Ajustes**: renomear o ministério; abrir "Mais" nas regras. O líder não vê "Desativar".
3. Entrar como **administrador**: ver "Desativar" com o aviso das escalas futuras; reativar.
4. Entrar como **participante**: só Escalas e Equipe, em leitura, sem telefone nem pedidos.
5. Abrir cada endereço antigo do contrato (`contracts/rotas.md`) e conferir o destino; abrir os mesmos como participante e ver "não encontrado" nos de gestão.
6. `npm run test:e2e` (build de produção) e, antes de abrir o PR, `npm run test:db` e `npm run test:integracao` inteiros (nada deve mudar).
7. Buscar na interface as frases proibidas (teste de varredura) e a navegação por teclado nas abas, no painel e no "Mais".
