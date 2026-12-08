# Plano de Implementação: Baixar Meus Dados

**Branch**: `014-baixar-meus-dados` | **Data**: 2026-12-08 | **Especificação**: [spec.md](spec.md)

**Entrada**: Especificação da funcionalidade em `specs/014-baixar-meus-dados/spec.md`

## Resumo

Cada pessoa passa a ter a tela **"Meus dados"** (em "Minha conta"), que mostra, por seção e em português simples, o que o app guarda sobre ela, e
o botão para **baixar uma cópia** em dois formatos (arquivo de leitura e arquivo estruturado). Um **registro único de dados pessoais** no repositório
lista onde o app guarda dados ligados a uma pessoa e diz se cada local entra na cópia; uma verificação automática falha quando um local novo aparece
sem registro.

Abordagem técnica (detalhes em [research.md](research.md)):

- **Uma função de banco, `meus_dados()`**, `security definer`, sem parâmetro de pessoa: lê só as linhas de `auth.uid()` e devolve um JSON com as seções.
  Por construção ela nunca devolve dados de outra pessoa; pedidos de troca saem só com o papel da pessoa, a situação e a data (sem a outra pessoa).
  Tela e arquivos usam a **mesma** resposta (uma chamada ao banco por tela).
- **Um modelo de documento** (`montarDocumento`, função pura) junta a resposta do banco com os textos do registro (para que serve, como corrigir).
  Três saídas partem dele: a tela, o **arquivo de leitura (HTML autocontido, com estilo de impressão)** e o **arquivo estruturado (JSON)**. Assim a
  cópia é, por construção, o que a tela mostra, e nenhum PDF nem biblioteca nova é necessário (ADR 0023).
- **Download por rota de servidor** `POST /meus-dados/baixar`: gera na hora, devolve com `Cache-Control: no-store` e `Content-Disposition: attachment`,
  não grava nada e não tem endereço compartilhável (só `POST`, só com o cookie de quem está logado).
- **Confirmação de identidade** por "entrada recente" (últimos 10 minutos), conferida **no banco** a partir do carimbo do método de entrada no token (`amr`).
  Sem entrada recente, a pessoa confirma pelo mesmo meio (senha ou Google) e volta a "Meus dados" com o formato já escolhido.
- **Limite de 5 cópias por hora** e **data do download** numa tabela fechada nova (`downloads_meus_dados`), gravados pela função
  `registrar_download_meus_dados`, que trava por pessoa (sem corrida entre abas) e só roda **depois** de a cópia estar pronta na memória.
- **Registro de dados pessoais** em `src/lib/meus-dados/registro.ts` (todas as tabelas do banco, classificadas) e verificação em teste de integração que
  lê o catálogo do banco por uma função só do `service_role`. Mais um **teste de cobertura**: com uma pessoa fictícia que tem dados em todos os locais
  registrados como "entra", a cópia traz todas as seções.
- **Qualquer pessoa logada**, de qualquer situação (aprovada, pendente, recusada, sem acesso), vê e baixa os próprios dados: a rota fica num grupo novo
  `(titular)`, fora de `(app)`, e a função do banco não olha a situação.

## Contexto Técnico

**Linguagem/Versão**: TypeScript 5 (Node 22), Next.js 16.4 (App Router; ler `node_modules/next/dist/docs/` antes de escrever rota ou Route Handler),
React 19.3; SQL (PostgreSQL do Supabase)

**Dependências Principais**: Supabase (auth e banco), Zod 4 (já existem). **Nenhuma dependência nova.**

**Armazenamento**: PostgreSQL (Supabase). Tabela nova: `downloads_meus_dados` (fechada). Funções novas: `meus_dados`, `registrar_download_meus_dados`,
`locais_de_dados_pessoais` (catálogo, só `service_role`). Nada de arquivo guardado em disco ou storage.

**Testes**: Vitest (documento, HTML com escape, JSON, registro, mensagens), pgTAP (escopo por pessoa, sem identificar outra pessoa, limite, sessão
recente, tabela fechada, exclusão), Vitest de integração pela API (acesso direto, registro x banco), Playwright com axe (celular e computador)

**Plataforma Alvo**: PWA em celular, tablet e computador (constituição, princípio I)

**Tipo de Projeto**: aplicação web (Next.js + Supabase); estrutura única em `src/`, `supabase/`, `tests/`

**Metas de Desempenho**: tela "Meus dados" com **uma** chamada ao banco além da sessão (a auditoria 009 mostrou que cada chamada pesa); cópia gerada em
até 10 s (CS-002), na prática bem menos, pois é uma leitura e uma montagem de texto em memória; nenhuma biblioteca de PDF no pacote

**Restrições**: custo zero; regras de acesso no banco; dados reais fora do repositório (só "Pessoa NN" e `@teste.local`); migração nova e compatível com
o código anterior; textos em português do Brasil

**Escala/Escopo**: dezenas a poucas centenas de pessoas; 2 telas novas (`/meus-dados`, `/meus-dados/confirmar`), 1 rota de download, ajustes em
"Minha conta", nas telas de situação, na navegação e na página de privacidade; 1 migração

## Verificação da Constituição

*Portão: passou antes da pesquisa; reavaliado depois do desenho (sem violações).*

| Princípio | Verificação | Resultado |
|---|---|---|
| I. Mobile-first e bom no computador | Telas novas usam os padrões da 012 (`components/padroes/`); em computador a tela usa a largura (seções em grade, texto de leitura com largura confortável); axe em celular e computador; avisos de limite e falha com `role="alert"`/`status` | Atende (e2e) |
| II. Simplicidade e YAGNI | Sem dependência nova; HTML em vez de PDF; uma função de leitura, uma de registro; o registro é um arquivo TypeScript comum, sem gerador | Atende |
| III. Robustez onde importa | Nada guardado se algo falhar (a data só é gravada com a cópia pronta); limite sem corrida (trava por pessoa); mensagens em português sem erro técnico; HTML com escape de todo valor | Atende |
| IV. Testes para regras críticas | Permissões e login: matriz de acesso por ator em pgTAP, teste pela API, sabotagens (ver `contracts/banco-rpc.md` §5); verificação do registro é teste automático; conceitos novos explicados no `quickstart.md` | Atende |
| V. Privacidade e dados necessários | É o direito do titular (ver, baixar); nenhum dado novo é coletado além da data do download (finalidade declarada: a pessoa ver quando baixou); a cópia nunca é guardada; página de privacidade no mesmo PR; dados de outras pessoas nunca saem | Atende. **Emenda proposta** (MINOR 1.5.0): o princípio V passa a dizer que o titular pode **baixar** uma cópia e que todo dado pessoal novo MUST entrar no registro (tarefa própria) |
| VI. Custo zero | Nenhum serviço novo; processamento é uma leitura e texto em memória, dentro do plano gratuito | Atende |
| VII. Documentação em pt-BR | ADR 0023; contratos; `docs/estrutura.md` (área "Meus dados" e a regra do registro); `CONTRIBUTING.md` (lista do PR); comentários em português | Atende |

## Estrutura do Projeto

### Documentação (esta funcionalidade)

```text
specs/014-baixar-meus-dados/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── banco-rpc.md                   # funções, permissões, matriz de acesso e sabotagens
│   ├── rotas.md                       # telas, rota de download, redirecionamentos, textos fixos
│   ├── registro-dados-pessoais.md     # formato do registro e regras da verificação
│   └── arquivos-da-copia.md           # estrutura do arquivo de leitura e do arquivo estruturado
├── checklists/requirements.md
└── tasks.md                           # /speckit-tasks
```

### Código-fonte (raiz do repositório)

```text
supabase/
├── migrations/20261208120001_meus_dados.sql              # tabela fechada, funções e permissões
└── tests/123_… a 126_….test.sql                          # pgTAP (numeração segue a 122 da 013)

src/
├── app/
│   ├── (titular)/                                         # grupo novo: qualquer pessoa logada
│   │   ├── layout.tsx                                     # casco do app se aprovada; contêiner simples nas demais
│   │   └── meus-dados/
│   │       ├── page.tsx                                   # a tela
│   │       ├── confirmar/page.tsx + actions.ts            # confirmar identidade (senha ou Google)
│   │       └── baixar/route.ts                            # POST: gera e devolve o arquivo
│   ├── (app)/conta/page.tsx                               # troca o título "Meus dados" do formulário e põe o link
│   ├── (situacao)/*/page.tsx                              # link "Meus dados" nas telas de situação
│   └── (legal)/privacidade/page.tsx                       # itens novos
├── components/
│   ├── SecaoMeusDados.tsx, BaixarCopia.tsx                # tela e botões (padrões de leitura da 012)
│   └── ConfirmarIdentidade.tsx
└── lib/
    └── meus-dados/
        ├── registro.ts                                    # o REGISTRO de dados pessoais (fonte única)
        ├── secoes.ts                                      # textos de cada seção (para que serve, como corrigir)
        ├── consultas.ts                                   # chama meus_dados() e registrar_download_meus_dados()
        ├── documento.ts                                   # montarDocumento(): modelo único (tela, HTML, JSON)
        ├── arquivo-leitura.ts                             # modelo -> HTML autocontido (com escape)
        ├── arquivo-estruturado.ts                         # modelo -> JSON
        ├── sessao-recente.ts                              # lê o carimbo de entrada e decide se pede nova entrada
        └── mensagens-erro.ts                              # textos em português

tests/
├── unit/meus-dados/                                       # documento, HTML, JSON, registro, sessão recente, mensagens
├── integration/meus-dados-api.test.ts                     # acesso direto, execute das funções, limite
├── integration/registro-dados-pessoais.test.ts            # registro x catálogo do banco, cobertura da cópia
└── e2e/meus-dados.spec.ts                                 # celular e computador, axe, baixar, limite, reentrada
```

**Decisão de Estrutura**: segue o desenho do projeto (uma pasta por área em `src/lib/`, telas em `src/app/`, regras de acesso no banco). O grupo `(titular)`
é novo porque a rota precisa aceitar qualquer situação de conta, e `(app)` exige conta aprovada.

## Acompanhamento de Complexidade

Sem violações da constituição. Pontos que merecem atenção na revisão:

| Ponto | Por que é assim | Alternativa mais simples rejeitada |
|---|---|---|
| Grupo de rotas novo `(titular)` | O direito de acesso vale para conta pendente, recusada ou sem acesso (spec, casos limite) | Pôr em `(app)`: deixaria essas pessoas sem como ver e baixar seus dados |
| Checagem de "entrada recente" **no banco** (e não só na rota) | A rota é a única que gera arquivo, mas a regra de segurança do projeto é "no banco" (princípio V) | Só na rota: um erro futuro na rota abriria a cópia sem confirmar a pessoa |
| Registro com **todas** as colunas das tabelas pessoais | É o que faz a verificação pegar uma coluna nova (por exemplo, "data de nascimento") e não só tabelas novas | Registrar só tabelas: uma coluna sensível nova passaria sem ninguém decidir |
