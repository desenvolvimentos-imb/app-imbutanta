# Guia de Validação: Navegação e Layout para Computador

Todos os dados são **fictícios** (`Pessoa NN`, `@teste.local`, do `supabase/seed.sql` e das ajudas de teste).

## Pré-requisitos

```bash
npm ci
npx supabase start          # banco local
npm run dev                 # app em http://localhost:3000
```

## 1. Automático

```bash
npm run lint && npm run typecheck && npm test      # inclui os testes da definição (tests/unit/navegacao-*.test.ts)
npm run test:db && npm run test:integracao         # regressão de acesso: nada mudou no banco
npm run test:e2e                                   # projetos "celular" e "computador"
```

Esperado: tudo passa; o projeto `computador` roda só `*.computador.spec.ts`; o tempo total da CI fica até 25% acima do de antes (CS-011).

## 2. Manual, em duas larguras (DevTools: 360 px e 1280 px; depois 1920 px e zoom 200%)

Entre com as contas de teste de **administrador**, **líder** e **membro** (ver README, seção de contas de teste).

| # | Passo | Esperado |
|---|---|---|
| 1 | Qualquer tela, 360 px | Barra inferior com Início, Escalas, Informativos, Estudos, Ministérios; rótulos inteiros; atual com negrito e marcador |
| 2 | Mesma tela, 1280 px | Coluna lateral fixa com os mesmos cinco; sem barra inferior; conteúdo usa a largura restante |
| 3 | 1920 px | Conteúdo não passa de 90 rem; leitura com texto estreito e lateral útil |
| 4 | Botão das iniciais | Abre; Esc fecha e devolve o foco; clique fora fecha; membro vê Conta, Termos e privacidade e Sair; líder vê também Pedidos e aprovações; administrador vê também Usuários |
| 5 | Conta com escala sem resposta | Indicador em Escalas e na aba Minhas escalas, com texto para leitor de tela; sumiu depois de responder, sem recarregar |
| 6 | Tela inicial | Saudação, painel de atenção (só o que existe; ou "Nada esperando por você agora."), informativos recentes; nenhum bloco de botões |
| 7 | Informativos e Estudos como líder/administrador | "Novo …" e "Gerenciar" ao lado das abas; como membro, nenhum dos dois |
| 8 | Ministério > Louvor | Central com "Montar a escala" e "Configurar"; regras mantêm as ações secundárias dentro |
| 9 | Escalas do Louvor, 1280 px | Cabeçalho da tabela fica à vista ao rolar |
| 10 | Formulário (novo informativo) preenchido, redimensionar 1280 → 360 → 1280 | Nada digitado se perde |
| 11 | Endereços antigos salvos (ex.: `/minhas-escalas`, `/informativos/gerenciar`) | Abrem a mesma tela, com a área certa destacada |
| 12 | Só teclado (Tab/Shift+Tab/Enter/Esc) | Ordem lógica, foco visível, sem armadilha |
| 13 | Visitante: `/entrar`, `/cadastrar`, `/privacidade`, `/informativos-publicos` e um informativo público, 1280 px | Aproveitam a largura, sem coluna de celular isolada |

## 3. Tarefas de referência (contar toques/cliques a partir de `/inicio`)

Contam-se toques de navegação e o toque que conclui a ação; não se contam o preenchimento de campos nem a escolha de datas.

| Tarefa | Máximo | Caminho esperado |
|---|---|---|
| Ler um informativo | 3 | Informativo na tela inicial (1) ou Informativos → item |
| Abrir um estudo | 3 | Estudos → estudo |
| Ver a própria escala | 3 | Escalas |
| Responder a um pedido de troca | 3 | Linha do painel → responder |
| Responder a uma consulta de disponibilidade | 3 | Linha do painel → consulta → responder |
| Criar uma escala (gerencia) | 4 | Ministérios → ministério → Nova escala → salvar |
| Publicar informativo (gerencia) | 4 | Informativos → Novo informativo → publicar |
| Publicar estudo (gerencia) | 4 | Estudos → Novo → publicar |
| Aprovar pedido de entrada | 4 | Linha do painel → aprovar |
| Gerar escala do Louvor | 4 | Ministérios → ministério → Gerar escalas → gerar |

Cada linha tem um teste `*.computador.spec.ts` que conta os cliques.

## 4. Medições (dados fictícios)

```bash
npx tsx scripts/auditoria/medir-telas.ts   # antes e depois; comparar em docs/auditoria/
```

Esperado: sem aumento perceptível no tempo das telas logadas; chamadas extras do casco em paralelo e sem bloquear o conteúdo.
