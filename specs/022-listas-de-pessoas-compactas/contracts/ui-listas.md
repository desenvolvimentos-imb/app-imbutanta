# Contrato de Interface: Listas de Pessoas (022)

## `ListaDePessoas<T>` (cliente)
- Entrada: `rotulo` (nome acessível da lista), `pessoas: T[]` (com `id`, `nome`), `colunas` (título + célula), `etiqueta(p)` (papel), `acoes(p, { emFolha, prefixo })` (os botões de hoje), `filtros?` (Todos/…), `vazio` (mensagem), `topoDaFolha?` (erro das ações), `passo` (20).
- Tela larga (≥ 1024 px): `<table>` com `<caption class="sr-only">`, `<th scope="col">`, `<th scope="row">` no nome, cabeçalho fixo, rolagem só dentro (`TabelaDeTrabalho`).
- Demais telas: `<ul>` de linhas com nome, etiqueta e botão **"Ações"** com nome acessível `Ações de {nome}`.
- Busca: `<input type="search">` rotulado `Buscar pessoa por nome` quando não houver conflito com a busca de adicionar da página do ministério; nesse caso `Buscar nos participantes`. Filtro: grupo `Filtrar por papel` com botões `Todos`/`Líderes` (`aria-pressed`). "Mostrar mais" tem nome `Mostrar mais pessoas`.
- Estado vazio e "ninguém encontrado" com mensagem e botão `Limpar busca`.
- Região de status (`role="status"`) diz "Mostrando N de M pessoas".

## `FolhaDeAcoes` (cliente)
- `<dialog>` modal; título com o nome da pessoa; botão `Fechar` ; Esc e toque fora fecham; foco volta ao botão que abriu (comportamento do `showModal`). De baixo, `max-h-[80dvh]`, no celular.

## `FilaDeCartoes` (cliente)
- Busca `Buscar pessoa por nome` (aparece a partir de 6 itens), "Mostrar mais pedidos"/"Mostrar mais cadastros" (nome próprio por fila), mesma região de status.

## Nomes acessíveis que NÃO mudam
`Promover {nome} a líder`, `Rebaixar {nome} a participante`, `Remover {nome}`, `Confirmar remoção: {nome}`, `Abrir conversa no WhatsApp com {nome}`, `Papel de {nome}`, `Alterar papel de {nome}`, `{Remover acesso de|Reaprovar|Restaurar acesso de} {nome}`, `{Aprovar|Recusar} {nome}`, `{Aceitar|Recusar} {nome} em {ministério}`, `Salvar aptidões de {nome}`, `Corrigir respostas de {nome}`, `Salvar respostas de {nome}`, `Abrir {ministério}`, `Adicionar {nome}`.

## Permissões
Nenhuma. Cada componente recebe só o que a página já recebe; esconder é só aparência (o banco decide).
