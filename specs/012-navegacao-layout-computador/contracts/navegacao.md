# Contrato: Navegação (a definição única)

Este documento é o contrato do que `src/lib/navegacao/` deve devolver. Nenhum endereço novo; nenhuma permissão nova.
"Decide" = administrador **ou** líder de algum ministério ativo (`perfil.lidera`). "Administra" = administrador.
Esconder uma opção **não é segurança**: o banco continua decidindo (ver `docs/estrutura.md`, seção 4).

## 1. Navegação principal (igual para todo papel)

| Ordem | Rótulo | Endereço | Fica ativo para | Indicador |
|---|---|---|---|---|
| 1 | Início | `/inicio` | `/inicio` | nenhum |
| 2 | Escalas | `/minhas-escalas` | `/minhas-escalas`, `/pedidos-de-troca`, `/disponibilidade`, `/disponibilidade/*`, `/ministerios/*/escalas*`, `/ministerios/*/disponibilidade*` | escalas sem resposta + trocas + consultas aguardando |
| 3 | Informativos | `/informativos` | `/informativos*` | nenhum |
| 4 | Estudos | `/estudos` | `/estudos*` | nenhum |
| 5 | Ministérios | `/meus-ministerios` | `/meus-ministerios`, `/ministerios*` **exceto** o que já é Escalas acima | nenhum |

- **Atenção ao destino de Ministérios**: leva a `/meus-ministerios` (aba "Meus ministérios"); `/ministerios` é a aba "Todos os ministérios".
- Rotas que não casam com nada (`/conta`, `/aprovacoes`, `/usuarios`): nenhum destino fica ativo; o cabeçalho mostra o nome da tela e
  o botão de voltar para `/inicio`.
- `/ministerios/[id]/louvor*`, `/ministerios/[id]/funcoes` e a página do ministério ativam **Ministérios**.

## 2. Abas por área (aparecem só nas telas que são a própria aba)

| Área | Aba | Endereço | Indicador |
|---|---|---|---|
| Escalas | Minhas escalas | `/minhas-escalas` | escalas sem resposta |
| Escalas | Pedidos de troca | `/pedidos-de-troca` | trocas aguardando |
| Escalas | Disponibilidade | `/disponibilidade` | consultas aguardando |
| Ministérios | Meus ministérios | `/meus-ministerios` | nenhum |
| Ministérios | Todos os ministérios | `/ministerios` | nenhum |
| Informativos | Informativos | `/informativos` | nenhum |
| Informativos | Arquivados | `/informativos/arquivados` | nenhum |
| Estudos | Estudos | `/estudos` | nenhum |
| Estudos | Arquivados | `/estudos/arquivados` | nenhum |

**Ações da área** (ao lado das abas; só para quem decide):

| Área | Ações |
|---|---|
| Informativos | "Novo informativo" → `/informativos/gerenciar/novo`; "Gerenciar" → `/informativos/gerenciar` |
| Estudos | "Novo estudo" → `/estudos/gerenciar/novo`; "Gerenciar" → `/estudos/gerenciar` |
| Ministérios | "Novo ministério" → `/ministerios/novo` (só administrador; hoje já existe na lista) |

## 3. Menu da pessoa (botão com as iniciais, no cabeçalho)

| Item | Destino | Quem vê | Contagem |
|---|---|---|---|
| Conta | `/conta` | todos | não |
| Pedidos e aprovações | `/aprovacoes` | decide | pedidos de entrada + contas novas (só se > 0) |
| Usuários | `/usuarios` | administra | não |
| Termos e privacidade | `/privacidade` (e `/termos` dentro dela) | todos | não |
| Sair | ação `sair` (formulário existente) | todos | não |

Ordem fixa. Indicador no botão: aparece quando a contagem de "Pedidos e aprovações" é > 0.

**Comportamento** (testável): abre por toque, clique e Enter/Espaço; fecha por Esc, clique fora, escolha de item ou Tab que sai;
ao fechar **sem navegar**, o foco volta ao botão; `aria-expanded` reflete o estado.

## 4. Painel de atenção (tela inicial)

| Linha | Texto (exemplo) | Leva a | Quem vê | Some quando |
|---|---|---|---|---|
| Escalas sem resposta | "2 escalas esperando sua resposta" | `/minhas-escalas` | todos | 0 |
| Pedidos de troca | "1 pedido de troca aguardando" | `/pedidos-de-troca` | todos | 0 |
| Consulta de disponibilidade | "Consulta de disponibilidade aguardando sua resposta" | `/disponibilidade` | todos | 0 |
| Pedidos de entrada | "3 pedidos de entrada para decidir" | `/aprovacoes` | decide | 0 |
| Contas novas | "2 contas novas para aprovar" | `/aprovacoes` | administra | 0 |

Sem nenhuma linha: "Nada esperando por você agora." Falha ao verificar: "Não foi possível verificar agora." (sem erro técnico).
A tela inicial mostra ainda a saudação e os informativos mais recentes (`SecaoInformativosInicio`, até 5, como hoje).

## 5. Onde passa a ficar cada acesso que existia na tela inicial (RF-013)

| Acesso de hoje na tela inicial | Passa a estar em |
|---|---|
| Minhas escalas | Navegação principal → Escalas (aba Minhas escalas) |
| Pedidos de troca | Escalas → aba Pedidos de troca |
| Disponibilidade | Escalas → aba Disponibilidade |
| Meus ministérios / Ministérios | Navegação principal → Ministérios (abas) |
| Pedidos e aprovações | Menu da pessoa (+ painel de atenção) |
| Gerenciar informativos | Informativos → ação "Gerenciar" |
| Gerenciar estudos | Estudos → ação "Gerenciar" |
| Gerenciar usuários | Menu da pessoa → Usuários |
| Estudos | Navegação principal → Estudos |
| Informativos / Ver todos | Navegação principal → Informativos (e lista recente na tela inicial) |
| Conta (estava só na barra) | Menu da pessoa |

## 6. Mapa de rotas (voltar, trilha e área ativa)

`pai` é a tela de nível acima; telas que são abas têm `pai = inicio` (voltar leva a `/inicio`).

| Padrão | Rótulo | Área | Pai |
|---|---|---|---|
| `/inicio` | Início | inicio | — |
| `/minhas-escalas` | Minhas escalas | escalas | `/inicio` |
| `/pedidos-de-troca` | Pedidos de troca | escalas | `/inicio` |
| `/disponibilidade` | Disponibilidade | escalas | `/inicio` |
| `/disponibilidade/[consultaId]` | Consulta | escalas | `/disponibilidade` |
| `/meus-ministerios` | Meus ministérios | ministerios | `/inicio` |
| `/ministerios` | Todos os ministérios | ministerios | `/inicio` |
| `/ministerios/novo` | Novo ministério | ministerios | `/ministerios` |
| `/ministerios/[id]` | Ministério | ministerios | `/ministerios` |
| `/ministerios/[id]/escalas` | Escalas | escalas | `/ministerios/[id]` |
| `/ministerios/[id]/escalas/nova` | Nova escala | escalas | `/ministerios/[id]/escalas` |
| `/ministerios/[id]/escalas/[escalaId]` | Escala | escalas | `/ministerios/[id]/escalas` |
| `/ministerios/[id]/funcoes` | Funções e aptidões | ministerios | `/ministerios/[id]` |
| `/ministerios/[id]/disponibilidade` | Disponibilidade | escalas | `/ministerios/[id]` |
| `/ministerios/[id]/disponibilidade/nova` | Nova consulta | escalas | `/ministerios/[id]/disponibilidade` |
| `/ministerios/[id]/disponibilidade/[consultaId]` | Consulta | escalas | `/ministerios/[id]/disponibilidade` |
| `/ministerios/[id]/louvor` | Louvor | ministerios | `/ministerios/[id]` |
| `/ministerios/[id]/louvor/gerar` | Gerar escalas | ministerios | `/ministerios/[id]/louvor` |
| `/ministerios/[id]/louvor/conferencia` | Conferência | ministerios | `/ministerios/[id]/louvor` |
| `/ministerios/[id]/louvor/relatorio` | Relatório | ministerios | `/ministerios/[id]/louvor` |
| `/ministerios/[id]/louvor/limitacoes` | Limitações | ministerios | `/ministerios/[id]/louvor` |
| `/ministerios/[id]/louvor/cadastros` | Cadastros | ministerios | `/ministerios/[id]/louvor` |
| `/ministerios/[id]/louvor/regras` | Regras | ministerios | `/ministerios/[id]/louvor` |
| `/ministerios/[id]/louvor/regras/(nova \| editar/[codigo] \| historico \| historico/[numero] \| importar \| exportar \| publicar \| testar)` | rótulo próprio de cada | ministerios | `/ministerios/[id]/louvor/regras` |
| `/informativos` · `/informativos/arquivados` | Informativos · Arquivados | informativos | `/inicio` |
| `/informativos/[id]` | Informativo | informativos | `/informativos` |
| `/informativos/gerenciar` | Gerenciar informativos | informativos | `/informativos` |
| `/informativos/gerenciar/novo` · `/[id]` · `/[id]/visualizar` | Novo · Editar · Prévia | informativos | `/informativos/gerenciar` |
| `/estudos` · `/estudos/arquivados` | Estudos · Arquivados | estudos | `/inicio` |
| `/estudos/[id]` · `/estudos/[id]/quiz` | Estudo · Quiz | estudos | `/estudos` · `/estudos/[id]` |
| `/estudos/gerenciar` | Gerenciar estudos | estudos | `/estudos` |
| `/estudos/gerenciar/novo` · `/[id]` · `/[id]/visualizar` | Novo · Editar · Prévia | estudos | `/estudos/gerenciar` |
| `/estudos/gerenciar/[id]/quiz` · `/quiz/previa` | Quiz · Prévia | estudos | `/estudos/gerenciar/[id]` · `…/quiz` |
| `/aprovacoes` · `/usuarios` · `/conta` | Pedidos e aprovações · Usuários · Conta | (nenhuma) | `/inicio` |

Regras de teste da definição:
- toda `page.tsx` de `src/app/(app)/` tem uma entrada no mapa (teste que lista as rotas do disco e compara);
- nenhuma área tem mais de 7 itens no mesmo nível (RF-018);
- profundidade abaixo de uma central ≤ 2 sem voltar: toda rota com `pai` tem cadeia de pais até uma central ou até `/inicio`;
- rótulos únicos por destino (RF-002).

## 7. Centrais

**Página do ministério** (`/ministerios/[id]`): grupos por finalidade, mostrando só o que a pessoa pode usar.

| Grupo | Opções | Quem vê |
|---|---|---|
| Escalas | Escalas (ver); **Nova escala**; Funções e aptidões; Disponibilidade (consultas) | Escalas: participante, líder, admin; Nova escala, Funções e Disponibilidade: gere (líder do ministério ou admin) |
| Escalas automáticas | **Gerar escalas** (direto); Central do Louvor | gere, e só se o ministério tiver geração (`ministerioTemGeracao`) |
| Pessoas | Participantes, pedidos de entrada, busca/adicionar | participante vê a lista; gere vê também pedidos e adicionar |
| Administração do ministério | Editar, desativar/reativar | administrador |
| Participar | Pedir para entrar | quem não participa de ministério ativo |

**Louvor** (`/ministerios/[id]/louvor`):

| Grupo | Opções |
|---|---|
| Montar a escala | Gerar escalas · Conferência do mês · Relatório de participações |
| Configurar | Regras do Louvor · Limitações da última geração · Cadastros de apoio |

Seis opções no total, três por grupo. A página do ministério oferece "Gerar escalas" e "Nova escala" diretamente, para as tarefas de referência de quem gerencia (≤ 4 toques contando o que conclui a ação). As ações secundárias (histórico, importar, exportar, publicar, testar) continuam **dentro** de `regras/`.
