# 0009 — Motor de geração de escalas fora do banco: TypeScript puro, regras como dados

- **Data**: 2026-11-25
- **Situação**: Aceita e implementada
- **Origem**: plano de `005-geracao-escalas-louvor` ([research](../../specs/005-geracao-escalas-louvor/research.md))

## Contexto

A funcionalidade 005 gera, sem inteligência artificial, uma sugestão de escala do Louvor a partir
das respostas de disponibilidade e das regras do ministério. Até a 004, toda regra do projeto vivia
no banco, mas eram regras de **segurança** (quem pode ver ou gravar o quê). O gerador é outra coisa:
uma busca com regras obrigatórias, preferências com ordem de prioridade e explicações em português
para cada vaga em aberto. Era preciso decidir onde ele roda, como as regras são guardadas, como o
resultado é conferido depois das edições do líder e como a segurança continua no banco.

## Decisão

1. **O motor é um módulo TypeScript puro** (`src/lib/louvor/`): recebe o "retrato" do mês e o pedido
   do líder e devolve escalas, limitações e flexibilizações. Não acessa banco, rede, relógio nem
   sorteio. A mesma entrada gera sempre a mesma saída (desempates por nome normalizado e id; a busca
   é cortada por contagem de nós, nunca por tempo).
2. **A segurança continua no banco.** Toda leitura e escrita da geração passa por funções
   `security definer` que só atendem líder do ministério e administrador (`sem_permissao` para os
   demais); as 10 tabelas novas têm RLS sem nenhuma política. Salvar a geração é uma função única e
   atômica (`salvar_geracao`): trava o ministério, confere a versão das escalas lidas, só apaga
   rascunhos com confirmação e nunca altera escala publicada.
3. **As regras são dados** (`regras_ministerio`), de 7 tipos conhecidos: os 6 da especificação mais
   `elegibilidade`, que torna a regra "só disponível, ativo e apto" também editável no futuro. Cada
   regra tem parâmetros validados (Zod) e a classificação obrigatória/preferência. As 12 regras
   atuais do Louvor são semeadas por gatilho quando o ministério chamado "Louvor" é criado. A tela
   *Regras do Louvor* só lê e descreve em português; a edição é uma funcionalidade futura.
4. **Verificar é independente de gerar.** `verificar` reavalia as escalas atuais contra as regras;
   relatório, conferência e avisos de edição são **calculados** a partir das escalas atuais, não
   gravados. Assim refletem sempre as edições do líder. A única coisa gravada é a "exceção do líder"
   (o líder ultrapassou um limite obrigatório sabendo), para aparecer na conferência e no relatório.
5. **Erros são códigos estáveis** (`regra_invalida`, `versao_desatualizada`, ...) traduzidos para
   português em `src/lib/auth/mensagens-erro.ts`, como nas funcionalidades anteriores.

## Alternativas consideradas

- **Gerador em PL/pgSQL**: regras difíceis de ler e testar, e sem como rodar fora do banco. Rejeitada.
- **Biblioteca de otimização (solucionador de restrições em WASM)**: dependência pesada, resultado
  menos explicável ("por que esta vaga ficou em aberto?") e determinismo mais difícil. Rejeitada por
  YAGNI; fica como saída se a busca atual deixar de bastar (hoje um mês leva cerca de 0,6 s).
- **Regras embutidas no código**: mais simples, mas impediria a edição futura pelo líder. Rejeitada.
- **Guardar relatório e conferência**: ficariam desatualizados a cada edição manual. Rejeitada.

## Consequências

- O motor é testado em milissegundos, sem banco: cenários, propriedades (300 cenários com sorteador
  de semente fixa), determinismo e desempenho.
- Quem gera pode, de qualquer forma, escalar qualquer pessoa à mão; rodar o motor no servidor não
  amplia o que o líder já podia fazer.
- Acrescentar um tipo de regra exige código novo (um 8º tipo); acrescentar uma regra de um tipo
  conhecido não exige.
- O mesmo motor roda sobre um arquivo local, o que viabiliza a validação com dados reais
  ([ADR 0010](0010-dados-reais-so-locais.md)).
