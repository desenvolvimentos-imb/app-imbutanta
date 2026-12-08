# Plano de Implementação: Quiz com Imagens nas Perguntas

**Branch**: `016-quiz-com-imagens` | **Data**: 2026-12-08 | **Status**: Planejada | **Spec**: [spec.md](spec.md)

**Entrada**: Especificação em `specs/016-quiz-com-imagens/spec.md`

## Resumo

Décima sexta funcionalidade do app IM Butantã: quem gerencia um quiz em rascunho acrescenta **uma imagem à pergunta e uma a cada
alternativa** (sempre com **descrição** obrigatória), e o leitor responde olhando para elas no celular ou no computador, com ampliação,
carregamento depois do texto e descrição no lugar quando a imagem falha. O quiz continua sendo estudo, não prova: pontuação, explicação,
tentativas e gabarito fechado **não mudam**.

A stack **não muda** (Next.js 16 + Supabase + Vercel) e **nenhuma dependência nova** entra. A funcionalidade **reaproveita** o que a 010 e a
011 já provaram: as imagens ficam **no Postgres** (como as dos estudos, ADR 0017), o navegador **reduz** a foto antes de enviar
(`reduzirCapa`: leitura + miniatura), o envio usa uma **área de espera** e o `salvar_quiz` "tudo ou nada" move as imagens citadas, e os bytes só
saem por uma **rota de arquivo** com RLS e resposta 404 única.

> **O centro do desenho é: (1) imagens que seguem o acesso do quiz e do estudo sem criar um segundo caminho de leitura; (2) imagens de
> alternativas que não revelam a correta por nenhum meio (id, nome, ordem, tamanho, cabeçalho, resposta); (3) nada órfão ao trocar,
> remover ou excluir.** Por isso o plano trata o **sigilo do gabarito** e o **ciclo de vida das imagens** como risco principal.

Pontos centrais (detalhes em [research.md](research.md)):

- **Uma tabela nova de imagens** `imagens_quiz` (D1, D2), ligada ao **quiz** por chave estrangeira com `on delete cascade` e à pergunta/alternativa **só por id**
  (o `salvar_quiz` apaga e regrava as perguntas, então uma chave estrangeira para elas levaria as imagens junto).
- **Nada é escrito direto** (D3): envio para a área de espera (`guardar_imagem_pendente_quiz`, só quem gerencia) e gravação **dentro do `salvar_quiz`**, que já recusa
  quiz publicado (RF-008 vale também por acesso direto ao servidor).
- **Leitura por duas portas fechadas** (D4, D5): metadados (sem bytes) por permissão de coluna e RLS herdada de `quizzes`; bytes por `ler_imagem_quiz`
  (`security invoker`, nulo para tudo que não pode) e a rota `/estudos/[id]/quiz/imagem/[imagemId]`.
- **Sem pista do gabarito** (D6): ids aleatórios, mesma redução para todas, mesmo cabeçalho, metadados idênticos em forma, nenhuma função de imagem toca em `gabaritos_quiz`;
  teste de varredura compara a correta com as demais.
- **Ciclo de vida** (D7): trocar/remover = `salvar_quiz` apaga o que não é mais citado; excluir pergunta, quiz ou estudo apaga por cascata; envios nunca salvos somem em 24 h.
- **Leitor** (D8 a D10): `ImagemQuiz` com espaço reservado (largura × altura), falha com descrição e "Tentar de novo", ampliação em `<dialog>` nativo; alternativas
  com área de toque inteira e botão de ampliar **irmão** (não filho) do rótulo; só a imagem da pergunta atual e a da seguinte são pedidas.
- **Privacidade** (D11): nada novo sobre pessoas; as duas tabelas entram no registro (a pendente guarda só `criado_por` temporário, como a dos estudos).
- **Prova do acesso em três camadas** (pgTAP, API, e2e) a partir dos **mesmos 13 papéis** da 010/011, mais regras **I1 a I14** e **5 sabotagens**
  ([contracts/matriz-permissoes.md](contracts/matriz-permissoes.md)).

## Contexto Técnico

**Linguagem/Versão**: TypeScript 5.x em Node.js 22 LTS; SQL (Postgres 17 do Supabase), igual às anteriores

**Dependências principais**: as da 001 a 015. **Nenhuma dependência nova**: redução da imagem no navegador pelo que já existe
(`src/lib/informativos/imagem.ts`), ampliação com `<dialog>` nativo, carregamento com `<img>` e `new Image()`.

**Armazenamento**: Supabase Postgres: 2 tabelas novas (`imagens_quiz`, `imagens_pendentes_quiz`), 3 funções novas
(`guardar_imagem_pendente_quiz`, `ler_imagem_quiz`, ajuste interno de limpeza) e **3 funções existentes redefinidas por migração nova**
(`salvar_quiz`, `ler_quiz_para_edicao`, `validar_quiz_para_publicar`) (ver [data-model.md](data-model.md)). Nada em Storage, nada em disco.

**Testes**: Vitest (editor puro, validação, limites, salvar com imagens, erros), pgTAP via `supabase test db` (141 a 146: tabelas e acesso, salvar, publicar,
ciclo de vida, sem pista do gabarito), Vitest com sessões reais (acesso pela rota e pela API, igualdade das respostas), Playwright (editar, responder, ampliar, falha da imagem,
teclado, celular emulado, axe).

**Plataforma alvo**: navegadores móveis modernos e desktop; PWA

**Tipo de projeto**: aplicação web única (Next.js com o Supabase como backend)

**Metas de desempenho** (CS-004, CS-009): enunciado e alternativas utilizáveis sem esperar imagem; a abertura de uma pergunta com imagem não passa de **+10%** da
sem imagem; imagem de pergunta ≤ ~200 KB (teto 500 KB) e miniatura de alternativa ≤ ~40 KB (teto 60 KB); só as imagens da pergunta atual e da seguinte são pedidas.

**Restrições**: custo zero; pt-BR; WCAG AA; mobile-first (360 px sem rolagem lateral); dados mínimos (nada novo sobre pessoas); gabarito nunca antes do envio;
nenhuma migração existente editada.

**Escala/Escopo**: no máximo **30 imagens por quiz** (premissa da spec), 20 perguntas × (1 + 5) possíveis, 1 por pergunta e 1 por alternativa; 0 telas novas, 3 componentes
novos (`ImagemQuiz`, `CampoImagemQuiz`, ampliação), 1 rota de arquivo nova, editor, responder e resultado ajustados.

### Limites gratuitos e o que acontece ao ultrapassar (constituição VI)

Nenhum serviço novo. Os limites da 001 continuam valendo.

| Serviço | Limite relevante | Impacto desta funcionalidade |
|---------|------------------|------------------------------|
| Supabase Postgres (500 MB) | espaço do banco | Cada imagem ≈ **200 KB** (leitura) + **≈ 40 KB** (miniatura) ≈ 240 KB; teto 560 KB. Pior caso por quiz: 30 imagens ≈ **7 MB** (teto ≈ 17 MB). Estimativa exagerada: 40 quizzes por ano × 15 imagens ≈ **150 MB por ano**; o esperado, com poucos quizzes com imagem, é **< 30 MB por ano**. O alerta de ~300 MB da 010 (plano B: mover para Storage) continua sendo o gatilho; conferir "Uso do banco" na revisão trimestral. Ao estourar, o Supabase pausa escritas |
| Supabase (saída, 5 GB/mês) | banda | 300 pessoas × 3 aberturas × ~6 imagens × 200 KB ≈ 1 GB/mês no **pior** cenário, **bem abaixo** de 5 GB; o cache privado e imutável do navegador evita repetir. Só 2 imagens (atual e próxima) por vez |
| Vercel Hobby | tempo das funções | A rota de imagem faz uma chamada ao banco (~50 ms) por imagem; sem processamento |
| Navegador | memória | Imagens ≤ 1280 px; nada guardado em `localStorage` (as respostas continuam só com ids) |

## Verificação da Constituição

*Portão: deve passar antes da Fase 0. Reavaliado após o design da Fase 1.*

| Princípio | Avaliação | Como o plano atende |
|-----------|-----------|---------------------|
| I. Mobile-first, PWA, pt-BR, WCAG AA | ✅ | Imagem na largura da tela no celular, tamanho de leitura no computador (sem esticar); espaço reservado (sem "pulo"); descrição como texto alternativo e no lugar da imagem que falha; alvo de toque da alternativa inteira (≥ 44 px) com ampliar em botão separado; `<dialog>` com foco preso, Esc e retorno ao ponto de origem; correta por **símbolo + texto + cor**; teste axe e só teclado |
| II. Simplicidade e YAGNI | ✅ | Sem dependência nova, sem serviço novo, **reaproveita** redução, área de espera e rota de arquivo da 010; sem edição de imagem, sem banco de imagens, sem vídeo/áudio, sem imagem na explicação |
| III. Robustez onde importa | ✅ | Gravação **atômica** dentro de `salvar_quiz`; imagem recusada sem perder o texto; falha explicada; limites **no banco** e na tela; nada órfão (cascata + limpeza do que não é mais citado + pendentes de 24 h) |
| IV. Testes automatizados | ✅ | **Quiz é área obrigatória.** Matriz de acesso para imagens (13 papéis × estados do quiz e do estudo), regras **I1 a I14**, **5 sabotagens**, teste de **igualdade das respostas** (correta × demais, inexistente × proibida), os testes atuais do quiz sem alteração |
| V. Privacidade/LGPD | ✅ | **Nada novo sobre pessoas**: sem coluna ligada ao leitor; a tabela pendente guarda `criado_por` temporário (24 h), classificado como a dos estudos; aviso na tela de envio sobre fotos de pessoas e crianças; registro de dados pessoais e "Meus dados" sem mudança além de **classificar as 2 tabelas novas** (teste automático) |
| VI. Custo zero | ✅ | Nenhum serviço novo; consumo estimado na tabela acima, com o gatilho já existente |
| VII. Documentação pt-BR | ✅ | ADR 0025 (imagens do quiz no banco, sem pista do gabarito, ciclo de vida); `docs/estrutura.md` e a matriz de permissões do quiz atualizados; comentários com o porquê |
| Migrações automatizadas (constituição 1.3.0) | ✅ | 4 migrações novas pelo workflow `migracoes.yml`; **nenhuma existente é editada**; as 3 funções redefinidas usam `create or replace` em migração nova e **aceitam o formato antigo** (compatível com o código anterior) |
| Fluxo de branches | ✅ | A 015 já foi mesclada em `develop` (PR #30, conferido em 2026-12-08). A branch `016-quiz-com-imagens` saiu de `origin/develop`. Nada em `main` |
| Fluxo Spec Kit | ✅ | specify → **plan** (este) → tasks → analyze → implement → converge → PR |

**Resultado do portão**: aprovado, sem violações e sem pontos abertos.

**Reavaliação pós-design (Fase 1)**: mantida a aprovação. O ponto de maior risco é **R1 (pista do gabarito pela imagem)** e **R2 (imagem órfã ou
visível depois de o quiz voltar a rascunho)**, ambos com teste dedicado. A única peça fora do padrão é a ligação **só por id** (sem chave estrangeira) entre
imagem e pergunta/alternativa, justificada em "Complexidade".

## Estratégia de testes

Conceitos (para o mantenedor que está aprendendo, constituição IV), os mesmos da 011:

- **pgTAP** testa dentro do banco **como cada pessoa** (papel e JWT do ator), nunca como dono do banco.
- **RLS não dá erro, ela some com as linhas**: cada negação tem **controle positivo** (quem pode vê a linha), senão "não vi nada" poderia ser "o teste quebrou".
- **Teste do teste (sabotagem)**: estragar de propósito a regra (5 sabotagens, §6 da matriz) e ver o teste **ficar vermelho**.
- **Teste de igualdade**: duas chamadas diferentes (imagem proibida × inexistente; alternativa correta × errada) devem devolver **a mesma forma e os mesmos cabeçalhos**;
  é assim que se prova que a resposta "não conta nada".
- **Os testes atuais do quiz rodam sem alteração** (CS-007): a continuidade é a primeira prova.

Camadas: unitários (`tests/unit/quiz-imagens-*.test.ts`), banco (`supabase/tests/141…146`), API/rota (`tests/integration/quiz-imagens-*.test.ts`),
ponta a ponta (`tests/e2e/quiz-imagens-*.spec.ts`).

## Complexidade e riscos

| Risco | Como é tratado |
|-------|----------------|
| **R1** A imagem de uma alternativa revela a correta (id, ordem, tamanho, nome, cabeçalho, resposta, ou uma função que cruza `gabaritos_quiz`) | Ids aleatórios do banco; mesma redução para todas; metadados sem campo de gabarito; nenhuma função de imagem lê `gabaritos_quiz`; teste de igualdade e varredura da definição das funções (I8 a I10, S4) |
| **R2** Imagem visível a quem não deve (rascunho, outro ministério, estudo arquivado, visitante) ou que sobra depois de excluir | Mesma RLS de `quizzes` (que herda a de `estudos`); 404 único; cascata e limpeza no `salvar_quiz`; testes I1 a I7, I11 |
| **R3** O front e o banco discordam dos limites | `limites.ts` espelha o banco e o teste `limites-quiz` confere os dois lados |
| **R4** `salvar_quiz` regrava as perguntas e perderia as imagens | Ligação só por id e `salvar_quiz` cita explicitamente o que mantém; teste "salvar sem mexer na imagem não a perde" (I12) |
| **R5** Peso: imagens atrasam a pergunta | Redução obrigatória, espaço reservado, só atual + próxima, cache imutável; medição no teste de desempenho do quiz (CS-009) |
| Peça fora do padrão: imagem ligada à pergunta/alternativa **sem chave estrangeira** | Necessário porque `salvar_quiz` apaga e regrava as perguntas na mesma transação; a coerência é garantida dentro da função e o quiz é a âncora da cascata |
