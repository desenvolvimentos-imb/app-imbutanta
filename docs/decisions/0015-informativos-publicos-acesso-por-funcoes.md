# 0015 — Informativos públicos: o visitante lê por funções, sem nenhuma permissão de tabela

- **Data**: 2026-12-03
- **Situação**: Aceita e implementada
- **Origem**: plano de `008-pagina-publica-informativos` ([research](../../specs/008-pagina-publica-informativos/research.md), [contrato do banco](../../specs/008-pagina-publica-informativos/contracts/banco-rpc.md), [matriz de acesso](../../specs/008-pagina-publica-informativos/contracts/matriz-acesso-publico.md))

## Contexto

Qualquer pessoa, sem conta, precisa ler os informativos **gerais, publicados, marcados como "público" e dentro da
validade**, por um link permanente com prévia em aplicativos de mensagem. A exigência de segurança é que a regra de
acesso do visitante seja **a mais restrita possível** e **não abra leitura geral nas tabelas existentes**. A retirada
(desmarcar, arquivar, vencer, excluir) tem de valer em **até 5 minutos**, na página, no link e na imagem.

## Decisão

1. **O visitante (`anon`) não recebe permissão em tabela nenhuma.** Ele só executa **3 funções** `security definer`
   (com `search_path = public`, só leitura): `listar_informativos_publicos`, `ler_informativo_publico` e
   `ler_imagem_informativo_publica`. Cada uma devolve **só as colunas** que a página mostra (nada de ministério,
   situação, validade, fixado, marcação "público" nem autor). Em qualquer caso "não público" devolvem **zero linhas ou
   nulo**, nunca erro: "não existe" e "não é público" ficam indistinguíveis.
2. **Uma regra única**, na função interna `informativo_esta_publico` (geral **e** público **e** situação efetiva
   "publicado"), chamada por dentro das três. **Ninguém a executa de fora**. A validade vence sozinha, sem tarefa
   agendada, porque a situação efetiva compara com a data de hoje a cada consulta.
3. **Permissão padrão do Supabase revogada.** Toda função nova nasce executável por `public`, `anon` e
   `authenticated`; cada migração faz `revoke all ... from public, anon, authenticated` e só depois o `grant` das três.
4. **A fotografia de privilégios** (`supabase/tests/095_anon_acesso_minimo.test.sql`) lê o catálogo e afirma **o que
   o visitante PODE**: nenhuma tabela ou visão com `select`, só as 4 colunas de `ministerios` da 002, nenhuma
   escrita e **exatamente** a lista de funções executáveis (as 13 de antes, que são gatilhos e utilitários, mais as 3).
   Uma porta nova quebra o teste e obriga a decidir de propósito.
5. **Cliente sem sessão e proxy sem renovar sessão.** As páginas públicas usam um cliente do Supabase **sem cookies**
   (`criarClienteAnonimo`): quem está logado vê a página como visitante (o banco responde ao papel `anon`). O
   `proxy.ts` deixa passar `/informativos-publicos*` **sem** renovar sessão (evita uma ida ao serviço de login por
   requisição e impede `Set-Cookie`, que impediria o cache da imagem).
6. **Páginas dinâmicas, sem Cache Components, `revalidate`, `use cache` nem `unstable_cache`.** A única cópia guardada é
   a da **imagem** na rede de distribuição: `Cache-Control: public, max-age=60, s-maxage=240` (4 min na CDN + 1 min
   no navegador = **5 min**, o teto de RF-015). Um teste (`sem-cache-publico`) impede que alguém introduza cache nas
   páginas, ou um `loading.tsx` em `[id]` (que mandaria o 404 como 200).
7. **O link permanente é o `id` do informativo** (UUID, `/informativos-publicos/<id>`). Voltar a publicar o mesmo
   informativo volta ao mesmo link. **Uma só cara** para tudo que não é público (HTTP 404 + "Informativo não
   disponível", inclusive `id` mal formado), com o mesmo HTML.
8. **Imagem em binário**: o PostgREST só entrega os bytes crus (`Accept: application/octet-stream`) quando a função
   devolve um **domínio** chamado `"application/octet-stream"` (apelido de `bytea`); com `bytea` puro a resposta é 406.
   A aplicação chama a API por `fetch` direto (o `supabase-js` leria o corpo como texto, estragando o binário).

## Consequências

- Mesmo que uma tela esqueça um filtro, o banco não entrega nada além do contrato.
- Os informativos já publicados e marcados como "público" **passam a aparecer na internet** ao subir esta
  funcionalidade; a administração deve revisá-los antes (checklist de release do PR).
- O aviso ao marcar "público" agora diz que o conteúdo fica visível **na internet, a qualquer pessoa**.
- **Limites de uso** (plano gratuito do Supabase e da Vercel): a lista e o link não têm cache, então cada visita lê
  o banco. A imagem tem cache de 4 minutos na rede. Anotar um **alerta mensal** para olhar o Egress do Supabase e a
  banda da Vercel; agir se passar de ~2,5 GB.
- **A alavanca, se o plano gratuito apertar**: aumentar o `s-maxage` da imagem e/ou dar cache às páginas. Isso
  **muda o RF-015** (a retirada deixaria de ser de 5 minutos), portanto é **decisão do administrador**, não um ajuste.

## Alternativas descartadas

- **Política de RLS para `anon` nas tabelas**: abre leitura nas tabelas existentes (exatamente o que se proibiu) e
  depende de acertar o filtro em cada tabela; funções devolvem só o contrato.
- **Visão pública**: ainda é uma porta de leitura em objeto de tabela; o `select` precisa de permissão e some a
  vantagem de "nenhuma permissão de tabela".
- **Cache das páginas (`revalidate`, Cache Components)**: ganha desempenho, mas a retirada passaria a depender do
  tempo do cache em vários níveis, e o 404 de "não disponível" ficaria difícil de garantir.
- **Servir a imagem do Supabase Storage público**: o endereço é adivinhável e a retirada exigiria apagar o arquivo.
- **Slug no link**: quebraria ao editar o título; o `id` é permanente.
