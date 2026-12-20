# 0040 — Bíblia no app: corpus estático, estado pessoal com geração e consentimento

- **Data**: 2026-12-19
- **Situação**: Aceita (implementação parcial; ver [validação](../../specs/030-biblia-no-app/validacao.md))
- **Atualização 2026-12-19**: o escopo de versões foi substituído pelo [ADR 0042](0042-biblia-nvi-ntlh-escopo.md) (NVI e NTLH; BLIVRE futura; corpus planejado no Supabase). Onde este ADR fala de BLIVRE/corpus estático, valem as decisões do 0042.
- **Origem**: funcionalidade 030 ([spec](../../specs/030-biblia-no-app/spec.md), [plano](../../specs/030-biblia-no-app/plan.md))

## Contexto

O app precisa de leitura da Bíblia e de links de referência que abrem uma janela sem sair da tela, funcionando sem internet. Marcações e posição de leitura revelam convicção religiosa (dado sensível). O custo deve continuar zero.

## Decisão

1. **Licença por pacote.** Só entra texto com licença, fonte, data e atribuição registradas ([contrato](../../specs/030-biblia-no-app/contracts/conteudo-e-licencas.md)). BLIVRE 2018 TR (CC BY 3.0 BR) após validar o arquivo exato; **Almeida 1911 fora** até haver prova de direitos. O validador (`scripts/biblia/validar-pacote.ts`) falha por padrão para versão real (`VERSOES_LIBERADAS` vazia).
2. **Corpus em arquivos estáticos** por versão e revisão (capítulos JSON imutáveis + índice com os números realmente existentes). O banco guarda só o catálogo estrutural, sem texto. Numeração nunca é igualada entre versões: faltas são mostradas.
3. **Consulta local** (IndexedDB) depois de baixar a versão inteira; shell neutro no service worker para reabertura fria, sem HTML/RSC autenticado nem respostas pessoais.
4. **Estado pessoal por operações de "definir"** (nunca alternar), ordenadas por (momento, sequência, id), com tombstone para desmarcar e **geração** que muda ao apagar tudo, para filas antigas não ressuscitarem dados. Limitação aceita: relógios offline errados não dão a ordem física real. O modelo executável está em `src/lib/biblia/fila.ts`.
5. **Referências**: parser próprio, linear, com lista fechada de aliases e validação contra o catálogo; anotações editoriais (`referencia`/`ignorar`) guardadas junto do campo.
6. **Consentimento específico** antes de qualquer persistência pessoal; sem aceite, leitura e janela seguem sem salvar nada. Guarda fail-closed no código e (a implementar) no banco.

## Consequências

- Duas versões completas custam espaço no aparelho (orçamento de 20 MiB por versão, a medir após a publicação).
- Sem o corpus publicado, o catálogo é vazio e nenhum link de referência aparece: o comportamento é seguro por padrão.
- FR-015 (duas versões) só se cumpre quando houver uma segunda versão liberada; nenhuma versão real está liberada (BLIVRE condicional à validação do arquivo exato).

## Alternativas descartadas

- API bíblica remota (rede, termos e custo); Workbox e CRDT (peso desnecessário para estado pequeno); log de cada toque (acumula dado sensível); consentimento presumido.
