# Contrato: rotas e ações — Quiz com Imagens

## Rota de arquivo (nova)
`GET /estudos/[id]/quiz/imagem/[imagemId]?t=leitura|miniatura` (`src/app/(app)/estudos/[id]/quiz/imagem/[imagemId]/route.ts`)
- 200: `image/jpeg`, `Cache-Control: private, max-age=31536000, immutable`, `X-Content-Type-Options: nosniff`.
- 404 **idêntico** (corpo `Não encontrado`, `Cache-Control: no-store`, `nosniff`) para id mal formado, `t` inválido, inexistente e sem permissão (leitor em rascunho, outro ministério, estudo arquivado). 503 só para falha técnica.
- Visitante sem login: o `proxy.ts` o manda para `/entrar` **antes** da rota, exatamente como em qualquer endereço inexistente de `/estudos/...`.

## Server Actions (gestão do quiz, `estudos/gerenciar/[id]/quiz/acoes.ts`)
- `enviarImagemQuiz(estudoId, formulario)`: campos `largura`, `altura`, `leitura`, `miniatura`; confere assinatura JPEG e tetos, chama `guardar_imagem_pendente_quiz`; devolve `{ ok: true, id }` ou `{ ok: false, erro, codigo? }`; nunca lança.
- `salvarQuiz(estudoId, perguntas)`: agora com `imagem` opcional na pergunta e nas alternativas; o resultado traz `pergunta` e `campo` quando o banco aponta (inclui `imagem` e `imagem:M`).
- `mudarEstadoQuiz` e `excluirQuiz`: sem mudança.

## Telas
Sem rota nova de tela. Ajustadas: editor do quiz, prévia, responder e resultado; consulta do leitor (`lerQuizParaResponder`) passa a trazer `imagem` por pergunta e alternativa.

## Orquestração do cliente
`salvarQuizComImagens` (`src/lib/quiz/salvar-cliente.ts`), no molde de `salvarComImagens` dos estudos: sobe as imagens locais uma por vez, troca os ids locais pelos do servidor e só então chama `salvarQuiz`; falha no meio não perde o que já subiu (`enviadas`) nem o que foi escrito.
