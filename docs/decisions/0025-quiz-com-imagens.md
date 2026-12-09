# 0025 — Quiz com imagens nas perguntas e alternativas

- **Data**: 2026-12-10
- **Situação**: Aceita
- **Origem**: plano de `016-quiz-com-imagens` ([research](../../specs/016-quiz-com-imagens/research.md))

## Contexto

Quem gerencia um quiz precisava mostrar um mapa, um quadro ou uma foto junto da pergunta e, às vezes, em cada alternativa. As imagens não podem revelar o gabarito, seguem o acesso do
estudo e do quiz, não podem deixar lixo e não podem pesar na abertura da pergunta. O projeto já guarda as imagens dos estudos no banco (ADR 0017) e não tem outro armazenamento.

## Decisão

1. **Imagens no banco, como as dos estudos**: tabela `imagens_quiz` com `leitura` (JPEG até 500 KB) e `miniatura` (até 60 KB), reduzidas no navegador (`reduzirCapa`). Sem serviço novo nem custo.
2. **Ligação só por id**: `pergunta_id` e `alternativa_id` sem chave estrangeira, porque `salvar_quiz` recria perguntas e alternativas a cada salvamento. As imagens do quiz somem junto com o quiz
   (`on delete cascade`) e `salvar_quiz` apaga as que o novo quiz não cita: nada fica órfão.
3. **Caminho de escrita único**: o navegador envia cada imagem para uma área de espera (`imagens_pendentes_quiz`, 24 h, 50 por pessoa, limpeza automática); `salvar_quiz` move as citadas. Assim o
   quiz publicado recusa mudança de imagem pela mesma regra que já recusa mudança de pergunta, inclusive por acesso direto ao servidor.
4. **Leitura em duas portas**: metadados por permissão de coluna e RLS herdada de `quizzes` (só `criado_em` é negado); bytes pela rota `/estudos/[id]/quiz/imagem/[imagemId]`, que chama
   `ler_imagem_quiz` (`security invoker`). Qualquer negativa devolve o **mesmo 404** de uma imagem inexistente; falha técnica devolve 503.
5. **Sem pista do gabarito**: id aleatório, a mesma redução para todas, a mesma forma de metadados; nenhuma função de imagem lê `gabaritos_quiz`; a data de criação não é concedida.
6. **Descrição obrigatória** (1 a 150 caracteres, sem contar espaços nas pontas), conferida na tela, no `salvar_quiz` e na publicação, com pergunta e campo (`imagem`, `imagem:M`) na mensagem.
7. **Limites**: 10 MB por arquivo escolhido, 30 imagens por quiz, uma por pergunta e uma por alternativa. Aviso na tela de envio sobre fotos de pessoas.
8. **Leitor**: espaço reservado por `aspect-ratio`; falha mostra a descrição com "Tentar carregar de novo"; ampliação em `<dialog>` nativo, sem desmontar a pergunta (a resposta fica); ampliar a imagem
   de uma alternativa é um botão irmão do rótulo, nunca dentro dele; só a pergunta da tela e a seguinte pedem imagem.
9. **Nada novo sobre pessoas**: as tabelas entram no registro de dados pessoais (`imagens_quiz` sem dados; `imagens_pendentes_quiz` com `criado_por` classificado como temporário).

## Alternativas descartadas

- **Supabase Storage**: serviço e políticas novas, URLs assinadas e limpeza própria, sem ganho para 30 imagens pequenas por quiz.
- **Chave estrangeira para pergunta/alternativa**: `salvar_quiz` apaga e recria as linhas; a chave derrubaria as imagens a cada salvamento.
- **Envio das imagens junto do salvamento**: estouraria o limite de corpo da requisição.

## Consequências

- Cada gravação de quiz ainda manda só texto e ids; as imagens sobem uma por chamada.
- Quem editar `salvar_quiz` precisa manter o trecho que apaga as imagens não citadas (sabotagem S5 da matriz).
- Objeto novo que leia imagens ou gabarito exige teste novo na varredura do pgTAP 145.
