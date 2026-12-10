# 0031 — Listas de pessoas compactas: tabela, linha compacta com folha de ações e filtragem no aparelho

- **Data**: 2026-12-10
- **Situação**: Aceita (implementada na funcionalidade 022)
- **Origem**: `022-listas-de-pessoas-compactas` ([spec](../../specs/022-listas-de-pessoas-compactas/spec.md), [plano](../../specs/022-listas-de-pessoas-compactas/plan.md), [pesquisa](../../specs/022-listas-de-pessoas-compactas/research.md), [inventário](../../specs/022-listas-de-pessoas-compactas/inventario-telas.md))

## Contexto

Cada pessoa ocupava um cartão (ou uma linha dentro de um cartão). Num ministério grande, como o Louvor, o cartão em "Meus ministérios" ficava enorme e "Participantes" virava uma pilha de cartões com vários botões cada. O mesmo acontecia em Usuários, nas filas de aprovação, nas respostas de disponibilidade, nas aptidões e no sexo dos participantes do Louvor.

## Decisão

1. **Duas peças compartilhadas**: `ListaDePessoas` (`src/components/padroes/`) — tabela a partir de 1024 px e linha compacta com botão "Ações" abaixo disso — e `FilaDeCartoes` — cartões com busca e "Mostrar mais". Cada tela só fornece colunas e ações, **com os mesmos botões de antes**, então os nomes acessíveis, as permissões e os textos não mudam.
2. **Folha de ações em `<dialog>` nativo** (`src/components/base/FolhaDeAcoes.tsx`): Esc, foco preso e fundo inerte vêm do navegador; guardamos o botão que abriu para devolver o foco. Abre de baixo no celular, como o menu da pessoa e o filtro por ministério (021).
3. **Busca, filtro e "Mostrar mais" no aparelho**, sobre a lista que a consulta existente já devolve, com regras puras testadas (`src/lib/pessoas/lista.ts`). Nenhuma consulta nova, nenhuma migração; o estado vive só na tela. Valem para **todas** as pessoas, não só as exibidas. Passos: 20 (tabela e linha compacta) e 10 (cartões).
4. **Cartão-resumo em "Meus ministérios"**: quantidade de pessoas e nomes dos líderes (`resumirLideres`: "Ana, Bia e mais 2"). A página continua chamando `listarParticipantes`, mas só o resumo vai ao cartão; a lista completa está na página do ministério.
5. **Apresentação por tipo de tela**: várias ações por pessoa → tabela/linha compacta (Participantes, Usuários); decisão no centro e fila curta → cartão com busca (cadastros pendentes, pedidos de entrada); só leitura → tabela/linha (sexo no Louvor); formulário por pessoa → linha que abre o formulário (aptidões, preencher respostas); a grade de disponibilidade ganha busca e "Mostrar mais" nas linhas.
6. **As duas apresentações ficam no HTML e só uma aparece** (`hidden`/`lg:hidden`), sempre por CSS (regra da 012). Por isso as ações recebem um prefixo para os ids de campos não se repetirem.

## Consequências

- Mudar a aparência de uma lista de pessoas é mexer em um lugar só; mas `padroes/` é área global da CI (mudança ali roda a suíte completa).
- Testes ponta a ponta que procuram um nome por texto devem usar `visivel(...)` (ajuda em `tests/e2e/ajuda/listas.ts`), porque a outra apresentação também está no HTML; as ações no celular exigem abrir "Ações de {nome}" (`acoesDe`).
- Listas com milhares de pessoas exigiriam paginar no servidor (consulta nova); hoje, centenas de pessoas cabem sem problema.
- Nenhum dado novo é guardado: o registro de dados pessoais e "Meus dados" não mudam.
