# Contrato: componentes de base e de padrão

O guia ([capítulo 3](../../../docs/design/guia-visual.md)) descreve **como cada peça se parece**; este contrato fixa **o que o código expõe** (nome, parâmetros, nomes acessíveis e comportamento). Regras que valem para todos: só tokens ([tokens-e-estilos.md](tokens-e-estilos.md)); **nenhuma largura de contêiner** fora de `padroes/` e `casco/`; responsivo **só por CSS**; alvos de toque ≥ 44 px (≥ 52 px em formulário); foco visível de 3 px.

## 1. Peças de base (`src/components/base/`, novas; entram em `globais` no mapa de áreas)

| Componente | Parâmetros principais | Comportamento e acessibilidade |
|---|---|---|
| `Icone` | `nome`, `tamanho` (20 ou 22), `className` | SVG inline, `currentColor`, `aria-hidden="true"`. Nunca emoji. Botão só com ícone leva `aria-label` no botão |
| `Cartao` | `variante`: `padrao` (borda `borda`, raio 20) · `destaque` (fundo `marca`, raio 24) · `acao`; `como`: `div` ou `a` | Cartão clicável é **um `<a>`** (sem botão dentro de link). `destaque` aparece **uma vez por tela** |
| `Etiqueta` | `tom`: `neutra` · `atencao` · `sucesso` · `erro`; texto | Pílula 12 px/700; **sempre com texto** |
| `Contador` | `quantidade`, `rotuloLeitor` | Pílula `atencao`; acima de 99 mostra "99+" e o texto para leitor de tela diz o número real aproximado ("mais de 99 pendências") |
| `Opcao` | `tipo`: `radio` · `caixa`; `rotulo`, `marcada` | Cartão inteiro clicável ≥ 52 px; marcada = `marca-clara` + borda `marca` + círculo/quadrado preenchido + texto em negrito. Usa `<input>` nativo (`sr-only`) por baixo: teclado e leitor de tela funcionam |
| `Segmentado` | `opcoes[{ rotulo, rotuloCurto, href, contador }]`, `rotuloDoGrupo` | `<nav aria-label>` de largura igual, **sem rolagem lateral**, máx. 3; atual com `aria-current="page"`, texto `marca` 800 e sombra; cada opção leva `aria-label` com o **nome completo** quando o texto visível é curto; contador em selo |
| `BotaoFlutuante` | `href`, `rotulo` | `fixed bottom-[88px] right-4 lg:hidden`, ícone "+" e **texto**, nome acessível = texto |
| `EstadoVazio` | `tom`: `vazio` · `atencao`, `icone`, `titulo`, `texto`, `acao?` | Bloco centralizado (círculo, ícone, título, frase ≤ 300 px, botão). **Nunca vermelho** para falha de carregamento (use `atencao`). `role="status"` |
| `BarraDeProgresso` | `valor`, `total`, `rotulo` | Trilho 6–8 px; texto sempre ao lado ("3 de 5"); `role="progressbar"` com `aria-valuenow/min/max` e `aria-label` quando não houver texto equivalente |
| `LogoIgreja` | `tamanho` (36, 40, 64, 88) | `next/image` da logo dentro do **quadrado branco** de raio 10 com borda `borda`; `alt=""` quando ao lado do nome da igreja, `alt="Igreja Metodista no Butantã"` caso contrário |

## 2. Peças existentes refeitas no lugar (mesmo caminho, mesmos nomes)

| Componente | O que muda | O que **não** muda |
|---|---|---|
| `estilos-botao.ts` / `Botao.tsx` (`BotaoEnviar`) | variantes `primario` (marca, 48/52 px, raio 14), `secundario` (borda 2 px `borda-controle`), `perigo` (`erro`), **novas** `sobreMarca` (branco com texto `marca`) e `contornoSobreMarca`; `link` (link-ação, ≥ 44 px) | assinatura `classesBotao(variante)`; **"Aguarde..." e desativado durante o envio** |
| `Campo.tsx` | rótulo visível 15 px/700, campo 52 px, raio 14, borda 2 px; erro com ícone + texto, `aria-invalid` e `aria-describedby` | **o `<label>` associado** (`getByLabel` dos testes); `nome`, `defaultValue`, `erro`, `dica` |
| `CampoSenha.tsx` (novo) | envolve `Campo`; botão **"Mostrar"/"Ocultar"** (`type="button"`, `aria-controls`, `aria-pressed`) alterna `password`/`text` | o campo continua com rótulo "Senha" e `autoComplete`. **O nome do botão não contém "senha"** (D12) |
| `MensagemErro.tsx` (`MensagemErro`, `MensagemInfo`) | faixa com ícone, texto e cor; erro/atenção/informação | `role="alert"` para erro, `role="status"` para o resto; mesmos parâmetros |
| `SeloResposta`, `SeloDisponibilidade`, `BarraPercentual`, `CartaoNumero` | viram `Etiqueta`/`BarraDeProgresso`/cartão-resumo | textos e leitura de tela |
| `CampoSexo`, `SeletorMinisterios`, `CaixaIdade`, `CampoTelefone` | usam `Opcao` | nomes dos campos e do envio (`name`) iguais |

## 3. Casco (`src/components/casco/`)

| Componente | Contrato |
|---|---|
| `NavegacaoPrincipal` | Uma só `<nav aria-label="Principal">`. Barra inferior < 1024 px (ícone 22 px + rótulo 11 px, atual em pílula `marca-clara` 52×30 e `aria-current="page"`), coluna lateral ≥ 1024 px (248 px, logo e nome da igreja no topo). Some abaixo de 1024 px quando há `[data-barra-de-acao]` (D6). Rótulos inteiros em 360 px. Indicador de pendência com texto para leitor de tela (`Indicador`) |
| `CabecalhoApp` | Título da seção à esquerda (celular), sino e iniciais à direita (44 px, redondos), botão Voltar com o nome da tela-pai (≥ 44 px) em telas internas; trilha só ≥ 1024 px (como hoje) |
| `AbasDeSecao` | Renderiza o `Segmentado` das áreas com **2 ou 3** abas (Escalas, Ministérios, Estudos) e **nada** para Informativos (1 aba). Mantém `<nav aria-label="Abas de {Área}">`. Mostra as ações da área (D8): botão flutuante < 1024 px e botão na linha do título ≥ 1024 px. Mesma regra de quem vê (`acoesDaArea`) |
| `MenuDaPessoa` | Folha de baixo: cortina escura, alça, cabeçalho (iniciais, nome, função), fechar 44 px, itens de 56 px com contador e seta, "Sair" separado em botão secundário com texto `erro`. Mantém: fecha por toque fora, `Esc` e escolha de item; devolve o foco ao botão; `aria-expanded` |
| `SinoDeAvisos` | Contador `erro` com texto branco; texto equivalente para leitor de tela |
| `CascoApp` | `group/casco` no contêiner (D6); link "Pular para o conteúdo" mantido; `pb-24` (e `pb-36` com botão flutuante) |

## 4. Padrões de tela (`src/components/padroes/`)

| Padrão | Mudança |
|---|---|
| `Pagina` | variantes `padrao`, `estreita`, `leitura` **iguais** (larguras só aqui); novo espaçamento (16/24 px) |
| `GradeDeCartoes` | 1/2/3 colunas **iguais**; filhos `<li>` com `Cartao` |
| `FormularioEmSecoes` | 1 coluna / 2 em ≥ 1024 px **iguais**; `AcoesDoFormulario` passa a usar `BarraDeAcao` |
| `LeituraComLateral` | texto até 44 rem **igual**; corpo 17 px/27 px, destaque "Para pensar" em `marca-clara` |
| `CentralDeArea` | grupos em cartões de lista com contador e seta; **máx. 7 opções** como hoje |
| `TabelaDeTrabalho` | cartão de raio 24, cabeçalho `scope="col"` 13 px/700 `tinta-suave`, `caption`, rolagem própria e cabeçalho fixo **como hoje** |
| `BarraDeAcao` (novo) | `data-barra-de-acao`; `fixed inset-x-0 bottom-0 z-30` com fundo `superficie`, borda superior `borda`, padding 12×16, botão principal 52 px (e um secundário à esquerda); `lg:static` e sem fundo/borda (fileira de botões ao fim). Telas que a usam ganham `pb-28` e `scroll-padding-bottom` |
| `PassosDoFormulario` (novo) | barra de 2 segmentos + "Passo X de Y", `role="progressbar"`; usado só no cadastro |

## 5. Início

`CartaoProximaEscala` (`src/app/(app)/inicio/`): cartão de destaque com rótulo "SUA PRÓXIMA ESCALA", data, ministério, função(ões), horário. Botões: **"Confirmar presença"** (reuso de `BotoesResposta`, nome acessível `Confirmar presença: {evento}`), **recusar** (texto visível "Não posso", nome acessível `Recusar: {evento}`) e **link "Pedir troca"** para a tela da escala (nome acessível `Pedir troca: {evento}`; D10). Escala confirmada → "Confirmada" no lugar dos botões; recusada → "Mudar recusa"; sem escala → cartão de boas-vindas. A lista "Precisa de você" mostra só as linhas de `linhasDoPainel`; vazia → "Tudo em dia" (`role="status"`).
