<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Estrutura do projeto

Antes de explorar o repositório, leia [docs/estrutura.md](docs/estrutura.md): o que existe em cada pasta, onde ficam
as regras de cada área e **quais arquivos ler para cada tipo de tarefa** (e quais não precisam ser lidos).

## Testes e2e

Rode `npm run test:e2e` (build de produção, só as áreas tocadas; `npm run test:e2e:completo` para tudo). **Nunca** use o servidor de
desenvolvimento para os e2e (lento, falhas falsas). A regra está no README (seção "e2e: o padrão é o build de produção"), no
`playwright.config.ts` e é guardada por `tests/unit/e2e-padrao-producao.test.ts`.

## Projeto

Fatos verificados no repositório:

- App web do IM Butantã (`app-imbutanta`), escrito em Next.js 16.4.6, React 19.3.0 e TypeScript, com Tailwind 4.3.3.
  Banco e autenticação no Supabase (`supabase/migrations/`, `supabase/tests/`). Requer Node 22 ou superior.
- Scripts do `package.json`: `npm run dev`, `build`, `start`, `lint` (eslint), `typecheck` (`next typegen && tsc --noEmit`),
  `test` (Vitest, unitários), `test:integracao` (Vitest com banco), `test:db` (pgTAP, `supabase test db`),
  `test:e2e` e `test:e2e:completo` (Playwright; ver a seção "Testes e2e").
- Spec Kit 0.16.0 (`.specify/init-options.json`, integração `claude`): constituição em `.specify/memory/constitution.md`,
  modelos em `.specify/templates/`, scripts em `.specify/scripts/bash/`. Os comandos ficam em `.claude/skills/`
  (`speckit-constitution`, `-specify`, `-clarify`, `-plan`, `-tasks`, `-analyze`, `-implement`, além de `-checklist`,
  `-converge` e `-taskstoissues`). Cada funcionalidade vive em `specs/NNN-nome/` (hoje de 001 a 030).
- Branches: `main` é produção e `develop` é integração; ambas só recebem PR. Nunca commitar direto nelas. Branches de
  funcionalidade: `feature/...`, `fix/...` ou `NNN-nome`. PRs de funcionalidade vão contra `develop`.
- Commits em Conventional Commits, em português (`feat:`, `fix:`, `docs:`, `test:`, `chore:`; `refactor:` também aparece no
  histórico). Tudo (código, comentários, commits, PRs e documentação) é em português do Brasil. Detalhes em
  [CONTRIBUTING.md](CONTRIBUTING.md).
- CI em `.github/workflows/ci.yml` (roda só as áreas tocadas, conforme `.github/mapa-de-areas.json`) e `migracoes.yml`.

## Fluxo spec-kit

Fases em ordem: constitution, specify, clarify, plan, tasks, analyze, implement. Cada fase grava seu artefato no repo
(constitution.md, spec.md, plan.md, tasks.md) e a próxima fase lê o artefato, não o histórico da conversa. Cada fase roda
em sessão própria. Faça só a fase pedida na mensagem inicial.

Como invocar cada fase (as skills têm o mesmo nome, `speckit-<fase>`):

- Claude Code: `/speckit-<fase>`, skills em `.claude/skills/`.
- Codex CLI: `$speckit-<fase>`, skills em `.agents/skills/` (integração `codex` instalada).
- Muse Code: `/speckit-<fase>`; descobre as skills em `.agents/skills/`, as mesmas do Codex (conforme o código da
  integração `muse` do Spec Kit; não há integração `muse` instalada, não é necessária).

## Roteamento de modelos (decidido pelo Conductor ao abrir cada worker)

- constitution: GPT-6.2 Sol, esforço medium
- specify: Claude Sonnet 5.5, high
- clarify: GPT-6.2 Sol, low
- plan: GPT-6.2 Sol, medium
- tasks: Muse Ember 1.1, medium
- analyze: GPT-6.2 Sol, medium (somente leitura; como o implement agora é Sonnet, a revisão já é independente)
- implement: Claude Sonnet 5.5, medium; tarefas [P] simples em low

Não usar Opus nem Astra por padrão. Esforço high só para bug difícil. Valores são estimativas, ainda sem benchmark.

## Limites de paralelismo

No máximo 1 a 2 workers de modelo caro simultâneos e 3 a 4 de modelo barato. Tarefas [P] em paralelo exigem
branches/worktrees separados.

## Decisões

- Não usar RAG por enquanto: os artefatos do spec-kit já são a memória do projeto; reavaliar se o acervo crescer muito.
- Objetivo: usar vários fornecedores (Claude, OpenAI, Muse) para distribuir cota e economizar tokens e tempo.
- AGENTS.md é a fonte única; CLAUDE.md só importa ele.
