# Contrato do Motor de Geração (funções puras em `src/lib/louvor/`)

O motor é o coração da funcionalidade ([Decisão 1](../research.md#decisao-1)). Este contrato define
a **interface** entre o motor e o resto: o que entra, o que sai e o que ele garante. Os tipos
completos ficam em `src/lib/louvor/tipos.ts`; aqui estão os campos que importam.

## Garantias

1. **Pureza**: nenhuma função do motor acessa banco, rede, arquivos, relógio (`Date.now`,
   `new Date()`) ou sorteio (`Math.random`). A data de "hoje" vem no retrato. Pode ser executado no
   servidor do app, em testes e em scripts locais exatamente da mesma forma.
2. **Determinismo**: mesma entrada ⇒ mesma saída, inclusive a ordem das listas. Empates sempre
   resolvidos por nome normalizado e, por fim, pelo identificador. O corte da busca usa **número de
   passos**, nunca tempo.
3. **Obrigatórias nunca violadas**: o gerador não produz escala que o `verificar` aponte como violação
   de regra obrigatória; quando não há como, deixa a vaga em aberto e registra a limitação.
4. **Sem dados pessoais embutidos**: o motor não conhece nomes de pessoas nem regras por pessoa; tudo
   vem do retrato (dados de apoio, restrições) e das regras cadastradas.
5. **Motivos concretos**: toda vaga em aberto, flexibilização e ausência tem um motivo estruturado
   (`codigo` + dados) e um texto em pt-BR gerado de forma centralizada. Quem não respondeu nunca é
   descrito como indisponível.

## Retrato de entrada

`DadosLouvor` (mesma forma devolvida por `ler_dados_louvor` e lida do arquivo local; ver
[dados-locais.md](dados-locais.md)):

| Campo | Conteúdo |
|-------|----------|
| `hoje` | data ISO de hoje em Brasília |
| `mes` | primeiro dia do mês de referência |
| `regras[]` | `{ codigo, tipo, classificacao, parametros }`, validadas por Zod; regra mal formada ⇒ erro claro e nada é gerado |
| `funcoes[]` | `{ id, nome }` ativas do ministério; ligadas ao modelo pelo nome normalizado |
| `pessoas[]` | `{ id, nome, sexo|null, aptidoes: [{ funcaoId, tipo }] }`, só participantes ativos |
| `grupos[]` | `{ id, nome, integrantes[] }` |
| `dependencias[]` | `{ dependenteId, requeridaId }` |
| `excecoesAcumulo[]` | `{ pessoaId, funcaoA, funcaoB }` |
| `restricoesMes[]` | as do mês (nunca de outro) |
| `escalas[]` | do mês, não canceladas: `{ id, data, situacao, vagas: [{ funcaoId, rotulo, pessoaId|null }] }` |
| `consultas[]` | todas as consultas do ministério com datas no mês: `{ id, aberta, datas: [{ data, respostas: { [pessoaId]: 'disponivel' \| 'indisponivel' } }] }` (só as datas do mês); ausência de resposta = sem resposta. Data fora de qualquer consulta ⇒ a elegibilidade por disponibilidade **não é avaliada** nela |

## Funções

### `validarPedido(dados, pedido)` → `{ erros[], avisos[] }`
Antes de gerar (RF-011, RF-012, RF-032): datas do mesmo mês, na consulta e **de hoje em diante**; funções do modelo ativas
(`geracao_sem_funcoes`); quantidade de ministros diferente da de datas; ministro que não é pessoa
ativa com aptidão em Ministro de Louvor; ministro com data em que está indisponível ou sem resposta
(aviso, a vaga ficará aberta); consulta aberta e pessoas sem resposta (aviso); pessoas com aptidão
vocal ou de ministro sem sexo informado (aviso); datas com escala publicada (serão puladas) e com
rascunho (pedirão confirmação). **Erros** impedem gerar; **avisos** deixam continuar.

### `gerar(dados, pedido)` → `ResultadoGeracao`
`pedido` = `{ consultaId, datas[], evento, horario, ministros: [{ pessoaId, data|null }] }`
(`consultaId` é a consulta escolhida pelo líder; `datas` são datas dela). Saída:

- `escalas[]`: por data, as 11 vagas do modelo (`{ funcaoId, rotulo, pessoaId|null }`);
- `limitacoes[]`: `{ data, vaga|null, regra|null, codigo, motivo, gravidade }`, em ordem de data e vaga;
- `flexibilizacoes[]`: preferências que cederam, com o motivo (alimenta relatório/conferência);
- `resumo`: contagens (escalas, vagas em aberto, limitações).

### `verificar(dados)` → `Verificacao`
Calcula, a partir de `dados.escalas` (os dados **atuais**, não o resultado da geração):
`violacoes[]` das regras obrigatórias (elegibilidade, composição vocal, Vocal 3, uma função por culto,
dependência, restrições do mês) e `flexibilizacoes[]` das preferências (acima do limite, família
separada, Áudio incompleto, dependente sem requerida). Cada item: `{ codigo, data, pessoaId?, detalhe }`.
É **independente** do código do gerador (escrito separado) para que o teste de propriedade tenha
valor.

### `montarRelatorio(dados)` → `LinhaRelatorio[]`
Uma linha por participante ativo (inclusive com zero): `{ pessoaId, nome, participacoes,
observacoes }`. Usa `verificar` e `explicarAusencia`. Observações exatamente como na spec (RF-037);
coluna vazia quando não há justificativa.

### `explicarAusencia(dados, pessoaId)` → texto
Por que alguém tem zero participações, **inferido do estado atual**: sem resposta em nenhuma data
⇒ "Disponibilidade não informada para as datas solicitadas"; disponível em alguma data ⇒ motivo
concreto (sem aptidão para vaga existente, restrição do mês, dependência, limite de Vocal 3, vagas das
funções dela ocupadas por quem tinha menos participações…), nunca "indisponível".

### `situacaoDoMes(verificacao, excecoesDoLider)` → `'sem_pendencias' | 'com_excecoes_do_lider' | 'com_pendencias'`
Conforme a premissa da spec. Vagas em aberto **não** mudam a situação (lista informativa à parte).

### `avisosDeEdicao(dados, edicao)` → aviso | null
Para a edição manual de uma vaga: compara `verificar` antes e depois da edição hipotética e devolve
aviso se **nasce** uma violação dos limites do RF-041 (Vocal 3 no mês; duas vagas no mesmo culto sem
exceção). Alimenta o aviso `limite_regra` do fluxo da 003.

### `descreverRegra(regra)` → texto pt-BR
Texto da tela "Regras do Louvor", gerado a partir de tipo e parâmetros (testado: toda regra
cadastrada tem texto, e o texto menciona o limite/parâmetro real).

## O que o motor NÃO faz

Não grava nada, não decide permissão, não envia notificação e não lê o banco. Quem lê o retrato e
grava o resultado é `src/lib/louvor/dados.ts` + as funções SQL ([banco-rpc.md](banco-rpc.md)).
