# Modelo de Dados: Nova Identidade Visual e Usabilidade das Telas

## Resumo

**Esta funcionalidade não cria nem altera dados.** Nenhuma tabela, coluna, função de banco, política de acesso ou migração. `meus_dados()`, o registro de dados pessoais (`src/lib/meus-dados/registro.ts`) e a página de privacidade **não mudam**. O que a funcionalidade "modela" são **estruturas de interface**, todas em código e em memória, descritas abaixo para que o plano e as tarefas falem das mesmas coisas.

## Estruturas de interface

### Token visual (arquivo `src/app/globals.css`)

| Campo | Descrição |
|---|---|
| nome | nome semântico em pt-BR (`marca`, `borda-controle`, `tinta-suave`…) |
| valor | hexadecimal (cores), medida (raios) ou sombra |
| papel | para que serve (texto, fundo, contorno de controle, decoração…) |
| pares de contraste | combinações em que é usado e a razão mínima exigida (4,5:1 texto, 3:1 texto grande e contornos) |

Regras: o contraste de cada par é conferido por teste (D14); `marca-logo` **nunca** é texto, botão nem ícone informativo; todo token novo precisa de par de contraste declarado. Lista em [contracts/tokens-e-estilos.md](contracts/tokens-e-estilos.md).

### Aba (`src/lib/navegacao/definicao.ts`), estendida

| Campo | Tipo | Observação |
|---|---|---|
| `rotulo` | texto | nome completo; vira o nome acessível (`aria-label`) |
| `rotuloCurto` | texto, opcional | **novo**; aparece no controle segmentado no celular ("Minhas", "Trocas") |
| `href` | endereço | não muda |
| `pendencia` | chave, opcional | não muda; alimenta o contador da opção |

Regra de uso: **no máximo 3 abas por área**; mais que isso, as raras viram link no fim da lista. `ABAS.informativos` fica com 1 (sem controle); `ABAS.estudos` com 3.

### Ação da área (`ACOES_DA_AREA`), estendida

| Campo | Tipo | Observação |
|---|---|---|
| `rotulo`, `href`, `quem` | como hoje | `quem` continua decidindo **só o que mostrar**; o banco decide o que a pessoa pode |
| `flutuante` | booleano, opcional | **novo**; verdadeiro em "Novo informativo" e "Novo estudo": botão flutuante abaixo de 1024 px |

### Rota (`ROTAS`), ajustada

`/informativos/arquivados` e `/estudos/arquivados` passam a ter `pai` igual à lista (`/informativos`, `/estudos`) em vez de `/inicio`: viram telas internas, com Voltar. Nenhum endereço muda.

### Estado do passo do cadastro (só no componente)

| Campo | Tipo | Observação |
|---|---|---|
| `passo` | `1 \| 2` | `useState` do `FormularioCadastro`; começa em 1 ou no passo do primeiro erro de validação |

Mapa campo → passo: `nome`, `email`, `senha` → 1; `sexo`, `telefone`, `telefone_pais`, `maioridade` → 2 (e `ministerios`, que não tem erro próprio). **Nada é persistido**: sem `localStorage`, `sessionStorage`, cookie nem chamada ao servidor no "Continuar". Os valores ficam nos campos do próprio `<form>` (que continua único).

### Estado do botão "Mostrar" (só no componente)

`visivel: boolean` no `CampoSenha`; alterna o `type` do campo entre `password` e `text`. Nunca é guardado.

## Dados que a funcionalidade **lê** (sem alterar)

| Para quê | De onde | Observação |
|---|---|---|
| Cartão da próxima escala no Início | `minhasEscalas()` (`src/lib/escalas/consultas.ts`) | a mesma consulta de "Minhas escalas"; o Início pega a primeira não cancelada |
| Lista "Precisa de você" | `obterPendencias` + `linhasDoPainel` (`src/lib/navegacao`) | como hoje |
| Boas-vindas de quem não tem ministério | a consulta de "Meus ministérios" que já existe | só para saber se a lista está vazia; nenhum campo novo |
| Estudo em andamento, informativo recente, "Comece por aqui" | `lerResumoProgresso`, `lerContinuar`, `listarInformativos`, `lerComecePorAqui` | como hoje |

## Privacidade (constituição V)

Nenhum dado pessoal novo é coletado, guardado ou exibido a mais pessoas. O cadastro em dois passos **não grava nada antes do envio final** e a senha só existe no campo do formulário. Nenhum registro de uso da interface (nem de qual passo a pessoa abandonou) é criado.
