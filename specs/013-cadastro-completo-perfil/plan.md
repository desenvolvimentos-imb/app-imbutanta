# Plano de Implementação: Cadastro Completo e Perfil

**Branch**: `013-cadastro-completo-perfil` | **Data**: 2026-12-04 | **Especificação**: [spec.md](spec.md)

**Entrada**: Especificação da funcionalidade em `specs/013-cadastro-completo-perfil/spec.md`

## Resumo

Cada pessoa passa a informar **sexo** e **telefone (WhatsApp)** além do nome, no cadastro por e-mail, no primeiro acesso por Google, na tela
"Complete seu cadastro" (contas que já existem) e em "Minha conta". O sexo vira a **única** fonte da composição vocal do Louvor (o campo que o
líder preenchia deixa de existir). O telefone é validado com rigor (brasileiro ou de outro país), guardado em formato padronizado (E.164) e só
aparece para quem decide (administradores e líderes dos ministérios da pessoa), com a ação "Abrir conversa no WhatsApp".

Abordagem técnica (detalhes em [research.md](research.md)):

- **Dados em tabela fechada** `dados_pessoais` (sexo, telefone, confirmação de idade), **sem nenhuma permissão direta** para `anon` e
  `authenticated`, lida e escrita só por funções `security definer`, no mesmo padrão do gabarito do quiz (ADR 0019). A tabela `perfis` não ganha
  colunas sensíveis (ela é legível por política da fila de aprovação e por `grant select`). Só ganha um **marcador não sensível**
  `cadastro_completo`, mantido por gatilho, que a sessão já lê junto do perfil (zero chamada extra ao banco, respeitando a auditoria da 009).
- **Quem pode ver** é uma função única (`pode_ver_dados_de`), avaliada no banco a cada leitura: a própria pessoa; administrador (alvo aprovado);
  líder de um ministério ativo de que o alvo é participante aprovado. Sair do ministério ou deixar de liderar tem efeito imediato.
- **Validação do telefone em duas camadas**: o app (servidor) usa a biblioteca `libphonenumber-js` para mensagens precisas (país, código local,
  número, fixo); o **banco** valida de novo com uma tabela `paises_telefone` gerada da mesma biblioteca (código do país, tamanhos possíveis e
  padrão de celular quando o país distingue) mais as regras brasileiras completas (DDD existente, 9 dígitos começando por 9, sem dígitos
  repetidos). Assim, nem o acesso direto ao servidor grava telefone inválido.
- **Cadastro incompleto não entra na fila de aprovação**: cadastro por e-mail com metadados inválidos (acesso direto) e conta Google nova
  ficam fora da fila até a pessoa completar, em tela que bloqueia o uso. Quem já tem conta aprovada vê a tela adiável "Complete seu cadastro".
- **Louvor**: as funções de leitura passam a ler o sexo de `dados_pessoais`; a tabela `sexos_participantes`, a função `definir_sexo` e o editor de
  sexo do líder são removidos (valores fictícios descartados, decisão do mantenedor em 2026-12-04). A tela do líder mostra o sexo só para leitura.
- **WhatsApp**: link `https://wa.me/<número sem o +>`, sem custo, sem envio por conta própria. Sem biblioteca no navegador além da máscara
  brasileira escrita à mão (sem peso extra nas telas).

## Contexto Técnico

**Linguagem/Versão**: TypeScript 5 (Node 22), Next.js 16.4 (App Router; ler `node_modules/next/dist/docs/` antes de escrever código de rota),
React 19.3; SQL (PostgreSQL do Supabase) para regras de acesso

**Dependências Principais**: Supabase (auth e banco), Zod 4 (já existe). **Nova**: `libphonenumber-js` (MIT, gratuita), usada **só no servidor** e
no script gerador da tabela de países (ADR 0022). Lista de países com nomes em português via `Intl.DisplayNames` (sem dependência)

**Armazenamento**: PostgreSQL (Supabase). Tabelas novas: `dados_pessoais`, `paises_telefone` (cerca de 240 linhas). Coluna nova em `perfis`:
`cadastro_completo`. Removidas: `sexos_participantes`, função `definir_sexo`

**Testes**: Vitest (unitários de máscara, normalização, mensagens e completude), pgTAP (matriz de acesso por papel, validação de telefone,
completude e fila, Louvor, exclusão), Vitest de integração pela API (acesso direto), Playwright com axe (celular e computador)

**Plataforma Alvo**: PWA em celular, tablet e computador (constituição, princípio I)

**Tipo de Projeto**: aplicação web (Next.js + Supabase); estrutura única em `src/`, `supabase/`, `tests/`

**Metas de Desempenho**: nenhuma chamada nova ao banco por tela logada (o marcador `cadastro_completo` vem na leitura de `perfis` que já existe);
telas novas com LCP na mesma faixa das atuais (≈ 1,2 s medido na 009); a página de cadastro não pode crescer por causa da validação internacional
(só máscara brasileira no navegador)

**Restrições**: custo zero (biblioteca MIT, sem serviço); regras de acesso no banco; dados reais fora do repositório (só "Pessoa NN" e números
fictícios); migrações novas e compatíveis com o código anterior (nada de editar migração aplicada); textos em português do Brasil

**Escala/Escopo**: dezenas a poucas centenas de pessoas; 5 telas novas ou alteradas (cadastro, completar cadastro, Minha conta, lista de
participantes do ministério, Usuários do administrador) mais tela de cadastros do Louvor e página de privacidade; 6 migrações

## Verificação da Constituição

*Portão: passou antes da pesquisa; reavaliado depois do desenho (sem violações).*

| Princípio | Verificação | Resultado |
|---|---|---|
| I. Mobile-first e bom no computador | Telas novas usam os padrões de formulário da 012 (`components/padroes/`); máscara com teclado numérico no celular; layout em computador sem coluna estreita; axe em celular e computador; o telefone com rótulo, exemplo e erro ligados por `aria-describedby` | Atende (verificação em T-tarefas de e2e) |
| II. Simplicidade e YAGNI | Uma tabela de dados, uma função de visibilidade, uma biblioteca justificada (validar números de 240 países é inviável à mão); sem tabela própria de países mantida à mão (gerada); sem biblioteca no navegador | Atende (dependência justificada na ADR 0022) |
| III. Robustez onde importa | Validação dupla (app e banco); erros em português com o motivo; nenhum estado parcial (salvar nome, sexo e telefone é **uma** função/transação) | Atende |
| IV. Testes para regras críticas | Permissões e login: matriz de visibilidade em pgTAP com os 13 atores já existentes, teste pela API, e2e; telefone: tabela de exemplos por país; bug corrigido ganha teste. Conceitos de teste novos explicados no `quickstart.md` | Atende |
| V. Privacidade e dados necessários | Sexo e telefone são os dados de cadastro previstos pela constituição; finalidade dita ao pedir; visibilidade só a quem precisa, aplicada no banco; exclusão apaga junto (cascata); página de privacidade atualizada **no mesmo PR**; sem mensagens automáticas (consentimento futuro registrado em ADR) | Atende. Pendência jurídica já registrada na constituição (revisão da base legal) |
| VI. Custo zero | Biblioteca MIT, ~240 linhas no banco, link do WhatsApp gratuito; nenhum serviço novo | Atende |
| VII. Documentação em pt-BR | ADR 0021 (dados fechados, marcador, visibilidade, Louvor) e ADR 0022 (validação de telefone e biblioteca); contratos; `docs/estrutura.md` atualizado | Atende |

## Estrutura do Projeto

### Documentação (esta funcionalidade)

```text
specs/013-cadastro-completo-perfil/
├── spec.md
├── plan.md                  # Este arquivo
├── research.md              # Decisões D1 a D14
├── data-model.md            # Tabelas, campos, regras de validação e transições
├── quickstart.md            # Roteiro de validação (celular e computador) e explicação dos testes
├── contracts/
│   ├── banco-rpc.md         # Funções do banco: assinaturas, erros e quem chama
│   ├── matriz-permissoes.md # Quem lê e escreve o quê (13 atores), sabotagens
│   ├── telefone.md          # Regras de validação, mensagens e normalização
│   └── rotas.md             # Telas, redirecionamentos e o "Agora não"
├── checklists/requirements.md
└── tasks.md                 # Criado por /speckit-tasks
```

### Código-fonte (raiz do repositório)

```text
supabase/
├── migrations/
│   ├── 20261206120001_dados_pessoais_tabelas.sql     # dados_pessoais, perfis.cadastro_completo, gatilhos
│   ├── 20261206120002_paises_telefone.sql            # tabela paises_telefone + dados gerados (240 linhas)
│   ├── 20261206120003_telefone_validacao.sql         # validar_telefone, normalizar
│   ├── 20261206120004_dados_pessoais_acesso.sql      # pode_ver_dados_de, ver_meus_dados, salvar_meus_dados, contatos
│   ├── 20261206120005_cadastro_na_criacao_e_fila.sql # gatilho do cadastro lê os metadados; fila só com cadastro completo
│   └── 20261206120006_louvor_sexo_da_pessoa.sql      # Louvor lê dados_pessoais; remove sexos_participantes e definir_sexo
├── tests/                                            # pgTAP 115 a 121 (seção "Testes")
└── seed.sql                                          # contas fictícias passam a ter sexo e telefone fictícios

src/
├── lib/telefone/                                     # puro, sem banco: mascara-br.ts, normalizar.ts, validar.ts (servidor),
│   │                                                 #   mensagens.ts, paises.ts (lista pt-BR), whatsapp.ts
│   └── (dados gerados em scripts/telefone/, não à mão)
├── lib/perfil/                                       # consultas.ts (ver_meus_dados, contatos), validacao.ts, mensagens-erro.ts
├── lib/auth/                                         # perfil.ts (cadastroCompleto), permissoes.ts (destino pendente incompleto),
│                                                     #   destino-pos-login.ts, sessao.ts (marcador no mesmo select)
├── components/
│   ├── CampoTelefone.tsx                             # máscara BR, alternância "outro país", preserva o digitado
│   ├── CampoSexo.tsx                                 # Masculino/Feminino + explicação
│   ├── ExplicacaoDado.tsx                            # "para que serve e quem vê" ao lado de cada campo
│   ├── FormularioDadosPessoais.tsx                   # compartilhado por Complete seu cadastro e Minha conta
│   ├── AcaoWhatsApp.tsx                              # "Abrir conversa no WhatsApp"
│   └── ListaSexoLeitura.tsx                          # substitui EditorSexo (removido)
└── app/
    ├── (publico)/cadastrar/                          # + sexo, telefone, confirmação de idade
    ├── (situacao)/completar-cadastro/                # UMA página só, dois modos: bloqueante (pendente: Google ou metadados
    │                                                 #   inválidos) e adiável com "Agora não" (conta aprovada)
    ├── (app)/conta/                                  # Minha conta: editar nome, sexo e telefone
    ├── (app)/ministerios/[id]/                       # lista de participantes com telefone e WhatsApp (decide)
    ├── (app)/usuarios/                               # administrador vê sexo e telefone (detalhe da pessoa)
    ├── (app)/ministerios/[id]/louvor/cadastros/      # sexo só leitura
    └── (legal)/privacidade/                          # lista nome, e-mail, sexo e telefone

scripts/telefone/gerar-paises.ts                      # gera a migração 0002 e a massa de exemplos para pgTAP a partir da biblioteca

tests/
├── unit/telefone/, unit/perfil/                      # máscara, normalização, mensagens, completude, destinos
├── integration/dados-pessoais-api.test.ts            # acesso direto pela API por papel
└── e2e/                                              # cadastro-completo, completar-cadastro, minha-conta-dados,
                                                      #   whatsapp-lider, telefone-internacional, acessibilidade (axe), computador

docs/decisions/0021-dados-pessoais-tabela-fechada.md
docs/decisions/0022-validacao-de-telefone.md
docs/estrutura.md, docs/navegacao-e-padroes.md        # atualizados (área nova "Perfil e contato")
```

**Decisão de estrutura**: segue a organização que já existe (uma pasta `lib/` por área, uma migração por assunto, pgTAP numerado por área,
e2e por fluxo). A área nova é **Perfil e contato** (`lib/perfil/`, `lib/telefone/`, pgTAP 115 a 121, specs/013, ADR 0021 e 0022).

## Testes (explicação didática, exigida pela constituição)

- **Teste unitário** (Vitest): testa uma função pequena, sem banco. Aqui: a máscara `(11) 95673-2628`, a colagem de "+55 11 95673 2628", as
  mensagens de erro por motivo.
- **Teste de banco (pgTAP)**: roda dentro do Postgres, em transação que é desfeita no fim. Aqui: "o líder do ministério A não lê o telefone de quem só
  participa do B". É o teste mais importante da funcionalidade, porque a regra de privacidade mora no banco.
- **Teste pela API (integração)**: faz o que um atacante faria, falando direto com o servidor de dados com o token de cada papel, sem passar pelas telas.
- **Teste ponta a ponta (Playwright)**: abre o app de verdade, no celular e no computador, e percorre os fluxos; o axe confere acessibilidade.
- **Sabotagem**: estraga de propósito uma regra (por exemplo, conceder leitura da tabela) e confere que os testes ficam vermelhos. Prova que os testes
  realmente protegem (as sabotagens estão em `contracts/matriz-permissoes.md`).

## Acompanhamento de Complexidade

Sem violações da constituição a justificar. Registros de custo de complexidade aceito:

| Escolha | Por que é necessária | Alternativa mais simples rejeitada porque |
|---|---|---|
| Dependência `libphonenumber-js` | Validar celular de 240 países (tamanhos e padrões) à mão seria frágil e incompleto | Regex própria por país: dados que mudam e que ninguém aqui conseguiria manter |
| Tabela `paises_telefone` gerada | O banco precisa recusar telefone inválido mesmo por acesso direto (RF-015) | Validar só no app: o servidor aceitaria qualquer número enviado pela API |
| Marcador `perfis.cadastro_completo` | Saber, em toda tela, se a pessoa precisa completar o cadastro sem nova chamada ao banco | Consultar `dados_pessoais` a cada tela: uma chamada a mais em todas as telas logadas |
