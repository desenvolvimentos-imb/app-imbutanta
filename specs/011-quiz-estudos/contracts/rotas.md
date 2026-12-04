# Contrato de Rotas (telas) e Ações: Quiz dos Estudos

Complementa o [rotas.md da 010](../../010-estudos-texto-video-fotos/contracts/rotas.md). A regra efetiva de segurança está
no banco ([banco-rpc.md](banco-rpc.md), [matriz-permissoes.md](matriz-permissoes.md)); este contrato define a experiência.
Toda a interface em pt-BR, mobile-first, alvos ≥ 44 px, acerto e erro sempre por **símbolo + texto + cor** (nunca só cor),
datas no formato brasileiro e fuso de São Paulo. **Nenhuma rota nova no menu nem na tela inicial.**

## Rotas novas e ajustadas

| Rota | Quem acessa | Função |
|------|-------------|--------|
| `/estudos/[id]` (ajustada) | quem pode ler o estudo | No **fim** da página, o bloco **Quiz** quando há quiz publicado (ver "Bloco Quiz"). Sem quiz (ou em rascunho): nada |
| `/estudos/[id]/quiz` | quem pode ler o estudo | Responder ao quiz e ver o resultado. Quiz inexistente, em rascunho ou sem acesso: a mesma tela **"quiz não disponível"** (igual à do "estudo não disponível") |
| `/estudos/gerenciar/[id]` (ajustada) | quem gerencia o estudo | Ganha o cartão **Quiz**: **Adicionar quiz** (se não existe) ou **Editar quiz**, com o estado e, se houver, o resumo |
| `/estudos/gerenciar/[id]/quiz` | quem gerencia o estudo | Editor do quiz, estado (**Publicar**, **Voltar a rascunho**), **Resumo** e **Excluir quiz** |
| `/estudos/gerenciar/[id]/quiz/previa` | quem gerencia o estudo | **Prévia**: responde ao quiz como o leitor, sem contar |

Visitante: o proxy já o manda para `/entrar` (com `?voltar=`); as rotas de quiz **não** entram em `ROTAS_PUBLICAS` e a
página pública não os lista nem linka. Conta pendente ou recusada: levada à tela da situação pelo layout. Quem não gerencia:
`/estudos/gerenciar/*` já redireciona ao início (`REGRAS_DE_ROTA` da 010, que cobre as rotas novas por prefixo); o banco
recusa do mesmo jeito se as funções forem chamadas direto.

## Bloco "Quiz" (fim da página do estudo)

Título **Quiz**, texto "N perguntas" (singular "1 pergunta") e o botão grande (≥ 44 px) para `/estudos/[id]/quiz`:

| Situação da pessoa | O que o bloco mostra | Botão |
|--------------------|----------------------|-------|
| Nunca respondeu | quantidade de perguntas | **Fazer quiz** |
| Já respondeu | quantidade, **Última tentativa: X de Y** (com a data) e **Melhor: X de Y** | **Refazer quiz** |
| Respostas em andamento neste aparelho (mesma versão) | igual ao acima, mais "Você parou na pergunta N" | **Continuar quiz** (e o link "Começar de novo") |

Os totais de cada pontuação são os **da época** ("5 de 8" e "7 de 10" podem coexistir). Sem ranking, comparação, tempo ou
contagem regressiva. O bloco **não aparece** na prévia da página do estudo (a prévia do quiz tem tela própria).

## Responder (`/estudos/[id]/quiz`)

O servidor entrega **só** `quiz_id`, `versao` e as perguntas com alternativas (texto), na ordem. Fluxo, uma pergunta por
vez:

1. **Cabeçalho**: texto "Pergunta 3 de 10" (região `aria-live="polite"`) e barra de progresso **com rótulo textual**; botão
   "Sair do quiz" (volta ao estudo; as respostas ficam guardadas no aparelho).
2. **Pergunta**: `<fieldset>` com `<legend>` (enunciado, que recebe o foco ao chegar) e as alternativas como botões de opção
   nativos, de largura total e altura ≥ 44 px, **sem nenhuma indicação de correção**. Tocar grava a resposta no aparelho na
   hora (D9). Alternativa na ordem definida por quem gerencia.
3. **Navegação**: **Anterior** e **Próxima** (a última pergunta mostra **Revisar e enviar** no lugar de Próxima). Dá para voltar
   e trocar a resposta.
4. **Revisar e enviar**: lista as perguntas com "Respondida" / "Sem resposta"; cada uma é um link "Ir para a pergunta N". O botão
   **Enviar** só habilita com todas respondidas; enquanto falta alguma, o texto "Faltam responder as perguntas 2 e 7." fica
   visível (não só ao tocar) e o foco vai para essa lista ao tentar enviar.
5. **Envio**: o botão vira "Enviando…" e fica desabilitado; chama a ação `enviarTentativa`. Em **falha de conexão** a tela
   diz o que aconteceu, mantém as respostas e oferece **Tentar de novo** (mesmo identificador de tentativa, então conta uma vez).
6. **Recusas**: `quiz_mudou` → "Este quiz foi alterado enquanto você respondia. Suas respostas não foram contadas. Você pode
   começar de novo." (botão **Começar de novo**; o quiz é recarregado e as respostas antigas do aparelho são apagadas);
   `sem_permissao` → "Você não tem mais acesso a este estudo. Suas respostas não foram guardadas." (sem botão de tentar de novo).
7. **Resultado** (o título recebe o foco): "**Você acertou X de Y**" (mensagens próprias para Y de Y e 0 de Y, acolhedoras) e, para cada
   pergunta, em lista ordenada: enunciado; **Acertou ✓** ou **Errou ✗** (texto + símbolo, símbolo `aria-hidden`); "Você marcou:
   …"; se errou, "Resposta correta: …"; a **explicação**, se houver. Botões **Refazer quiz** (zera tudo e começa nova tentativa) e **Voltar
   ao estudo**.
   Ao **reabrir** a tela depois (ou reenvio de uma tentativa antiga), a correção **não** é mostrada de novo (o app não a guarda):
   o bloco do estudo mostra só as pontuações.
8. **Sem `localStorage`** (aba privada, cheio): o quiz funciona igual, e uma frase curta avisa "Neste aparelho as respostas não
   ficam guardadas se você sair."

**Limpeza do aparelho**: o botão **Sair** (conta) apaga todas as chaves `imbutanta:quiz:*` antes de encerrar a sessão.

## Gestão: cartão "Quiz" (`/estudos/gerenciar/[id]`)

Mostra o **estado** (ícone + texto: "Sem quiz", "Rascunho", "Publicado"), a quantidade de perguntas e a ação **Adicionar quiz** ou
**Editar quiz**. Com quiz publicado, mostra também o **resumo** (abaixo) e o link **Prévia**.

## Editor (`/estudos/gerenciar/[id]/quiz`)

Componente de cliente; carrega por `ler_quiz_para_edicao`. Estado do quiz no topo (**Rascunho** / **Publicado**) e, abaixo, a lista de
perguntas, cada uma em um cartão numerado:

- **Enunciado** (campo de texto de várias linhas, contador "0/300"); **Alternativas** (de 2 a 5, cada uma com campo e contador
  "0/150", botão de opção **"Esta é a correta"**, **Subir**, **Descer** e **Remover**); **Adicionar alternativa** (some em 5);
  **Explicação (opcional)** (contador "0/500"); botões da pergunta **Subir pergunta**, **Descer pergunta** e **Remover pergunta**
  (com confirmação se já tem texto). A primeira não oferece "subir" e a última não oferece "descer".
- **Adicionar pergunta** (some em 20, com a mensagem do limite). Novo quiz já nasce com **uma pergunta de duas alternativas**.
- Rótulos **sempre visíveis** (não só placeholder); erros **junto do campo** e resumidos no topo ("Pergunta 3: falta o
  enunciado"), com links para o campo.
- Lembrete curto: "Evite dados pessoais de membros nos textos." e (RF-036) "O quiz não mostra quem acertou ou errou. O resumo só
  aparece quando ao menos 3 pessoas responderam."
- **Salvar rascunho**: chama `salvarQuiz`. Em falha, **tudo continua na tela** e a mensagem explica o que fazer (tentar de novo,
  verificar a conexão). **Aviso ao sair** com alterações não salvas (reaproveita `AvisoSair`).
- **Publicar**: salva e depois publica; se a validação falha, a tela mostra o campo exato e **nada** é publicado. Se o ministério está
  desativado: "O ministério está desativado; reative-o para publicar o quiz."
- **Quiz publicado**: os campos ficam **só leitura**, com a faixa "Para editar, volte o quiz a rascunho." e o botão **Voltar a
  rascunho**, que abre uma confirmação: "As pontuações já guardadas continuam registradas, mas podem não corresponder às perguntas
  novas. Quem estiver respondendo agora terá o envio recusado e poderá recomeçar." **Voltar a rascunho** / **Cancelar**.
- **Prévia**: botão que abre `…/quiz/previa` (exige o quiz **salvo**; com alterações não salvas, a tela avisa e oferece salvar antes).
- **Excluir quiz**: confirmação com texto fixo: "Excluir o quiz apaga também os resultados de todas as pessoas. Isso não pode ser
  desfeito." **Excluir quiz** / **Cancelar**. Depois, volta ao cartão "Quiz" do estudo, sem quiz.

**Resumo** (no cartão e no editor): "**N pessoas responderam**; média de **P%** de acertos", ou, com menos de 3 pessoas, **somente**
"**Poucas respostas ainda**". Sem lista, sem datas, sem nomes.

## Prévia (`…/quiz/previa`)

Mesmos componentes do leitor (`QuizResponder`, `ResultadoQuiz`) com `modo="previa"`: faixa fixa "Prévia: esta tentativa não é
contada" e correção via `corrigir_previa_quiz`. As respostas da prévia **não** vão para o `localStorage`. Botão **Voltar a editar**.

## Ações do servidor

| Ação | Arquivo | Faz |
|------|---------|-----|
| `enviarTentativa(quizId, versao, tentativaId, respostas)` | `src/app/(app)/estudos/[id]/quiz/acoes.ts` | Valida a forma (Zod) e chama `enviar_tentativa_quiz`; devolve `{ ok, resultado }` ou `{ ok: false, codigo, mensagem }` |
| `corrigirPrevia(estudoId, respostas)` | `src/app/(app)/estudos/gerenciar/[id]/quiz/acoes.ts` | `corrigir_previa_quiz` |
| `salvarQuiz(estudoId, perguntas)` | idem | `salvar_quiz` |
| `mudarEstadoQuiz(estudoId, acao)` (`publicar` \| `despublicar`) | idem | `publicar_quiz` / `despublicar_quiz` |
| `excluirQuiz(estudoId)` | idem | `excluir_quiz` |

Todas usam `resultado-acao.ts` (padrão da 010: o servidor devolve sempre um resultado tipado, nunca lança para a tela).

## Mensagens (pt-BR, em `src/lib/quiz/erros.ts`)

| Código | Mensagem |
|--------|----------|
| `quiz_mudou` | Este quiz foi alterado enquanto você respondia. Suas respostas não foram contadas. Você pode começar de novo. |
| `sem_permissao` (ao enviar) | Você não tem mais acesso a este estudo. Suas respostas não foram guardadas. |
| `quiz_publicado` | Volte o quiz a rascunho para editar as perguntas. |
| `quiz_invalido` | Pergunta N: _campo_ (ver "Editor") |
| `limite_perguntas` | Um quiz pode ter no máximo 20 perguntas. |
| `limite_alternativas` | Cada pergunta pode ter no máximo 5 alternativas. |
| `texto_muito_longo` | O texto passou do tamanho máximo (campo e limite informados). |
| `respostas_incompletas` | Faltam responder as perguntas N. |
| `ministerio_inativo` | O ministério está desativado; reative-o para publicar o quiz. |
| falha de conexão | Não foi possível enviar agora. Suas respostas continuam aqui; toque em "Tentar de novo". |
