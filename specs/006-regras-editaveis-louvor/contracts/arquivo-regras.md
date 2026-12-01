# Contrato do Arquivo de Regras e do Prompt: Regras Editáveis do Louvor

Define o arquivo JSON usado para **exportar** as regras a uma IA externa e **importá-las** de volta, e
a estrutura do **prompt**. Motivos em [research.md](../research.md) (Decisões 8, 9 e 11). Módulos:
`arquivo-regras.ts` e `prompt-ia.ts`, ambos **puros** (sem banco nem rede). O app **nunca** chama
uma IA.

## 1. Formato

```json
{
  "formato": "regras-escala-louvor",
  "versao_formato": 1,
  "regras": [
    {
      "codigo": "limite_mensal",
      "tipo": "limite_participacoes",
      "classificacao": "preferencia",
      "parametros": {
        "escopo": "pessoa",
        "preferido": 2,
        "pode_ultrapassar_para": ["vaga_principal", "audio_minimo"]
      },
      "ordem": 6,
      "ativa": true,
      "observacao": "Evita sobrecarregar quem já serviu duas vezes no mês."
    }
  ]
}
```

| Campo | Regra |
|-------|-------|
| `formato` | texto fixo `"regras-escala-louvor"` |
| `versao_formato` | inteiro; hoje **1**. Valor maior que o conhecido é recusado ("este arquivo foi feito para uma versão mais nova do app") |
| `regras` | lista de 1 a 60 itens |
| `codigo` | `^[a-z][a-z0-9_]{1,59}$`, **único no arquivo** |
| `tipo` | um dos tipos do catálogo (`elegibilidade`, `limite_participacoes`, `composicao_sexo`, `dependencia_pessoas`, `afinidade_familiar`, `excecao_acumulo`, `prioridade_preenchimento`) |
| `classificacao` | `"obrigatoria"` ou `"preferencia"`, **permitida** para a chave da regra |
| `parametros` | objeto **estrito** validado pelo catálogo (campo a mais é recusado) |
| `ordem` | inteiro ≥ 1 |
| `ativa` | `true` ou `false` |
| `observacao` | texto de até 500 caracteres, ou `null` |

**Fora do arquivo, de propósito**: se uma regra é essencial (o app sabe pelo catálogo), a versão do
conjunto, nomes, datas e **qualquer dado de pessoas** (sexo, grupos familiares, dependências, exceções
de acúmulo, restrições do mês). Nenhum campo para isso existe, e **campos desconhecidos são
recusados** (em qualquer nível), para que uma IA não consiga introduzi-los sem o líder perceber.

Os padrões implícitos nunca são omitidos na **exportação**: o arquivo traz todos os parâmetros, mesmo os
que o app aceitaria sem (ex.: `vaga_opcional`).

## 2. Entrada: o que o app aceita ao importar

O líder **cola** o texto ou **escolhe um arquivo** (o navegador lê o arquivo e o coloca na caixa de
texto; o servidor recebe só o texto). O app:

1. remove espaços das pontas e, **se** o texto vier dentro de uma cerca de código de Markdown
   (` ```json … ``` `), usa só o conteúdo da cerca (IAs costumam devolver assim). Qualquer outra
   explicação ao redor é recusada com a dica de copiar só o trecho de `{` a `}`;
2. recusa texto com mais de **100 KB**;
3. valida com `validarArquivo(texto, contexto)` (abaixo).

## 3. Validação (`validarArquivo`)

```ts
type ResultadoDaValidacao =
  | { ok: true; regras: RegraDoConjunto[] }
  | { ok: false; erros: ErroDeRegra[] };      // { codigo (da regra) | null, campo | null, mensagem }
```

Verifica, **nesta ordem** e acumulando os problemas (o líder vê todos de uma vez):

| # | Verificação | Mensagem (exemplo) |
|---|-------------|--------------------|
| 1 | texto vazio | "O arquivo está vazio." |
| 2 | JSON inválido | "O texto não é um arquivo de regras válido. Copie só o trecho que começa em { e termina em }." |
| 3 | `formato` e `versao_formato` | "Este arquivo não parece ser um arquivo de regras do Louvor." / "Este arquivo foi feito para uma versão mais nova do formato (2)." |
| 4 | campos desconhecidos ou ausentes (arquivo e regra) | "Regra “limite_mensal”: o campo “idade” não existe no arquivo de regras." |
| 5 | tipo desconhecido | "Regra “novo_tipo”: o tipo “agenda” não é conhecido. Um tipo novo de regra exige desenvolvimento do aplicativo e não pode ser criado por arquivo." |
| 6 | classificação não permitida | "Regra “composicao_vocal”: esta regra é sempre obrigatória." |
| 7 | parâmetros (catálogo) | "Regra “limite_mensal”, campo “Limite de participações por pessoa no mês”: informe um número de 0 a 10." |
| 8 | códigos repetidos ou fora do formato; mudar o tipo de uma regra que já existe | "O código “limite_mensal” aparece duas vezes." / "Regra “limite_mensal”: o tipo não pode mudar." |
| 9 | funções e vagas existem no ministério e no modelo de escala | "Regra “vocal3_complementar”, campo “Função”: “Contrabaixo” não existe neste ministério." |
| 10 | essenciais presentes e ativas | "A regra essencial “elegibilidade” não está no arquivo ou está desativada." |
| 11 | **dados de pessoas** na observação | "Regra “limite_mensal”, campo “Observação”: cita o nome de um participante. As regras não podem trazer nomes de pessoas." |
| 12 | demais verificações do conjunto (`validarConjunto`: uma regra por chave, composição soma as vagas, ordem de conflito completa...) | as de [data-model.md](../data-model.md#regras-de-validação-do-conteúdo-feitas-no-app-a-partir-do-catálogo) |

**Conferência de nomes** (item 11): normaliza (sem acento, caixa baixa) e procura, na observação,
**palavra inteira com 4 ou mais letras** igual a uma palavra de nome de participante ativo do
ministério (nome e sobrenomes), ignorando palavras que sejam nome de função ou do vocabulário das
regras. É uma redução de risco, não uma garantia: apelidos e pessoas fora do cadastro não são
detectados (registrado nas Premissas e no ADR 0012). A mesma função protege o **salvamento** da
observação pela tela.

## 4. Diferenças e confirmação

Arquivo válido → `compararConjuntos(base, importado)` ([motor-regras.md](motor-regras.md#5-diferenças-entre-conjuntos-diferencasts)),
onde `base` é a **versão em edição** se existir, senão a **vigente**. A tela mostra, agrupadas,
**criadas**, **alteradas**, **ativadas/desativadas** e **inalteradas**, com cada mudança em texto, e
a explicação de consequência para obrigatórias afrouxadas. Regra do conjunto ausente no arquivo
aparece como **desativada**.

A importação só grava depois do clique de **confirmar**: a ação do servidor **revalida o texto** (não
confia no que a tela mostrou) e chama `substituir_edicao` (com `p_confirmar_substituir` verdadeiro
quando já havia edição). A vigente **nunca** muda por aqui.

## 5. Exportação

`exportarConjunto(regras): ArquivoDeRegras` ordena por `ordem` e depois `codigo`, preenche os
parâmetros com os valores padrão e **não** inclui nada além dos campos da tabela acima. O app oferece:

- **Baixar o arquivo**: `regras-louvor.json` (ou `regras-louvor-vN.json`, com o número da vigente
  quando a origem é a vigente), gerado no navegador (`Blob`), em UTF-8, com recuo de 2 espaços.
- **Copiar o prompt**: o texto de `montarPrompt(arquivo)`; a área de transferência é usada com
  recurso padrão do navegador e, se falhar, o texto fica selecionado numa caixa para cópia manual.

Origem: a **versão em edição**, se houver; senão a **vigente**; a tela diz de qual se trata.

## 6. Prompt (`montarPrompt`)

Texto em português, montado nesta ordem (as partes 3 e 4 vêm do **catálogo**, então acompanham os
tipos que o app executa):

1. **Contexto**: "Você vai me ajudar a ajustar as regras que um aplicativo usa para montar as escalas
   do ministério de louvor de uma igreja..."
2. **O que fazer** (instruções): alterar **apenas** o que eu pedir; manter os **códigos** das regras
   existentes; **não inventar tipos novos** nem campos; **não incluir nomes** nem dados de pessoas
   (sexo, famílias, dependências, restrições); **não desativar** regras essenciais; devolver o
   **arquivo completo**, só o JSON, sem explicações, dentro de um bloco de código.
3. **Formato do arquivo**: a tabela de campos da seção 1.
4. **Tipos de regra aceitos**: para cada chave do catálogo, título, explicação, parâmetros (nome,
   significado, valores permitidos, limites), classificações permitidas, se é essencial e se admite
   mais de uma regra, e **um exemplo**.
5. **Arquivo atual**: o JSON exportado, num bloco de código.
6. **Pedido**: `>>> ESCREVA AQUI O QUE VOCÊ QUER MUDAR <<<`.

O prompt, como o arquivo, **não contém dados de pessoas**. Se o líder deixar o marcador do pedido
sem preencher, o app não impede a cópia (a IA responderá pedindo o que mudar), mas a tela lembra de
preenchê-lo **depois de colar** na IA.

## 7. Aviso antes da exportação (RF-031)

Texto fixo, visível **antes** dos botões e repetido de forma curta ao lado de "Copiar o prompt":

> "Ao copiar este texto, você vai levá-lo para uma inteligência artificial fora do aplicativo. Ele
> contém só as regras, sem nenhum dado de pessoas. Não acrescente nomes de participantes ao pedir
> alterações."

## 8. Testes (Vitest)

- **Ida e volta**: exportar o conjunto padrão e importar o mesmo texto resulta em "sem diferenças".
- **Um teste por linha da tabela da seção 3**, com o texto exato da mensagem e a regra e o campo.
- **Cerca de código**: texto dentro de ` ```json ` é aceito; com explicação em volta, recusado com a dica.
- **Privacidade**: nomes fictícios (do mesmo conjunto usado nos testes do motor) nunca aparecem no
  arquivo exportado nem no prompt; observação com nome é recusada ao salvar e ao importar.
- **Prompt e catálogo**: o prompt cita **todas** as chaves do catálogo e **nenhuma** que não esteja nele.
- **Campos desconhecidos** recusados em qualquer nível (arquivo, regra e `parametros`).
- **Padrões explícitos**: o arquivo exportado sempre inclui `vaga_opcional` e `pode_ultrapassar_para`
  nas regras de limite por função.
