# Quickstart: validar o acabamento visual e o modo escuro

Pré-requisitos: `npx supabase start`; contas do seed (administrador, líder e participante). Contratos em [contracts/](contracts/); decisões em [research.md](research.md).

1. `npm run typecheck && npm run lint && npm test` (inclui `tokens-contraste` com o tema escuro, `sem-cores-antigas`, varredura de textos e símbolos, `tema`, `relatorios-faixa`).
2. `npm run build && npm start` e abrir como **administrador**, no celular (360 px) e no computador (1280 px):
   - **Filtros**: Agenda, Avisos, Estudos, gestão de avisos e de estudos (escopo e situação), conclusão dos estudos, Equipe, Usuários e Notificações mostram lista de seleção; trocar a opção, recarregar e abrir o link filtrado; abas, Lista/Mês, Próximas/Passadas e formulários não mudaram.
   - **Largura** (computador): na Agenda, abas, filtro e Lista/Mês na largura da área; abas de Escalas, Ministérios, Igreja e Estudos iguais às do ministério.
   - **Mês**: Agenda e Resultado do mês, nos meses atual e não atual, nos dois tamanhos; o campo de mês do Resultado salta para um mês distante.
   - **WhatsApp**: tabelas da Equipe e de Usuários só com o ícone ao lado do telefone (sem número, sem ícone); painel e celular com o botão com texto.
   - **Funções**: lápis → campo com foco → salvar fecha; nome repetido mantém aberto com a mensagem; Desativar/Reativar iguais.
   - **Folha de ações**: a 360, 768 e 1280 px aberta e centralizada com margens iguais; abrir um submenu fecha o outro; "Aptidões" aberta ao entrar.
   - **Usuários**: linha com nome, e-mail, papel, telefone e "Ações"; papel e acesso só na folha, sem o nome repetido e sem frase cortada.
   - **Estudos**: um só "Gerenciar"; seletor Estudos | Trilhas nas duas gestões.
   - **Textos**: tela de instalar, convite no Início e tela do computador sem a frase removida; texto novo antes de ativar as notificações.
   - **Ícones**: um evento de cada tipo na lista, no mês, no detalhe e na gestão; formulário só com o nome.
   - **Relatórios** (1024, 1280, 1440, 1920 px): faixa única de cartões sem órfão, "Como foi calculado" recolhido, tabelas no mesmo envelope com números à direita, Pendências e Disponibilidade lado a lado, filtros e botões na mesma linha, cartão de instalação por último; Resultado do mês no mesmo padrão; celular e impressão como antes.
3. **Modo escuro**: em Conta → Aparência, escolher Escuro, recarregar (sem quadro claro), navegar pelas telas do passo 2 e por uma com foto (estudo, aviso, quiz) e uma com data/seleção nativos; escolher Automático e trocar o tema do aparelho; imprimir um relatório e baixar a cópia dos dados no escuro (saem como no claro).
4. `npm run test:e2e:completo` (build de produção) e, antes do PR, `npm run test:db` e `npm run test:integracao` inteiros (nada deve mudar); `node scripts/ci/verificar-mapa.mjs`.
5. Verificação manual que fica no PR (constituição IV): teclado e leitor de tela na lista de seleção, na folha e no seletor de tema; zoom 200 %.
