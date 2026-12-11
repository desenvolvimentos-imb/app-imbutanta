# Plano de Implementação: Guia de Instalação do App

**Branch**: `025-guia-instalacao-app` | **Data**: 2026-12-11 | **Status**: Planejada | **Spec**: [spec.md](spec.md)

**Entrada**: Especificação em `specs/025-guia-instalacao-app/spec.md`

## Resumo

Vigésima quinta funcionalidade: um **guia de instalação** do app (PWA) para celular e tablet. O app **identifica no próprio aparelho** o sistema e o navegador, mostra o cartão "Instale o app no seu aparelho" no Início, abre a tela **"Instalar o app"** já na combinação certa (passos curtos com ícone desenhado e nome escrito), confirma a instalação **na primeira abertura em tela cheia** e dá aos administradores um cartão **"Instalação do app"** em Relatórios com **contadores anônimos**.

A stack **não muda** (Next.js 16 + Supabase + Vercel); **nenhuma dependência nem serviço novo**. O manifesto e o service worker já existem (015, 021).

> **O centro do desenho é: (1) tudo que é decisão sobre o aparelho é função pura no navegador (`detectar.ts`, `guias.ts`, `estado.ts`), testada com textos de navegador reais; (2) o servidor só recebe um contador anônimo (data, sistema, navegador, evento) por uma função com valores fechados e teto diário; (3) dispensar, "não quero" e "instalado" ficam só no aparelho (`localStorage`), sem dado pessoal.**

Pontos centrais (detalhes em [research.md](research.md)):

- **Identificação** (D1): `detectar.ts` lê o texto do navegador, os pontos de toque e o modo de exibição; devolve aparelho, sistema, navegador, versão do iOS e **"seguro" ou não**; iPad que se apresenta como Mac é reconhecido; navegador embutido é um valor próprio.
- **Guias como dados** (D2): `guias.ts` é uma tabela (combinação → título, passos, causas de "Não apareceu?"); cada passo tem texto, nome do botão e o **nome de um ícone** (SVG próprio); um teste exige uma entrada para cada combinação aceita.
- **Instalar com um toque** (D3): um capturador no casco guarda o aviso `beforeinstallprompt` e o `appinstalled`; o guia só mostra "Instalar agora" se o aviso existe.
- **Confirmação** (D4): só pela abertura em tela cheia (`display-mode: standalone` ou `navigator.standalone`); mensagem única por aparelho; `appinstalled` confirma na hora no Chrome.
- **Estado no aparelho** (D5): uma chave de `localStorage` com `dispensadoEm`, `naoQuero`, `instalado`, `confirmacaoVista`; sem armazenamento, o app funciona e o convite pode reaparecer.
- **Contadores** (D6): tabela `instalacao_contadores` (fechada) e função `registrar_evento_instalacao` (só conta aprovada, valores fechados, tetos); leitura por `relatorio_instalacao_app` (só administrador).
- **Telas** (D7): `/instalar` (nova rota em `(app)`), item "Instalar o app" no menu da pessoa, cartão no Início, cartão em Relatórios; convite de avisos (015) aponta para o guia no iPhone/iPad.
- **Privacidade** (D8): tabela classificada como sem dado pessoal em `registro.ts`; uma frase na página de privacidade; ADR 0034.

## Contexto Técnico

**Linguagem/Versão**: TypeScript 5.x em Node.js 22 LTS; SQL (Postgres 17 do Supabase), igual às anteriores

**Dependências principais**: as da 001 a 024. **Nenhuma dependência nova** (sem biblioteca de detecção de navegador: a decisão é uma função pequena e testada).

**Armazenamento**: 1 tabela nova (`instalacao_contadores`), 2 funções novas; **2 migrações novas** (`20261215120001` e `…0002`). Estado do aparelho em `localStorage`.

**Testes**: Vitest (detecção com textos de navegador reais, estado e regra do mês, cobertura dos guias, textos), pgTAP (177 e 178), Vitest com sessões reais (API), Playwright (celular emulado com texto de iPhone/Safari, Android/Chrome e embutido; computador; confirmação em tela cheia; axe).

**Plataforma alvo**: navegadores móveis modernos e desktop; PWA

**Tipo de projeto**: aplicação web única (Next.js com o Supabase como backend)

**Metas de desempenho**: o cartão do Início **não faz consulta** (decide no navegador depois do primeiro desenho); o envio do contador é uma chamada pequena, sem bloquear tela; `/relatorios` ganha **1 consulta** só para administrador.

**Restrições**: custo zero; pt-BR; WCAG AA; botões ≥ 44 px; sem rolagem lateral; nenhuma captura de tela; nenhuma migração existente editada; nenhum `loading.tsx`.

**Escala/Escopo**: no máximo algumas centenas de linhas por ano na tabela de contadores (uma por dia, sistema, navegador e evento). 1 tela nova, ~7 componentes novos, 4 telas existentes ajustadas (Início, menu, relatórios, avisos no aparelho) e a página de privacidade.

### Limites gratuitos e o que acontece ao ultrapassar (constituição VI)

Nenhum serviço novo; os limites da 001 continuam valendo. A tabela de contadores tem < 50 KB por ano.

## Verificação da Constituição

| Princípio | Avaliação | Como o plano atende |
|-----------|-----------|---------------------|
| I. Mobile-first, PWA, pt-BR, WCAG AA | ✅ | A funcionalidade existe para tornar o PWA instalável; botões ≥ 44 px, texto grande, ícone sempre com nome, leitor de tela; no computador, só uma explicação; 2 toques do Início ao guia |
| II. Simplicidade e YAGNI | ✅ | Detecção e guias são código próprio pequeno; estado em `localStorage`; contador agregado em uma tabela; sem identificação de aparelho no servidor |
| III. Robustez onde importa | ✅ | Falha do contador nunca aparece à pessoa; valores fechados e tetos no banco; "não reconhecido" cai no guia genérico com seletor |
| IV. Testes automatizados | ✅ | Acesso aos relatórios é permissão (área obrigatória): pgTAP, API e **sabotagens**; detecção testada com textos reais |
| V. Privacidade/LGPD | ✅ | Nenhum dado pessoal novo: só contadores; classificação em `registro.ts`; frase na página de privacidade no mesmo PR; nunca endereço de rede nem texto completo do navegador |
| VI. Custo zero | ✅ | Nenhum serviço novo |
| VII. Documentação pt-BR | ✅ | ADR 0034; `docs/estrutura.md`; contratos; comentários com o porquê |
| Migrações automatizadas | ✅ | 2 migrações novas pelo `migracoes.yml` |
| Fluxo de branches | ✅ | `025-guia-instalacao-app` saiu de `develop` (já com a 024, PR #39) |
| Fluxo Spec Kit | ✅ | specify → **plan** → tasks → analyze → implement → converge → PR |

**Resultado do portão**: aprovado, sem violações. Reavaliação pós-design: mantida.

## Estratégia de testes

- **Textos reais de navegador**: a detecção é testada com a lista de textos (iPhone/Safari, iPad "como Mac", Chrome/Firefox/Edge no iOS, Samsung Internet, Opera, Firefox/Edge no Android, Instagram, Facebook, WebView, computador). Quando o texto muda, só essa lista muda.
- **Tabela de cobertura**: todo par aceito (sistema × navegador) tem guia; todo guia tem título, ao menos um passo e ícone com nome.
- **pgTAP COMO cada pessoa**: administrador lê; líder, participante, pendente e visitante recebem `sem_permissao`; o contador recusa valores fora do previsto e para no teto; a tabela não tem permissão para ninguém. **Sabotagem**: trocar a conferência de administrador e ver o teste falhar.
- **Teste do envio que falha**: a ação devolve erro e a tela continua igual.
- **e2e**: o navegador de teste assume o texto de cada aparelho; o modo "tela cheia" é simulado trocando a resposta de `matchMedia`.

**CI** (ADR 0027): nova área `instalacao-app` no `.github/mapa-de-areas.json`; `node scripts/ci/verificar-mapa.mjs`. Como mexe em `src/app/(app)/layout.tsx` e em `src/lib/navegacao/` (globais), este PR roda a suíte completa.

## Estrutura do código

```text
supabase/migrations/20261215120001_instalacao_contadores.sql   # tabela fechada + registrar_evento_instalacao
supabase/migrations/20261215120002_instalacao_relatorio.sql    # relatorio_instalacao_app (só administrador)
supabase/tests/177_instalacao_contadores.test.sql · 178_instalacao_relatorio.test.sql
src/lib/instalacao/{detectar,guias,estado,convite,mensagens,eventos,captura}.ts
src/app/(app)/instalar/{page.tsx,acoes.ts}
src/components/{GuiaDeInstalacao,ConviteInstalacao,SeletorDeAparelho,MonitorDeInstalacao,PassoDeInstalacao,IconesDeInstalacao,CartaoInstalacaoApp}.tsx
src/app/(app)/layout.tsx (monta o monitor) · src/app/(app)/inicio/page.tsx · src/app/(app)/relatorios/page.tsx
src/components/AtivarAvisosNoAparelho.tsx (iOS leva ao guia) · src/lib/navegacao/{definicao,forma-esqueleto}.ts
src/lib/meus-dados/registro.ts · src/app/(legal)/privacidade/page.tsx · .github/mapa-de-areas.json
docs/decisions/0034-guia-de-instalacao-do-app.md · docs/estrutura.md · docs/navegacao-e-padroes.md
tests/unit/instalacao-*.test.ts · tests/integration/instalacao-*.test.ts · tests/e2e/instalacao-*.spec.ts
```

## Complexidade e riscos

| Risco | Como é tratado |
|-------|----------------|
| **R1** Reconhecer errado o aparelho e mostrar passos que não existem | Detecção devolve "seguro: não" em dúvida → guia genérico + seletor; lista de textos reais nos testes |
| **R2** O iOS mantém o armazenamento do app instalado separado do Safari | O estado "instalado" nasce **dentro** do app instalado; na aba do Safari o convite pode continuar até a pessoa dispensar; documentado (ADR 0034) e dito na tela ("Já instalei") |
| **R3** Navegador embutido do Android (Custom Tab) é indistinguível do Chrome | Aceito e documentado; o guia do Chrome inclui o passo "Abrir no Chrome" quando o texto sugere embutido; "Não apareceu?" cobre o caso |
| **R4** Contagem inflada ou dado pessoal escapando pelo contador | Valores fechados (`check`), tetos diários por combinação e total, só conta aprovada, tabela sem permissão, nenhum identificador; A1 a A6 e S1 a S3 |
| **R5** Aviso `beforeinstallprompt` perdido antes de o guia abrir | O monitor no casco o guarda desde o primeiro desenho; sem o aviso, só passos manuais |
| **R6** Mexer em arquivos globais (layout, navegação) quebra outras telas | Suíte completa neste PR; o monitor não renderiza nada fora da mensagem única |
