# Contrato de Rotas (telas) e Acesso: Informativos

Complementa os `rotas.md` da [003](../../003-escalas-ministerios/contracts/rotas.md) e da
[004](../../004-disponibilidade-participantes/contracts/rotas.md). A regra efetiva de segurança está no
banco ([banco-rpc.md](banco-rpc.md), [matriz-permissoes.md](matriz-permissoes.md)); este contrato define a
experiência. Toda a interface em pt-BR, mobile-first, alvos ≥ 44 px; situação sempre por **ícone + texto +
cor** (nunca só cor); datas por extenso no formato brasileiro, fuso de São Paulo.

## Rotas novas e ajustadas

| Rota | Quem acessa | Função |
|------|-------------|--------|
| `/inicio` (ajustada) | `aprovado` | Nova seção **Informativos**: até 5 itens (fixados primeiro, depois os mais recentes) com título, escopo e "Novo", e o link **Ver todos**. Sem informativos: "Nenhum informativo no momento." O espaço "Em breve → Informativos" sai. Para administradores e líderes, o bloco **Gestão** ganha "Gerenciar informativos" |
| `/informativos` | `aprovado` | Lista principal (publicados e não arquivados que a pessoa pode ler). Filtros em forma de botões: **Todos**, **Gerais** e um por ministério dela (administrador: todos os ministérios ativos). Link para **Arquivados**. "Mostrar mais" (`?limite=`) |
| `/informativos/arquivados` | `aprovado` | Seção "Arquivados", mesmo formato e mesmos filtros (inclui ministérios desativados com arquivados que a pessoa pode ler) |
| `/informativos/[id]` | quem pode ler | Informativo completo: escopo, título, data de publicação, "editado em" quando houver, texto formatado, imagem em tamanho de leitura com a descrição. Quem **não pode ler** (ou o id não existe) vê a **mesma** tela "Informativo não encontrado", com link para a lista |
| `/informativos/[id]/imagem` | quem pode ler | **Rota de arquivo** (não é tela): `?t=miniatura` ou `?t=leitura`; `?v=<versão>` na URL. Responde 404 a quem não pode ler (mesma resposta de inexistente), `Cache-Control: private, max-age=31536000, immutable` e `X-Content-Type-Options: nosniff` |
| `/informativos/gerenciar` | administrador, líder | **Gerenciar informativos** (RF-036): lista com escopo, situação, data e selos **Fixado** e **Público**; ações por situação; filtros por escopo (Todos, Gerais, cada ministério que a pessoa gere) e por situação (Todas, Rascunho, Publicado, Arquivado). Botão "Novo informativo" |
| `/informativos/gerenciar/novo` | administrador, líder | Formulário de criação (ver abaixo) |
| `/informativos/gerenciar/[id]` | quem gere o informativo | Edição (o escopo aparece **só leitura**), imagem, ações de situação, **Visualizar** e **Excluir** |
| `/informativos/gerenciar/[id]/visualizar` | quem gere o informativo | Mostra o item da lista e a leitura completa **como os leitores veriam**, com faixa "Visualização: leitores ainda não veem" quando rascunho; botão "Voltar a editar" |

Participante comum, membro sem liderança e visitante: `/informativos/gerenciar*` redireciona ao início
(`REGRAS_DE_ROTA` em `lib/auth/permissoes.ts` ganha `/informativos/gerenciar` para administrador e líder) e,
por acesso direto às funções, o **banco recusa** do mesmo jeito. Conta pendente continua levada à tela
"aguardando aprovação" pelo layout do app (RF-034).

## Lista (itens)

Cada item é **um único link** (alvo grande) para `/informativos/[id]`, na ordem: selos (**Fixado**, **Novo**,
**Geral** ou nome do ministério), **título**, **data de publicação**, **trecho** (~160 caracteres sem marcas)
e a **miniatura** (com a descrição como texto alternativo; sem imagem, nada). Estados:

- **Fixado**: ícone de alfinete + texto "Fixado" (nunca só ícone ou cor).
- **Novo**: texto "Novo" com contraste AA.
- Lista vazia: mensagem amigável por filtro ("Nenhum informativo geral no momento.").
- Imagem demorando ou com falha: o item se mostra completo, sem a imagem, sem erro na tela.

## Criação e edição (gestor)

| Campo | Observações |
|-------|-------------|
| **Escopo** | Na criação: administrador escolhe "Geral" ou um ministério ativo; líder de **um** ministério vê o ministério já definido; líder de **mais de um** escolhe entre os que lidera (`ministerios_para_informativo`). Na edição: **somente leitura** |
| **Título** | obrigatório, contador (120) |
| **Texto** | `<textarea>` com botões Negrito, Lista e Link, contador (10.000); ver [formato-texto.md](formato-texto.md) |
| **Imagem** (opcional) | botão "Escolher imagem"; mostra prévia e **exige** o campo "Descrição da imagem (para quem usa leitor de tela)"; "Trocar" e "Remover". A foto é reduzida **no celular** antes do envio (mensagem "Preparando a imagem…") |
| **Validade** (opcional) | `<input type="date">` com texto de ajuda: "O informativo aparece até o fim deste dia e depois vai para Arquivados." |
| **Fixado** | caixa de seleção; ao atingir o limite, o aviso lista os 3 fixados do escopo, com link para editar cada um |
| **Público** | caixa de seleção **só para administrador e só em informativo geral**; ao marcar, abre confirmação "Este informativo ficará visível a qualquer pessoa, sem login, quando a página pública existir. Não inclua dados pessoais nele." com **Cancelar** e **Marcar como público**; só então o campo é considerado marcado |

Botões de rodapé: **Salvar rascunho** / **Salvar alterações**, **Visualizar**, **Publicar** (rascunho) —
tudo no mesmo formulário, sem perder o que foi escrito em caso de erro (a ação devolve os valores).

## Ações de situação (por informativo)

| Situação efetiva | Ações oferecidas |
|------------------|------------------|
| Rascunho | Editar · Visualizar · Publicar · Excluir |
| Publicado | Editar · Visualizar · Arquivar · Excluir |
| Arquivado | Editar · Visualizar · **Voltar a publicar** · Excluir |

- **Voltar a publicar** com validade vencida: diálogo pedindo **nova validade** ou **"Remover a validade"**.
- **Excluir**: diálogo (`AcaoComConfirmacao`) "Excluir é definitivo e apaga também a imagem." com **Cancelar**
  e **Excluir**; quando o informativo está **publicado**, o diálogo também oferece **"Arquivar em vez de
  excluir"**.
- **Limite de fixados** ao publicar ou fixar: mensagem com a lista dos fixados do escopo.
- **Ministério desativado**: "Publicar" some e é explicado ("Este ministério está desativado"). Quem só é
  líder do ministério desativado não encontra o informativo na gestão.

## Estados e mensagens importantes

- Mensagens de erro em `lib/auth/mensagens-erro.ts`; nunca texto técnico cru.
- Informativo **excluído** enquanto a pessoa lê: ao atualizar, aparece a mesma tela "Informativo não encontrado"
  (RF-039: igual à de um informativo que não existe, sem revelar nada além disso). Informativo **arquivado**
  continua legível; ele só sai da lista principal e passa a aparecer em "Arquivados".
- Falha de conexão ao salvar: os campos preenchidos são mantidos e o aviso explica o que fazer.
- Acessibilidade: ordem de títulos coerente (`h1` por tela), foco visível, botões da barra do editor com
  nomes acessíveis, selos com texto, imagem com `alt` informado pelo autor, links do texto com a indicação
  "(abre em nova aba)".

## Ações do servidor (Next.js)

Cada ação valida a entrada com Zod, **limpa o texto**, converte a resposta do banco em mensagem e chama
`revalidatePath` em `/informativos`, `/informativos/arquivados`, `/informativos/[id]`,
`/informativos/gerenciar` e `/inicio`. Ações: `criarInformativo`, `salvarInformativo`, `publicarInformativo`,
`arquivarInformativo`, `excluirInformativo`, `salvarImagemInformativo`, `removerImagemInformativo`.
