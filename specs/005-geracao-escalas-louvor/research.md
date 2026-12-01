# Pesquisa e Decisões: Geração Automática de Escalas do Louvor

Nenhum item ficou "a esclarecer" no Contexto Técnico: a stack e as convenções vêm da 001–004. Esta
pesquisa registra as decisões de desenho novas. Formato: Decisão, Justificativa, Alternativas.

<a id="decisao-1"></a>
## Decisão 1: O gerador é um módulo TypeScript puro, fora do banco

- **Decisão**: o "motor" (gerador, verificador de regras, relatório e conferência) é um conjunto de
  funções TypeScript **puras** em `src/lib/louvor/`: recebem um retrato dos dados (JSON) e devolvem o
  resultado (JSON). Não acessam banco, rede, relógio nem sorteio. O servidor lê o retrato por uma
  função SQL, roda o motor e grava o resultado por outra função SQL, atômica.
- **Justificativa**: a 001–004 põem as regras **de segurança** no banco (quem pode o quê). O gerador
  é diferente: é uma busca com muitas regras de preferência, difícil de escrever, depurar e testar em
  SQL, e fácil e rápida de testar em TypeScript (Vitest roda em milissegundos, sem banco). Como não é
  controle de acesso, rodar no servidor não enfraquece a segurança: quem gera já pode escalar
  qualquer pessoa à mão (RF-041). Uma função pura também roda **fora do app**, sobre um arquivo local,
  o que viabiliza o teste com dados reais de novembro sem tocar no banco (Decisão 9).
- **Alternativas**: (a) gerador em PL/pgSQL: regras difíceis de ler e testar, e o mantenedor está
  aprendendo a prática de testes (constitution IV); rejeitada. (b) biblioteca de otimização
  (solucionador de restrições/ILP em WASM): dependência nova e pesada, resultado menos explicável
  ("por que a vaga ficou em aberto?") e determinismo mais difícil; rejeitada por YAGNI, mas registrada
  como saída caso a Decisão 2 se mostre insuficiente nos testes. (c) IA: contraria o objetivo.

<a id="decisao-2"></a>
## Decisão 2: Algoritmo: otimização por data com custo em ordem de prioridade e refinamento

- **Decisão**:
  1. As datas são tratadas das **mais escassas** (menos pessoas disponíveis) para as mais folgadas,
     desempate por data. Pessoas já escaladas fora das datas geradas entram na contagem inicial.
  2. Para cada data, o motor procura a melhor escala **exata** por busca com poda (11 vagas e algumas
     dezenas de pessoas cabem folgadamente), comparando alternativas pelo **custo em ordem de
     prioridade** da spec (RF-030): (1) vagas principais em aberto; (2) Áudio sem ninguém;
     (3) participações acima do limite e desequilíbrio; (4) Áudio 2 em aberto; (5) integrantes de
     família separados. Regras obrigatórias não entram no custo: alternativas que as violam nem são
     geradas.
  3. Depois da primeira rodada, **refina**: refaz cada data olhando as contagens finais das outras,
     repetindo até não melhorar ou até um limite fixo de rodadas (resolve decisões tomadas cedo demais).
  4. O corte da busca é por **número de passos**, nunca por tempo, e todo empate é decidido por ordem
     alfabética do nome normalizado e, por fim, pelo identificador. Assim o resultado é sempre o
     mesmo (RF-017).
- **Justificativa**: guloso puro (vaga a vaga) erra quando uma pessoa escassa é gasta cedo; a
  otimização exata por data mais refinamento global é simples de explicar, de testar por cenário e
  atende à ordem de prioridade da spec. O custo em ordem lexicográfica é a tradução direta de RF-030.
- **Alternativas**: guloso vaga a vaga (rejeitado: falha em casos de escassez, que são justamente os
  que o líder resolve à mão hoje); otimização global exata (explosão de combinações; sem necessidade
  para ≤ 5 datas e ~40 pessoas); sorteio com sementes (contraria RF-017).
- **Prova de que presta**: teste de propriedade (Decisão 8) e os cenários de conflito da spec
  (História 3). Se um cenário real de novembro revelar resultado ruim, o refinamento ou a Decisão 1(b)
  são os caminhos.

<a id="decisao-3"></a>
## Decisão 3: Regras como dados: tabela de regras com tipo, parâmetros e classificação

- **Decisão**: tabela `regras_ministerio` (ministério, código estável, tipo conhecido, classificação
  obrigatória ou preferência, parâmetros em JSON, ordem, ativa). Os **tipos** são os da spec mais
  `elegibilidade` (a spec a lista como regra obrigatória, mas ela não cabe nos outros tipos):
  `elegibilidade`, `limite_participacoes`, `composicao_sexo`, `dependencia_pessoas`,
  `afinidade_familiar`, `excecao_acumulo`, `prioridade_preenchimento`. O **comportamento** de cada tipo
  é código no motor; os **parâmetros** (ex.: limite 2, composição 2 mulheres + 1 homem, limite de
  Vocal 3 por mês, ordem de prioridade) vêm dos dados. O motor valida os parâmetros de cada tipo com
  Zod ao ler e se recusa a gerar com regra mal formada.
- **Justificativa**: é o que a spec pede (RF-008) e prepara a funcionalidade 6 (edição) sem refazer o
  motor. Não se tenta dar ao banco poder de "inventar" tipos: tipo novo exige código novo, o que é
  honesto com o tamanho do projeto (constitution II).
- **Quem tem regras**: um ministério "tem geração" quando possui regras cadastradas. A função
  `semear_regras_louvor` (idempotente) é chamada pela migração para o Louvor existente e por um
  gatilho quando um ministério ativo passa a se chamar "Louvor" (nome normalizado). Isso cumpre "o
  sistema já vem com as regras" sem depender do id do ministério, que difere em cada ambiente.
- **Textos em português**: gerados por `descreverRegra(tipo, parametros)` no motor (função pura,
  testada), não gravados no banco, para não duplicar a fonte da verdade.
- **Modelo de escala (as 11 vagas)**: fica como constante de código (`modelo-escala.ts`), não em
  tabela: a spec o trata como parte do Louvor atual e a edição futura é das **regras**. Ligação com
  as funções do ministério por **nome normalizado** (já usado na 003).
- **Alternativas**: regras só em código (contraria RF-008); tabela por tipo de regra (muitas tabelas
  para poucas linhas); guardar o texto pronto no banco (dois lugares para editar).

<a id="decisao-4"></a>
## Decisão 4: Ministros do mês e restrições do mês

- **Decisão**: as **restrições do mês** ficam na tabela `restricoes_mes` (ligadas ao mês, nunca a
  outro), pois a conferência precisa delas depois da geração (são regras obrigatórias, RF-034). A
  **lista de ministros** vale só para a geração e fica no registro da última geração (para
  preencher o formulário ao gerar de novo o mesmo mês); a conferência não a usa (premissa da spec).
- **Justificativa**: separa o que tem vida própria no mês (restrições) do que é insumo de uma
  execução (lista de ministros).
- **Alternativas**: guardar tudo dentro do registro da geração (a conferência dependeria de uma
  geração existir); tabela de ministros do mês (sem leitor além do formulário).

<a id="decisao-5"></a>
## Decisão 5: Aplicar o resultado: uma função atômica, com versão e confirmação

- **Decisão**: `salvar_geracao` recebe o resultado do motor e, **numa transação**, trava o
  ministério (`for update`), confere a **versão** do retrato (impressão digital das escalas do mês
  não canceladas; se mudou, devolve `geracao_dados_desatualizados` e nada é gravado), pula datas com
  escala publicada, pede **confirmação** se houver rascunho na data (volta como dado
  `confirmacao_necessaria`, no padrão da 003/004), apaga os rascunhos confirmados, cria as escalas
  em rascunho com suas vagas, grava a geração e as limitações (substituindo as da geração anterior).
- **Justificativa**: cumpre RF-014/015 e os casos limite (duas pessoas gerando juntas: a segunda
  espera a trava e então vê versão diferente; falha no meio: nada muda). Rascunho **apagado, não
  cancelado**: nunca foi visto por participantes, não tem respostas nem pedidos de troca, e cancelar
  deixaria lixo no histórico do mês (e contaria nas telas de escalas).
- **Alternativas**: reaproveitar `criar_escala` + `salvar_vaga` em loop pelo app (não atômico, 12+
  chamadas por data); cancelar em vez de apagar rascunhos (poluição do histórico).

<a id="decisao-6"></a>
## Decisão 6: Relatório, conferência e justificativas são calculados, não gravados

- **Decisão**: o relatório e a conferência rodam sobre o **retrato atual** do mês (escalas não
  canceladas, respostas de disponibilidade, cadastros, restrições, regras) por funções puras do
  motor (`verificar`, `montarRelatorio`, `explicarAusencia`). Nada é gravado, exceto as
  **limitações da última geração** (RF-035: não recalculadas) e as **exceções do líder** (Decisão 7).
- **Justificativa**: RF-038 manda refletir as edições; o que se calcula do estado atual nunca fica
  velho. As justificativas ("passou de duas", "família separada", "B sem A") são **inferidas do estado
  atual** com as mesmas regras; quando a causa exata não é determinável, o texto é genérico e honesto
  (ex.: "para manter o equilíbrio de participações") e nunca inventa indisponibilidade (RF-037).
- **Alternativas**: gravar um relatório por geração (ficaria desatualizado após edições, contrariando
  RF-038).

<a id="decisao-7"></a>
## Decisão 7: Exceções feitas pelo líder: aviso calculado no app, registro por função

- **Decisão**: ao salvar uma vaga na edição manual, o app calcula, com o `verificar` do motor,
  se a edição cria uma **nova violação** dos limites obrigatórios previstos em RF-041 (segunda
  participação de pessoa de Vocal 3 no mês; duas vagas na mesma escala sem exceção de acúmulo). Se
  criar, mostra o aviso "Continuar mesmo assim" no fluxo de avisos da 003; confirmado, grava a vaga
  e chama `registrar_excecao_lider(escala, pessoa, regra)`. A conferência rotula a violação como
  "exceção feita pelo líder" se houver registro correspondente; quando a violação some, o registro
  fica inerte (é ignorado).
- **Justificativa**: a regra vive em **um lugar só** (o motor); duplicá-la em SQL
  (`avisos_para_vaga`) criaria duas fontes que podem divergir. Como o aviso não é controle de acesso,
  não precisa estar no banco.
- **Consequência aceita**: a gravação da vaga e o registro da exceção são duas chamadas; se a segunda
  falhar, nada fica inválido: a violação aparece na conferência como pendência comum, e o app avisa
  o líder do erro.
- **Alternativas**: redefinir `salvar_vaga` e `avisos_para_vaga` por migração com a lógica em SQL
  (atômico, mas duplica regras).

<a id="decisao-8"></a>
## Decisão 8: Como testar o gerador (teste de cenário e teste de propriedade)

- **Decisão**: (a) **um teste de cenário por regra e por conflito** da spec, com dados fictícios
  minúsculos (ex.: "só existe uma baixista e ela tem 2 participações → a vaga fica com ela e aparece a
  justificativa"); (b) **teste de propriedade**: 300 situações fictícias geradas por um sorteio com
  semente fixa (só no teste), e para cada uma conferir que o resultado não viola nenhuma regra
  obrigatória (conferido pelo `verificar`, escrito separado das regras do gerador) e que rodar duas
  vezes dá o mesmo resultado; (c) pgTAP para as funções SQL; (d) Playwright para os fluxos.
- **Justificativa**: escalas são área crítica (constitution IV) e o gerador tem combinações demais
  para listar à mão; o teste de propriedade acha o caso que ninguém pensou, de forma repetível.
- **Alternativas**: só cenários (cobertura limitada); sorteio sem semente fixa (teste que falha "às
  vezes" é pior que nenhum).

<a id="decisao-9"></a>
## Decisão 9: Dados reais só locais: pasta ignorada pelo git e execução sem banco

- **Decisão**:
  1. O repositório é público (ADR 0004): **nenhum dado real** entra no git. A pasta `dados-locais/`
     é adicionada ao `.gitignore` **na primeira tarefa**, antes de existir qualquer arquivo real, e um
     teste automatizado confere que a linha continua lá.
  2. **Modo 1 (principal)**: o comando `npm run louvor:local` lê `dados-locais/<mês>.json`, roda o
     motor **em memória** e escreve o resultado (escalas, limitações, relatório, conferência) em
     `dados-locais/saida/`, também ignorada. Sem banco, sem rede, rápido para iterar.
  3. **Modo 2 (opcional, para ver nas telas)**: `npm run louvor:carregar-local` carrega o mesmo
     arquivo no **Supabase local** (contas de mentira `@teste.local`, nomes reais só no banco local) e
     **se recusa** a rodar se a URL do Supabase não for `127.0.0.1`/`localhost`.
  4. O **formato** do arquivo é documentado em [contracts/dados-locais.md](contracts/dados-locais.md)
     com um **exemplo fictício versionado** (`scripts/louvor/exemplo-ficticio.json`); os testes e o
     CI usam só o exemplo.
  5. O `supabase/seed.sql` (versionado) ganha um Louvor **fictício** para testes e demonstração.
  6. Nada real aparece em commits, PRs, saída de testes ou capturas de tela versionadas.
- **Justificativa**: atende ao pedido do mantenedor (testar o motor com a situação real de novembro,
  localmente) sem expor nomes, parentescos nem restrições. Rodar o motor sem banco é possível por
  causa da Decisão 1.
- **Alternativas**: variáveis de ambiente com os dados (inconvenientes e fáceis de vazar em logs);
  repositório privado separado (mais um repositório para manter, sem ganho sobre a pasta ignorada);
  anonimizar na hora (perde a conferência humana do resultado, que é o ponto do teste).

<a id="decisao-10"></a>
## Decisão 10: Onde guardar o sexo e os vínculos de apoio

- **Decisão**: o **sexo** fica em `sexos_participantes`, chaveado por `(ministerio_id, perfil_id)`, e
  não em `perfis`. Grupos familiares, dependências e exceções de acúmulo também são tabelas por
  ministério. Todas **sem acesso direto**, só por funções de gestor. Cascata na exclusão de conta
  (LGPD); sair do ministério **oculta** sem apagar (como as aptidões e as respostas da 004).
- **Justificativa**: o dado é do uso no Louvor, e `perfis` é fechada por decisão (ADR 0006); chavear
  por ministério impede que o líder de outro ministério o leia mesmo por engano de política.
- **Alternativas**: coluna em `perfis` (exposição maior e regra de acesso diferente da tabela);
  campo livre de texto (sem validação).

<a id="decisao-11"></a>
## Decisão 11: Quais telas e onde ficam

- **Decisão**: um **painel do Louvor** em `/ministerios/[id]/louvor`, visível só para gestor de
  ministério com regras cadastradas, com atalhos para: Gerar escalas, Conferência, Relatório,
  Limitações, Regras e Cadastros de apoio. A edição das escalas continua nas telas da 003.
- **Justificativa**: seis telas novas pedem um ponto de entrada único no celular (constitution I);
  usar a existência de regras (e não o nome "Louvor" em código de tela) deixa a interface genérica.
- **Alternativas**: espalhar os atalhos na tela do ministério (poluiria para ministérios sem
  geração).

<a id="decisao-12"></a>
## Decisão 12: Desempenho e limites do plano gratuito

- **Decisão**: o motor deve gerar 5 datas e ~40 pessoas em **menos de 2 segundos** no servidor
  (meta do teste de desempenho, com dados fictícios sintéticos); a geração roda dentro da ação do
  servidor, com uma leitura (retrato) e uma gravação.
- **Justificativa**: a Vercel Hobby limita o tempo de cada execução; ficar muito abaixo do limite
  evita falha. O número de passos da busca (Decisão 2) é calibrado para isso e o teste de desempenho
  protege contra regressões.
- **Alternativas**: processamento em segundo plano (serviço extra e complexidade; desnecessário).
