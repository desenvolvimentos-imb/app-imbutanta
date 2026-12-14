# Contrato das peças: Acabamento visual e padronização

APIs das peças novas e dos ajustes. Nada aqui é rede ou banco: são contratos de componentes e de regras puras. Cores só por tokens.

## `SeletorDeFiltro` (`src/components/base/SeletorDeFiltro.tsx`, cliente)

```ts
type OpcaoDeFiltro = { rotulo: string; href: string; atual: boolean };
type Props = {
  rotulo: string;            // rótulo visível acima do campo ("Ministério", "Situação", "Conclusão")
  nomeAcessivel?: string;    // se diferente do rótulo (ex.: "Filtrar avisos por ministério")
  opcoes: readonly OpcaoDeFiltro[];
  trocar?: "push" | "replace";   // padrão "push"; Notificações usa "replace"
};
```

- Renderiza `<label>` + `<select>` (classes de `estilos-campo.ts`, `min-h-12`, `w-full`; no computador `lg:w-auto lg:min-w-64` quando num grupo de faixa).
- O `value` é o `href` da opção `atual`; `onChange` chama `router.push|replace(href)`.
- Papel ARIA: `combobox` (o do `<select>`); nome acessível = `nomeAcessivel ?? rotulo`.
- Não guarda estado: o servidor re-renderiza com a nova opção `atual`.
- **Substitui** `FiltroEmFolha` (removido, junto com `LinkDeFiltro`/`LIMITE_DE_PILULAS` se ficarem sem uso). Consumidores: `FiltroDaAgenda`, `FiltroAvisos`, `FiltroEstudos`, `FiltroGestao` (escopo **e** situação), `FiltroConclusaoEstudos`, `ListaDeNotificacoes`.
- Variante local: `ListaDePessoas` renderiza o mesmo visual de `<select>` com `onChange` que muda estado (sem `href`): a peça aceita `opcoes` com `valor` e `aoMudar`. Contrato: ou `href` (navega) ou `aoMudar` (local), nunca os dois.

## `NavegacaoDeMes` (`src/components/base/NavegacaoDeMes.tsx`)

```ts
type Props = {
  nomeDoMes: string;                 // "Dezembro de 2026" (já formatado)
  anteriorHref: string;
  proximoHref: string;
  hojeHref?: string;                 // só quando o mês exibido não é o atual
  atalho?: ReactNode;                // Resultado do mês: o campo "Mês" (formulário GET)
  rotulo?: string;                   // aria-label do <nav>, padrão "Mês"
};
```

- Celular: linha 1 = nome do mês; linha 2 = "‹ Anterior" e "Próximo ›" em duas colunas iguais; "Hoje" numa terceira linha de largura total quando existe.
- Computador (`lg:`): uma linha `[‹ Anterior] [nome] [Próximo ›]` e "Hoje" ao lado. Só CSS (`order`, `grid`), sem `matchMedia`.
- Links com `scroll={false}`; `aria-label` "Mês anterior", "Próximo mês", "Hoje"; nome do mês com `aria-live="polite"`.

## `AcaoWhatsApp` (ajuste)

```ts
type Props = { nome: string; telefone: string; whatsapp: boolean; variante?: "botao" | "icone"; mostrarTelefone?: boolean };
```

- `icone`: `<a>` `size-11` com `Icone "whatsapp"`; `aria-label="Abrir conversa no WhatsApp com {nome}"`; nada renderiza sem número/whatsapp. Tabelas da Equipe e de Usuários.
- `botao`: igual a hoje (painel da pessoa e folha). Substitui a prop `apenasLink`.

## `FolhaDeAcoes` (ajuste)

- Sempre centralizada: `inset-0 m-auto h-fit max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-lg`; sem alça; mesmo recuo `px-4` para título, botão de fechar e conteúdo.
- Comportamento inalterado (Esc, clique no fundo, foco devolvido).

## `PainelDaPessoa` (ajuste)

- Cada `Secao` é `<details name="painel-da-pessoa">` (sanfona nativa); "Aptidões" com `open` inicial; conteúdo sem `pl-7`.

## `EditorFuncoes` (ajuste)

- `LinhaFuncao`: título único; botão `aria-label="Renomear a função {nome}"` (ícone `editar`); ao tocar, campo "Novo nome" com `autoFocus`, "Salvar nome", "Cancelar"; sucesso fecha; erro mantém aberta com a mensagem. "Desativar"/"Reativar" inalterados.

## `FaixaDeCartoes` e `colunasDaFaixa` (`src/components/padroes/FaixaDeCartoes.tsx`, `src/lib/relatorios/faixa.ts`)

```ts
// puro, testado: dado o total de cartões devolve as classes de coluna por largura
colunasDaFaixa(total: number): { base: string; md: string; lg: string; xl: string };
```

- Regra: por largura, a maior quantidade de colunas permitida (`md` ≤ 2, `lg` ≤ 3, `2xl` ≤ 6) que **divide o total**; se nenhuma divide (> 1), usa o máximo permitido e a última linha estica (`flex-grow`) sem deixar buraco. Nunca devolve uma configuração com cartão sozinho numa linha quando existir uma divisão exata.
- Classes devolvidas são literais de uma tabela (Tailwind precisa vê-las no código).
- `CartaoNumero` ganha o `<details>` "Como foi calculado" (recolhido no computador; parágrafo visível no celular; parágrafo `print:block` na impressão).

## `EnvelopeDeTabela` (`src/components/padroes/EnvelopeDeTabela.tsx`)

```ts
type Coluna<T> = { id: string; rotulo: string; numerica?: boolean; largura?: string; celula: (linha: T) => ReactNode };
type Props<T> = { titulo: string; legenda?: string; colunas: Coluna<T>[]; linhas: readonly T[]; chave: (l: T) => string; vazio?: ReactNode };
```

- `<section>` com `<h2>` **dentro** do envelope, tabela sobre `TabelaDeTrabalho` (`caption` = título, `scope` em `th`), cabeçalho único (`bg-cabecalho-tabela`), primeira coluna `th scope="row"`, colunas `numerica` com `text-right tabular-nums`, `<colgroup>` com as larguras.
- Celular (`md:hidden`): lista de cartões `<dl>` como hoje; impressão: a tabela como hoje.
- Colunas cujo `celula` devolve vazio em todas as linhas podem ser omitidas pelo chamador (`TabelaRelatorio` faz isso com "Observações").

## Moldura de foto (classe `moldura-de-foto`, `src/app/globals.css`)

*Decisão da implementação: em vez do componente `MolduraDeFoto` previsto no plano, a moldura é uma classe CSS posta no próprio `<img>`. Um componente que embrulhasse a imagem mudaria o layout de dez telas (tamanhos, `object-fit`, `aspect-ratio`) sem ganho; a classe dá o mesmo resultado.*

- `.moldura-de-foto`: fundo `superficie-foto` (aparece atrás de foto com transparência ou com barras laterais); no escuro, `filter: brightness(.9)` (`html[data-tema="escuro"] .moldura-de-foto`) para o branco da foto não gritar. Borda e arredondamento ficam nas classes de cada tela.
- Usada em `MiniaturaAviso`, `MiniaturaEstudo`, `GaleriaFotos`, `CampoImagem`, `BlocoFotosEditor`, `CampoCapa`, `ImagemQuiz`, `CampoImagemQuiz`, `LeituraAviso`, `LeituraAvisoPublico` e `LeituraEstudo`.

## `Icone` (ajuste)

- Novos nomes: `cruz`, `estrela`, `whatsapp` (24×24, traço 1,75, `currentColor`, `aria-hidden`). `NomeDoIcone` se atualiza sozinho.

## Gestão de Estudos

- `Segmentado` com `rotuloDoGrupo="Gerenciar"` e duas opções (`Estudos` → `/estudos/gerenciar`, `Trilhas` → `/estudos/trilhas/gerenciar`), no topo das duas telas de gestão.
- `ACOES_DA_AREA.estudos`: "Novo estudo" (flutuante) e "Gerenciar"; **sem** "Gerenciar trilhas".
