# Relatório final: resposta visual imediata ao toque (023)

## Verificações

| Verificação | Resultado |
| --- | --- |
| `tsc --noEmit` | sem erros |
| `eslint src tests scripts` | sem erros |
| `vitest run` | 153 arquivos, 1684 testes, todos passando |
| `scripts/ci/verificar-mapa.mjs` | ok |
| `npm run build` | ok |
| e2e `resposta-visual` (celular e computador, build de produção) | 12 de 12 |
| e2e das áreas afetadas (240 testes, celular e computador) | 234 passam; 6 falhas, ver abaixo |
| `git diff develop -- supabase/` | vazio (nenhuma consulta, regra ou dado novo) |

## Falhas observadas e por que não vêm desta funcionalidade

- Quatro testes (`avisos-preferencias`, `entrar` "membro vê o início…", `navegacao-menu` "administrador: indicador…",
  `navegacao-principal` "líder… 360 px") **falham igual no código da `develop`**, sem as minhas mudanças, no mesmo banco local.
  O banco local ficou com dados de testes anteriores e não pôde ser recriado (`supabase db reset` foi negado pelo ambiente),
  então os testes que dependem do estado exato do seed não são confiáveis aqui. Devem ser conferidos na CI, que usa banco limpo.
- Dois testes eram meus ("tocar em outro item antes de a tela chegar…"): falhavam por tempo (espera da URL menor que o atraso
  simulado). Corrigido; os 12 testes de resposta visual passam.

## Medição

Ver `docs/auditoria/resposta-visual.md`: primeiro sinal de 190–530 ms para 8–22 ms; tempo do conteúdo inalterado.

## Não verificado

- Tela de erro do casco (`src/app/(app)/error.tsx`) sem teste e2e (T018): difícil provocar uma falha de carregamento real sem
  alterar o código das telas. Coberta apenas por tipos, lint e revisão.
- Foco no título da nova tela (RF de acessibilidade): comportamento anterior preservado, sem teste novo.
- Leitor de tela real (VoiceOver/TalkBack): só verificado o texto do aviso e as regiões no HTML.
