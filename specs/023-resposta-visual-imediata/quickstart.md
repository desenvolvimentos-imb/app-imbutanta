# Guia de Validação: Resposta Visual Imediata

**Pré-requisitos**: `npx supabase start`, `npm install`, `npm run build`.

## 1. Testes automáticos
```bash
npm run lint && npm run typecheck && npm test
npx playwright test tests/e2e/resposta-visual.spec.ts tests/e2e/resposta-visual.computador.spec.ts
```
Esperado: tudo verde; o e2e atrasa as respostas do servidor e confere o primeiro sinal em ≤ 100 ms, a barra só acima de 150 ms, o esqueleto, o anúncio único e o movimento reduzido.

## 2. Manual no celular (Chrome, rede "3G lenta")
1. Entre como administrador, toque em "Estudos" na barra inferior: o item escurece com indicador na hora, a barra fina aparece e o esqueleto de lista surge; o conteúdo entra sem pular.
2. Toque em outro item antes de terminar: a marca passa ao novo.
3. Toque no item da tela atual: nada acontece.
4. Em "Concluir estudo", toque duas vezes: uma só gravação, texto "Salvando...", depois "Concluído".

## 3. Manual no computador (1280 px e 1920 px)
Repita 1 e 2 no menu lateral e em cartões; confira o foco visível com Tab e que o esqueleto respeita a largura de leitura e a lateral.

## 4. Movimento reduzido e leitor de tela
Ative "reduzir movimento" no sistema: esqueleto e barra ficam parados. Com VoiceOver/NVDA: um "Carregando a próxima tela" e um "Tela carregada" por navegação.

## 5. Medição
```bash
npx tsx scripts/auditoria/medir-resposta.ts --saida docs/auditoria/resposta-visual.json
```
Compare com a rodada do `develop` e leia a conclusão em `docs/auditoria/resposta-visual.md`.
