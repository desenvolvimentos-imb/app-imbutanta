# Pesquisa e Decisões: Listas de Pessoas Compactas (022)

## D1 — Duas peças compartilhadas
**Decisão**: `ListaDePessoas` (tabela + linhas compactas + folha) e `FilaDeCartoes` (cartões). Cada tela passa colunas e `acoes(pessoa)`.
**Por quê**: Participantes, Usuários e Sexo do Louvor repetem o mesmo desenho; pedidos e cadastros pendentes repetem o cartão. Os botões continuam sendo os componentes de hoje (`BotaoEnviar`, `AcaoComConfirmacao`, `AcaoWhatsApp`), então os nomes acessíveis e as ações não mudam.
**Alternativas**: biblioteca de tabela (peso e dependência sem necessidade); reescrever cada tela (repetição).

## D2 — Regras puras em `lib/`
**Decisão**: `lista.ts` com `semAcento`, `buscar`, `filtrar`, `paginar`; `resumo.ts` com `resumirLideres(nomes, limite)`. Testes unitários primeiro.
**Por quê**: mesma normalização já usada em `FiltroEmFolha`; regra testável sem navegador.

## D3 — Folha de ações em `<dialog>` nativo
**Decisão**: `<dialog>` com `showModal()`: Esc fecha, o foco fica preso dentro, o fundo fica inerte e o foco volta ao botão que abriu. Visual: de baixo com cantos de 28 px no celular (como `MenuDaPessoa` e `FiltroEmFolha`); no computador só é usada para formulários sob demanda, centralizada.
**Por quê**: acessibilidade grátis e pouco código. **Alternativa**: folha própria com `role="dialog"` (precisaria reimplementar foco preso e devolução).

## D4 — Busca e "Mostrar mais" no aparelho
**Decisão**: estado local (`useState`), sem ir ao endereço; busca e filtro valem para **todas** as pessoas; exibe 20 (10 nas filas em cartão) e acrescenta 20 (10).
**Por quê**: as consultas já devolvem a lista inteira hoje; nada novo é pedido ao banco (RF-020). **Alternativa**: paginação no servidor (exigiria consulta nova; sem ganho para centenas de pessoas).

## D5 — Cartão-resumo em "Meus ministérios"
**Decisão**: a página continua chamando `listarParticipantes` por ministério e envia ao cartão só `{ quantidade, lideres[] }`; o texto sai de `resumirLideres` ("Ana, Bia e mais 2"; mostra até 2 nomes). A lista completa fica na página do ministério (que já mostra participantes a quem participa).
**Por quê**: tamanho constante do cartão sem consulta nova.

## D6 — Apresentação por tela
| Tela | Apresentação |
|---|---|
| Participantes | `ListaDePessoas`: colunas Nome, Papel, Contato (se há contato), Ações; filtro Todos/Líderes |
| Usuários | `ListaDePessoas` por grupo: Nome e email, Papel, Sexo, Contato, Ações (select de papel + botões); filtro de papel só em "Aprovados" |
| Cadastros pendentes / Pedidos de entrada | `FilaDeCartoes` (10 + Mostrar mais; busca por nome) |
| Sexo dos participantes (Louvor) | `ListaDePessoas` só leitura (Nome, Sexo) |
| Aptidões | `FilaDeCartoes` de linhas `<details>` (nome na linha; formulário ao abrir) |
| Respostas por pessoa | tabela existente com busca e "Mostrar mais" nas linhas de pessoas; "Preencher ou corrigir" em `FilaDeCartoes` de `<details>` |
**Por quê**: segue a regra da especificação (várias ações → tabela/linha; decisão central → cartão; formulário por pessoa → sob demanda).

## D7 — Telas "por data" e demais
`VisaoPorData` (agrupa por data, não por pessoa), grupos familiares, dependências e exceções (seleção de pessoas em formulários) foram examinados e **não** são listas de pessoas com ações; ficam como estão (registrado no inventário).

## D8 — Âncora de correção
`PreencherResposta` abre o bloco do hash `#corrigir-<id>`; a fila garante que a pessoa do hash esteja entre as exibidas.

## D9 — Testes
Atualizar os e2e que usam cartões (`participantes`, `papeis`, `aprovacao*`, `funcoes-aptidoes`, `disponibilidade-preencher`, `meus-ministerios`, `visibilidade-ministerios`, `tarefas-de-referencia.computador`, `louvor-cadastros`, `ministerios-admin`, usuários); novas especificações cobrem 60 pessoas, busca, filtro, Mostrar mais, folha, Esc, teclado, 360/1280/1920 px e permissões por papel.

## D10 — CI
Registrar a área no `.github/mapa-de-areas.json` (código: as telas e peças acima; e2e: as especificações listadas) e rodar `node scripts/ci/verificar-mapa.mjs`.
