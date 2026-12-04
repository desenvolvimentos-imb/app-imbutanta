# 0019 — Quiz: gabarito em tabela fechada, versão do quiz com travas, envio idempotente, resultados só do dono e respostas no aparelho

- **Data**: 2026-12-05
- **Situação**: Aceita e implementada
- **Origem**: plano de `011-quiz-estudos` ([research](../../specs/011-quiz-estudos/research.md), decisões D1, D3, D6, D7, D8, D9 e D14)

## Contexto

Quem gerencia um estudo pode juntar a ele um quiz de múltipla escolha; os leitores o respondem no celular e veem a pontuação na hora. Cinco
exigências puxam o desenho: o gabarito não pode chegar ao leitor antes do envio, nem por acesso direto ao servidor de dados; o quiz pode ser
editado enquanto alguém responde; o mesmo envio feito duas vezes conta uma só; o resultado de cada pessoa é só dela, e quem gerencia vê apenas
um resumo que não identifica ninguém; e a queda de conexão não pode fazer a pessoa perder o que marcou.

## Decisão

### Gabarito (D1)

1. A alternativa correta **e a explicação** moram em `gabaritos_quiz`, tabela **sem nenhuma permissão** para `anon` e `authenticated`: só
   funções `security definer` a leem. As tabelas que o leitor lê (`quizzes`, `perguntas_quiz`, `alternativas_quiz`) **nem têm** coluna com a
   resposta. Não há "permissão para desfazer": um `select *` mal escrito, uma visão nova ou um `grant` futuro não conseguem entregar o que a
   tabela não tem.
2. A correção é feita **só no banco** (`corrigir_quiz_interna`, sem `execute` para ninguém), chamada por `enviar_tentativa_quiz` e
   `corrigir_previa_quiz`. A pontuação nunca vem do navegador.
3. **Regra de manutenção (R1):** qualquer objeto novo que leia `gabaritos_quiz` (função, visão, política, exportação) **exige um novo teste** de
   acesso (pgTAP dos 13 papéis e o teste pela API) na mesma mudança. A sabotagem 1 da matriz (conceder `select` na tabela) tem de continuar
   deixando 106, 107, `quiz-acesso-api` e o e2e de acesso direto vermelhos.

### Versão do quiz e travas (D3, D7)

4. `quizzes.versao` (uuid) **muda a cada salvar, publicar e despublicar**; republicar sem mudar nada também gera outra. O envio compara a
   versão que a pessoa estava respondendo com a atual: diferente, ou quiz que voltou a rascunho, é `quiz_mudou` e **nada é gravado**.
5. O envio trava a linha do quiz com `for share` e toda alteração com `for update`, na ordem do projeto (estudos antes de quizzes, por
   `exigir_gestor_estudo`): ou o envio conta **inteiro** antes da mudança, ou é recusado depois; nunca uma pontuação contra perguntas que já
   não existem, e sem impasse (provado por 20 rodadas de envio × despublicar e envio × salvar).
6. A permissão é conferida **antes** de qualquer trava, e quem não pode ler o estudo recebe a mesma resposta de "não existe" (`sem_permissao`;
   `nao_encontrado` só para administrador).

### Envio idempotente (D6)

7. O identificador da tentativa nasce **no aparelho** e é a chave primária de `tentativas_quiz`; a gravação usa `on conflict do nothing`. Duplo
   toque ou reenvio depois de falha de rede contam uma vez, também quando simultâneos. Identificador de outra pessoa é `tentativa_invalida` e não
   vaza nada.

### Resultados só do dono e resumo com mínimo de três (D8, D14)

8. `tentativas_quiz` tem **uma política de leitura** (`pessoa_id = auth.uid()`) e nenhuma de escrita: nem administrador lê o resultado de outra
   pessoa. Só a pontuação, a data, a pessoa e a versão são guardadas; **nenhuma alternativa marcada**. Excluir a conta apaga os resultados.
9. A última e a melhor pontuação (a melhor é a de maior proporção; empate, a mais recente) vêm da visão `minhas_pontuacoes_quiz`, com
   `security_invoker`, que herda a política do dono.
10. O resumo (`resumo_quiz`) considera a **última tentativa de cada pessoa na versão atual** e só devolve números com **três ou mais pessoas**;
    antes disso devolve apenas `{"suficiente": false}`, **sem a chave de quantidade ou de média**. O limite vale **no banco**, não só na tela.
    A função não é `stable` (ela trava o estudo; `stable` roda em transação de leitura pela API e falha com `25006`).
11. **Limite conhecido:** com poucas pessoas, quem gerencia que acompanha o quiz o tempo todo pode deduzir mudanças pequenas (alguém que
    refaz o quiz muda a média). Mitigado porque a média só considera a versão atual, cada republicação a zera e nenhum histórico de médias é
    guardado; aceito para uma igreja pequena. Não há comparação entre pessoas, ranking nem tempo.

### Respostas em andamento no aparelho (D9)

12. As respostas ficam no `localStorage` sob `imbutanta:quiz:<pessoa>:<quiz>` (só ids e o índice, nunca o texto), apagadas ao enviar, ao saber
    que o quiz mudou, ao perder o acesso e **ao sair da conta**. Se o aparelho não guarda (aba privada), o quiz funciona igual e avisa. Nada disso
    vai ao servidor, para não guardar alternativas marcadas.

## Consequências

- O gabarito é inalcançável por construção, e a prova está nos testes (13 papéis, API, e acesso direto pelo navegador).
- O quiz pode ser corrigido sem derrubar quem responde: a pessoa vê "o quiz mudou" e recomeça, sem perder nada contado.
- O custo é um pouco mais de código (uma tabela a mais e funções para tudo), aceito por segurança e por não depender de memória.
- Aparelhos compartilhados: quem não toca em "Sair" deixa só ids de respostas em andamento, presos à pessoa e ao quiz.

## Alternativas descartadas

- Coluna `correta` com `revoke select (correta)`: frágil diante de `select *`, visões e `grant` futuros.
- Visão sem a coluna: ainda depende de quem lê a tabela de base.
- Gabarito no código do app: precisa ser editável e valer também quando alguém chama o banco direto.
- Versão como relógio (`atualizado_em`): dois salvamentos no mesmo instante teriam o mesmo carimbo.
- Rascunho das respostas no servidor: guardaria alternativas marcadas.
- Resumo com qualquer quantidade, ou "só na tela": identifica quem respondeu em turmas pequenas e é contornável.
- Administrador vendo tudo "para suporte": a especificação veda.
