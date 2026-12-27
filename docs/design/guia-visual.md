# Guia visual do app (direção "acolhedor e orientado à ação")

Fonte de verdade do visual e da usabilidade para a funcionalidade de repaginação. Quem implementa (pessoa ou IA) **segue este guia e as telas de referência**; quando houver dúvida de medida, cor ou espaço, o valor exato está no HTML da tela de referência.

- **Telas de referência (HTML, estilos inline com os valores exatos):** [telas/](telas/) — 26 telas.
- **Imagens das telas (para ver sem abrir nada):** [previas/](previas/) — mesmo nome de arquivo, em `.png`.
- **Logo:** [logo/](logo/) (versão verde-azulada e versão preta).
- Todos os nomes e dados nas telas são fictícios ("Pessoa 12", `@teste.local`), como o resto do repositório.

Este guia **não muda regras, permissões, endereços nem textos de conteúdo** do app. Muda a aparência, a organização das telas e alguns pontos de usabilidade listados na seção 8.

---

## 1. Para quem e por quê

- Quase todo mundo usa **no celular**, e há muita **gente mais velha**. O computador é usado sobretudo por líderes e pela secretaria.
- Problemas que a repaginação resolve: "não sei por onde começar", visual pesado (bordas grossas, caixas demais), abas que escondem opções para o lado, botão de criar sem destaque.
- Tom: **acolhedor e próximo**, sem enfeite. O conteúdo manda; a ação principal de cada tela fica a um toque.

### Princípios (valem para toda tela, inclusive as que não têm desenho)

1. **A ação principal à vista.** Cada tela tem uma ação principal clara (botão cheio na cor da marca). Só uma por tela.
2. **O que espera resposta vem antes do que só informa.**
3. **Tudo visível, nada escondido para o lado.** Sem abas que rolam na horizontal: até 3 opções viram controle segmentado; o que é raro vira link no fim da lista.
4. **Nunca só cor.** Estado, tela atual e erro têm texto, ícone ou forma além da cor.
5. **Letra e alvos grandes.** Texto de leitura 17 px, corpo 15–16 px, nada abaixo de 12 px; toque mínimo 44 px (botões principais 48–52 px).
6. **Poucos níveis.** Segue a regra já existente da navegação (no máximo 7 opções por nível, 2 níveis abaixo de uma central).

---

## 2. Fundação

### 2.1 Cores

A cor da logo (`#7A9FA8`) tem contraste de 2,8:1 com branco: **serve para decoração e fundos grandes, nunca para texto, botão ou ícone que carregue informação**. Para tudo que se lê ou se toca, usa-se o verde-azulado escuro.

| Token (proposta de nome) | Valor | Uso | Contraste |
|---|---|---|---|
| `fundo` | `#F6F3EE` | fundo das telas | — |
| `superficie` | `#FFFFFF` | cartões, campos, barras | — |
| `borda` | `#E5DED2` | contorno de cartões, divisórias | decorativa |
| `linha-suave` | `#EFEAE0` | linhas dentro de listas | decorativa |
| `borda-controle` | `#918979` | contorno de campos, opções e botão secundário | 3,5:1 com branco e 3,1:1 com `fundo` |
| `tinta` | `#1B1B1F` | texto principal | > 15:1 |
| `tinta-suave` | `#57534E` | texto de apoio, rótulos pequenos | 6,9:1 sobre `fundo` |
| `marca` | `#2C5663` | botão principal, links, item atual, cartão de destaque, avatar | 8:1 com branco |
| `marca-clara` | `#DCE9EC` | fundo do item atual, etiquetas, opção marcada | texto `marca` sobre ela: > 6:1 |
| `marca-logo` | `#7A9FA8` | só decoração (faixa da tela Entrar, círculo de ministério com texto `#0F2A33`) | texto escuro sobre ela: 5,3:1 |
| `sobre-marca` | `#D6E6EA` e `#B9D3D9` | texto secundário e rótulo dentro do cartão `marca` | 6,1:1 e 5,1:1 |
| `atencao-fundo` / `atencao-texto` | `#FDEBC8` / `#7A3E00` | pendência, "sem resposta", notificação temporário | 7,2:1 |
| `sucesso-fundo` / `sucesso-texto` | `#DCFCE7` / `#14532D` | confirmada, aberta, acertou | > 7:1 |
| `erro` | `#B42318` | borda e texto de erro, contador de notificação nova | 6,6:1 com branco |
| `erro-fundo` / `erro-texto` | `#FDECEA` / `#7A1A12` | mensagem de erro, "errou" | > 7:1 |
| `trilho` | `#E5DED2` e `#EAE4D9` | trilho de barra de progresso; fundo do controle segmentado | decorativa |

Cor de destaque da barra do navegador (`themeColor`) e ícones do app instalado passam a usar `marca` e a logo (seção 9).

> Correção em relação às telas desenhadas: algumas telas de referência usam `#C9C1B2` (ou `#9A9284`) na borda do botão secundário e dos campos. **Use `borda-controle` (`#918979`)**: o `#9A9284` dava 2,78:1 sobre o `fundo` creme (mínimo 3:1 para o contorno de um controle), e o `#C9C1B2` dá 1,8:1. As imagens e os HTML de referência não foram refeitos; vale este guia.

### 2.2 Tipografia

| Papel | Fonte | Tamanho / peso | Onde |
|---|---|---|---|
| Títulos de tela (`h1`) | Montserrat | 25 px / 32 px, 800 (30 px / 38 px no computador) | uma por tela |
| Títulos de seção (`h2`) | Montserrat | 17–21 px, 800 | seções, cartões |
| Número grande | Montserrat | 30–34 px, 800 | relatórios, resultado do quiz |
| Corpo | Figtree | 15–16 px, 400–600 | tudo mais |
| Leitura (estudo, aviso) | Figtree | 17 px / 27 px | texto corrido |
| Rótulo pequeno em maiúsculas | Figtree | 12 px, 700, espaçamento 0,08em | "SUA PRÓXIMA ESCALA", "PRECISA DA SUA RESPOSTA" |
| Apoio | Figtree | 13–14 px, `tinta-suave` | datas, descrições |

As fontes entram pelo `next/font` (baixadas no build e servidas pelo próprio app, sem pedir nada ao Google quando a pessoa abre o app). Montserrat só nos pesos 700 e 800.

### 2.3 Forma e espaço

- **Raios:** cartões 20 px (cartão de destaque e blocos grandes 24 px); botões e campos 14 px; etiquetas e contadores em pílula (999 px); opções em cartão 14–16 px.
- **Espaçamento:** base de 4 px. Entre blocos de uma tela: 14–16 px (celular) e 20–24 px (computador). Margem lateral da tela: 16 px (20 px em formulários e leitura).
- **Sombra:** quase nenhuma. Só folhas e menus sobrepostos e o seletor ativo do controle segmentado. O resto usa contorno `borda`.
- **Largura no computador:** coluna lateral de 248 px; conteúdo com 40 px de margem; continua valendo o limite de 90 rem e a regra de não escrever larguras de contêiner fora de `padroes/` e `casco/`.

### 2.4 Ícones

Traço de 1,75–2 px, 22 px na navegação, 20 px no resto, `currentColor`, desenhados em SVG (inline ou componente). **Sem emoji** em nenhum lugar (o emoji muda de aparência em cada aparelho e destoa do resto). Ícones só decorativos levam `aria-hidden="true"`; botão só com ícone leva `aria-label`.

---

## 3. Componentes

Cada componente abaixo existe em pelo menos uma tela de referência (indicada). Os trechos de Tailwind mostram a intenção e usam os tokens da seção 2.1 (a implementação define os tokens em `@theme` no `globals.css`, no estilo do Tailwind v4 que o projeto já usa).

### 3.1 Botão

| Variante | Visual | Referência |
|---|---|---|
| Primário | fundo `marca`, texto branco, 700, altura 48 (52 em formulário e barra fixa), raio 14 | todas |
| Secundário | fundo branco, borda 2 px `borda-controle`, texto `tinta`, 700 | `escalas`, `pedidos-e-aprovacoes` |
| Sobre cartão de destaque | primário vira fundo branco com texto `marca`; secundário vira contorno 2 px `#8DB1BA` com texto branco | `inicio-celular` |
| Link-ação | sem fundo, texto `marca`, 700, altura mínima 44 | "Esqueci a minha senha", "Ver avisos arquivados" |

```
primário:   min-h-12 rounded-[14px] bg-marca px-5 text-base font-bold text-white focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-marca
secundário: min-h-12 rounded-[14px] border-2 border-borda-controle bg-superficie px-5 text-base font-bold text-tinta
```

- O botão de criar **só aparece para quem pode criar** (regra existente), e fica longe das iniciais da pessoa.
- **Não há botão flutuante** (ADR 0045). No computador, "Novo …" é um botão primário na linha do título, à direita (`avisos-computador`). No celular ele fica dentro da tela de gestão, que se abre pelo link "Gerenciar" no fim da lista.
- `BotaoEnviar` continua desativando durante o envio ("Aguarde...").

### 3.2 Campo de formulário

Rótulo **sempre visível acima**, 15 px, 700 (exceção: no celular, a busca por título e o único filtro de uma lista guardam o rótulo só para o leitor de tela; a dica do campo e a opção mostrada dizem o que são). Campo com 52 px de altura, borda 2 px `borda-controle`, raio 14, texto 16 px. Dica abaixo, 13 px `tinta-suave`. Erro: borda 2 px `erro`, ícone de notificação e mensagem 14 px em `erro` (700) abaixo, ligada ao campo por `aria-describedby`. Foco: contorno de 3 px na cor `marca`. Referências: `entrar`, `entrar-com-erro`, `cadastro-passo-1`, `nova-escala`.

```
rótulo:  text-[15px] font-bold
campo:   mt-1.5 min-h-[52px] rounded-[14px] border-2 border-borda-controle bg-superficie px-3.5 text-base text-tinta focus:outline-3 focus:outline-offset-2 focus:outline-marca aria-[invalid=true]:border-erro
erro:    mt-1.5 flex items-center gap-1.5 text-sm font-semibold text-erro
```

Senha: botão "Mostrar" dentro do campo (novo; ver seção 8).

### 3.3 Escolha em opções (um ou vários)

Cada opção é um **cartão clicável inteiro** de no mínimo 52–64 px, raio 14–16, borda 2 px. Marcada: fundo `marca-clara`, borda `marca`, texto 700, círculo (um) ou quadrado com "✓" desenhado (vários) preenchido em `marca`. Desmarcada: fundo branco, borda `borda-controle`. Dois a três itens curtos ficam lado a lado (sexo); mais que isso, em coluna. Referências: `cadastro-passo-2` (sexo, ministérios), `quiz-pergunta`, `responder-disponibilidade` (três botões por data: Disponível ✓, Indisponível ✕, Sem resposta ?, com ícone e texto).

### 3.4 Controle segmentado (substitui as abas arredondadas)

Faixa `#EAE4D9` com raio 16 e 4 px de respiro, opções de **largura igual** ocupando toda a largura, altura 44. Atual: fundo branco, texto `marca`, 800, sombra leve, `aria-current="page"`. Contador de pendência: selo âmbar no canto superior direito da opção. Rótulos curtos no celular ("Minhas", "Trocas", "Disponibilidade"), **mantendo o nome completo para leitor de tela** (`aria-label="Minhas escalas"`). Referência: `escalas`, `estudos`, `ministerios`, `notificacoes`.

Regra de uso: **até 3 opções** = controle segmentado. **Mais de 3**: as principais viram segmentado e as raras viram link no fim da lista ("Ver … arquivados"). Nunca rolagem lateral.

### 3.5 Cartão

Fundo branco, borda 1 px `borda`, raio 20, padding 16 (22 no computador). Cartão que é clicável inteiro é um `<a>` (sem botão dentro de link). Variantes:

- **Cartão de destaque (hero):** fundo `marca`, texto branco, raio 24, padding 20. Rótulo em maiúsculas `#B9D3D9`, título em Montserrat 22–28, apoio `#D6E6EA`, botões como em 3.1. Usado **uma vez por tela** (próxima escala, "continue de onde parou", resultado do quiz, boas-vindas). Referência: `inicio-celular`, `estudos`, `quiz-resultado`, `inicio-novo-membro`.
- **Cartão de ação:** cartão com a pergunta e os botões dentro (confirmar presença, aceitar/recusar). Referência: `escalas`, `pedidos-e-aprovacoes`.
- **Cartão-resumo de número:** rótulo 14 px, número Montserrat 34, barra de porcentagem ou frase de apoio. Referência: `relatorios-computador`.

### 3.6 Lista com linhas

É a forma padrão de lista no celular (`CLASSES_LINHAS` e `CLASSES_LINHA`, em `base/Cartao`). Cartão por item fica para quando o conteúdo pede (prévia de aviso, ação com botões). Dentro de um cartão: linhas de no mínimo 56–64 px separadas por `linha-suave`, com texto à esquerda, contador opcional e seta `›` à direita. Uma linha inteira é um link. Referência: `inicio-celular` ("Precisa de você"), `central-do-ministerio`, `estudos`.

### 3.7 Etiqueta, selo e contador

- **Etiqueta (pílula):** 12 px, 700, padding 4×10. Neutra (`marca-clara`/`marca`, ex.: ministério), atenção, sucesso ou erro (pares de cor da seção 2.1). **Sempre com texto**.
- **Contador de pendência:** círculo ou pílula de 24 px, fundo `atencao-fundo`, número 13 px 800 em `atencao-texto`. Sino de notificações: contador `erro` com texto branco.
- **Notificação não lido:** ponto `erro` de 10 px **mais** título em negrito (nunca só o ponto).

### 3.8 Barra de progresso

Trilho de 6–8 px, raio total, preenchimento `marca`; ao lado ou abaixo o texto ("3 de 5 concluídos"). `role="progressbar"` com `aria-label` nos casos em que não houver texto equivalente.

### 3.9 Navegação

- **Celular (< 1024 px): barra inferior** de 72 px, branca, borda superior `borda`. Cinco itens iguais (Início, Escalas, Avisos, Estudos, Ministérios), ícone de 22 px + rótulo de 11 px. **Item atual:** ícone dentro de uma pílula `marca-clara` de 52×30, texto `marca` em 600, `aria-current="page"`. Indicador de pendência no ícone, com texto para leitor de tela.
- **Computador (≥ 1024 px): coluna lateral** de 248 px, fixa, branca, borda direita `borda`; logo e nome no topo; itens de 48 px com raio 14; atual: fundo `marca-clara`, texto `marca`, 700.
- **Uma só `<nav>`**, reposicionada por CSS (regra existente: sem trocar componente por JavaScript conforme a largura).
- **Cabeçalho:** título da tela à esquerda; sino de notificações e iniciais da pessoa à direita (44 px, redondos). Telas internas: botão **Voltar** com seta e o nome da tela-pai, 44 px de altura, `marca`, 700. A partir de 1024 px, onde há trilha, ela ocupa o lugar do Voltar (na mesma linha do sino), sem repetir a mesma informação.

### 3.10 Barra fixa de ação

Em formulários, leitura e resposta de disponibilidade: faixa branca colada embaixo, borda superior `borda`, padding 12×16, com o botão principal (e um secundário à esquerda quando houver). **Nessas telas a barra de navegação inferior some** para não empilhar duas barras. Referência: `nova-escala`, `leitura-estudo`, `responder-disponibilidade`, `quiz-pergunta`, `quiz-resultado`.

### 3.11 Folha de baixo (menu da pessoa)

Abre de baixo com fundo escurecido (token `veu`), canto superior 28 px, alça de 44×5, cabeçalho com iniciais, nome e função, botão de fechar de 44 px, itens de 56 px com contador e seta, e "Sair" como botão secundário **separado**, no fim, com texto `erro`. *(Isto vale para o menu da pessoa. A folha de ações de uma pessoa, `FolhaDeAcoes`, é desde a 028 sempre um painel centralizado, com margens iguais em qualquer largura, sem alça.)* Referência: `menu-da-pessoa`. Continua fechando por toque fora, `Esc` e escolha de item, devolvendo o foco ao botão que abriu (regra existente).

### 3.12 Mensagens

Faixa com ícone + texto, borda 2 px e fundo pálido: **erro** (`erro`/`erro-fundo`/`erro-texto`), **atenção** (âmbar) e **informação** (`marca-clara`). `role="alert"` para erro, `role="status"` para o resto (como hoje). Referência: `entrar-com-erro`.

### 3.13 Estado vazio e estado de erro

Bloco centralizado: círculo de 104 px (cor da situação), ícone de 44 px, título (Montserrat 21), frase de 16 px em `tinta-suave` com no máximo 300 px de largura e, se houver caminho, um botão primário. Cores do círculo: `marca-clara` (vazio normal), âmbar (problema temporário, ex.: sem conexão), nunca vermelho (vermelho é só para erro de preenchimento). Referência: `escalas-vazio`, `sem-conexao`, `aguardando-aprovacao`, `inicio-novo-membro`.

### 3.14 Tabela de trabalho (computador)

Dentro de um cartão de raio 24: título e frase de apoio no alto, `<table>` com `<caption>` (oculta), cabeçalho `scope="col"` em 13 px 700 `tinta-suave` sobre `#FBF9F5`, linhas de 14×16 de padding separadas por `linha-suave`, situação em etiqueta. No celular as tabelas continuam como hoje (`TabelaDeTrabalho`: rolagem própria dentro de uma caixa), só com o novo visual. Referência: `relatorios-computador`.

### 3.15 Logo e identidade

Logo verde-azulada em um **quadrado branco** de raio 10 com borda `borda` (40 px na coluna lateral, 36 px no cabeçalho do Início do celular, 64–88 px na tela Entrar). A versão preta é para uso em impressão (relatórios impressos). A faixa da tela Entrar usa `marca-logo` como fundo e texto `#0F2A33`.

---

### 3.16 Padrões do acabamento (028)

- **Filtro de dados = lista de seleção** (`SeletorDeFiltro`, `<select>` nativo, a opção atual sempre à vista, a escolha continua no endereço onde já estava). Aba, alternador de visão (Lista/Mês, Próximas/Passadas) e escolha de formulário não mudam de peça.
- **Faixa de controles na largura da área**: abas de área, filtro e alternador ocupam a largura do conteúdo, nunca uma faixa estreita à esquerda. Telas com dois filtros usam `grid gap-3 lg:grid-cols-2`.
- **Primeiro o conteúdo** (constituição, princípio I): no celular, busca e filtros ficam numa linha, com os filtros atrás de "Filtros" (`BuscaComFiltros`); filtro e Lista/Mês dividem uma linha; texto explicativo vem depois da lista; "Gerenciar" e "Ver … arquivados" ficam no fim (`RodapeDaArea`).
- **Um botão cheio por tela**: numa lista com ações repetidas ("Publicar", "Adicionar vaga"), elas são secundárias.
- **Navegação de mês** (`NavegacaoDeMes`): no computador anterior, mês e próximo na mesma linha, "Hoje" só fora do mês atual; no celular o mês numa linha e os botões abaixo.
- **WhatsApp**: ícone discreto ao lado do telefone nas tabelas (`AcaoWhatsApp variante="icone"`, alvo de 44 px, nome acessível completo); botão com texto no celular e nos painéis.
- **Painel da pessoa**: seções em sanfona (`<details name>`); o nome da pessoa só no título, os nomes acessíveis dos botões levam o nome completo.
- **Tipos de evento**: ícones do traço do app (cruz, pessoas, livro, estrela, calendário), sempre com o nome do tipo em texto ao lado ou como nome acessível. Símbolos de texto (◆ ● ■ ★ ✓ ⓘ) não são usados: use `Icone`.
- **Relatórios no computador**: faixa única de cartões-resumo com colunas fixas por largura (`colunasDaFaixa`), tabelas no mesmo envelope (`EnvelopeDeTabela`, título dentro, números à direita), "como foi calculado" recolhido.

### 3.17 Modo escuro (028)

Escolha em Conta → Aparência: **Claro (padrão)**, Escuro ou Automático (segue o aparelho), guardada só no aparelho (`localStorage["im-butanta:tema"]`). Um script em linha no `<head>` (`src/lib/tema/script.ts`) grava `data-tema` no `<html>` antes da primeira pintura, sem piscar. O escuro é o mesmo conjunto de tokens com outros valores, num bloco `@media screen { html[data-tema="escuro"] { … } }` em `globals.css` (a impressão fica sempre clara). Regras para telas novas:

- o cartão de destaque (`classesCartao("destaque")`) tem os próprios valores de marca no escuro (classe `cartao-destaque`, logo depois do bloco do tema): verde-azulado fechado com texto claro, porque o azul claro da `marca` ofusca num bloco grande. Uma superfície dentro dele (`bg-superficie`, como o formulário de recusa da escala) volta sozinha à marca normal; outro fundo claro ou escuro posto dentro do cartão precisa do mesmo cuidado;
- só tokens; **proibido** `text-white`, `bg-white`, `text-black`, `bg-black` e hexadecimais soltos (`tests/unit/sem-cores-antigas.test.ts`). Texto sobre fundo `marca` usa `text-na-marca`; fundo de diálogo e campo usa `bg-superficie`; fundo atrás de diálogo usa `bg-veu`;
- fotos recebem a classe `moldura-de-foto` no `<img>` (fundo `superficie-foto` e leve escurecimento no escuro);
- exceções fixas de propósito: logo da igreja, botão do Google, impressão, cópia dos dados pessoais, ícone do app e e-mails;
- cor nova entra nos **dois** temas e no par de contraste de `tests/unit/tokens-contraste.test.ts`; falha de contraste no escuro se corrige no token, não na tela.

## 4. Padrões de tela

Os seis padrões que já existem em `src/components/padroes/` (`Pagina`, `GradeDeCartoes`, `TabelaDeTrabalho`, `FormularioEmSecoes`, `LeituraComLateral`, `CentralDeArea`) **continuam sendo o ponto de entrada de toda tela**. A repaginação muda o visual deles e do casco (`src/components/casco/`) e dos componentes básicos (`Botao`, `Campo`, selos, mensagens). Por isso **telas que usam esses padrões herdam o visual sem ser reescritas**.

| Padrão | Como fica | Referência |
|---|---|---|
| Início | saudação; no computador, duas colunas fixas: escala, culto, eventos e avisos (em linhas) à esquerda; "Precisa de você" (uma linha quando não há nada), convites e **um** cartão de estudo à direita | `inicio-celular`, `inicio-computador`, `inicio-novo-membro` |
| Lista de cartões (`GradeDeCartoes`) | 1 coluna no celular, 2 e 3 colunas nas telas maiores; cartão com etiqueta, título, prévia e data; "Ver … arquivados" como link ao fim | `avisos`, `avisos-computador`, `ministerios` |
| Formulário (`FormularioEmSecoes`) | campos de 3.2, opções de 3.3, barra fixa de ação; formulário longo pode ser dividido em passos (seção 8) | `nova-escala`, `cadastro-passo-1`, `cadastro-passo-2` |
| Leitura (`LeituraComLateral`) | voltar, rótulo em maiúsculas, título, meta, texto de 17 px, destaque "Para pensar" em `marca-clara`, barra fixa com a ação | `leitura-estudo` |
| Central (`CentralDeArea`) | título, descrição, etiqueta de papel e grupos nomeados em cartões de lista | `central-do-ministerio` |
| Tabela de trabalho (`TabelaDeTrabalho`) | seção 3.14 | `relatorios-computador` |
| Passo a passo | barra de 2 segmentos + "Passo 1 de 2", botão voltar para o passo anterior | `cadastro-passo-1`, `cadastro-passo-2` |
| Estados | vazio, erro, sem conexão, aguardando aprovação | seção 3.13 |
| Pergunta e resultado | progresso + enunciado grande + alternativas em opções; resultado com cartão de destaque e lista de acertos/erros com ícone e texto | `quiz-pergunta`, `quiz-resultado` |

---

## 5. Mapa: toda tela do app e o padrão que ela segue

As telas marcadas **desenhada** têm referência. As demais **não foram desenhadas porque reutilizam um padrão**: aplicam-se os componentes do capítulo 3 e o padrão indicado. Na dúvida, copie a tela de referência mais parecida.

| Área / tela (rota) | Padrão e referência |
|---|---|
| Entrar (`/entrar`) | **desenhada:** `entrar`, `entrar-com-erro` |
| Criar conta (`/cadastrar`) | **desenhada:** `cadastro-passo-1`, `cadastro-passo-2` |
| Recuperar e redefinir senha | formulário curto, mesma faixa e campos de `entrar` |
| Completar cadastro | formulário (como `cadastro-passo-2`), com "Agora não" como link-ação |
| Aguardando aprovação, cadastro recusado, acesso removido | **desenhada:** `aguardando-aprovacao`; as outras duas usam o mesmo bloco com outro texto |
| Início | **desenhada:** `inicio-celular`, `inicio-computador`, `inicio-novo-membro` |
| Escalas: minhas, pedidos de troca, disponibilidade | **desenhada:** `escalas`, `escalas-vazio`; trocas e disponibilidade usam o mesmo controle segmentado e cartões de ação |
| Responder consulta de disponibilidade | **desenhada:** `responder-disponibilidade` |
| Consultas de disponibilidade (líder), nova consulta | lista de cartões + formulário (`nova-escala`) |
| Escalas do ministério, nova escala, editar escala | **desenhada:** `nova-escala`; lista de escalas como cartões (`escalas`) |
| Avisos: lista, arquivados | **desenhada:** `avisos`, `avisos-computador` |
| Aviso (leitura) | `leitura-estudo` |
| Gerenciar e criar aviso | formulário + lista de cartões; botão "Novo aviso" como em 3.1 |
| Página pública de avisos | lista de cartões com `CabecalhoPublico` e a faixa/logo de `entrar` |
| Estudos: lista, trilhas, meu progresso, arquivados | **desenhada:** `estudos` (segmentado de 3 + link "arquivados") |
| Estudo (leitura), trilhas (leitura) | **desenhada:** `leitura-estudo` |
| Quiz: responder e resultado | **desenhada:** `quiz-pergunta`, `quiz-resultado` |
| Gerenciar estudos, trilhas e quiz; editores de blocos e de quiz | formulário em seções + lista de cartões + barra fixa; sem desenho próprio |
| Ministérios: meus, todos | **desenhada:** `ministerios` |
| Central do ministério | **desenhada:** `central-do-ministerio` |
| Funções e aptidões, participantes | lista com linhas (3.6) + formulário |
| Louvor: gerar, conferência, regras | tabela de trabalho (3.14) + formulário em seções; sem desenho próprio |
| Pedidos e aprovações | **desenhada:** `pedidos-e-aprovacoes` |
| Usuários | tabela de trabalho (3.14) no computador, lista de cartões no celular |
| Relatórios e impressão | **desenhada:** `relatorios-computador`; a página de impressão **não** usa o novo visual de tela (continua sóbria, preto no branco, logo preta) |
| Notificações (lista e detalhe), preferências de notificações | **desenhada:** `notificacoes` |
| Minha conta | **desenhada:** `conta` |
| Meus dados, confirmar, baixar | leitura + cartões como `conta` |
| Termos e privacidade | leitura (`leitura-estudo`) |
| Menu da pessoa | **desenhada:** `menu-da-pessoa` |
| Estado de erro de carregamento e "não existe" | `sem-conexao` e bloco de 3.13 |

---

## 6. Acessibilidade e regras do projeto que continuam valendo

- WCAG AA: texto 4,5:1, texto grande e bordas de controle 3:1 (a tabela de 2.1 já foi conferida). **Se uma cor nova entrar, confira o contraste.**
- Toque mínimo de 44 px; rótulos de formulário sempre visíveis; foco visível de 3 px; uso completo por teclado; leitor de tela (`aria-current`, `aria-label` em botões só com ícone, `role="alert"`/`status`).
- Conferir em **360 px e 1280 px** (e 1920 px em leitura e tabela), sem rolagem horizontal da página, com zoom de 200% sem corte.
- Comportamento responsivo **só por CSS** (`sm:`, `lg:`), nunca `matchMedia`.
- Nenhuma largura de contêiner fora de `padroes/` e `casco/` (o teste `sem-larguras-proprias` confere).
- Os destinos, as abas e os itens de menu continuam saindo de `src/lib/navegacao/definicao.ts`; **nada de lista de links escrita à mão**.
- Textos da interface em português; os textos de conteúdo e as mensagens do app **não mudam** (os textos das telas de referência que forem exemplos, como "Senha incorreta", seguem o texto real que o app já tem).
- Os testes de ponta a ponta localizam elementos por nome e papel: **não mude o nome acessível** de botões, links e campos (mesmo quando o texto visível encurta, como "Minhas" para "Minhas escalas").

---

## 7. O que NÃO muda

Regras de negócio, permissões, banco de dados, migrações, endereços das telas, textos de conteúdo, e o que cada papel vê. Nenhuma dependência paga. A repaginação é feita nos componentes e nas telas, sem tocar `supabase/`.

---

## 8. Mudanças de comportamento (além do visual) que esta funcionalidade inclui

Estas mudanças **vão além de cor e espaço**; cada uma precisa de teste e foi decidida na conversa de design:

1. **Abas viram controle segmentado de largura igual, sem rolagem lateral.** "Arquivados" (avisos e estudos) deixa de ser aba e vira o link "Ver … arquivados" no fim da lista; a rota continua a mesma. A definição de abas em `definicao.ts` e os testes de navegação mudam de acordo.
2. **Botão de criar** (novo evento, aviso e estudo): botão na linha do título no computador; no celular, dentro de "Gerenciar" (ADR 0045), só para quem já pode criar hoje.
3. **Cartão da próxima escala no Início** traz "Confirmar presença" e "Pedir troca" no próprio cartão (usam as ações que a pessoa já tem, sem regra nova: confirmar responde na hora; "Pedir troca" é um **link para a tela da escala**, onde hoje cada vaga da pessoa tem o pedido de troca, em que ela escolhe quem assume a vaga — o pedido é por vaga e depende da lista de candidatos, que só essa tela consulta). Em Escalas, o botão "Não posso" é a ação "Recusar" de hoje (motivo opcional incluído); o texto visível pode ser mais próximo, mas **o nome acessível continua "Recusar: …"**. Se a escala já foi confirmada, o cartão mostra "Confirmada" no lugar dos botões. Se a pessoa **não participa de nenhum ministério**, aparece o cartão de boas-vindas; se participa mas não tem escala próxima, o cartão diz "Você não tem escala próxima" e leva a Escalas.
4. **Cadastro em dois passos** (acesso; depois sobre você), com os mesmos campos e validações. Os dados do passo 1 ficam só na própria tela enquanto a pessoa avança e volta (**nada é gravado no aparelho nem no servidor antes do envio final, e a senha nunca é guardada fora do formulário**); quem entra pelo Google continua sem o passo 1. Nada muda no que é gravado.
5. **"Mostrar" na senha** (entrar e criar conta).
6. **Ícones desenhados no lugar de emoji** na lista de notificações e onde mais houver.
7. **Barra de navegação some nas telas de leitura, formulário e quiz**, dando lugar a uma barra fixa de ação.
8. **Estados vazios e de erro** com texto e caminho (botão) em vez de tela vazia.

Se o plano encontrar um motivo técnico para não fazer algum destes itens, ele deve **dizer qual e propor a alternativa**, não ignorar.

---

## 9. Identidade e instalação (PWA)

- `themeColor` do `layout.tsx` passa de `#1e3a8a` para `#2C5663`.
- Ícones do app instalado (`public/icons/`): refeitos a partir da logo verde-azulada. A decisão e os tamanhos entram no registro de decisão (ADR 0030).
- Fontes Figtree e Montserrat via `next/font` (grátis, servidas pelo próprio app); registrar no ADR que **não há custo nem chamada externa em tempo de uso** (constituição, princípio VI).
- A logo vai para `public/` (usada no casco e na tela Entrar); o arquivo de origem fica em `docs/design/logo/`.

---

## 10. Ordem de aplicação (camadas)

A ordem reduz retrabalho porque cada camada herda da anterior. Cada camada pode ser entregue e conferida sozinha.

1. **Fundação:** tokens de cor, fontes, raios e sombras no `globals.css`; `themeColor`; logo; ADR.
2. **Componentes básicos:** `Botao`/`estilos-botao`, `Campo`, caixas de opção, selos, contadores, mensagens, barra de progresso, estados vazio e de erro.
3. **Casco e navegação:** barra inferior, coluna lateral, cabeçalho, voltar, menu da pessoa em folha de baixo, sino, controle segmentado no lugar das abas.
4. **Padrões de tela:** `Pagina`, `GradeDeCartoes`, `FormularioEmSecoes`, `LeituraComLateral`, `CentralDeArea`, `TabelaDeTrabalho`, mais a barra fixa de ação.
5. **Telas desenhadas, por área, nesta ordem:** Entrar e cadastro; Início; Escalas e disponibilidade; Avisos; Estudos, leitura e quiz; Ministérios e central; Notificações e conta; Pedidos e aprovações e Relatórios.
6. **Telas sem desenho:** conferir uma a uma que herdaram o visual dos padrões; ajustar o que sobrar (Louvor, editores, gestão, Usuários).
7. **Conferência final:** 360 px e 1280 px, zoom de 200%, contraste, teclado e leitor de tela nas telas principais; suíte de testes inteira.

---

## 11. Diferenças conhecidas entre as telas de referência e a realidade

- Dados e textos de exemplo são fictícios e podem diferir dos reais (nomes, datas, mensagens de notificação).
- As telas de referência foram desenhadas só para o celular (390 px) e, em quatro casos, para o computador (1280 px). Tablet (640–1023 px) segue o celular com grades de 2 colunas, como já é hoje.
- O logo nas telas aparece sobre fundo branco; em fundo colorido use sempre o quadrado branco de 3.15.
