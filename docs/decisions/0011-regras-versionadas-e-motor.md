# 0011 — Regras editáveis do Louvor: versões como dados, catálogo único e motor que obedece a classificação

- **Data**: 2026-12-01
- **Situação**: Aceita e implementada
- **Origem**: plano de `006-regras-editaveis-louvor` ([research](../../specs/006-regras-editaveis-louvor/research.md))

## Contexto

A 005 deixou as regras do Louvor como dados e o gerador como TypeScript puro ([ADR 0009](0009-motor-de-geracao-fora-do-banco.md)),
mas a leitura do código mostrou que isso **não bastava** para o líder editá-las sem programar:

- o motor **ignorava** o campo `classificacao` (obrigatória/preferência): quem decidia era o código de cada tipo;
- o motor só entendia **uma** regra por chave (por exemplo, um único limite de participações por função, o do
  Vocal 3), de modo que, com as 12 regras padrão, **nenhuma** regra nova podia ser criada;
- não havia versões: uma alteração valeria na hora, sem teste prévio, sem volta e sem registro de qual regra
  gerou cada escala.

## Decisão

1. **Versões como dados.** Tabela `versoes_regras` por ministério: versão **publicada** tem número (1, 2, 3...) e
   é **imutável** (gatilho); a versão **em edição** não tem número e existe no máximo uma por ministério (índice
   parcial); a **vigente** é a publicada de maior número (sem ponteiro a manter). As regras ficam em
   `regras_ministerio`, que passa a pertencer a uma versão. As regras da 005 viram a versão 1 por migração.
2. **Catálogo único de tipos no app** (`src/lib/louvor/tipos-regra.ts`): campos em português com ajuda, limites,
   classificações permitidas, regras essenciais, "afrouxar" e texto. Dele saem o formulário, a validação, o texto,
   as diferenças e o prompt, então o texto mostrado ao líder sempre corresponde ao que o motor executa. O banco só
   confere o **formato geral** (objeto JSON, tamanhos, código no formato) e protege o histórico. **Risco aceito**:
   quem chamasse a função SQL direto, sendo líder, poderia publicar parâmetros inválidos; o motor recusa regra mal
   formada com erro claro e a restauração de uma versão anterior resolve. Duplicar a validação em SQL criaria
   duas fontes da verdade.
3. **O motor passa a ler a classificação, só nos limites de participações** (decisão do mantenedor em 2026-12-01):
   obrigatório = teto rígido (a vaga fica em aberto, a conferência acusa a ultrapassagem); preferência = busca o
   limite e pode ultrapassá-lo com justificativa. Os demais tipos têm classificação fixa.
4. **O limite por função vira uma lista** (`limitesPorFuncao`), com `vaga_opcional` e `pode_ultrapassar_para`
   (padrões que reproduzem a 005). É o único tipo que admite regra nova. A violação passa a usar o **código da
   regra**, e as exceções do líder aceitam o código de qualquer limite obrigatório da vigente.
5. **A garantia de não regressão** é um teste de equivalência: a saída do motor com as regras padrão é comparada com
   uma fotografia gravada **antes** da mudança (300 sementes e 17 cenários nomeados).
6. **Teste antes de publicar sem gravar nada**: como o motor é puro, o teste é a leitura do mês feita pela geração
   mais duas execuções em memória (vigente e edição), comparadas.
7. **Publicação atômica**, com trava do ministério, numeração `max + 1` e duas revisões (da regra e da versão), para
   detectar edição simultânea e conteúdo que mudou depois de validado.
8. **A geração registra a versão** das regras (`geracoes_escala.versao_regras_id`). `salvar_geracao` ganhou o
   parâmetro `p_versao_regras` e é recusada com `regras_desatualizadas` se a vigente mudou durante a geração.

## Consequências

- O líder edita, testa contra um mês real, publica e volta atrás sem depender de programação.
- **Janela de implantação**: `salvar_geracao` mudou de assinatura. Entre a aplicação da migração (merge) e o deploy
  do app novo, gerar escalas falha com mensagem de erro, sem dado parcial. Aceitável para um ministério.
- Novos tipos de regra **exigem desenvolvimento** (catálogo, motor e testes); só o limite por função admite várias
  regras. Estender isso a outros tipos fica para o futuro.
- "A base mudou" na publicação é uma defesa: com uma única edição compartilhada, a vigente só muda publicando essa
  mesma edição. Mesmo assim o aviso existe e é testado.
- Versões nunca são apagadas; o histórico cresce pouco (dezenas de regras de poucos bytes por versão).
