# 0013 — Informativos: acesso por linha com RLS, uma função única e três camadas de teste

- **Data**: 2026-12-02
- **Situação**: Aceita e implementada
- **Origem**: plano de `007-informativos-igreja-ministerios` ([research](../../specs/007-informativos-igreja-ministerios/research.md), decisões 1, 2, 3 e 11)

## Contexto

A funcionalidade 007 é a primeira em que **a mesma tabela** mostra linhas diferentes a pessoas diferentes:
informativo geral ou de um ministério, e leitor comum ou líder do ministério. Quem sai do ministério deve
deixar de ver os informativos dele na hora, e quem entra deve passar a ver. Rascunhos só existem para quem
gere. Um esquecimento em qualquer consulta vazaria informativo de ministério alheio.

## Decisão

1. **RLS na própria tabela** `informativos`, e a regra "quem pode ler esta linha" escrita **uma vez**, na
   função `pode_ler_informativo(ministerio_id, situacao)`. Ela serve à política da tabela e à da tabela de
   imagens (a imagem é visível se, e só se, o informativo for). A regra em português: conta não aprovada ou
   visitante, nada; administrador, tudo; rascunho, só o líder válido do ministério; publicado e arquivado, o
   geral para toda conta aprovada e o de ministério para quem participa dele **hoje** (a função consulta a
   participação na hora: não há cache nem cópia).
2. **Escrita só por funções `security definer`** (criar, editar, publicar, arquivar, excluir, imagem), que
   conferem a permissão com `pode_gerir_informativo` **antes** de qualquer trava ou leitura e devolvem códigos
   de erro estáveis (`sem_permissao`, `nao_encontrado` só para o administrador, `limite_fixados`...). Nenhuma
   permissão de `insert`, `update` ou `delete` direto.
3. **O app lê por uma visão** `informativos_leitura` com `security_invoker = true`, que roda com os direitos de
   quem consulta (a RLS continua valendo por baixo) e acrescenta `situacao_efetiva`, `novo`, `trecho` e
   `ministerio_nome`. As colunas `publico` e `criado_por` ficam **fora** da permissão de leitura: só a função
   de gestão (`ler_informativo_gestao`) as devolve, e só a quem gere.
4. **Situação efetiva calculada**: publicado com validade vencida vale como arquivado, sem tarefa agendada
   (relógio único `agora_sp()`, ADR 0007). Já **desativar o ministério grava** `arquivado` (o contrário
   republicaria tudo ao reativar).
5. **Três camadas de teste da mesma matriz de 13 papéis** ([matriz](../../specs/007-informativos-igreja-ministerios/contracts/matriz-permissoes.md)):
   pgTAP com o papel e o JWT de cada ator (nunca como dono do banco, que ignora a RLS), integração pela API
   pública com sessões reais e telas no celular. A matriz inclui o membro de fora, o líder de outro ministério,
   o ex-participante e a conta pendente.

## Consequências

- A RLS **não dá erro**: ela some com as linhas. Para a leitura o teste compara um mapa de quem vê (✓) e quem
  não vê (✗); para a escrita compara o erro devolvido.
- A "prova do teste" foi feita por sabotagem (T076): tornar `pode_ler_informativo` ou `pode_gerir_informativo`
  sempre verdadeiras, ou tirar a checagem de conta aprovada, deixa vermelhos os testes que deveriam (ver as
  Notas de implementação em `tasks.md`).
- Teste de acesso novo deve entrar na matriz, não ao lado dela.
- Não há dado pessoal nos informativos (ao contrário de disponibilidade, ADR 0006), por isso a tabela pode ser
  lida direto por política em vez de ficar fechada.

## Alternativas descartadas

- Funções `security definer` de leitura (padrão da 004): repetem a regra em cada função; um esquecimento vaza.
- Filtro só no aplicativo: viola a constituição V (regras no servidor) e o requisito de acesso por endereço direto.
- Lista de "quem pode ler" por informativo: ficaria desatualizada ao entrar ou sair do ministério.
- Visão sem `security_invoker`: executa como dono e anula a RLS.
