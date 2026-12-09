# Relatório final — Quiz com imagens (016)

## Verificações

| Verificação | Resultado |
|---|---|
| `npm run lint` / `npx tsc --noEmit` | sem erros nem avisos |
| `npm test` (Vitest) | 1316 testes verdes |
| `npm run test:db` (pgTAP, banco recém-zerado) | verde, incluindo 141 a 146 e o 106 ajustado (7 tabelas) |
| `npm run test:integracao` | 391 testes verdes (inclui `quiz-imagens-acesso-api`) |
| e2e (suíte inteira: 494 verdes) | os vermelhos restantes (`estudos-video`, `estudos-privacidade`, `avisos-aparelho`) dependem das variáveis do YouTube falso e do enviador de teste, que o servidor de desenvolvimento já aberto na máquina não tinha; nenhum toca no quiz |
| `npm run build` | compilou sem erro |

Observação: os testes 141 e 146 contam as imagens da tabela inteira; depois de rodar os e2e no mesmo banco local é preciso `npx supabase db reset` antes do `test:db` (na CI o banco nasce limpo).

## Sabotagens (T029), aplicadas à mão no banco local e revertidas

| # | Sabotagem | Pego por |
|---|---|---|
| S1 | `select (criado_em)` para `authenticated` | 141 teste 13 |
| S2 | política de `imagens_quiz` com `using (true)` | 141 testes 3 a 12 |
| S3 | `salvar_quiz` sem a recusa de quiz publicado | 142 teste 38 |
| S4 | `ler_imagem_quiz` lendo `gabaritos_quiz` | 141/144 (permissão negada, testes 2 a 8) |
| S5 | `salvar_quiz` sem apagar as imagens não citadas | 142 testes 12, 13, 23 a 25, 34, 37 |

## Decisões e correções de documentação

- **Estudo arquivado**: as imagens seguem a regra das perguntas (continuam visíveis a quem lê o quiz publicado); registrado na especificação.
- **Teto do arquivo**: 10 MB antes da redução (o mesmo das fotos dos estudos), e não 5 MB como estava na premissa.
- `leitura` e `miniatura` têm permissão de coluna (a RLS os protege); só `criado_em` é negado. Documentos e matriz (S1) corrigidos.
- Bug achado pelo e2e: imagem que falha **antes** de a página hidratar nunca mostrava a descrição; corrigido em `ImagemQuiz.tsx`.
- No computador a pergunta com imagem usa duas colunas (imagem à esquerda, alternativas à direita) para caber sem rolagem.

## Privacidade

`imagens_quiz` entra em `SEM_DADOS_PESSOAIS`; `imagens_pendentes_quiz` no registro com `criado_por` classificado como temporário. "Meus dados" não mudou.
