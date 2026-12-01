# Plano de Implementação: Regras Editáveis do Ministério de Louvor

**Branch**: `006-regras-editaveis-louvor` | **Data**: 2026-12-01 | **Spec**: [spec.md](spec.md)

**Entrada**: Especificação em `specs/006-regras-editaveis-louvor/spec.md`

## Resumo

Sexta funcionalidade do app IM Butantã: o líder do Louvor (ou um administrador) passa a **editar as
regras da geração de escalas sem programar**, com segurança: edita uma **versão em edição**, **testa**
contra um mês real ao lado da versão vigente, **publica** (nova versão numerada) e pode **restaurar**
uma versão antiga. Também **exporta** as regras (arquivo JSON ou prompt pronto) para uma IA externa e
**importa** o arquivo devolvido. O app não chama nenhuma IA.

A stack **não muda** (Next.js 16 + Supabase + Vercel) e **nenhuma dependência nova** é necessária. A 005
deixou as regras como dados e o motor como TypeScript puro; esta funcionalidade aproveita as duas
decisões (ver [ADR 0009](../../docs/decisions/0009-motor-de-geracao-fora-do-banco.md)). O que a 005
**não** deixou pronto, e que o plano precisa resolver, está nos dois primeiros pontos abaixo.

Pontos centrais do desenho (detalhes em [research.md](research.md)):

- **O motor passa a obedecer a classificação e a aceitar mais de um limite por função**
  ([Decisão 3](research.md#decisao-3), [4](research.md#decisao-4)): hoje o motor ignora o campo
  `classificacao` e só entende **um** limite de participações por função (o do Vocal 3). Sem mudar isso,
  trocar "obrigatória/preferência" seria só um rótulo e criar regra nova seria impossível (todas as
  chaves das regras padrão já estão ocupadas). Decisão do mantenedor (2026-12-01): a classificação
  vale **só onde faz sentido**, os limites de participações; os demais tipos têm classificação fixa. O
  limite por função vira uma **lista**, e é o único tipo que admite regra nova. Um **teste de
  equivalência** garante que, com as regras padrão, o resultado é **idêntico** ao da 005.
- **Versões como dados** ([Decisão 1](research.md#decisao-1)): tabela `versoes_regras` (vigente =
  maior número publicado; em edição = sem número, no máximo uma por ministério) e `regras_ministerio`
  passa a pertencer a uma versão. As regras atuais viram a **versão 1** por migração, sem nenhuma
  pessoa dentro.
- **Catálogo de tipos único no app** ([Decisão 2](research.md#decisao-2)): um arquivo TypeScript
  descreve cada tipo (campos em português, explicações, limites, o que é "afrouxar", se é essencial,
  classificações permitidas). Dele saem o formulário, a validação, o texto das regras, as diferenças
  legíveis e o prompt para a IA, e por isso tudo **corresponde ao que o programa executa**.
- **Testar sem gravar nada** ([Decisão 5](research.md#decisao-5)): o motor é puro, então o teste é a
  mesma leitura do mês feita pela geração e **duas execuções em memória** (regras vigentes e em
  edição), comparadas. Nenhuma função de escrita é chamada.
- **Publicar com segurança** ([Decisão 6](research.md#decisao-6), [7](research.md#decisao-7)):
  funções SQL atômicas que travam o ministério, numeram em sequência, detectam "base mudou" e recusam
  edição concorrente da mesma regra. A **geração registra a versão** usada e é recusada se as regras
  mudaram durante ela.
- **Arquivo de regras e IA externa** ([Decisão 8](research.md#decisao-8), [9](research.md#decisao-9)):
  formato JSON versionado, validado pelo mesmo catálogo, sem dados de pessoas (campos desconhecidos
  são recusados e as observações são conferidas contra os nomes dos participantes). O prompt é gerado
  do catálogo. O arquivo enviado é lido no navegador: **sem armazenamento** nem serviço novo.

## Contexto Técnico

**Linguagem/Versão**: TypeScript 5.x em Node.js 22 LTS; SQL (Postgres 15+ do Supabase), igual à 001–005

**Dependências principais**: as da 001–005 (Next.js 16, React 19, `@supabase/supabase-js`,
`@supabase/ssr`, Tailwind CSS, Zod). **Nenhuma dependência nova**, de produção ou de desenvolvimento,
nem extensão no banco. Download do arquivo e cópia do prompt usam recursos do navegador (`Blob`,
área de transferência), sem biblioteca.

**Armazenamento**: Supabase Postgres: 1 tabela nova (`versoes_regras`), 2 tabelas alteradas
(`regras_ministerio`, `geracoes_escala`), 1 restrição relaxada (`excecoes_do_lider`) e funções novas
ou substituídas; ver [data-model.md](data-model.md). Sem Storage: o arquivo de regras nunca é
guardado, só o conteúdo validado.

**Testes**: Vitest (catálogo de tipos, validação, textos, "afrouxar", arquivo de regras, diferenças,
comparação de resultados, motor generalizado, **equivalência com a 005**, teste de propriedade
estendido, privacidade das observações), pgTAP via `supabase test db` (acesso, versões, edição
concorrente, publicação, base mudada, restauração, versão registrada na geração), integração
(publicações simultâneas, regras padrão do código = versão 1 do banco), Playwright (fluxos ponta a
ponta em celular emulado, axe nas telas novas)

**Plataforma alvo**: navegadores móveis modernos (Chrome Android, Safari iOS) e desktop; PWA

**Tipo de projeto**: aplicação web única (Next.js com o Supabase como backend)

**Metas de desempenho**: teste de regras (**duas** gerações de 5 datas e ~40 pessoas) mostrado em
**< 15 s** (CS-004), esperado ~4 s; telas de edição, histórico, exportação e importação utilizáveis
em < 10 s em conexão móvel comum; leitura do conjunto de regras em **uma** chamada de função

**Restrições**: custo zero; somente online; pt-BR; WCAG AA; mobile-first (360 px); **nenhum dado
pessoal novo** (só se registra quem publicou, nome que já existe no app); arquivo de regras sem
dados de pessoas; datas no formato brasileiro e fuso America/Sao_Paulo; nenhum dado real no
repositório (ADR 0010)

**Escala/Escopo**: um ministério (Louvor) com ~12 a 20 regras por versão e dezenas de versões ao
longo dos anos; 8 telas novas (editar, nova, testar, publicar, histórico, uma versão, exportar, importar) e 4 ajustadas (regras, resultado da geração, limitações, conferência)

### Limites gratuitos e o que acontece ao ultrapassar (constitution VI)

Nenhum serviço novo. Os limites da 001 continuam valendo. Impacto desta funcionalidade:

| Serviço | Limite relevante | Impacto desta funcionalidade |
|---------|------------------|------------------------------|
| Supabase Postgres (500 MB) | espaço do banco | cada versão guarda ~15 regras de poucos bytes; mesmo com 1.000 versões, menos de 5 MB. Sem limite de histórico nesta funcionalidade |
| Vercel Hobby | tempo de cada execução e banda | o teste roda o motor 2 vezes (~4 s). Se um dia passar do limite da função, a saída é rodar o teste em duas chamadas (uma por versão), sem mudar o contrato de tela |
| Navegador do líder | área de transferência e download | recursos padrão; se a cópia automática falhar, o prompt fica selecionável na tela |

## Verificação da Constitution

*Portão: deve passar antes da Fase 0. Reavaliado após o design da Fase 1.*

| Princípio | Avaliação | Como o plano atende |
|-----------|-----------|---------------------|
| I. Mobile-first, PWA, pt-BR, WCAG AA | ✅ | Telas em cartões no celular; formulário por tipo com campos e explicações em português; situação (ativa/desativada, essencial, com erros) por ícone + texto + cor; alvos ≥ 44 px; comparação do teste em duas colunas no computador e empilhada no celular; textos das regras, erros e diferenças em pt-BR |
| II. Simplicidade e YAGNI | ✅ | Sem biblioteca nova; versão em edição única; vigente = maior número publicado (sem ponteiro); um catálogo único no app em vez de formulários e validações espalhados; nenhum "mesclar versões"; classificação efetiva só onde faz sentido; upload lido no navegador. Complexidades justificadas na tabela abaixo |
| III. Robustez onde importa | ✅ | Escalas e permissões são área crítica: publicação e restauração atômicas, com trava do ministério; versão com erros não publica; edição concorrente detectada; geração recusada se as regras mudam no meio; regras mal formadas nunca derrubam o app (erro claro); teste de equivalência protege a 005 |
| IV. Testes automatizados | ✅ | Testes escritos antes ou junto: equivalência, cenários por tipo e classificação, propriedade, pgTAP em toda função de escrita e leitura, Playwright nos fluxos; conceitos novos explicados em "Como os testes funcionam" |
| V. Privacidade/LGPD | ✅ | Nenhum dado pessoal novo; funções só para gestor, sem política de leitura direta; o arquivo e o prompt não levam dados de pessoas, com verificação ativa das observações; aviso antes de levar o texto a uma IA externa; o app não chama IA |
| VI. Custo zero | ✅ | Nenhum serviço, dependência ou armazenamento novo |
| VII. Documentação pt-BR | ✅ | ADR 0011 (regras versionadas, classificação e limite por função no motor) e ADR 0012 (arquivo de regras para IA externa) a escrever na implementação; README atualizado; comentários com o porquê |
| Migrações automatizadas (constituição 1.3.0) | ✅ | Somente migrações novas, pelo workflow `migracoes.yml` (ADR 0005); nenhuma migração aplicada é editada (funções são substituídas por `create or replace`/`drop` + `create` em migração nova) |
| Fluxo de branches | ✅ | A 005 foi mergeada em `develop` (PR #18, squash; `git diff origin/develop` vazio na criação desta branch); a branch `006-regras-editaveis-louvor` saiu de `origin/develop` |

**Resultado do portão**: aprovado, sem violações.

**Reavaliação pós-design (Fase 1)**: mantida a aprovação. O design acrescentou uma tabela, ~14 funções
SQL e módulos no motor (`tipos-regra`, `arquivo-regras`, `diferencas`, `comparar-resultados`), tudo
exigido pela spec; a seção de Complexidade registra as decisões não óbvias. **Risco aceito e
registrado**: o conteúdo das regras é validado no app (Zod) e não duplicado em SQL; ver Decisão 2.

## Estrutura do Projeto

### Documentação (esta funcionalidade)

```text
specs/006-regras-editaveis-louvor/
├── plan.md              # Este arquivo
├── research.md          # Fase 0: decisões e alternativas
├── data-model.md        # Fase 1: tabelas, estados, regras de validação
├── quickstart.md        # Fase 1: como rodar e validar
├── contracts/
│   ├── rotas.md           # Telas novas e ajustadas, e quem pode acessar
│   ├── banco-rpc.md       # Funções SQL (RPC) novas e substituídas
│   ├── motor-regras.md    # Mudanças no motor: classificação, limites por função, catálogo
│   └── arquivo-regras.md  # Formato do arquivo JSON, validações e estrutura do prompt
├── checklists/
│   └── requirements.md  # Qualidade da especificação
└── tasks.md             # Fase 2 (gerado por /speckit-tasks, não por este comando)
```

### Código-fonte (acréscimos e mudanças sobre a 001–005)

```text
src/
├── app/(app)/ministerios/[id]/louvor/regras/
│   ├── page.tsx                         # AJUSTA: vigente + edição, ações (editar, testar, publicar, histórico, exportar, importar)
│   ├── acesso.ts                        # NOVO: `carregarRegras(id)`: acesso de gestor + "não encontrado", usado por todas as telas e ações
│   ├── acoes.ts                         # NOVO: ações do servidor (criar/descartar edição, salvar/criar regra, testar, publicar, restaurar, importar)
│   ├── editar/[codigo]/page.tsx         # NOVO: formulário da regra (por tipo)
│   ├── nova/page.tsx                    # NOVO: escolher tipo e preencher (hoje só "limite por função")
│   ├── testar/page.tsx                  # NOVO: consulta, datas e comparação vigente × edição
│   ├── publicar/page.tsx                # NOVO: erros, aviso de base mudada, nota, confirmação
│   ├── historico/page.tsx               # NOVO: versões publicadas
│   ├── historico/[numero]/page.tsx      # NOVO: o que mudou em relação à anterior + restaurar
│   ├── exportar/page.tsx                # NOVO: aviso, baixar arquivo, copiar prompt
│   └── importar/page.tsx                # NOVO: colar/enviar, validar, diferenças, confirmar
├── app/(app)/ministerios/[id]/louvor/{gerar,conferencia,limitacoes}/  # AJUSTAM: mostram "regras versão N, de <data>"
├── lib/louvor/
│   ├── tipos-regra.ts                   # NOVO: catálogo único dos tipos (campos, textos, limites, afrouxar, essencial)
│   ├── regras.ts                        # AJUSTA: parâmetros novos; limites por função em lista; classificação lida pelo motor
│   ├── contexto.ts, gerar.ts, verificar.ts, relatorio.ts, textos.ts, avisos-edicao.ts, conferencia.ts
│   │                                    # AJUSTAM: limite por função genérico (era só "Vocal 3") e limite rígido × preferência
│   ├── conjunto-regras.ts               # NOVO: validar um conjunto (erros por regra e campo), essenciais
│   ├── edicao-regra.ts                  # NOVO: preparar salvamento e criação de regra (validação, afrouxar, confirmação)
│   ├── nomes-em-texto.ts                # NOVO: conferir se um texto cita nome de participante (observações e arquivo)
│   ├── diferencas.ts                    # NOVO: diferença entre dois conjuntos, em texto legível
│   ├── arquivo-regras.ts                # NOVO: exportar, validar e importar o arquivo JSON; conferência de nomes
│   ├── prompt-ia.ts                     # NOVO: monta o prompt a partir do catálogo e do arquivo
│   ├── comparar-resultados.ts           # NOVO: diferenças do teste (vagas e participações)
│   ├── teste-regras.ts                  # NOVO: executa o motor com as duas versões, em memória
│   └── dados.ts                         # AJUSTA: leituras e escritas das versões por funções SQL
├── lib/auth/mensagens-erro.ts           # AJUSTA: novos códigos de erro
└── components/                          # NOVOS: ConjuntoDeRegras, FormularioRegra, CampoRegra, CampoOrdemDeTermos, AvisoAfrouxar,
                                         #   ListaErrosRegras, ResultadoTesteRegras, ListaDiferencas, ListaVersoes,
                                         #   ExportarRegras, ImportarRegras, SeloVersaoRegras
    (TextoRegra.tsx é AJUSTADO para mostrar essencial, ativa/desativada e observação)

supabase/
├── migrations/                          # NOVAS (ver data-model.md): versões e tabelas, regras da versão 1,
│                                        #   edição, publicação e histórico, leitura e geração com versão
├── seed.sql                             # AJUSTA se necessário (Louvor fictício já recebe a versão 1 pelo gatilho)
└── tests/                               # NOVOS pgTAP 066+; 057_regras_padrao AJUSTADO

tests/
├── unit/louvor/                         # NOVOS e AJUSTADOS: equivalência, catálogo, arquivo, diferenças, comparação
├── integration/                         # AJUSTA louvor-regras-padrao; NOVO publicação concorrente
└── e2e/                                 # NOVOS: editar, testar, publicar, histórico, exportar/importar, acesso

docs/decisions/
├── 0011-regras-versionadas-e-motor.md       # NOVO (a escrever na implementação)
└── 0012-arquivo-de-regras-para-ia-externa.md # NOVO (a escrever na implementação)
```

**Decisão de estrutura**: a mesma da 001–005 (projeto único Next.js, sem API própria). O banco guarda
versões, aplica acesso e garante atomicidade; o **conteúdo** das regras é validado no app, a partir de
um catálogo único (`tipos-regra.ts`); o motor continua puro. `permissoes.ts` continua sendo a fonte
da interface; a fonte de verdade do acesso é o banco.

> **Next.js 16**: parâmetros de rota dinâmica (`params`, `searchParams`) são `Promise` e precisam de
> `await`. A implementação deve consultar `node_modules/next/dist/docs/` antes de escrever código,
> conforme o `AGENTS.md`.

## Como os testes funcionam (didático, constitution IV)

Os conceitos de unitário, banco (pgTAP), ponta a ponta, "escrever antes", teste de cenário, de
propriedade e de determinismo são os da [001](../001-login-papeis-acesso/plan.md#como-os-testes-funcionam-didático-constitution-iv)
e da [005](../005-geracao-escalas-louvor/plan.md#como-os-testes-funcionam-didático-constitution-iv).
Nesta funcionalidade, em linguagem simples:

- **Teste de equivalência** *(conceito novo)*: antes de mexer no motor, grava-se a "fotografia" do que
  ele produz hoje para as 300 situações fictícias do teste de propriedade (arquivo de referência no
  repositório, sem dados reais). Depois da mudança, o teste roda de novo com as regras padrão e exige
  resultado **idêntico**, byte a byte. Se a generalização quebrar um comportamento da 005 sem querer,
  este teste acusa exatamente em qual situação.
- **Teste de cenário por classificação**: situações minúsculas mostram o que muda quando o limite
  mensal passa de preferência para obrigatório (o teto vira rígido, a vaga fica em aberto, a
  conferência acusa a violação) e quando um segundo limite por função é criado.
- **Teste do catálogo**: para cada tipo, confere-se que o formulário, a validação e o texto falam dos
  mesmos campos. Assim o texto em português nunca descreve algo que o programa não executa.
- **Teste de arquivo (ida e volta)**: exporta-se um conjunto e importa-se o mesmo arquivo: o resultado
  tem de ser "sem diferenças". Depois se estraga o arquivo de cada forma prevista (tipo desconhecido,
  limite negativo, código repetido, função inexistente, campo a mais, nome de participante) e se
  confere que nada é importado e que cada problema aponta a regra e o campo.
- **Teste de privacidade do arquivo**: o arquivo e o prompt exportados são conferidos contra uma lista
  de nomes fictícios: nenhum pode aparecer.
- **Teste de "o teste não grava"** (pgTAP + e2e): conta as linhas de escalas, limitações, gerações e
  exceções antes e depois de um teste de regras: nada pode mudar.
- **Teste de publicação concorrente** (integração): duas publicações ao mesmo tempo; só uma vence, a
  outra recebe "base mudou", e a numeração não repete.
- **Teste de acesso** (pgTAP): participante comum, líder de outro ministério e visitante tentam ler ou
  escrever versões e regras, por função e por tabela: tudo barrado.

## Rastreabilidade dos requisitos

| Requisitos | Onde é atendido |
|------------|-----------------|
| RF-001–002 | `versoes_regras`, `regras_ministerio.versao_id`, migração da versão 1 (e `semear_regras_louvor` atualizada) |
| RF-003–005 | tela `regras`; `criar_edicao`, `descartar_edicao`, `ler_conjunto_regras` |
| RF-006–010 | `tipos-regra.ts` (campos, classificações permitidas, essencial), telas `editar` e `nova`; `salvar_regra_edicao`, `criar_regra_edicao`; coluna `essencial`; **motor** (classificação nos limites e limites por função: [motor-regras.md](contracts/motor-regras.md)) |
| RF-011–016 | `conjunto-regras.ts` (erros por regra e campo), `tipos-regra.ts` (afrouxar), `descreverRegra`, conferência de nomes em observações, `revisao` por regra |
| RF-017–019 | `teste-regras.ts`, `comparar-resultados.ts`; tela `testar` (nenhuma função de escrita chamada) |
| RF-020–026 | `publicar_edicao`, `ler_historico_regras`, `ler_versao_regras`, `diferencas.ts`, `restaurar_versao`; `salvar_geracao` com versão das regras; `ler_dados_louvor` e `ler_ultima_geracao` com a versão |
| RF-027–032 | `arquivo-regras.ts`, `prompt-ia.ts`; telas `exportar` e `importar`; nenhuma chamada externa |
| RF-033–037 | `arquivo-regras.ts` (validação), `diferencas.ts`, `substituir_edicao` |
| RF-038–039 | `exigir_gestor_ministerio` em toda função; nenhuma política de leitura direta; telas só para gestor |

## Acompanhamento de Complexidade

| Decisão | Por que é necessária | Alternativa mais simples rejeitada porque |
|---------|----------------------|-------------------------------------------|
| Motor passa a ler a classificação e a aceitar lista de limites por função (altera o núcleo testado da 005) | Sem isso, trocar a classificação seria só rótulo (contraria RF-013) e **nenhuma** regra nova poderia ser criada (as 12 chaves padrão já estão ocupadas) | Manter o motor como está tornaria a edição só de parâmetros, sem classificação nem regra nova, contra a spec e a decisão do mantenedor |
| Teste de equivalência com "fotografia" de referência | É a rede de segurança da generalização do motor | Confiar nos testes atuais deixaria passar mudanças sutis de empate e ordem |
| Catálogo único de tipos (`tipos-regra.ts`) | Formulário, validação, texto, diferenças e prompt precisam falar dos mesmos campos | Espalhar cada coisa em seu arquivo cria divergência entre o que a tela diz e o que o motor executa |
| Validação do conteúdo só no app (sem duplicar em SQL) | Uma fonte da verdade; o mantenedor está aprendendo e duas implementações divergem | Duplicar em PL/pgSQL dobra o custo de cada tipo novo e ainda precisaria de testes dobrados |
| Dois contadores de revisão (por regra e da versão em edição) | A regra de RF-016 é por regra; a publicação precisa saber que o validado é o mesmo que será publicado | Um contador só obrigaria a recarregar a tela por qualquer alteração alheia, ou deixaria publicar conteúdo que não foi validado |
| `p_versao_regras` na gravação da geração | Impede registrar versão errada se a publicação ocorrer durante a geração (RF-026) | Gravar "a vigente de agora" mentiria sobre qual regra gerou a escala |
