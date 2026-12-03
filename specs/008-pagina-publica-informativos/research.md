# Pesquisa e Decisões: Página Pública de Informativos

**Data**: 2026-12-03 | **Plano**: [plan.md](plan.md) | **Spec**: [spec.md](spec.md)

Cada decisão segue o formato **Decisão / Motivo / Alternativas descartadas**. Não há marcadores
`NEEDS CLARIFICATION`: a spec já os resolveu e o Contexto Técnico do plano não deixou incógnitas. As decisões
**1, 2 e 4** são as de maior risco (o que o visitante pode ler e por quanto tempo); as demais são de apoio.

Antes de decidir, foram lidos: as migrações da 007 (`20261202120001` e `20261202120002`), a rota de imagem
autenticada da 007, o `proxy.ts`, o `next.config.ts` e a documentação do Next.js 16.4 instalada no projeto
(cache, `generateMetadata`, rotas de arquivo e *Cache Components*), como pede o `AGENTS.md`.

---

## 1. Como o visitante lê o banco: funções, e nenhuma permissão de tabela

**Decisão**: o papel do visitante (`anon`) **não recebe nenhum `select` em tabela, visão ou coluna nova**.
Ele só ganha permissão para **executar três funções** do banco, escritas como `security definer`:

| Função | O que devolve |
|--------|---------------|
| `listar_informativos_publicos(p_limite)` | itens da lista: `id`, `titulo`, `trecho`, `publicado_em`, `imagem_alt`, `imagem_versao` |
| `ler_informativo_publico(p_id)` | o informativo completo: acima mais `texto` e `editado_em`; **zero linhas** se não for público |
| `ler_imagem_informativo_publica(p_id, p_tamanho)` | os bytes da imagem; **nulo** se o informativo não for público ou não tiver imagem |

Os campos devolvidos são **exatamente os que a página exibe** (RF-003, RF-007, RF-019): não existem na resposta
`criado_por`, `ministerio_id`, `situacao`, `validade`, `fixado` nem `publico`. A tabela `informativos`, a visão
`informativos_leitura`, as políticas de RLS e a permissão por coluna da 007 **não mudam**.

**Motivo**:

- O texto de entrada pede "a regra de acesso sem login mais restrita possível" e "sem abrir leitura geral nas
  tabelas existentes". Com funções, **a lista de campos e a regra de "o que é público" ficam trancadas no
  corpo da função**: não há como o visitante pedir outra coluna, outro filtro ou outra linha.
- Elimina a classe de erro "alguém adicionou uma coluna e ela ficou legível ao visitante": coluna nova na
  tabela **não** aparece na resposta das funções.
- Combina com o histórico do projeto: as 001 a 006 leem por funções; a 007 usou RLS por precisar de acesso por
  linha para membros. O visitante, ao contrário do membro, tem **uma única regra simples** (é público ou
  não é), então a função basta.
- O teste de privilégios (decisão 13) fica **verificável por catálogo**: "o visitante executa estas
  funções e mais nada".

**Alternativas descartadas**:

- *Política de RLS para `anon` em `informativos` + `grant select (colunas)`*: abre uma tabela real ao
  visitante, protegida por uma política e por uma lista de colunas. Funciona, mas é exatamente o "leitura geral
  nas tabelas" que se quer evitar, e a próxima migração que mexer na lista de colunas pode abrir demais.
- *Visão pública (`informativos_publicos`) com permissão ao visitante*: mesmo problema, com uma camada a mais;
  além disso, uma visão com `security_invoker = false` roda como o dono do banco e ignora a RLS: um erro de
  filtro vira vazamento.
- *Chave de serviço (`service_role`) no servidor do Next*: lê tudo, ignora RLS e exige guardar um segredo
  poderoso na Vercel. Contraria o princípio V (menor privilégio).

---

## 2. Uma só regra de "informativo público", numa função interna

**Decisão**: a regra mora numa função `informativo_esta_publico(ministerio_id, publico, situacao, validade)`
que devolve `verdadeiro` somente se o informativo é **geral**, **marcado como público**, está **publicado** e
**dentro da validade** (usa `situacao_efetiva_informativo` da 007, que compara a validade com o dia de São
Paulo). **Nem o visitante nem o membro podem executá-la**: só as três funções públicas a chamam por dentro.

**Motivo**: as três funções (lista, leitura, imagem) **nunca discordam**. Se a regra mudar (por exemplo, um dia
aceitar informativo de ministério público), muda em um lugar só, e os testes da matriz cobrem as três
saídas. É a mesma lógica da `pode_ler_informativo` da 007, adaptada ao visitante.

**Alternativas descartadas**: repetir o filtro `where` em cada função (três lugares para esquecer a validade);
guardar uma coluna "visível ao público" calculada (sairia de sincronia ao vencer a validade, que não tem tarefa
agendada, por decisão da 007).

---

## 3. O servidor lê como visitante de verdade: cliente sem cookies

**Decisão**: um cliente novo, `src/lib/supabase/anonimo.ts`, criado com a chave pública e **sem sessão**
(`persistSession`, `autoRefreshToken` e `detectSessionInUrl` desligados; nenhum cookie é lido ou gravado).
Todas as páginas e a rota de imagem públicas usam só ele.

**Motivo**: RF-009 e RF-023 pedem que quem está logado veja a página **como visitante**. Com um cliente sem
sessão isso é verdade **por construção**, não por uma verificação do tipo "se estiver logado, esconda X". O
teste "administrador logado abre o link de um informativo não público e vê o mesmo que o visitante" (História 6,
cenário 5) fica trivial de provar. A função também concede execução ao papel `authenticated` (o dado é público),
para que um erro futuro de usar o cliente com cookies **não derrube a página só para quem está logado**.

**Alternativas descartadas**: reaproveitar `criarClienteServidor` (o resultado passaria a depender de quem
pede); ler a sessão para "esconder" coisas do logado (frágil e desnecessário).

---

## 4. Páginas dinâmicas; só a imagem usa cache de CDN (os "5 minutos")

**Decisão**:

- **Lista, leitura e "não disponível" são páginas dinâmicas** (renderizadas a cada pedido, uma chamada ao
  banco), **sem** cache de dados do Next. **Não se liga o `cacheComponents`** no `next.config.ts`.
- **Só a imagem pública** é guardada: `Cache-Control: public, max-age=60, s-maxage=240` (CDN 4 min + navegador
  1 min = **no máximo 5 min** até a imagem de um informativo retirado sumir; no servidor de origem, ela some
  **na hora**). O endereço leva `?v=<imagem_versao>`: trocar a imagem muda o endereço e ignora o cache.
- A imagem é pedida ao banco em **binário** (`Accept: application/octet-stream`), e não em texto hexadecimal,
  para reduzir à metade o tráfego de saída do Supabase (risco 2 do plano tem o plano B).
- Uma constante única (`TEMPO_MAXIMO_DE_CACHE_SEGUNDOS = 300`) e um teste unitário garantem que
  `max-age + s-maxage ≤ 300`, para ninguém aumentar o cache sem perceber que quebra RF-015.

**Motivo**:

- A leitura direta **satisfaz RF-015, RF-016 e RF-017 com folga**: tornar público, retirar e editar valem na
  próxima abertura (≈ 0 s), e a spec aceita até 5 min.
- O Next.js 16 só permite `revalidate` com tempo (a "regeneração incremental") de um jeito que **serve a
  versão vencida uma vez antes de renovar** ("*stale-while-revalidate*"): depois de uma noite sem visitas, a
  **primeira** pessoa a abrir veria um informativo já retirado. Para uma retirada por motivo de privacidade
  isso é inaceitável. A alternativa de `use cache` com `expire` evita o problema, mas exige ligar o *Cache
  Components* no projeto inteiro, o que obriga **todas as telas da 001 a 007** (todas dependem de cookie) a
  ganhar fronteiras de carregamento: uma reescrita enorme, sem ganho para esta funcionalidade.
- A HTML da página **não poderia ser compartilhada em cache** de qualquer jeito: o botão do topo muda conforme
  haja login (decisão 10), e a prévia de cada informativo é única.
- A imagem é o que pesa (miniatura ≤ 60 KB, leitura ≤ 500 KB) e o plano gratuito do Supabase limita a saída de
  dados (5 GB/mês). Por isso só ela tem cache, e curto, com o tempo escolhido para respeitar o limite de 5 min.

**Alavanca se o plano gratuito apertar** (não faz parte desta entrega; só é acionada pelo alerta mensal do
plano): (a) **subir o tempo de CDN da imagem** (ex.: 15 min), o que exige o **administrador aceitar** que a
imagem de um informativo retirado pode ficar visível por esse tempo; (b) mover as imagens públicas para o
Storage do Supabase. A decisão é do administrador, pois muda o RF-015.

**Alternativas descartadas**: `export const revalidate = 300` nas páginas (serve vencido, ver acima);
`unstable_cache` com `revalidate` (mesma semântica de servir vencido); `use cache` + `cacheComponents`
(reescrita do app); cache de CDN também na HTML (impede o botão "Ir para o app" e não é necessário na escala
da igreja); tag de revalidação sob demanda (`updateTag`) ao publicar/marcar (sem cache de dados não há o que
revalidar).

---

## 5. Endereço e link permanente

**Decisão**: lista em **`/informativos-publicos`**; informativo em **`/informativos-publicos/<id>`**, em que `<id>`
é o **identificador (UUID) do próprio informativo**; imagem em **`/informativos-publicos/<id>/imagem`**.

**Motivo**:

- **Permanente** (RF-008): o `id` nunca muda, nem ao editar o título; um endereço com o título (*slug*) quebraria
  o link já compartilhado ao corrigir um erro de digitação.
- **Fácil de divulgar** (RF-001): o nome fala o que é, em português, sem acento nem símbolo. O endereço curto
  `/informativos` já é a tela dos membros e mostra coisas diferentes a logado e deslogado, o que contraria
  RF-009 (o logado vê a página pública como visitante).
- O `id` aleatório (UUID v4) **não é enumerável**; de todo modo todo informativo público já é listado, então
  não há segredo a proteger no endereço: a proteção é a regra da decisão 2.

**Alternativas descartadas**: `/informativos` com comportamento duplo (viola RF-009); `/avisos` (palavra
diferente do nome "Informativos" que a igreja já usa); um endereço curto com código gerado (nova coluna e nova
geração de código, sem necessidade).

*Se o administrador preferir outro endereço (por exemplo `/publico`), só o nome da pasta muda; as regras e os
testes são os mesmos.*

---

## 6. "Não disponível" tem uma só cara

**Decisão**: para **qualquer** link que não seja de um informativo público (nunca existiu, rascunho, de
ministério, geral não público, arquivado, vencido, excluído, ou `id` mal formado), a página:

- responde **HTTP 404**,
- mostra a **mesma tela** (`InformativoIndisponivel`: "Este informativo não está disponível" e um botão "Ver
  informativos públicos"),
- e envia os **mesmos metadados** (título "Informativo não disponível"; sem trecho nem imagem; marcado para não
  ser indexado).

A imagem pública responde **404 sem corpo** nos mesmos casos. O `id` mal formado nem chega ao banco (validado
antes por um padrão de UUID), mas termina na **mesma** resposta.

**Motivo**: RF-013 e RF-020 pedem que não se possa distinguir "não existe" de "existe, mas não é público".
Como no resto do projeto (007, RF-039), a regra é **uma resposta só**. **Não** haverá `loading.tsx` em `[id]`
(risco 3 do plano): ele faria a resposta começar antes de a decisão sair, e o status viraria 200.

**Alternativas descartadas**: mensagens diferentes por causa ("foi arquivado", "foi excluído") — vazam
existência e contrariam a spec; redirecionar o link morto para a lista (esconde o fato do visitante e muda o
status).

---

## 7. "Carregar mais": um link que aumenta o limite

**Decisão**: a lista mostra **10** itens; "Carregar mais" é um **link** para a mesma página com `?limite=20`,
`30`... (de 10 em 10, com teto de 100), como o "Mostrar mais" da 007. A página pede `limite + 1` itens para
saber se ainda há mais. O link usa `scroll={false}` para a tela **não pular para o topo**.

**Motivo**: cada pedido relê a lista inteira do topo, então "**sem repetir nem pular itens**" (RF-004) é
verdade por construção, mesmo que a lista mude entre dois cliques (um informativo retirado simplesmente some,
e o último item pedido vira o seguinte): não há cursor nem deslocamento que possam ficar fora de sincronia.
Funciona sem JavaScript (importante em navegadores internos de aplicativos de mensagem) e reaproveita o padrão
que a 007 já aceita. O custo (reenviar até 100 itens de texto curto) é desprezível.

**Alternativas descartadas**: paginação por cursor (`fixado`, data, `id`): exigiria devolver `fixado` ao
visitante só para o cursor; deslocamento (*offset*): pode repetir ou pular itens quando a lista muda; carregamento
automático ao rolar: exige JavaScript e complica a acessibilidade.

---

## 8. Prévia do link em aplicativos de mensagem

**Decisão**: a página de cada informativo declara a prévia pelos metadados do Next (`generateMetadata`):

- **público**: título; descrição = trecho de ~160 caracteres sem formatação (`gerarTrecho`); nome do site "IM
  Butantã"; tipo "article"; imagem = a imagem de **leitura** (`/informativos-publicos/<id>/imagem?t=leitura&v=…`)
  com a descrição como texto alternativo; cartão grande quando há imagem, simples quando não há;
- **não público**: título genérico "Informativo não disponível", sem descrição e sem imagem (decisão 6);
- a **lista** tem a própria prévia: nome da igreja e "Informativos".

A mesma consulta serve à página e aos metadados (`cache` do React, que evita a segunda ida ao banco na mesma
requisição). O endereço absoluto da imagem usa a **base da requisição** (cabeçalhos `x-forwarded-host` /
`host` e `x-forwarded-proto`), definida como `metadataBase` só nesta rota.

**Motivo**: os aplicativos de mensagem leem apenas o HTML devolvido ao primeiro pedido, sem executar
JavaScript, e exigem endereços **absolutos** para a imagem. A base vinda da requisição funciona em produção,
em *preview* e em local sem variável de ambiente nova. A **imagem de leitura** (alvo de 300 KB, lado maior
1280 px) serve ao cartão; a miniatura de 320 px é pequena demais para o cartão grande.

**Sem imagem**, a prévia traz só título e trecho (a spec diz "imagem, quando houver"); não se usa o ícone do app
como imagem de reserva (decisão de aparência que não foi pedida).

**Validação**: o teste de tela confere os metadados no HTML recebido sem JavaScript (como um aplicativo de
mensagem). O **passo manual** do quickstart confere no WhatsApp real, por causa do risco 4 do plano.

**Alternativas descartadas**: gerar uma imagem de prévia própria (`opengraph-image`) por informativo (código e
processamento sem necessidade); variável de ambiente com o endereço do site (um passo de configuração a mais,
que dá errado em *preview*); terceiro tamanho de imagem "prévia" (só se a validação no WhatsApp mostrar necessidade).

---

## 9. O `proxy.ts` deixa as rotas públicas de informativos em paz

**Decisão**: o `proxy.ts` ganha uma exceção logo no início: para caminhos que começam com
`/informativos-publicos`, ele **devolve a requisição sem renovar a sessão** e **não** exige login. Os caminhos
entram também na lista de rotas abertas.

**Motivo**: hoje o proxy chama a validação da sessão (uma ida ao serviço de login do Supabase quando há cookie)
em **toda** requisição e pode devolver cookies renovados. Numa página que lê sem sessão isso (a) gasta tempo
e chamadas à toa (cada miniatura de membro logado faria uma), e (b) **impediria o cache da CDN da imagem**, pois
respostas com `Set-Cookie` não são guardadas. Rotas que nunca leem a sessão não têm por que renová-la.

**Alternativas descartadas**: excluir pelo `matcher` (mexe na expressão regular que o projeto já testa; a
exceção explícita é mais legível); deixar como está (ver motivo).

---

## 10. O botão do topo: "Entrar" ou "Ir para o app"

**Decisão**: o `layout.tsx` da página pública é um componente de servidor que chama `estaLogado()`, uma função
nova e leve em `sessao.ts` (só pergunta ao serviço de login se há usuário; **não** consulta perfil, ministérios
nem liderança). Logado: mostra "Ir para o app" (leva a `/`, que já encaminha para a tela certa da situação da
conta); não logado: "Entrar" (leva a `/entrar`). **O conteúdo da página é o mesmo nos dois casos.**

**Motivo**: RF-006 e RF-023. `obterSessao()` (a função completa) faz três consultas; aqui só se precisa de um
sim ou não. Sem cookie de login (o visitante), não há chamada de rede alguma. Contas pendentes, recusadas ou
removidas também veem "Ir para o app", que as encaminha à tela da situação delas (História 6, cenário 4).

**Alternativas descartadas**: ler o cookie à mão (acopla ao nome do cookie do Supabase); decidir no navegador com
JavaScript (o botão piscaria e não funcionaria sem JavaScript).

---

## 11. O aviso de "público" e a confirmação (RF-016, RF-021)

**Decisão**: o `ConfirmarPublico` (007) continua a pedir confirmação antes de gravar a marcação, com texto novo
e **três variantes** conforme a situação do informativo (que o formulário passa por propriedade):

- **novo ou rascunho**: "Este informativo ficará visível na internet, a qualquer pessoa, assim que for publicado.";
- **publicado**: "Este informativo já está publicado. Ao confirmar, ele passa a aparecer na página pública, visível
  na internet a qualquer pessoa, em poucos minutos.";
- **arquivado**: "…assim que for publicado de novo.";

e, nas três, a recomendação de **não incluir dados pessoais** (telefones, endereços, nomes de crianças) no título,
no texto ou na imagem. O rótulo da caixa passa de "Público (poderá ser visto sem login no futuro)" para
**"Público (visível na internet, sem login)"**; desmarcar continua sem confirmação.

**Motivo**: a mensagem da 007 prometia um "futuro" que agora chegou; o administrador precisa entender que
publicar um informativo público **o coloca na internet**. O texto "em poucos minutos" é honesto e dentro do
prazo de 5 min da spec (na prática é imediato, ver decisão 4).

---

## 12. Privacidade: nada de cookies, nada de terceiros

**Decisão**:

- **Nenhuma biblioteca de análise ou rastreamento** (já não há no projeto) e **nenhum recurso de outro domínio**
  na página pública (sem fontes, scripts ou imagens externas; as imagens vêm do próprio domínio).
- **Nenhum cookie** é gravado na visita de quem não tem conta (o proxy não toca nestas rotas; o cliente do
  servidor não usa cookies).
- Links externos dentro do texto: `target="_blank"` com `rel="noopener noreferrer"` (já é assim na 007), para
  o site de destino **não** receber o endereço da página de origem.
- O app **não registra** quem leu ou quantas vezes.
- O rodapé liga à **Política de Privacidade** já existente (`RodapeLegal`); o texto dela é conferido no
  PR para mencionar a página pública (se faltar, atualiza-se no mesmo PR).
- **Teste**: um teste de tela abre lista, leitura e 404 em um navegador limpo e confere que **não há cookies** e
  que **toda requisição é para o mesmo domínio**.

**Alternativas descartadas**: política de segurança de conteúdo (CSP) específica (o texto nunca vira HTML:
`TextoInformativo` desenha elementos React e o banco recusa marcas de HTML; ver decisão 14; uma CSP com
*nonce* exigiria páginas dinâmicas com cabeçalho por requisição, complexidade sem necessidade);
contador de acessos (a spec proíbe acompanhar visitantes).

---

## 13. Provar o acesso mínimo: a fotografia dos privilégios do visitante

**Decisão**: além da matriz "casos × atores × operações" (que testa o **comportamento**), um teste pgTAP
(`095`) tira a **fotografia dos privilégios do visitante** consultando o catálogo do banco:

1. em que tabelas, visões e colunas o papel `anon` tem **`select`** (hoje, só as 4 colunas de `ministerios`
   concedidas na 002; **tudo o mais, nada**), e que ele não tem `insert`, `update` nem `delete` em lugar algum;
2. que funções ele pode **executar** (as já existentes, listadas no teste, mais **exatamente as 3 novas**;
   a função interna **não**);
3. que as 3 funções devolvem apenas as colunas combinadas (o teste lê a assinatura de retorno).

O mesmo vale para a API real: o teste de integração, **como visitante**, tenta ler cada tabela/visão pela API
(`/rest/v1/<tabela>`) e chama funções fora da lista, esperando recusa.

**Motivo**: "não pode abrir leitura geral nas tabelas existentes" é um **requisito de segurança por omissão**:
a forma de ele quebrar é **alguém abrir uma porta sem querer** numa migração futura (um `grant select ... to
anon` esquecido). Um teste de comportamento não percebe uma permissão que ninguém exercitou; a fotografia
percebe e **obriga a decidir de propósito** (atualizando a lista no teste e justificando no PR).

*Conceito para quem está aprendendo (constituição IV)*: é um teste de **regressão de segurança por inventário**:
em vez de provar que "a coisa X é negada", prova que "a lista do que é permitido é exatamente esta".

---

## 14. Texto seguro na página pública

**Decisão**: a página pública usa o **mesmo caminho de exibição da 007**: o texto é guardado em Markdown
limitado (o banco recusa marcas de HTML e links executáveis), é limpo ao salvar (`limparTexto`) e é **desenhado
como elementos React** por `TextoInformativo`, que escapa tudo. **Nada é repassado como HTML bruto**. Mesmo
um texto antigo ou gravado "por fora" só vira texto, parágrafo, negrito, lista e link `http(s)`/`mailto`.

**Prova nova** (RF-025 pede segurança "mesmo que gravado antes"): um teste unitário desenha o componente com uma
lista de **amostras hostis** (script, evento `onerror`, `javascript:`, `data:`, `iframe`, atributo com aspas) e
confere que **a saída não contém** marcas ou endereços executáveis. Já a lista e a prévia usam apenas o trecho
em **texto puro** (`gerarTrecho`), que o React também escapa.

**Alternativas descartadas**: biblioteca de limpeza de HTML (dependência e superfície novas; a 007 já decidiu).

---

## 15. Cópia do link na gestão

**Decisão**: na lista de gestão, para cada informativo **geral, marcado como "público" e com situação efetiva
"publicado"** (a mesma regra da função interna, aplicada à linha que a gestão já tem), o administrador vê o
botão **"Copiar link público"**. Ele é um componente de cliente que:

1. monta o endereço com `window.location.origin` + `/informativos-publicos/<id>`;
2. tenta copiar com a API de área de transferência e avisa "Link copiado" em uma região anunciada a leitores
   de tela (`role="status"`);
3. se a cópia automática não for permitida, **mostra o endereço em um campo de texto já selecionado**, para
   copiar à mão (RF-018).

O botão **não aparece** em rascunho, arquivado, vencido, de ministério ou não público, nem a quem não é
administrador (líder só gerencia informativos de ministério, que nunca são públicos).

**Motivo**: o administrador usa o botão no mesmo aparelho em que compartilha (celular), e o endereço do site
já é o da própria tela; assim funciona igual em produção, *preview* e local, sem configuração.

**Alternativas descartadas**: botão nativo de compartilhar do sistema (o navegador interno de alguns aplicativos
não o tem; a spec pede "copiar"); mostrar o link também a quem lê (o leitor comum nem vê a marcação, RF-025 da 007).

---

## 16. Dados de teste e a regra "dados reais fora do repositório"

**Decisão**: o `seed.sql` e todos os testes usam **só informativos fictícios** ("Informativo público de
teste"...), como na 007 (ADR 0010 e ADR 0004: repositório público). Nenhum conteúdo real da igreja entra no
repositório. Os testes de tela criam e apagam a massa pelo cliente administrativo do Supabase **local**
(`tests/e2e/ajuda/informativos.ts`), que não roda contra produção.
