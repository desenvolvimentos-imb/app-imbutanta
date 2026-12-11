# Relatório final — Guia de instalação do app (025)

## Verificação (T039)
- `npm run lint`, `npm run typecheck`: limpos.
- `npm test` (unitários): 169 arquivos, 1 801 testes verdes (inclui `instalacao-detectar`, `-estado`, `-guias`, `-eventos`, `-captura`).
- `npx supabase db reset` + `npm run test:db`: PASS (pgTAP 177 e 178; o 166 passou a contar 7 funções `relatorio_*`).
- `npm run test:integracao`: 34 arquivos, 468 testes verdes (inclui `instalacao-api` e `registro-dados-pessoais`).
- `node scripts/ci/verificar-mapa.mjs`: Mapa de áreas ok (área `instalacao-app`).
- **e2e completo contra o build de produção (como a CI): 644 passaram, 0 falharam, 2 ignorados, em 11,8 min.**
- Nota: uma primeira rodada no servidor de desenvolvimento (`npm run dev`) levou 1,9 h e teve 118 falhas por tempo esgotado, em telas sem relação com esta funcionalidade (Louvor, informativos, estudos); as mesmas áreas passaram no build de produção. Para validar, use sempre o build de produção.

## Sabotagens (contracts/banco-rpc.md)
S1 (relatório sem conferir administrador), S2 (sem teto) e S3 (`select` liberado na tabela) vistas **vermelhas** nos pgTAP 178 e 177 e restauradas.

## Ajustes em testes existentes
- `tests/unit/navegacao-menu.test.ts`: o menu ganhou "Instalar o app".
- `supabase/tests/166_relatorios_sem_pessoas.test.sql`: 7 funções `relatorio_*` (a nova só devolve contagens anônimas).
- `tests/e2e/avisos-aparelho.spec.ts`: o iPhone no navegador agora leva ao guia; os botões do convite de avisos foram escopados ao cartão dos avisos (o Início passou a ter dois cartões com "Agora não").

## Decisões e limites conhecidos
- O cartão do Início some depois de instalado ou de "Não quero instalar"; a frase "Instalado neste aparelho" aparece no guia (a spec pede as duas coisas; prevaleceu "nunca mais volta").
- O "limite por aparelho" é feito no aparelho; no servidor há teto diário (300 por linha, 2 000 por dia), para não identificar o aparelho.
- iOS: o app instalado tem armazenamento separado do Safari, então na aba do Safari o cartão só some se a pessoa dispensar ou escolher "Não quero instalar".
- Android: a janela interna do WhatsApp (Chrome Custom Tab) não se distingue do Chrome.
- Fora do escopo desta rodada: zoom de 200% e conferência visual em tablet real.
