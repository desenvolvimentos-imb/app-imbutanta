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
