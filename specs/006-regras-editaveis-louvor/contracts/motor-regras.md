# Contrato do Motor e do Catálogo de Regras: Regras Editáveis do Louvor

Interface dos módulos TypeScript em `src/lib/louvor/`. Complementa o
[contrato do motor da 005](../../005-geracao-escalas-louvor/contracts/motor-geracao.md): **continuam
valendo** todas as garantias dele (puro, sem banco, rede, relógio nem sorteio; determinístico; regras
obrigatórias nunca violadas pelo gerador). Aqui estão só as **mudanças** e os módulos novos.
Motivos em [research.md](../research.md) (Decisões 2 a 5 e 10).

## 1. Catálogo de tipos (`tipos-regra.ts`)

Fonte única do que o app sabe fazer com cada tipo de regra. Formulário, validação, texto,
diferenças, aviso de consequência e prompt **só leem daqui**.

```ts
type ChaveDeRegra =                       // tipo + variante ou escopo
  | "elegibilidade" | "composicao_sexo" | "excecao_acumulo" | "dependencia_pessoas"
  | "afinidade_familiar" | "limite_participacoes/funcao" | "limite_participacoes/pessoa"
  | "prioridade_preenchimento/equilibrio" | "prioridade_preenchimento/audio"
  | "prioridade_preenchimento/instrumento_antes_audio"
  | "prioridade_preenchimento/dependente_no_audio" | "prioridade_preenchimento/ordem_de_conflito";

type CampoDeRegra = {
  nome: string;                           // nome do parâmetro (nunca mostrado ao líder)
  rotulo: string;                         // "Máximo de participações por mês"
  ajuda: string;                          // explicação em português
  tipo: "inteiro" | "sim_nao" | "funcao" | "lista_de_vagas" | "lista_de_opcoes" | "ordem_de_termos";
  minimo?: number; maximo?: number;       // única fonte dos limites numéricos
  opcoes?: { valor: string; rotulo: string }[];
  /** Só aparece (e só vale) para estas classificações; sem o atributo, vale para todas. Ex.:
   *  `pode_ultrapassar_para` do limite por função só existe em preferência, e o do limite por
   *  pessoa só em preferência (obrigatório é teto rígido). */
  visivelQuando?: ClassificacaoRegra[];
};

type DescritorDeRegra = {
  chave: ChaveDeRegra;
  tipo: TipoRegra;
  titulo: string;                         // "Limite de participações por função"
  explicacao: string;                     // para a lista de tipos da tela "nova regra" e para o prompt
  classificacoesPermitidas: ClassificacaoRegra[];
  essencial: { motivo: string } | null;   // mostrado ao líder junto da regra
  admiteVarias: boolean;                  // só "limite_participacoes/funcao"
  prefixoDeCodigo: string;                // "limite_funcao"
  campos: CampoDeRegra[];
  esquema: z.ZodType;                     // estrito; aplica os valores padrão ao ler
  exemplo: Record<string, unknown>;       // usado no prompt
  descrever(parametros: unknown, classificacao: ClassificacaoRegra): string;   // texto em pt-BR
  /** Consequência em linguagem simples, ou null. Recebe `RegraDoConjunto` (e não `Regra`) porque
   *  desativar uma obrigatória é a forma principal de afrouxar e depende do campo `ativa`. */
  afrouxa(antes: RegraDoConjunto, depois: RegraDoConjunto): string | null;
};

function descritorDe(regra: { tipo: TipoRegra; parametros: unknown }): DescritorDeRegra;
const CATALOGO: readonly DescritorDeRegra[];
```

- **Campos condicionais** (`visivelQuando`): o formulário **esconde** o campo fora das classificações
  indicadas. O validador **ignora** o valor de um campo oculto e o **normaliza** ao salvar e ao
  exportar (volta ao padrão do catálogo), de modo que trocar a classificação nunca deixa um parâmetro
  "fantasma" que o motor ignora mas o texto da regra cita. `descrever` também só cita campos visíveis.
- `descreverRegra` da 005 passa a chamar `descritorDe(regra).descrever(...)`; o texto **não** muda
  para as regras padrão (teste de equivalência de textos).
- **Classificação e "afrouxar"** (tabela completa em [Decisão 3](../research.md#decisao-3)): a regra
  é **afrouxada** quando (a) uma obrigatória é **desativada**; (b) passa de **obrigatória para
  preferência**; (c) um parâmetro fica menos restritivo: limite por pessoa ou por função **maior**,
  máximo de vagas por culto **maior**, vaga retirada de "não ocupa", ou um dos mínimos por sexo da
  composição **menor**. `afrouxa` devolve a explicação, por exemplo: "Com esta mudança, a geração
  poderá escalar a mesma pessoa em duas vagas no mesmo culto." ou "Com esta mudança, quem tem Vocal 3
  poderá ser escalada mais de uma vez por mês."

## 2. Validação de um conjunto (`conjunto-regras.ts`)

```ts
type ErroDeRegra = { codigo: string | null; campo: string | null; mensagem: string };

function validarConjunto(
  regras: RegraDoConjunto[],
  contexto: { funcoes: { nome: string; ativa: boolean }[]; nomesDePessoas: string[] },
): ErroDeRegra[];                          // lista vazia = pode testar e publicar
```

Aplica a tabela de verificações de [data-model.md](../data-model.md#regras-de-validação-do-conteúdo-feitas-no-app-a-partir-do-catálogo).
Mensagens sempre em português, apontando a regra (pelo texto do tipo, não só pelo código) e o campo
(pelo **rótulo**). Pura e testada sem banco. A mesma função valida a edição, a publicação e o conteúdo
importado.

## 3. Mudanças no motor

### 3.1 Parâmetros lidos (`regras.ts`, `interpretarRegras`)

```ts
type LimiteDaFuncao = {
  codigo: string; funcao: string; maximoPorMes: number; naoOcupaVagas: string[];
  vagaOpcional: boolean; rigido: boolean; podeUltrapassarPara: string[];
};

type ParametrosMotor = {
  // ... os campos da 005 ...
  limitesPorFuncao: LimiteDaFuncao[];      // substitui `vocal3` (era no máximo um)
  limiteMensal: { codigo: string; preferido: number; rigido: boolean; podeUltrapassarPara: string[] } | null;
};
```

- `rigido` é `classificacao === "obrigatoria"`. É a **única** forma de o motor saber a classificação.
- A lista `limitesPorFuncao` vem de **todas as regras ativas** de `limite_participacoes/funcao`; a
  ordem é a de `ordem` e depois `codigo` (determinismo). Duas regras para a **mesma função** são erro
  de validação (o catálogo impede; o motor também recusa com `ErroRegra`).
- Parâmetros novos com padrão que reproduz a 005: `vaga_opcional` (padrão `true`) e
  `pode_ultrapassar_para` (padrão `[]`).
- `interpretarRegras` continua **exigindo** as regras essenciais (elegibilidade, composição, uma
  função por culto, dependência); como o catálogo as torna não desativáveis, esse erro só ocorre com
  dados corrompidos, e a mensagem manda restaurar uma versão anterior.

### 3.2 Semântica da classificação nos limites

| Regra | Obrigatória (`rigido`) | Preferência |
|-------|------------------------|-------------|
| **Limite por pessoa** (`limite_mensal`) | O limite é **teto rígido**: o candidato que o ultrapassaria é descartado (a vaga fica em aberto e a limitação é registrada); a conferência acusa a ultrapassagem como **violação** (código da regra) e **não** gera "acima do limite" | Como na 005: pode ultrapassar para `pode_ultrapassar_para`, justificando no relatório |
| **Limite por função** (ex.: Vocal 3) | Como na 005: nunca ultrapassa; a ultrapassagem é violação, aceitável como exceção do líder | Pode ultrapassar para `pode_ultrapassar_para` (padrão: nunca, então só a edição manual do líder ultrapassa); a ultrapassagem vira **preferência flexibilizada** (`acima_do_limite`, com a função) e **não** violação |

- A **restrição do mês** de limite continua como na 005 (obrigatória, com preferido e máximo
  opcionais). Quem tem restrição de limite **no mês** segue a restrição; o teto rígido da regra vale
  para as demais pessoas.
- `vaga_opcional`: se verdadeiro, a vaga da função não preenchida **não é limitação** (comportamento
  do Vocal 3 da 005).

### 3.3 Onde mexer (levantamento da leitura do código)

| Módulo | Mudança |
|--------|---------|
| `regras.ts` | esquema da função ganha os dois parâmetros; `interpretarRegras` monta `limitesPorFuncao` e `rigido`; `descreverRegra` delega ao catálogo |
| `contexto.ts` | `ehVocal3` vira `limiteDaFuncaoDaPessoa(id)` (a pessoa tem a função de algum limite?) |
| `gerar.ts` (`prepararVagas`, `candidatosDaVaga`, causas da vaga em aberto) | usa a lista; limite mensal rígido não admite ultrapassar; `opcional` vem de `vagaOpcional` |
| `verificar.ts` (`conferirContagens`, composição, flexibilizações) | violações com o **código da regra**; limite mensal rígido vira violação; limite por função preferência vira flexibilização |
| `relatorio.ts` | observação "Vocal 3: …" usa o nome da função da regra (texto idêntico para o padrão) |
| `textos.ts`, `conferencia.ts`, `avisos-edicao.ts` | o conjunto de regras "aceitáveis pelo líder" e "com aviso na edição" passa a ser **calculado** (limites por função e limite mensal rígidos ativos, e "uma função por culto"), não uma lista fixa |
| `tipos.ts` | `CodigoViolacao` deixa de ser união fixa para os limites (passa a aceitar o código da regra) |

### 3.4 Garantias de não regressão

1. **Equivalência com a 005**: antes de mexer, gravar a saída do motor atual (arquivo de referência
   em `tests/unit/louvor/referencia-005/`, só dados fictícios) para as situações do teste de
   propriedade e os cenários existentes; depois, com `regrasPadraoParaMotor()`, a saída (escalas,
   limitações, flexibilizações, relatório, conferência) tem de ser **idêntica**.
2. O teste de propriedade ("nenhuma regra obrigatória é violada", "mesma entrada, mesmo resultado") é
   estendido para conjuntos com limites por pessoa **rígidos**, com **dois** limites por função e com
   limite por função em **preferência**.
3. O desempenho (5 datas, 40 pessoas, < 2 s por geração) é conferido com limites rígidos e com dois
   limites por função.

## 4. Teste de regras (`teste-regras.ts`)

```ts
function testarRegras(retrato: DadosLouvor, regrasEmEdicao: Regra[], pedido: PedidoDoTeste): ResultadoDoTeste;

type PedidoDoTeste = { consultaId: string; datas: string[] };     // sem ministros; evento e horário fixos de teste
type ResultadoDoTeste = {
  vigente: ResultadoComRelatorio;
  edicao: ResultadoComRelatorio;
  diferencas: DiferencasDoTeste;
};
type ResultadoComRelatorio = {
  escalas: EscalaGerada[]; limitacoes: Limitacao[]; flexibilizacoes: Flexibilizacao[];
  relatorio: LinhaRelatorio[];            // participações (inclui as escalas já existentes) e observações
};
```

- Chama `validarPedido` (mesmas regras da geração: mesmo mês, datas da consulta, funções do modelo).
- Roda `gerar(retrato)` e `gerar({ ...retrato, regras: regrasEmEdicao })` e monta o relatório de
  cada um sobre as escalas **geradas + existentes**, sem tocar em nada fora da memória.
- **Pura**: sem banco, rede, relógio, sorteio. Os dois resultados partem **exatamente** dos mesmos
  dados; só `regras` muda.

### `comparar-resultados.ts`

```ts
type DiferencasDoTeste = {
  vagasPassaramAPreencher: { data: string; vaga: string }[];
  vagasPassaramAFicarEmAberto: { data: string; vaga: string }[];
  participacoes: { nome: string; antes: number; depois: number }[];   // só quem mudou
  limitacoesNovas: Limitacao[]; limitacoesResolvidas: Limitacao[];
  semDiferencas: boolean;
};
```

Ordem fixa (data, depois vaga na ordem do modelo; nomes em ordem alfabética), para o resultado ser
estável.

## 5. Diferenças entre conjuntos (`diferencas.ts`)

```ts
type SituacaoDaRegra = "criada" | "alterada" | "ativada" | "desativada" | "inalterada";
type DiferencaDeRegra = {
  codigo: string; titulo: string; situacao: SituacaoDaRegra;
  mudancas: string[];                    // "classificação: de preferência para obrigatória"
  consequencia: string | null;           // preenchida quando a mudança desativa ou afrouxa uma obrigatória
};
function compararConjuntos(base: RegraDoConjunto[], novo: RegraDoConjunto[]): DiferencaDeRegra[];
```

- Compara por **código**. Código que está em `base` e **não** em `novo` sai como `desativada` (e é
  erro de validação quando a regra é essencial). `ordem` só gera mudança se mudou de fato.
- Cada valor é formatado pelo **campo do catálogo** ("duas", "Vocal 3", "preencher vagas
  principais"). Nenhum JSON cru chega à tela.

## 6. Reutilização pela interface

| Quem | Usa |
|------|-----|
| Formulário da regra | `descritorDe(...).campos`, `esquema`, `afrouxa` |
| Tela "nova regra" | `CATALOGO.filter(d => d.admiteVarias || ainda não há regra ativa da chave)` com `titulo` e `explicacao` |
| Publicação e importação | `validarConjunto`, `compararConjuntos` |
| Exportação | `arquivo-regras.ts` e `prompt-ia.ts` ([arquivo-regras.md](arquivo-regras.md)) |
| Teste | `testarRegras` |
