# Contrato: o que precisa ficar igual e quais testes mudam

Esta funcionalidade **não muda regra**: os testes de escalas, permissões/login, quiz e privacidade devem passar **sem mudar de lógica**. Só mudam testes que dependem **do lugar ou do texto de um elemento que a repaginação trocou de propósito**. Cada mudança abaixo é consciente e mantém o que o teste garantia.

## 1. Nomes acessíveis que **não** podem mudar (RF-042)

| Elemento | Nome |
|---|---|
| Campos | rótulos de hoje: "Nome", "Email", "Senha", "Telefone"… (o `<label>` associado continua) |
| Botão de senha (novo) | "Mostrar" / "Ocultar" (**sem** a palavra "senha": `getByLabel("Senha")` aparece em 17 usos e quebraria no modo estrito) |
| Envio | "Entrar", "Criar conta", "Salvar…", "Confirmar", "Aguarde..." (como hoje) |
| Resposta de escala | "Confirmar presença: {evento}", "Confirmado: {evento}", "Recusar: {evento}", "Mudar recusa: {evento}", "Confirmar recusa: {evento}" (o texto visível pode ser "Não posso") |
| Troca | "Pedir troca da vaga {vaga}", "Enviar pedido de troca da vaga {vaga}"; no Início: "Pedir troca: {evento}" |
| Navegação | `nav` "Principal"; abas "Abas de …" com nome completo; menu e "Sair" |
| Títulos | os `<h1>` de hoje continuam no DOM (podem ficar só visualmente ocultos nas telas de topo, D9) |

## 2. Testes que **mudam** (lista conhecida; a camada 3, 5 e 7 confere o resto)

| Teste | O que mudava | Como fica |
|---|---|---|
| `tests/unit/navegacao-destinos.test.ts` | espera `ABAS.informativos` = [`/informativos`, `/informativos/arquivados`] e `ABAS.estudos` com 4 | `informativos` = [`/informativos`]; `estudos` = 3 abas; **novo**: nenhuma área tem mais de 3 abas |
| `tests/unit/navegacao-rotas.test.ts` | `abasDe("/informativos/arquivados")?.area` = `informativos` | passa a ser `null` (tela interna); `paiDe` dos dois arquivados = a lista; **novo**: os dois endereços continuam em `ROTAS` |
| `tests/unit/navegacao-painel.test.ts` | `ABAS.informativos.map(contagemDaAba)` = `[0, 0]` | `[0]` |
| `tests/e2e/navegacao-abas.spec.ts` | clica em "Arquivados" dentro de "Abas de Informativos" e "Abas de Estudos" | procura o link "Ver informativos arquivados" / "Ver estudos arquivados" **no fim da lista**; abas de Escalas/Ministérios iguais; **novo**: nenhuma rolagem lateral nas abas |
| `tests/e2e/navegacao-abas.computador.spec.ts` | foco visível na aba "Arquivados" | foco visível no link "Ver informativos arquivados" |
| `tests/e2e/informativos-arquivados.spec.ts`, `estudos-arquivados.spec.ts` | `getByRole("link", { name: "Arquivados" })` | continua casando por trecho ("Ver … arquivados"); confirmar que acha **um** só |
| `tests/e2e/tarefas-de-referencia.computador.spec.ts` | filtra `hasNotText: /Arquivados\|Gerenciar\|Novo/` | o link novo tem "arquivados" em minúscula: ajustar o filtro (`/arquivados/i`) |
| `tests/e2e/navegacao-abas.spec.ts` (Novo/Gerenciar) | `getByRole("link", { name: "Novo informativo" })` visível | continua; **novo**: o botão é flutuante < 1024 px e na linha do título ≥ 1024 px, e **não existe para quem não pode criar** |
| `tests/e2e/navegacao-menu*.spec.ts`, `ajuda/navegacao.ts` | menu como painel | menu como folha de baixo: mesmo botão, mesmos itens, `Esc`, toque fora e foco de volta (mesmo contrato) |
| `tests/e2e/cadastro*.spec.ts`, `acessibilidade*.spec.ts`, `publicas.computador.spec.ts`, `telefone-*.spec.ts`, `vinculacao-email.spec.ts`, `paginas-legais.spec.ts` (usam `/cadastrar`) | preenchem tudo numa tela | clicam **"Continuar"** entre o passo 1 e o passo 2; **novo** `cadastro-dois-passos.spec.ts`: voltar não perde o digitado, recarregar recomeça do passo 1, erro de validação leva ao passo do campo, **nada** em `localStorage`/`sessionStorage`/cookies depois de "Continuar" |
| `tests/e2e/entrar*.spec.ts` | campos e botões da tela Entrar | mesmos nomes; **novo**: "Mostrar"/"Ocultar" alterna a visibilidade e `getByLabel("Senha")` continua achando **um** campo |
| `tests/e2e/inicio-painel.spec.ts` | painel "Esperando por você" | lista "Precisa de você" (mesmas linhas e links); cartão da próxima escala com **um** toque para confirmar; "Tudo em dia" sem pendências; boas-vindas sem ministério |
| `tests/e2e/avisos*.spec.ts` | lista de avisos com emoji | ícone desenhado; o não lido continua distinguível por **ponto + negrito** |
| `tests/e2e/padroes-de-tela.computador.spec.ts`, `acessibilidade.computador.spec.ts`, `centrais*.spec.ts` | grade de cartões, rolagem horizontal, axe | mesmas garantias com o novo visual |

## 3. Testes novos

| Teste | Garante |
|---|---|
| `tests/unit/tokens-contraste.test.ts` | razões de contraste dos pares de [tokens-e-estilos.md](tokens-e-estilos.md) §4 (≥ 4,5 texto; ≥ 3 contorno) |
| `tests/unit/sem-cores-antigas.test.ts` | nenhuma cor da paleta antiga em `src/` (exceto a impressão) |
| `tests/unit/passo-do-cadastro.test.ts` | mapa campo → passo e escolha do passo inicial a partir dos erros |
| `tests/unit/rotulos-curtos.test.ts` | toda aba com `rotuloCurto` mantém o nome completo para leitor de tela (a função que monta o `aria-label`) |
| `tests/e2e/identidade-visual.spec.ts` e `.computador.spec.ts` | telas principais em 360 px e em 1280/1920 px: **sem rolagem horizontal** e **axe sem violações** |
| `tests/e2e/cadastro-dois-passos.spec.ts` | ver acima |

## 4. Verificação manual descrita no PR (constituição IV: telas só visuais)

Tela a tela contra `docs/design/previas/`; zoom de 200%; só pelo teclado nas telas principais; leitor de tela (VoiceOver ou TalkBack) no Início, Entrar e na leitura de um estudo; instalar o app no celular e conferir ícone, nome e cor da barra; teclado do aparelho aberto num formulário com barra fixa.
