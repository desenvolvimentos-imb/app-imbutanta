<!--
Sync Impact Report
- Version change: 1.3.0 → 1.4.0 (MINOR: expansão material de dois princípios)
- Modified principles:
  - I. "Usabilidade Primeiro, Mobile-First" → "Usabilidade Primeiro: Mobile-First e Bom no
    Computador" (o celular segue como uso principal, mas tablet e computador passam a ser
    obrigação: layout reorganizado em telas largas, sem coluna de celular centralizada)
  - V. "Privacidade e Dados Mínimos (LGPD)" → "Privacidade e Dados Necessários (LGPD)" (a lista
    fixa "nome e login" vira "dados necessários para uma finalidade declarada"; dados de cadastro
    previstos: nome, login, sexo e telefone; novas regras de visibilidade, dados sensíveis,
    consentimento para mensagens e integrações, página de privacidade no mesmo PR, e acesso do
    titular aos próprios dados)
- Added sections: nenhuma
- Modified sections: Restrições Técnicas e de Dados (Plataforma e Desempenho); Fluxo de
  Desenvolvimento (quality gates e verificação em celular e computador)
- Removed sections: nenhuma
- Motivo: (1) o uso em computador é ruim (conteúdo espremido numa coluna estreita no centro) e
  parte do público, principalmente quem gerencia escalas, informativos e estudos, usa computador;
  (2) as próximas funcionalidades exigem sexo (composição vocal do Louvor) e telefone de WhatsApp
  (comunicação futura), e a regra anterior os impediria, embora o sexo já seja guardado hoje
- Por que MINOR e não MAJOR: nenhum princípio foi removido; o celular continua prioritário e o
  acesso por papéis, a exclusão a pedido e a proteção de segredos continuam; o princípio V passa a
  exigir mais transparência (finalidade, consentimento, página de privacidade) do que exigia
- Impacto em especificações, planos e tarefas: toda tela nova ou alterada MUST ser verificada em
  celular e computador; toda funcionalidade que colete ou use dado pessoal MUST declarar
  finalidade, visibilidade e base legal e atualizar a página de privacidade no mesmo PR; as
  funcionalidades 001 a 011 já estão entregues e não mudam por esta emenda, mas as telas delas
  entram no trabalho de adequação ao computador
- Follow-up TODOs: funcionalidade de layout para computador (adequar as telas existentes);
  funcionalidade de cadastro completo e perfil (sexo e telefone, atualização da página de
  privacidade) — ENTREGUE na funcionalidade 013, que também registra a confirmação de 18 anos
  ou autorização de responsável; pendentes: consentimento específico do WhatsApp (só quando
  houver mensagens automáticas; hoje o app apenas abre a conversa no aparelho de quem toca);
  revisão jurídica da base legal para dados sensíveis (participação em ministérios pode indicar
  filiação religiosa); decidir como o cadastro trata menores de 18 anos além da confirmação;
  integração com WhatsApp só após pesquisa de custo (princípio VI).
-->
# IM Butantã Constitution

App web da Igreja Metodista no Butantã: escalas dos ministérios, informativos da igreja e
área de estudos (vídeos, fotos e quiz).

## Core Principles

### I. Usabilidade Primeiro: Mobile-First e Bom no Computador (NON-NEGOTIABLE)
- Toda tela MUST ser projetada primeiro para celular e funcionar bem em telas pequenas; o
  celular continua sendo o uso principal.
- Toda tela MUST também funcionar bem em tablet e computador, aproveitando a largura
  disponível: em telas largas o conteúdo MUST ser reorganizado (por exemplo, em colunas,
  painéis, grades, tabelas e navegação completa), e MUST NOT ser apenas a coluna de celular
  centralizada com faixas vazias dos lados. Textos de leitura MUST manter largura de linha
  confortável, sem esticar em toda a largura da tela.
- O app MUST ser um PWA instalável e MUST estar em português do Brasil.
- Fluxos principais (ver a própria escala, ler um informativo, abrir um estudo) MUST ser
  concluídos em no máximo 3 toques ou cliques a partir da tela inicial, em qualquer tamanho
  de tela.
- Textos, botões, contraste e uso por teclado MUST seguir boas práticas de acessibilidade
  (WCAG AA), pois o público inclui pessoas de todas as idades.

Racional: a adoção pela igreja depende de o app ser mais fácil que um grupo de mensagens, e as
pessoas que organizam o trabalho costumam usar o computador.

### II. Simplicidade e YAGNI
- Cada funcionalidade MUST ser a solução mais simples que atende à especificação.
- Abstrações, bibliotecas e serviços novos MUST ser justificados por uma necessidade atual,
  não hipotética.
- O código MUST ser legível por uma pessoa com boa base em TI, mas sem rotina de
  desenvolvimento: nomes claros, funções curtas, comentários onde a intenção não é óbvia.
- Preferir recursos prontos de plataforma (autenticação, armazenamento, banco gerenciado) a
  código próprio.

Racional: o projeto é mantido por uma única pessoa; complexidade vira dívida de manutenção.

### III. Robustez Onde Importa
- Regras críticas MUST ter tratamento explícito de erros e validação de entrada:
  escalas (conflitos, duplicidades, datas), permissões e login, e pontuação do quiz.
- Falhas MUST exibir mensagens compreensíveis em português, nunca erros técnicos crus.
- Dados de escalas e conteúdo MUST ser consistentes: nenhuma ação parcial pode deixar uma
  escala em estado inválido.

Racional: robusto não significa grande; significa confiável nos pontos em que um erro
prejudica a rotina da igreja.

### IV. Testes Automatizados para Regras Críticas (NON-NEGOTIABLE)
- Escalas, permissões/login e quiz MUST ter testes automatizados que passem antes de
  qualquer merge.
- Para essas áreas, os testes MUST ser escritos antes ou junto da implementação e MUST
  falhar quando a regra for violada.
- Correção de bug MUST incluir um teste que reproduza o bug.
- Telas puramente visuais ou de conteúdo estático MAY ficar sem testes automatizados; nesse
  caso, a verificação manual MUST ser descrita no PR.
- Todo conceito de teste usado MUST ser explicado de forma didática no plano ou no PR,
  porque o mantenedor está aprendendo a prática.

Racional: são as áreas em que um erro silencioso afeta pessoas reais (voluntários não
avisados, acesso indevido, nota errada).

### V. Privacidade e Dados Necessários (LGPD)
- O app MUST coletar apenas os dados necessários para uma finalidade declarada, conforme o
  princípio da necessidade da LGPD. Os dados de cadastro previstos são: nome, credenciais de
  login, sexo e telefone (WhatsApp). Qualquer outro dado MUST ser justificado na especificação
  com sua finalidade, quem poderá vê-lo e a base legal, e MUST NOT ser coletado antes disso.
- Cada dado coletado MUST ter finalidade específica e MUST ser usado somente para ela. Ao
  pedir um dado, a tela MUST dizer para que ele serve.
- Telefone, sexo e demais dados de contato ou perfil MUST ser visíveis apenas a quem precisa
  deles para a finalidade (por exemplo, líderes do ministério e administradores) e MUST NOT ser
  visíveis a membros comuns.
- Dados pessoais sensíveis (LGPD, art. 5º, II) MUST NOT ser coletados sem justificativa na
  especificação, base legal apropriada e, quando aplicável, consentimento específico e
  destacado.
- Envio de mensagens por WhatsApp ou outro canal, e qualquer integração que receba dados
  pessoais, MUST ter consentimento específico, separado e revogável da pessoa, MUST ser
  registrado em `docs/decisions/` e MUST constar na página de privacidade.
- Toda mudança nos dados coletados MUST atualizar a página de privacidade no mesmo PR.
- O acesso MUST seguir papéis (no mínimo: administrador, líder de ministério e membro), e
  cada papel MUST ver e alterar apenas o que lhe cabe. Regras de acesso MUST ser aplicadas no
  servidor/banco, não só na interface.
- Segredos (chaves, tokens, senhas) MUST NOT ser versionados no repositório. Dados reais de
  pessoas MUST NOT ser versionados (repositório público).
- Senhas MUST NOT ser armazenadas em texto puro nem implementadas manualmente; usar o
  serviço de autenticação da plataforma.
- Titulares MUST poder ver e corrigir seus próprios dados no app, e pedir sua exclusão.

Racional: o app guarda dados de membros de uma comunidade; confiança é essencial, e coletar o
que é necessário, com transparência, é o que a LGPD pede.

### VI. Custo Zero
- Toda dependência de infraestrutura (hospedagem, banco, autenticação, armazenamento) MUST
  operar dentro de plano gratuito.
- Antes de adotar um serviço, o plano MUST registrar seus limites gratuitos e o que acontece
  ao ultrapassá-los.
- Vídeos MUST ser incorporados de plataformas externas (por exemplo, YouTube) em vez de
  hospedados no app, e fotos MUST ser otimizadas antes do envio, para respeitar os limites.
- Nenhum recurso que exija pagamento recorrente MAY ser adotado sem emenda a esta
  constitution.

Racional: a igreja não tem orçamento previsto para tecnologia.

### VII. Documentação Completa em pt-BR
- Tudo MUST estar documentado de forma que qualquer pessoa, no futuro, entenda **o que**
  foi feito, **como** e **por quê**.
- Idioma: código (nomes, comentários), commits, PRs, issues e documentação MUST ser em
  português do Brasil. Palavras-chave de linguagens, bibliotecas e prefixos do Conventional
  Commits (feat:, fix:) permanecem como são.
- No código: comentários MUST explicar a intenção e o porquê, não repetir o que a linha faz.
- No git: commits MUST ter mensagem descritiva, e PRs MUST explicar o contexto, a mudança e a
  motivação.
- Decisões importantes (escolha de serviço, mudança de arquitetura, exceção a um princípio)
  MUST ser registradas em `docs/decisions/`, com contexto, decisão e consequências.
- O README MUST permitir que alguém novo rode e entenda o projeto sem ajuda externa.

Racional: o projeto sobreviverá a quem o criou; a memória deve estar no repositório.

## Restrições Técnicas e de Dados

- Plataforma: aplicação web responsiva (PWA), acessada online pelo navegador, em celular,
  tablet e computador.
- Stack concreta (framework, banco, hospedagem): definida em /speckit-plan, MUST respeitar
  os princípios II e VI; opções consideradas incluem serviços como Supabase e Vercel.
- Desempenho: telas principais MUST carregar de forma utilizável em conexão móvel comum e
  também em computador com conexão comum; mídia pesada MUST ser carregada sob demanda.
- Idioma: interface, mensagens, código e documentação em pt-BR (ver princípio VII); datas e horários no formato brasileiro e fuso
  America/Sao_Paulo.
- Conteúdo: informativos e estudos MUST poder ser publicados por administradores sem alterar
  código.

## Fluxo de Desenvolvimento

- Repositório: GitHub da igreja; o desenvolvimento é feito pelo mantenedor como colaborador.
- Fluxo de branches:
  - `main` é a branch de **produção**. MUST receber alterações apenas por merge de `develop`.
  - `develop` é a branch de **integração e testes**. MUST receber as funcionalidades prontas
    e ser validada antes de ser enviada à `main`.
  - Cada funcionalidade MUST ter uma branch própria, criada a partir de `develop`, e voltar
    para `develop` por Pull Request ao fim do desenvolvimento. As branches numeradas do Spec
    Kit (ex.: `001-escalas`) seguem essa mesma regra.
  - Ajustes, correções e registros de validação **da mesma funcionalidade** MAY seguir na
    branch e no PR dela até a funcionalidade ser fechada. Correção independente de uma
    funcionalidade já entregue MUST ter branch própria.
  - Migrações do banco (`supabase/migrations/`) MUST chegar ao projeto Supabase de cada
    ambiente (`develop` → desenvolvimento, `main` → produção) por um procedimento automatizado e
    versionado no repositório (ver `docs/decisions/`). Colar SQL à mão no painel MAY ser usado
    apenas como contingência, registrando o motivo no PR. Migração já aplicada MUST NOT ser
    editada: crie uma nova.
  - Commits diretos em `main` e `develop` MUST NOT ser feitos, mesmo trabalhando sozinho.
    Ambas MUST ter branch protection no GitHub (PR obrigatório e testes passando).
- Commits: seguir Conventional Commits (feat:, fix:, docs:, test:, chore:), com descrição em
  pt-BR.
- Quality gates: um PR só MUST ser mergeado com testes passando, lint sem erros e checklist
  de acessibilidade, celular e computador verificado para telas novas. Telas novas ou
  alteradas MUST ser verificadas ao menos em largura de celular e de computador.
- Fluxo Spec Kit: funcionalidades novas MUST seguir specify → plan → tasks → implement,
  com a especificação aprovada antes de implementar.
- Pequenos passos: preferir PRs pequenos e focados em uma única funcionalidade.

## Governance

- Esta constitution prevalece sobre outras práticas e preferências do projeto.
- Emendas MUST ser feitas por PR que descreva a mudança, o motivo e o impacto em
  especificações, planos e tarefas existentes, atualizando o Sync Impact Report.
- Versionamento semântico: MAJOR para remoção ou redefinição incompatível de princípios;
  MINOR para novo princípio/seção ou expansão material; PATCH para esclarecimentos e
  correções de redação.
- Conformidade: todo PR MUST ser conferido contra os princípios; desvios MUST ser
  justificados por escrito na seção de complexidade do plano ou na descrição do PR.
- Revisão periódica: a constitution MUST ser revisada a cada novo marco do projeto ou ao
  menos a cada seis meses.

**Version**: 1.4.0 | **Ratified**: 2026-11-18 | **Last Amended**: 2026-12-04
