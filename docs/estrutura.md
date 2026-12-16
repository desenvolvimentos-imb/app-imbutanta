# Guia de estrutura do projeto

Mapa curto para quem chega (pessoa ou assistente de IA): **onde fica cada coisa e o que ler para cada tarefa**, sem
precisar abrir o histórico. Para rodar o projeto, veja o [README](../README.md); para o fluxo de trabalho, o
[CONTRIBUTING](../CONTRIBUTING.md); para os princípios, a [constituição](../.specify/memory/constitution.md).

## 1. Pastas

| Pasta | O que há |
|---|---|
| `src/app/` | Telas e rotas (Next.js). Grupos: `(publico)` entrar e cadastrar, `(situacao)` conta pendente ou recusada, `(app)` área logada, `(legal)` termos e privacidade; `avisos-publicos/` é a página aberta a visitantes |
| `src/lib/` | Regras e consultas ao banco, uma pasta por área (seção 2); `supabase/` guarda os clientes; `auth/` o login, o papel e as permissões; `navegacao/` a definição única de destinos, abas, menu e painel |
| `src/components/` | Componentes de interface, em geral sem pasta por área (o nome diz: `Formulario…`, `Editor…`, `Cartao…`). Três pastas são **transversais**: `base/` (as peças da identidade visual: ícone, cartão, etiqueta, contador, opção, segmentado, estado vazio, barra de progresso, logo), `casco/` (navegação, cabeçalho, menu da pessoa, abas) e `padroes/` (grade, tabela, formulário, leitura, central, barra de ação) |
| `src/proxy.ts` | Roda em toda requisição: renova a sessão e manda quem não está logado para `/entrar` |
| `supabase/migrations/` | O banco, **só por migrações novas** (`AAAAMMDDHHMMSS_nome.sql`); `seed.sql` traz o administrador e dados de teste |
| `supabase/tests/` | Testes de banco (pgTAP), numerados por área (seção 2) |
| `scripts/e2e-local.mjs` | `npm run test:e2e`: e2e local **no build de produção e só nas áreas tocadas** (o padrão; o servidor de desenvolvimento é lento e dá falhas falsas, ver README) |
| `tests/unit/`, `integration/`, `e2e/` | Unitários (Vitest), de integração com o banco (concorrência e API) e ponta a ponta (Playwright, celular) |
| `scripts/louvor/` | Gerar escalas do Louvor no computador, com dados reais **só locais** |
| `scripts/auditoria/` | Instrumentos de medição (tempo, chamadas, banco, CI, tamanho) |
| `scripts/ci/` | A decisão do que a CI roda (`decidir-escopo.mjs`), a conferência do mapa de áreas, os resumos de tempo e instáveis; Node puro, sem dependências |
| `specs/NNN-nome/` | Uma pasta por funcionalidade: `spec`, `plan`, `research`, `tasks`, `quickstart`, `contracts/` (**histórico**) |
| `docs/decisions/` | Registros de decisão (ADR 0001 em diante): o **porquê** das escolhas; não se editam, só se acrescentam |
| `docs/auditoria/` | Relatório da auditoria (009) e as medições em JSON |
| `.github/workflows/` | `ci.yml` (verificações: escopo → rápidas, banco e e2e em fragmentos → `verificar`) e `migracoes.yml` (aplica migrações; produção pede aprovação manual) |
| `.github/` | `mapa-de-areas.json` (**o mapa de áreas**: o que roda em cada PR), `duracoes-e2e.json` (equilibra os fragmentos), `pull_request_template.md` |

## 2. Onde fica cada área

| Área | Telas (`src/app/`) | Regras (`src/lib/`) | Banco: pgTAP em `supabase/tests/` | Leia também |
|---|---|---|---|---|
| Login e papéis | `(publico)`, `(situacao)`, `(app)/aprovacoes`, `usuarios`, `conta` | `auth/` (`permissoes.ts` diz quem acessa cada rota; `sessao.ts` lê quem está logado) | 001–009 | specs/001, ADR 0001, 0002, 0006 |
| Ministérios | `(app)/ministerios`, `meus-ministerios`; o ministério tem 3 abas: Escalas (`[id]`), Equipe (`[id]/equipe`, painel da pessoa em `PainelDaPessoa.tsx`) e Ajustes (`[id]/ajustes`); `[id]/resultado` (conferência, relatório e limitações do mês); os endereços antigos redirecionam em `next.config.ts` | `ministerios/` (`organizacao.ts`: abas visíveis, itens de atenção, etiquetas, consulta pré-escolhida; puro, sem banco) | 010–019 | specs/002, specs/027, ADR 0037 |
| Escalas | `(app)/ministerios/[id]/escalas`, `minhas-escalas`, `pedidos-de-troca` | `escalas/` | 020–039 | specs/003, ADR 0007 |
| Disponibilidade | `(app)/disponibilidade`, `(app)/ministerios/[id]/disponibilidade` | `disponibilidade/` | 040–054 | specs/004, ADR 0008 |
| Louvor | `(app)/ministerios/[id]/louvor` (só `gerar` e `regras`; o resto mora nas abas do ministério) | `louvor/` (o motor é `gerar.ts`; as regras, `tipos-regra.ts` e `regras.ts`) | 055–076 | specs/005 e 006, ADR 0009, 0011, 0012 |
| Avisos | `(app)/avisos` | `avisos/` | 077–090 | specs/007, ADR 0013, 0014, `contracts/matriz-permissoes.md` |
| Guia de instalação do app | `(app)/instalar` (a tela), cartão no Início em `ConviteInstalacao.tsx`, item "Instalar o app" no menu, cartão `CartaoInstalacaoApp.tsx` em `(app)/relatorios`; o monitor `MonitorDeInstalacao.tsx` fica no layout `(app)` | `instalacao/` (`detectar.ts`, `guias.ts`, `estado.ts`, `convite.ts`, `captura.ts`, `eventos.ts`, `consulta.ts`; puras, sem banco, exceto `consulta.ts`) | 177–178 | specs/025, ADR 0034, `contracts/banco-rpc.md` |
| Agenda da igreja | `(app)/agenda` (lista, mês, detalhe, `gerenciar`) | `agenda/` (regras puras: repetição, datas, `.ics`; `consultas.ts` lê; `acoes.ts` da página grava) | 168–176 | specs/024, ADR 0033, `contracts/matriz-permissoes.md` |
| Avisos públicos | `avisos-publicos/` | `avisos/publicas.ts`, `url-publica.ts` | 091–096 | specs/008, ADR 0015 |
| Estudos | `(app)/estudos` (leitura, `arquivados`, `gerenciar`) | `estudos/` (o editor é `editor.ts`; `salvar-cliente.ts` envia as imagens e salva; `youtube.ts` fala com o YouTube pelo servidor) | 097–105 | specs/010, ADR 0017, 0018, `contracts/matriz-permissoes.md` (o cartão **Quiz** da gestão é da área Quiz) |
| Identidade visual (cores, fontes, ícones, peças de base) | `src/app/globals.css` (os tokens em `@theme`), `src/app/layout.tsx` (fontes), `src/components/base/`, `src/components/estilos-botao.ts`, `estilos-campo.ts`, `public/icons/`, `scripts/identidade/gerar-icones.mjs` | — (sem banco) | [docs/design/guia-visual.md](design/guia-visual.md) (**fonte de verdade**), ADR 0030, specs/021 |
| Moldura de foto (028) | classe `.moldura-de-foto` em `src/app/globals.css`, posta no `<img>` das fotos de estudos, avisos e quiz | — | — | [docs/design/guia-visual.md](design/guia-visual.md) §3.17 |
| Tema claro/escuro (028) | `src/app/globals.css` (bloco `tema-escuro`), `src/app/layout.tsx` (script no `<head>`), `components/AplicarTema.tsx`, `components/conta/SeletorDeTema.tsx` (Conta → Aparência) | `lib/tema/` (`escolha.ts` regras puras, `script.ts` o texto do script) | — (só no aparelho, sem banco) | [docs/design/guia-visual.md](design/guia-visual.md) §3.17, ADR 0038 |
| Filtros, mês e seletores (028) | `components/base/SeletorDeFiltro.tsx`, `NavegacaoDeMes.tsx`, `components/SeletorDeGestao.tsx`, `FiltroAvisos.tsx`, `FiltroEstudos.tsx`, `FiltroGestao.tsx`, `FiltroConclusao.tsx`, `FiltroDaAgenda.tsx` | — | — | [docs/design/guia-visual.md](design/guia-visual.md) §3.16, ADR 0038 |
| Listas de pessoas (tabela, linha compacta, folha de ações, cartão-resumo) | `components/padroes/ListaDePessoas.tsx`, `FilaDeCartoes.tsx`, `components/base/FolhaDeAcoes.tsx`, `CartaoResumoMinisterio.tsx`; usadas em `ListaDaEquipe`, `usuarios/lista.tsx`, `aprovacoes/`, `PreencherResposta`, `TabelaDisponibilidade` | `lib/pessoas/lista.ts` (busca, filtro, "Mostrar mais"), `lib/ministerios/resumo.ts` (sem banco) | [docs/navegacao-e-padroes.md](navegacao-e-padroes.md), ADR 0031, specs/022 |
| Resposta ao toque (marca, barra, esqueleto, botões que gravam) | `components/casco/SinalDeNavegacao.tsx`, `destino-lento.ts`, `ConteudoDoCasco.tsx`; `components/padroes/Esqueleto.tsx`; `components/base/Girando.tsx`; `components/Botao.tsx`, `BotaoDeAcao.tsx`, `useLarguraEstavel.ts`; estilos no fim de `src/app/globals.css` | `lib/navegacao/` (`carregamento.ts`, `forma-esqueleto.ts`, `texto-enviando.ts`; puros, sem banco) | — (sem banco) | [docs/navegacao-e-padroes.md](navegacao-e-padroes.md) (seção "Resposta ao toque"), ADR 0032, specs/023, `scripts/auditoria/medir-resposta.ts` |
| Navegação e telas | `(app)/layout.tsx`, `components/casco/`, `components/padroes/` | `navegacao/` (`definicao.ts` é a fonte única; `pendencias.ts` conta o que espera ação) | — (sem banco) | [docs/navegacao-e-padroes.md](navegacao-e-padroes.md), ADR 0020, specs/012 |
| Quiz | `(app)/estudos/[id]/quiz` (responder), `(app)/estudos/gerenciar/[id]/quiz` (editor, prévia); o bloco no fim do estudo é `BlocoQuiz.tsx` | `quiz/` (o editor é `editor.ts`; `validacao.ts` e `limites.ts` espelham o banco; `consultas.ts` lê; `rascunho-local.ts` guarda as respostas no aparelho; as imagens: `imagem.ts` reduz, `salvar-cliente.ts` envia e salva, `imagem-leitor.ts` monta endereço e espaço; telas em `ImagemQuiz.tsx` e `CampoImagemQuiz.tsx`; rota `quiz/imagem/[imagemId]`) | 106–114, 141–146 | specs/011, specs/016, ADR 0019, ADR 0025, `contracts/matriz-permissoes.md` |
| Progresso dos estudos | `(app)/estudos/meu-progresso` (lista e `limpar`); o botão no fim do estudo é `BotaoConclusao.tsx`; resumo em `ResumoProgresso.tsx`, filtro em `FiltroConclusao.tsx`, totais da liderança em `TotaisConclusao.tsx` | `progresso/` (`alternar.ts` marca e desmarca, `consultas.ts` lê, `texto.ts`, `filtro.ts`, `limites.ts` com o limiar de 5) | 147–153 | specs/017, ADR 0026, `contracts/matriz-permissoes.md` |
| Trilhas de estudo | `(app)/estudos/trilhas` (lista, `[id]`, `gerenciar`, `novo`, `[id]` e `previa`; `acoes.ts`); cartão na tela inicial em `CartaoComecePorAqui.tsx`, aviso no estudo em `AvisoTrilhas.tsx`, formulário em `FormularioTrilha.tsx` | `trilhas/` (`consultas.ts`, `ordem.ts`, `validacao.ts`, `erros.ts`, `texto.ts`, `dispensar.ts`, `limites.ts`) | 154–160 | specs/019, ADR 0028, `contracts/matriz-permissoes.md` |
| Relatórios para a liderança | `(app)/relatorios` (tela, rotas `dados` e `planilha`), `(impressao)/relatorios/imprimir`; faixa de cartões e envelope de tabela em `components/padroes/FaixaDeCartoes.tsx` e `EnvelopeDeTabela.tsx` (colunas da faixa em `lib/relatorios/faixa.ts`); telas em `PainelRelatorios.tsx`, `SecoesRelatorio.tsx`, `VisaoGeralMinisterios.tsx`, `EquilibrioEscalas.tsx` | `relatorios/` (`consultas.ts`, `equilibrio.ts` **isolado** do CSV e da impressão, `csv.ts`, `periodo.ts`, `pedido.ts`, `escolha.ts`) | 161–167 | specs/020, ADR 0029, `contracts/matriz-permissoes.md` |
| Histórico de atividades | `(app)/historico` (lista, `[id]` e a rota `planilha`, só administrador); `src/components/historico/` (cartão, lista, filtros, detalhe, botão "Ver histórico deste item"); o menu "Histórico de atividades" está em `lib/navegacao/definicao.ts` | `historico/` (`cobertura.ts` é a **lista única** de tabelas × tratamento; `consultas.ts`, `filtro.ts`, `frase.ts`, `csv.ts`, `registrar-entrada.ts`); no banco, `historico_atividades` (imutável), `historico_gatilho` e as funções `historico_*` | 179–183 | specs/029, ADR 0039 |
| Meus dados e registro de dados pessoais | `(titular)/meus-dados` (a tela, `confirmar` e a rota `baixar`); o cartão fica em `(app)/conta` | `meus-dados/` (`registro.ts` é a **lista única** de dados pessoais; `documento.ts` monta o que a tela e os dois arquivos mostram; `arquivo-leitura.ts` e `arquivo-estruturado.ts` geram a cópia) | 123–126 | specs/014, ADR 0023 |
| Avisos e aparelhos | `(app)/avisos` (lista e `[id]`), `(app)/conta/avisos` (preferências e aparelhos), sino em `components/casco/SinoDeAvisos.tsx`, rota `api/avisos/enviar` | `avisos/` (`tipos.ts`, `mensagem.ts`, `texto-aparelho.ts`, `enviar.ts`, `rodada-de-envio.ts`, `aparelho-cliente.ts`), `supabase/servico.ts` | 127–140 | ADR 0024, specs/015, `contracts/` |
| Perfil e contato | `(publico)/cadastrar`, `(situacao)/completar-cadastro`, `(app)/conta`; o telefone e o sexo aparecem em `ministerios/[id]` e `usuarios` | `perfil/` (`ler-formulario.ts`, `consultas.ts`), `telefone/` (`validar.ts`, `paises.ts` e `exibir.ts` **só no servidor**; `tipos.ts` e a máscara do campo vão ao navegador), `auth/adiar-cadastro.ts` | 115–122 | specs/013, ADR 0021 e 0022, `contracts/matriz-permissoes.md` |

Os testes seguem o nome da área: `tests/e2e/escala-*.spec.ts`, `louvor-*`, `regras-*`, `avisos-*`, `estudos-*`, `quiz-*`,
`disponibilidade-*`; `tests/integration/` tem um arquivo por risco de concorrência ou de acesso pela API.

## 3. Para esta tarefa, leia isto

| Tarefa | Leia | Não precisa ler |
|---|---|---|
| Alterar uma regra de escala (vale na tela **e** no banco: a regra de escrita é a migração; `validacao.ts` só avisa antes) | ADR 0007, `specs/003…/spec.md`, `src/lib/escalas/` (`validacao.ts`, `datas.ts`; `avisos.ts`, `estado.ts` e `gestao.ts` só se a mensagem ou o formulário mudar), a migração `20261123120005_escalas_escrita.sql` (para mudar o banco, crie uma **nova**) e `tests/unit/validacao-escalas.test.ts` | specs 001, 002, 005 a 008; ADRs de avisos |
| Ajustar a página pública de avisos | ADR 0015, `specs/008…/spec.md`, `src/app/avisos-publicos/`, `src/lib/avisos/publicas.ts` e `url-publica.ts`, `src/components/CabecalhoPublico.tsx`, `tests/e2e/avisos-publicos-lista.spec.ts`; **o que o visitante pode ler é decidido no banco** (migração `20261203120001_avisos_publicos_leitura.sql`), então mudar isso é tarefa de migração | Louvor, escalas, `src/lib/louvor/` |
| Criar uma migração | [CONTRIBUTING](../CONTRIBUTING.md) (seção "Migrações do banco"), ADR 0003 e 0005, uma migração recente (`20261203120001_avisos_publicos_leitura.sql`) e o pgTAP vizinho (`091_publico_avisos.test.sql`), `migracoes.yml` | `src/app/`, componentes |
| Acrescentar ou editar uma regra do Louvor | ADR 0011, `specs/006…/spec.md`, `src/lib/louvor/regras.ts`, `tipos-regra.ts`, `regras-padrao.ts`, `tests/unit/louvor/catalogo-regras.test.ts` e `regras.test.ts`; se a regra aparece no arquivo para IA externa, ADR 0012, `arquivo-regras.ts` e `prompt-ia.ts` | `gerar.ts` (só se a regra muda a geração), avisos |
| Mudar uma permissão de estudos (a **fonte de verdade é o banco**; `permissoes.ts` só decide rotas e atalhos) | ADR 0017 e 0018, `specs/010…/contracts/matriz-permissoes.md`, as migrações `2026120412000[1-6]` (**não se editam**, crie uma nova), `src/lib/auth/permissoes.ts` se a rota mudar, e os testes de acesso (pgTAP 097–105, `tests/integration/estudos-acesso-api.test.ts`, `tests/e2e/estudos-acesso.spec.ts`) | Louvor, escalas, avisos |
| Mudar uma permissão do quiz (a **fonte de verdade é o banco**; o gabarito mora em `gabaritos_quiz`, **sem permissão para ninguém**: objeto novo que o leia exige teste novo) | ADR 0019 e 0025, `specs/011…/contracts/matriz-permissoes.md` e `specs/016…/contracts/matriz-permissoes.md` (imagens; as tabelas §3 a §7 e as sabotagens da §8), as migrações `2026120512000[1-8]` (**não se editam**, crie uma nova), e os testes (pgTAP 106–114, `tests/integration/quiz-*.test.ts`, `tests/e2e/quiz-*.spec.ts`) | Louvor, escalas, avisos |
| Mexer no editor de estudos (blocos, fotos, vídeo) | ADR 0017, `src/lib/estudos/editor.ts` (a lógica pura), `salvar-cliente.ts`, `imagem.ts`, `src/components/EditorBlocos.tsx` (o registro `TIPOS_DE_BLOCO` é onde entra um tipo de bloco novo), `BlocoFotosEditor.tsx`, `BlocoVideoEditor.tsx`, `CampoCapa.tsx` e `tests/unit/editor-estudo.test.ts`, `salvar-cliente.test.ts` | Louvor, escalas, avisos |
| Mudar uma permissão de avisos (a **fonte de verdade é o banco**; `permissoes.ts` só decide quais rotas e atalhos cada papel vê) | ADR 0013, `specs/007…/contracts/matriz-permissoes.md`, a migração `20261202120002_avisos_acesso.sql` (as de escrita, publicação e arquivamento são as `2026120212000[3-8]`; **não se editam**, crie uma nova), `src/lib/auth/permissoes.ts` se a rota mudar, e os testes de acesso (pgTAP 077–090, `tests/integration/avisos-acesso-api.test.ts`) | Louvor, escalas, página pública |
| Mudar quem vê sexo ou telefone (a **fonte de verdade é o banco**: `dados_pessoais` é fechada, **sem permissão para ninguém**; a regra única é `pode_ver_dados_de`; **objeto novo que leia `dados_pessoais` exige teste novo** de acesso na mesma mudança) | ADR 0021 e 0022, `specs/013…/contracts/matriz-permissoes.md` (a matriz e as sabotagens da §5), as migrações `2026120612000[1-6]` (**não se editam**, crie uma nova), e os testes (pgTAP 115–122, `tests/integration/telefone-api.test.ts` e `dados-pessoais-api.test.ts`, `tests/unit/perfil/sem-vazamento.test.ts`, `tests/e2e/dados-pessoais-acesso.spec.ts`) | Louvor (só o que lê o sexo), escalas, avisos |
| Mudar um relatório ou o equilíbrio das escalas (a **fonte de verdade é o banco**: funções `relatorio_*`; o equilíbrio **não entra** em planilha nem impressão) | ADR 0029, `specs/020…/contracts/` (`banco-rpc.md`, `matriz-permissoes.md`), migrações `2026121312000[1-5]` (**não se editam**, crie uma nova), `src/lib/relatorios/`, e os testes (pgTAP 161–167, `tests/unit/relatorios-*.test.ts`, `tests/e2e/relatorios-*.spec.ts`) | Louvor, avisos, quiz |
| Criar uma tabela nova (ou uma ação nova que muda o estado) | `src/lib/historico/cobertura.ts` (acrescente a tabela em `COBERTURA`, ou a ação em `ACOES_EXPLICITAS`), `historico_cobrir` na migração (veja `20261216130003_historico_cobertura.sql`), ADR 0039, `specs/029…/contracts/cobertura.md`; o teste `historico-cobertura` falha se faltar, **no mesmo PR** | Louvor, escalas, avisos |
| Guardar dados de pessoas (tabela ou coluna nova) | `src/lib/meus-dados/registro.ts` (classifique a tabela e **todas** as colunas), ADR 0023, `specs/014…/contracts/registro-dados-pessoais.md`; se entram na cópia, a função `meus_dados()` (**migração nova**), `documento.ts`, `secoes.ts` e a página de privacidade, **no mesmo PR** | Louvor, escalas, avisos |
| Criar um aviso novo ou um tipo de aviso | ADR 0024, `specs/015…/contracts/banco-rpc.md` §3: o aviso nasce por **gatilho** que chama `criar_aviso` (nunca direto); acrescente o tipo em `src/lib/avisos/tipos.ts`, a frase em `mensagem.ts`, o texto **genérico** em `texto-aparelho.ts` (só recebe o tipo) e o teste de varredura | `escalas/`, `louvor/`, `estudos/` |
| Mexer no envio ao aparelho (Web Push, agendador, aparelhos) | ADR 0024, `specs/015…/contracts/envio-aparelho.md`, `enviar.ts`, `rodada-de-envio.ts`, `api/avisos/enviar/route.ts`, migrações `…0009` e `…0010`, `public/sw.js` | telas de avisos, `mensagem.ts` |
| Mostrar **várias pessoas** numa tela (lista, tabela, fila de decisão) | [docs/navegacao-e-padroes.md](navegacao-e-padroes.md) (seção "Listas de pessoas"), ADR 0031, `ListaDePessoas.tsx` e `FilaDeCartoes.tsx`, `tests/e2e/ajuda/listas.ts` | specs de outras áreas |
| Criar uma tela nova, uma aba, um item de menu ou mudar a navegação (a forma do esqueleto está em `lib/navegacao/forma-esqueleto.ts`; **nunca crie `loading.tsx`**, ADR 0032) | [docs/navegacao-e-padroes.md](navegacao-e-padroes.md) (onde mexer e checklist), `src/lib/navegacao/definicao.ts`, o padrão de tela em `src/components/padroes/` | specs de outras áreas |
| Mudar uma **cor, fonte, ícone ou componente de base** | [docs/design/guia-visual.md](design/guia-visual.md) (capítulos 2 e 3), os tokens em `src/app/globals.css`, a peça em `src/components/base/`; **só use tokens** (os testes `sem-cores-antigas` e `tokens-contraste` conferem) e, para o ícone do app instalado, `scripts/identidade/gerar-icones.mjs` | regras de negócio, `src/lib/` |
| Mudar uma tela ou consulta qualquer | A pasta da área (seção 2), `src/lib/auth/sessao.ts` (a sessão é lida **uma vez** por requisição) | O resto |
| Mexer em verificações (CI) | ADR 0027, `.github/workflows/ci.yml`, `.github/mapa-de-areas.json`, `scripts/ci/lib/escopo.mjs`, `playwright.config.ts`, [docs/ci/relatorio-tempos.md](ci/relatorio-tempos.md) (**mudança na CI roda a suíte completa**) | `src/` |
| **Criar uma funcionalidade nova** (qualquer área) | **Registre a área no mapa** `.github/mapa-de-areas.json` (`codigo` e `e2e`), rode `node scripts/ci/verificar-mapa.mjs`, prefira teste de banco/integração a e2e, e acrescente a linha na tabela da seção 2 | specs de outras áreas |
| Rodar as medições | `docs/auditoria/relatorio.md` (seção 2), `scripts/auditoria/medir-telas.ts` (cabeçalho) | tudo mais |

## 4. Regras que valem em toda mudança

- **Acesso** (quem lê e quem altera) vive **no banco** (políticas e funções): a tela só esconde. Mudou? Atualize o teste de
  banco **e** o de acesso pela API, e rode pgTAP e integração **inteiros**.
- **Migração aplicada nunca se edita**: crie uma nova, compatível com o código anterior.
- **Dados de pessoas entram no registro**: toda tabela ou coluna que guarde dados ligados a uma pessoa é classificada em `src/lib/meus-dados/registro.ts` e, se entra na
  cópia, vai para `meus_dados()`, para a tela "Meus dados" e para a página de privacidade, **no mesmo PR**. O teste `registro-dados-pessoais` falha se faltar.
- **Tabela ou ação nova entra no histórico de atividades**: toda tabela nova do `public` é ligada ao histórico (`historico_cobrir`) e listada em `src/lib/historico/cobertura.ts`, ou marcada "não registrada" com o motivo, **no mesmo PR**. O teste `historico-cobertura` falha se faltar. O histórico só se lê: ninguém o altera, nem o `service_role`.
- **Dados reais de pessoas ficam fora do Git** (`dados-locais/`, ADR 0010); exemplos e testes usam "Pessoa NN" e `@teste.local`.
- **Textos da interface, comentários e commits em português**; commits no padrão `feat:`, `fix:`, `perf:`, `docs:`.
- **Custo zero**: nenhum serviço pago nem dependência nova sem decisão registrada em ADR.

## 5. Comandos

| Para | Comando |
|---|---|
| Subir tudo | `npx supabase start`, `npm run dev` (detalhes no README) |
| Lint, tipos e unitários | `npm run lint`, `npm run typecheck`, `npm test` |
| Banco e integração | `npm run test:db`, `npm run test:integracao` |
| Ponta a ponta | `npm run test:e2e` (precisa do Supabase local; em CI roda sobre o build, em fragmentos por área) |
| O que a CI rodaria para minha mudança | `node scripts/ci/decidir-escopo.mjs --simular --base origin/develop --head HEAD`; o mapa: `node scripts/ci/verificar-mapa.mjs` |
| Notificações no aparelho, local | `npm run build && npm start` (o service worker só registra em produção) e `specs/015-notificacoes-avisos/quickstart.md`, cenário 5 |
| pgTAP depois dos testes de integração | `npx supabase db reset` antes de `npm run test:db` (os testes de integração deixam dados que alteram contagens) |

## 6. O que NÃO precisa ler

`specs/NNN/tasks.md`, `research.md`, `quickstart.md` e `checklists/` das funcionalidades **já entregues** (001 a 009) são
histórico: leia só o `spec.md` da área em que for mexer. `docs/decisions/` serve para saber **por que** algo é assim, e
`docs/auditoria/` para saber **o que foi medido**; nenhum dos dois é pré-requisito para mexer em tela.
