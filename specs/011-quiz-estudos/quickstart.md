# Guia Rápido de Validação: Quiz dos Estudos

Como subir o projeto e conferir, **de ponta a ponta**, que o quiz funciona. Não repete o desenho: tabelas em
[data-model.md](data-model.md), funções em [contracts/banco-rpc.md](contracts/banco-rpc.md), telas em
[contracts/rotas.md](contracts/rotas.md), matriz de acesso em [contracts/matriz-permissoes.md](contracts/matriz-permissoes.md).

## Pré-requisitos

- Node.js 22 LTS e dependências instaladas (`npm ci`), Docker em execução (Supabase local), como nas funcionalidades
  anteriores.
- A 010 (Estudos) já na branch de partida: o quiz depende dos estudos, do `exigir_gestor_estudo` e de `pode_ler_estudo`.
- **Antes de codificar**, ler os guias do Next 16 em `node_modules/next/dist/docs/` sobre Server Actions e Route
  Handlers (o `AGENTS.md` avisa que a versão tem mudanças).
- Dados de teste: o `supabase/seed.sql` ganha **um estudo publicado fictício com quiz publicado** (para a validação manual)
  e **um sem quiz**; contas de teste `@teste.local`. **Nenhum dado real** entra no repositório.

## Subir tudo

```bash
npx supabase start          # banco local; aplica as migrações novas (…20261205120001 a 08)
npx supabase db reset       # recria do zero com o seed
npm run dev                 # app em http://localhost:3000
```

## Rodar os testes

```bash
npm run lint && npm run typecheck && npm test      # unitários (editor, validação, pontuação, rascunho local, erros)
npm run test:db                                    # pgTAP INTEIRO (inclui 106 a 114 do quiz)
npm run test:integracao                            # integração INTEIRA (inclui quiz-*)
npm run test:e2e                                   # Playwright (celular emulado + acessibilidade)
```

Como combinado na 009, **os testes de acesso e de quiz rodam sempre inteiros**: nunca só os novos.

## Roteiro manual (celular, ou o navegador em modo celular)

Conta de **líder** (ou administrador) e conta de **participante**, em dois navegadores ou perfis.

**Criar e publicar (líder)**
1. Abra **Estudos → Gerenciar estudos →** um estudo → no cartão **Quiz**, toque **Adicionar quiz**.
2. Escreva 3 perguntas (2 a 5 alternativas, marque a correta, uma com explicação). Reordene com **Subir/Descer**.
3. Toque **Publicar** com uma pergunta sem enunciado: o app indica "Pergunta N: falta o enunciado" e nada é publicado.
4. Corrija e toque **Publicar**: o estado vira **Publicado** e os campos ficam só leitura.
5. Toque **Prévia**: responda como leitor; o resultado aparece e **nenhuma tentativa conta** (o resumo continua em "Poucas
   respostas ainda").

**Responder (participante)**
6. Abra o estudo e role até o fim: bloco **Quiz** com "3 perguntas" e **Fazer quiz** (3 toques a partir do início).
7. Responda a 1ª pergunta, **feche a aba** e reabra: o bloco oferece **Continuar quiz** e a resposta está marcada.
8. Chegue a **Revisar e enviar** deixando uma em branco: **Enviar** está desabilitado e o texto diz qual falta.
9. Em modo avião, responda tudo e toque **Enviar**: aparece o erro com **Tentar de novo**; volte a conexão, toque de novo: **uma**
   tentativa conta (confira "Última tentativa" no bloco).
10. Veja o resultado: "Você acertou X de 3"; cada pergunta com **Acertou ✓** ou **Errou ✗**, a sua escolha, a correta e a explicação.
11. Toque **Refazer quiz**: começa vazio. Faça de novo com outro resultado: o bloco mostra **Última** e **Melhor** distintas.

**Mudanças no meio do caminho**
12. Com o participante no meio do quiz, o líder toca **Voltar a rascunho** (a confirmação avisa das pontuações): ao enviar, o
    participante vê "Este quiz foi alterado…" e **nada é contado**; **Começar de novo** recarrega.
13. O líder corrige, publica de novo: o participante responde a versão nova normalmente.
14. Com o participante respondendo, tire-o do ministério (ou volte o estudo a rascunho): ao enviar, "Você não tem mais acesso…"
    e nada é guardado.

**Privacidade**
15. Com 2 pessoas respondidas, o líder vê **somente** "Poucas respostas ainda". Com a 3ª pessoa, vê "3 pessoas responderam; média
    de P%". Em nenhum lugar aparece quem acertou o quê.
16. No navegador do participante, aba **Rede**, antes de enviar: nenhuma resposta traz a alternativa correta nem a explicação.
17. **Sair** da conta e entrar com outra no mesmo aparelho: nenhuma resposta em andamento da pessoa anterior aparece (Aplicação →
    Armazenamento local não tem chaves `imbutanta:quiz:*`).

**Acessibilidade e celular**
18. Com leitor de tela (TalkBack ou VoiceOver): o progresso é anunciado, as alternativas são lidas com "selecionada" e, no resultado,
    cada pergunta diz "Acertou" ou "Errou".
19. Só com teclado: Tab percorre alternativas e botões na ordem; foco sempre visível.
20. A 360 px de largura, sem rolagem lateral, alvos ≥ 44 px, giro de tela sem perder a resposta.
21. Exclusão: o líder toca **Excluir quiz**; o texto diz que os resultados também serão apagados e que não pode ser desfeito;
    cancelar não muda nada; confirmar remove o bloco do estudo.

## Resultado esperado

Todos os testes verdes e os 21 passos conferidos. **Não é verificável por teste automático** (por isso está no roteiro manual):
o comportamento do `localStorage` em aparelho real com aba privada (passo 7 e o aviso do passo seguinte) e a leitura por leitor
de tela em celular real (passo 18).

## Teste por sabotagem (antes do PR)

Seguir a lista de 7 sabotagens de [contracts/matriz-permissoes.md](contracts/matriz-permissoes.md) §8: para cada uma, aplicar,
rodar `npm run test:db` e `npm run test:integracao` e **ver ficar vermelho** o teste que a vigia; depois desfazer.
