# Correspondência de testes (018)

Nenhum teste é apagado sem que outro cubra o mesmo risco. Esta tabela mostra, para cada teste ponta a ponta movido, **onde ele passou a viver**.

## 1. e2e movidos para integração

Origem: `tests/e2e/seguranca-api.spec.ts` (11 testes; **nenhum abria o navegador**: falavam direto com a API do Supabase com a chave pública). Destino: `tests/integration/seguranca-api.test.ts`
(mesmo código, trocando só o executor: Playwright → Vitest). Os dois rodam sobre o mesmo Supabase local; a integração roda no job `banco`, **em todo PR**.

| # | Teste (antes: e2e) | Agora (integração) | Risco coberto |
|---|---|---|---|
| 1 | sem login, nada de perfis nem de funções | idem | visitante não lê perfis nem decide cadastro |
| 2 | membro só lê o próprio perfil e não decide, não promove e não apaga nada | idem | membro não escala privilégio |
| 3 | quem lidera um ministério não lê perfis alheios | idem | líder usa funções, não a tabela |
| 4 | recusado enxerga só o próprio perfil e não consegue se aprovar | idem | recusado não se aprova |
| 5 | visitante só lê nome e descrição de ministérios ativos | idem | vazamento para visitante |
| 6 | membro não lê vínculos alheios, não escreve em ministérios e não decide pedidos | idem | vínculos e pedidos |
| 7 | líder do Louvor não decide pedidos nem gerencia a Recepção | idem | líder de outro ministério |
| 8 | conta pendente não gerencia ministérios nem decide pedidos | idem | pendente sem acesso |
| 9 | visitante sem login não lê nem escreve nada de escalas | idem | escalas fechadas a visitante |
| 10 | membro não lê as tabelas de escalas direto e as funções de gestão o recusam | idem | gestão de escalas só por função |
| 11 | o relógio das escalas não pode ser mudado por quem usa a API | idem | regra de data no banco |

Resultado: 11 testes passam na integração (verificado em 2026-12-09). Cobertura de risco mantida; os 11 saem do caminho dos e2e (menos tempo nos fragmentos), e passam a rodar em **todos** os PRs, não só quando o e2e rodava.

## 2. e2e que não foram movidos (e por quê)

| Arquivo | Motivo |
|---|---|
| `quiz-imagens-acesso.spec.ts` | confere a **rota HTTP do app** que entrega a imagem (cabeçalhos, 404 igual ao inexistente): depende do servidor do app; a matriz pela API já está em `tests/integration/quiz-imagens-acesso-api.test.ts` |
| `informativos-publicos-previa.spec.ts` | idem: pedidos HTTP às rotas públicas do app |
| `*-acesso.spec.ts` com `page` | o risco é o que a **tela** mostra ou esconde (a regra de dados já tem pgTAP e integração) |

## 3. Independência entre arquivos

Descobertos na 1ª execução da suíte completa em fragmentos (cada fragmento tem o próprio banco):

| Teste | Dependência escondida | Correção |
|---|---|---|
| `inicio-painel.spec.ts` (administrador vê pedidos de entrada e contas novas) | pedidos/contas pendentes deixados por outros arquivos | cria o próprio pedido (`criarPedidoDeEntradaPendente`) |
| `tarefas-de-referencia.computador.spec.ts` (aprovar pedido de entrada) | idem | idem |
| `minhas-escalas.spec.ts` (sair e entrar com outra conta) | clicava em "Sair" e seguia sem esperar a saída; com o atalho de login a saída atrasada apagava o cookie novo | espera `/entrar` antes de entrar de novo |
| `informativos-inicio.spec.ts` (3 contas em sequência) | mesma corrida (era a intermitência vista na linha de base local) | usa `sairDoApp` |
| `erro-claro.spec.ts` | o atalho esperava sair da raiz `/` | o atalho confere a URL final depois do `goto` |
| `estudos-privacidade.spec.ts` | espera de rede ociosa nunca chegava com o player falso | espera por estabilização da contagem de pedidos (`expect.poll`) |

## 4. Instáveis

4ª execução da CI: `acessibilidade.spec.ts` (telas do quiz) falhou nas duas tentativas — corrida entre o `Space` no radio e a hidratação do React, que o login por atalho (tela abre mais cedo) tornou mais provável. Corrigido repetindo foco + `Space` até marcar (`toPass`); 4 repetições locais verdes.

Linha de base local (519 testes): 1 instável (`informativos-inicio`, acima, corrigido). 3ª execução da CI (4 fragmentos): **nenhum** teste instável.

## 5. Esperas fixas

`waitForTimeout` em `vinculacao-email`, `estudos-desempenho` e `estudos-privacidade`: trocadas por `toPass` com repetição, `networkidle` e `expect.poll`. Hoje: 0 ocorrências em `tests/`.
