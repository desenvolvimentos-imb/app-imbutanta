# Guia de Execução e Validação: Geração Automática de Escalas do Louvor

Como preparar o ambiente e provar que a funcionalidade funciona de ponta a ponta. Dados e contratos:
[data-model.md](data-model.md), [contracts/](contracts/). A preparação (Node, Docker, Supabase local,
`.env.local`) é a mesma da 001–004:
[001](../001-login-papeis-acesso/quickstart.md), [004](../004-disponibilidade-participantes/quickstart.md).
Os comandos exatos podem ser ajustados na implementação (`/speckit-implement`).

> **Importante: dados reais nunca entram no repositório.** Tudo que está versionado usa pessoas
> fictícias ("Pessoa 01", "Família Exemplo"). A validação com a situação real de novembro acontece só
> na máquina do mantenedor (seção 4).

## 1. Rodar localmente

```bash
npm install
npx supabase start     # sobe Postgres, Auth e Mailpit locais
npx supabase db reset  # aplica TODAS as migrações (001 a 005) e o seed.sql
npm run dev             # http://localhost:3000
```

O `seed.sql` mantém as contas da 001–004 (senha `Senha1234`, só ambiente local) e acrescenta, para o
ministério "Louvor" **fictício**: cerca de 14 participantes ("Pessoa 01" a "Pessoa 14", contas
`@teste.local`) com funções, aptidões e sexo informados; um grupo "Família Exemplo"; uma dependência;
uma exceção de acúmulo; uma consulta com 4 domingos e respostas variadas (inclusive pessoas sem
resposta, uma pessoa só de Vocal 3 e uma função sem ninguém disponível em uma data); uma escala
**publicada** de exemplo e uma em **rascunho**.

## 2. Testes automatizados

```bash
npm run lint
npm run typecheck
npm test                # Vitest: motor (cenários, propriedade, determinismo, desempenho), textos, .gitignore
npm run test:integracao # Vitest com Supabase local: regras padrão do código = regras do banco; segurança da carga local
npx supabase test db    # pgTAP: acesso, privacidade, cadastros, geração atômica
npm run test:e2e        # Playwright em tela de celular, com email/senha
```

Resultado esperado: tudo verde. O CI roda o mesmo conjunto a cada PR (só com dados fictícios).

## 3. Cenários de validação (mapeados aos critérios de sucesso)

| # | Cenário | Resultado esperado | Critério |
|---|---------|--------------------|----------|
| 1 | Líder do Louvor informa o sexo de um participante; participante comum abre a lista do ministério | dado salvo e visível só ao líder/admin; participante não vê sexo em tela nenhuma | CS-008, RF-001 |
| 2 | Cadastrar grupo, dependência e exceção de acúmulo; tentar pessoa em dois grupos, dependência mútua, exceção sem aptidão | os válidos são salvos; os inválidos são recusados com mensagem clara | RF-002–004 |
| 3 | Abrir "Regras do Louvor" | todas as regras em português, separadas em obrigatórias e preferências, sem opção de editar | RF-009, RF-010 |
| 4 | Gerar as 4 datas da consulta do seed (evento "Culto", 19:00) | 4 rascunhos com as 11 vagas; em menos de 5 min no total de uso | CS-001, RF-011–014 |
| 5 | Conferir as escalas geradas contra as regras obrigatórias | só pessoas "disponíveis" e aptas; vocais = 2 mulheres + 1 homem; Vocal 3 uma vez no mês; nenhuma pessoa em duas vagas sem exceção; dependência respeitada | CS-002 |
| 6 | Gerar duas vezes seguidas com os mesmos dados (confirmando a substituição) | resultado idêntico | CS-003, RF-017 |
| 7 | Gerar com data que já tem **publicada** e outra com **rascunho** | publicada pulada com aviso; rascunho só substituído após confirmação | RF-015 |
| 8 | Ver as limitações | por data: vaga/regra e motivo concreto; toda vaga principal em aberto aparece | CS-004, RF-035 |
| 9 | Ver o relatório do mês | todos os participantes (inclusive zero), contagens corretas; quem não respondeu com o texto padrão; ninguém "disponível" descrito como indisponível | CS-005, RF-036/037 |
| 10 | Informar lista de ministros com quantidade diferente de datas | divergência mostrada; não gera até ajustar | RF-032 |
| 11 | Informar restrições do mês e depois gerar **outro** mês | restrições respeitadas no mês; ausentes no outro | RF-034 |
| 12 | Editar uma vaga e deixar uma pessoa sem a requerida; abrir a conferência | problema de dependência listado com a data | RF-042 |
| 13 | Escalar pela segunda vez uma pessoa de Vocal 3 no mês | aviso "continuar mesmo assim"; ao continuar, conferência e relatório mostram "exceção do líder" e situação "com exceções do líder" | RF-041, RF-040 |
| 14 | Corrigir a ultrapassagem e reabrir a conferência | item some; situação volta a "sem pendências" | RF-038 |
| 15 | Líder de outro ministério e participante comum tentam abrir qualquer tela nova e chamar as funções por acesso direto | barrado em todos | CS-008, RF-043/044 |
| 16 | Duas pessoas (líder e admin) geram o mesmo mês quase ao mesmo tempo | só uma ordem vale; a outra recebe "as escalas mudaram, gere de novo"; sem escalas duplicadas | caso limite |
| 17 | Gerar 5 datas com ~40 pessoas fictícias (teste de desempenho) | resultado em < 2 s no motor | CS-006 |
| 18 | Auditoria de acessibilidade (axe) e 360 px nas telas novas | sem violações AA; sem rolagem horizontal da página | CS-010 |

## 4. Teste com os dados reais de novembro (somente local)

**Quando o mantenedor precisa fornecer os dados**: **depois** que o motor e o script `louvor:local`
estiverem prontos e passando nos testes fictícios (ao fim da implementação das histórias de geração e
de preferências), e **antes** de fechar a funcionalidade. Quem estiver implementando **avisa o
mantenedor** nesse ponto; até lá, nada real é necessário e nada deve ser pedido antes.

Passo a passo (formato e checklist em [contracts/dados-locais.md](contracts/dados-locais.md)):

0. **Autorização registrada (2026-11-25)**: o assistente pode ler o arquivo e as saídas reais
   localmente, com nomes reais, para depurar o motor (não há pseudonimização); nada disso é versionado.
1. Preparar `dados-locais/2026-11.json` com o formato do exemplo fictício
   (`scripts/louvor/exemplo-ficticio.json`). A pasta `dados-locais/` está no `.gitignore`.
2. Rodar o modo 1 (motor em memória):

   ```bash
   npm run louvor:local -- dados-locais/2026-11.json
   ```

   Conferir em `dados-locais/saida/`: escalas, limitações, relatório e conferência.
3. Comparar com o que o processo atual produziu para novembro (se o mantenedor guardou o resultado em
   `dados-locais/comparacao.md`) e anotar divergências. Cada divergência é investigada: pode ser regra
   mal entendida, dado faltando ou ajuste do motor.
4. *(Opcional)* Ver nas telas: `npx supabase start` e depois

   ```bash
   npm run louvor:carregar-local -- dados-locais/2026-11.json
   ```

   O script **só funciona contra o Supabase local**; contas de mentira são criadas só no banco local.
5. Antes de qualquer commit: `git status` não pode listar nada em `dados-locais/`; nenhum PR, commit,
   captura de tela ou log versionado pode conter nomes reais. O teste do `.gitignore` roda no CI.

Ajustes que o teste real pedir no motor viram novos **testes com dados fictícios equivalentes** (o
caso, não os nomes), para ficarem protegidos no repositório sem expor ninguém.

## 5. Verificação manual (telas puramente visuais)

Conferir em celular real (Chrome Android e Safari iOS): legibilidade do resultado e do relatório em
360 px, contraste dos selos e a navegação do painel. Registrar o resultado na descrição do PR, **sem
dados reais**.
