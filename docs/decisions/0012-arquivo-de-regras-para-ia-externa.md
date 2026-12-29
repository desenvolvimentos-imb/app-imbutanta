# 0012 — Arquivo de regras para uma IA externa: JSON estrito, sem dados de pessoas, sem o app chamar IA

- **Data**: 2026-12-01
- **Situação**: Encerrada pela [ADR 0049](0049-louvor-o-mes-em-uma-tela.md) (28/12/2026): exportar e importar regras saíram do app
- **Origem**: plano de `006-regras-editaveis-louvor` ([arquivo-regras.md](../../specs/006-regras-editaveis-louvor/contracts/arquivo-regras.md))

## Contexto

O líder do Louvor quer pedir a uma inteligência artificial (fora do app) as alterações nas regras e trazer o resultado
de volta. O repositório é público e o app guarda dados de uma comunidade (LGPD): nada de pessoas pode sair do app nem
ser introduzido pela IA, e o app **não** pode chamar nenhuma IA (custo zero, sem chaves, sem envio de dados).

## Decisão

1. **O app nunca chama uma IA.** Ele só entrega ao líder um arquivo (download) e um texto (prompt, copiável); o líder
   faz a ponte. Uma verificação de tela confirma que nenhuma requisição sai para outro domínio.
2. **Formato JSON estrito e versionado**: `formato: "regras-escala-louvor"`, `versao_formato: 1` e a lista de regras
   (código, tipo, classificação, parâmetros, ordem, ativa, observação). **Campo desconhecido é recusado em qualquer
   nível**, então a IA não consegue introduzir dados de pessoas sem o líder perceber. Os parâmetros só aceitam números,
   opções fixas e nomes de funções que existem no ministério.
3. **Validação pelo mesmo catálogo e validador do formulário**, com todos os problemas de uma vez, em português, cada um
   com a regra e o campo. Um arquivo com problemas não é importado. Tamanho máximo de 100 KB e 60 regras.
4. **Conferência de nomes na observação**: o único texto livre é comparado com as palavras dos nomes dos participantes do
   ministério (palavra inteira, 4 letras ou mais, sem acento). **Limite conhecido**: apelidos e pessoas fora do cadastro
   não são detectados; a conferência reduz o risco, não o elimina, e o aviso antes da exportação lembra o líder de
   não acrescentar nomes ao pedir alterações.
5. **O arquivo é lido no navegador** e colocado na caixa de texto: o servidor recebe só texto, nada é guardado (sem
   Storage, sem serviço novo, sem limite a monitorar). Resposta da IA dentro de uma cerca de código de Markdown é aceita;
   qualquer outra explicação em volta é recusada com a dica de copiar só o trecho de `{` a `}`.
6. **O prompt é gerado do catálogo**: descreve exatamente os tipos que o app executa (parâmetros, valores, exemplo,
   essenciais, quais admitem várias regras) e traz o arquivo atual e o marcador do pedido. Nunca descreve um tipo que o
   app não conhece.
7. **A importação só altera a versão em edição**, depois de mostrar as diferenças e do clique de confirmação (com aviso
   extra quando uma edição com alterações será substituída). Regra do conjunto ausente do arquivo vira **desativada**
   (nunca some); regra essencial ausente ou desativada recusa o arquivo; código novo precisa ser inédito em qualquer
   versão (`ler_codigos_regras`).
8. **A caixa de importar traz o JSON da edição** (ajuste depois da validação manual): com uma versão em edição aberta, a
   tela de importar já vem com as regras da edição em JSON, para o líder continuar ajustando o texto e revalidar. O
   texto colado em uma importação anterior **não é guardado** (decisão 5); o que aparece é gerado de novo a partir das
   regras da edição, então a formatação e a ordem podem diferir do que a IA devolveu, mas o conteúdo é o mesmo.
   Validar sem mexer resulta em "sem diferenças" (comparado com a edição).

## Consequências

- O ciclo exportar → IA → importar → testar → publicar funciona sem nenhum dado de pessoa sair do app.
- Cada tipo novo de regra (desenvolvimento) entra no catálogo e, por consequência, no prompt e na validação.
- A conferência de nomes não é infalível; fica registrada como limite conhecido.
