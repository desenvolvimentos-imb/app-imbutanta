# Guia de Execução e Validação: Informativos da Igreja e dos Ministérios

Como preparar o ambiente e provar que a funcionalidade funciona de ponta a ponta. Dados e contratos:
[data-model.md](data-model.md) e [contracts/](contracts/). A preparação (Node, Docker, Supabase local,
`.env.local`) é a mesma da 001 a 006: [001](../001-login-papeis-acesso/quickstart.md),
[003](../003-escalas-ministerios/quickstart.md). Os comandos exatos podem ser ajustados na implementação
(`/speckit-implement`).

## 1. Rodar localmente

```bash
npm install
npx supabase start     # sobe Postgres, Auth e a caixa de emails local
npx supabase db reset  # aplica TODAS as migrações (001 a 007) e o seed.sql
npm run dev             # http://localhost:3000
```

O `seed.sql` mantém as contas de teste da 001 a 006 (senha `Senha1234`, só ambiente local) e acrescenta, com
**conteúdo fictício** (repositório público, ADR 0010): um informativo **geral** publicado e fixado, um geral
publicado comum, um do **Louvor** publicado, um **rascunho** do Louvor e um **arquivado** da Recepção. Contas
úteis: `admin@teste.local` (vê e gere tudo), `lider@teste.local` (líder do Louvor), `membro@teste.local`
(participante do Louvor), `pendente@teste.local` (conta pendente).

## 2. Testes automatizados

```bash
npm run lint
npm run typecheck
npm test                # Vitest: texto formatado, limpeza, trecho, validação, imagem, mensagens, rotas
npx supabase test db    # pgTAP: matriz de permissões (077 a 091) e regras do banco
npm run test:integracao # Vitest com sessões reais: acesso pela API (13 papéis) e fixados simultâneos
npm run test:e2e        # Playwright em tela de celular, com email e senha
```

Resultado esperado: tudo verde. O CI roda o mesmo conjunto a cada PR. **Antes do PR**, faça o **teste do
teste** descrito em [matriz-permissoes.md §8](contracts/matriz-permissoes.md): quebre de propósito
`pode_ler_informativo` (devolver `true`) e confirme que a suíte fica **vermelha**; depois desfaça e anote o
resultado na descrição do PR.

## 3. Cenários de validação (mapeados aos critérios de sucesso)

| # | Cenário | Resultado esperado | Critério |
|---|---------|--------------------|----------|
| 1 | `lider@teste.local` abre "Novo informativo", escreve título e texto com negrito e lista, anexa uma foto de celular com descrição e publica (cronometrar) | publicado em < 3 min; aparece na lista do `membro@teste.local` | CS-001, RF-008 a RF-014 |
| 2 | Anexar foto de ~8 MB | a imagem guardada tem ≤ 500 KB e continua legível; a lista usa a miniatura | CS-005, RF-011 |
| 3 | Anexar imagem e deixar a descrição em branco | recusado com mensagem clara | RF-010 |
| 4 | Colar `<script>alert(1)</script>` e `[x](javascript:alert(1))` no texto, **visualizar**, publicar e abrir como membro | nada executa; a marca e o script somem; o link vira texto | CS-004, RF-009 |
| 5 | Em `/inicio`, membro vê fixados e recentes; tocar em um item | abre o informativo completo com **1 toque** | CS-002, RF-031 |
| 6 | Membro filtra por "Gerais" e por o seu ministério | só os do filtro; "Novo" nos de ≤ 7 dias | RF-029, RF-030 |
| 7 | Administrador fixa 3 informativos gerais e tenta o 4º | recusado, aviso lista os 3 fixados; um ministério ainda aceita fixar | RF-021, RF-022 |
| 8 | Duas abas de administrador fixam o último lugar ao mesmo tempo (teste de integração) | só uma consegue | CS-006 |
| 9 | Definir validade para hoje; avançar o relógio um dia (teste de banco) | sai da lista principal, vai para "Arquivados", vaga de fixado volta | RF-016, RF-017 |
| 10 | Administrador marca "público" em um geral | aviso de visibilidade e recomendação de não incluir dados pessoais; só grava ao confirmar; leitores **não** veem a marcação | RF-023 a RF-025 |
| 11 | Líder do Louvor tenta abrir `/informativos/gerenciar/<id de um geral>` e chamar as funções de escrita por API | recusado nas duas formas | RF-005, RF-039 |
| 12 | `membro@teste.local` abre por endereço direto um informativo da Recepção, um rascunho do Louvor e a rota de imagem de ambos | "não encontrado" e 404, **igual** a um id inexistente | CS-003, RF-039 |
| 13 | `pendente@teste.local` entra no app e tenta ler informativos | nenhum; só a tela de aguardando aprovação | RF-034 |
| 14 | Remover um participante do Louvor; depois adicioná-lo de novo | perde e depois recupera o acesso aos informativos do Louvor (publicados e arquivados) | RF-033 |
| 15 | Desativar o Louvor e depois reativá-lo | publicados passam a arquivados; reativar **não** republica; só o gestor volta a publicar | RF-019 |
| 16 | Excluir um informativo publicado | pede confirmação e sugere arquivar; após confirmar, some e a imagem também | RF-018 |
| 17 | Abrir a lista com 200 informativos publicados (massa de teste) no celular emulado | utilizável em até 3 s; "Mostrar mais" carrega o resto | CS-007 |
| 18 | Verificação de acessibilidade das telas novas (axe) e navegação por teclado | sem violações; foco visível | Constituição I |

## 4. Verificação manual em celular (descrever no PR)

Constituição IV permite tela puramente visual sem teste automatizado, **desde que a verificação manual seja
descrita no PR**. Aqui as telas têm teste ponta a ponta; ainda assim conferir em um celular real: reduzir a
foto da câmera, a barra do editor (Negrito, Lista, Link), o diálogo de "público", a miniatura na lista e o
conforto de leitura do texto longo.

Registrar também no PR: o tempo do cenário 1 (CS-001), a conferência de que publicar, arquivar e excluir
aparecem ao leitor na próxima abertura ou atualização da lista (CS-008) e, com pelo menos dois líderes reais, se
publicaram o primeiro informativo sem ajuda (CS-009; métrica de uso, orienta ajustes e não bloqueia o PR).

## 5. Limites gratuitos a observar

Banco do Supabase: 500 MB. Esta funcionalidade acrescenta ~18 MB/ano (ver plano). Conferir **Uso do banco** no
painel do Supabase a cada trimestre; ao passar de ~300 MB, aplicar o plano B (mover imagens ao Storage).
