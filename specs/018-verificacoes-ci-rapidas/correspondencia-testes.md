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

(Preenchida durante a primeira execução em fragmentos: cada teste que dependia de ordem ou de dados de outro arquivo, e a correção.)

## 4. Instáveis

(Lista de testes que falharam e passaram na repetição, com a correção ou o isolamento.)
