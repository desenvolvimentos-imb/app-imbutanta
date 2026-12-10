# 0032 — Resposta visual imediata ao toque: marca por atributo, esqueleto no navegador, barra em CSS

- **Data**: 2026-12-10
- **Situação**: Aceita (implementada na funcionalidade 023)
- **Origem**: `023-resposta-visual-imediata` ([spec](../../specs/023-resposta-visual-imediata/spec.md), [plano](../../specs/023-resposta-visual-imediata/plan.md), [pesquisa](../../specs/023-resposta-visual-imediata/research.md))

## Contexto

A pessoa tocava, nada mudava por cerca de um segundo e depois a tela trocava de uma vez: parecia que o toque não foi computado e que o app era mais lento do que é. A espera real vem do servidor (cada tela logada consulta o banco), então a correção é dar **resposta visual imediata**, sem mudar regras, rotas, dados nem consultas.

## Decisão

1. **Marca no item tocado por um único ouvinte de cliques** (`src/components/casco/SinalDeNavegacao.tsx`, montado no layout raiz): no clique em link interno liga `data-carregando` no `<a>`; todo o visual (pressionado e indicador giratório) é CSS em `globals.css`. Cobre barra inferior, menu lateral, abas, menu da pessoa, sino, cartões e resultados de busca **sem editar cada `<Link>`**. Não conta: botão do meio, tecla modificadora, `target` externo, `download`, link externo, mesma tela e item já ativo (`aria-current="page"`); a lógica é pura e testada (`src/lib/navegacao/carregamento.ts`). `data-sem-marca` exclui um link.
2. **Esqueleto desenhado no navegador, não por `loading.tsx`.** Um `loading.tsx` faz o Next responder **200** em telas que devem responder **404** (acesso negado, item inexistente): os testes de acesso e a página pública exigem o 404 de verdade (o teste `sem-cache-publico` já registrava isso). Por isso, quando a navegação passa de ~150 ms, `ConteudoDoCasco` esconde (CSS) o conteúdo da tela de partida e mostra o esqueleto da forma do **destino**, deduzida do endereço (`src/lib/navegacao/forma-esqueleto.ts`): cartões, tabela, leitura, formulário ou números. O casco (cabeçalho, navegação, abas) não muda. O teste `esqueletos-cobertura` falha se alguém criar um `loading.tsx` em `src/app`.
3. **Barra de progresso só em CSS** (3 px no topo, token `marca`): o JavaScript só troca a fase (`espera` → `avancando` → `completando` → `parada`); aparece depois de 150 ms; faixa fixa com "reduzir movimento".
4. **Botões de gravação**: `BotaoEnviar` (formulários) e o novo `BotaoDeAcao` (ações com `useTransition`/estado próprio) mostram o indicador `Girando` e o verbo do que acontece ("Salvando...", derivado do texto original por `texto-enviando.ts`, ou "Enviando..."), mantêm a largura (`useLarguraEstavel`) e ignoram segundo toque. A ação **só mostra o resultado depois de gravar** (como já fazia o `BotaoConclusao`).
5. **Acessibilidade**: uma região `role="status"` diz "Carregando a próxima tela" e "Tela carregada", **só quando a navegação passa de 150 ms** (rápidas não interrompem a leitura); marca, esqueleto e barra são `aria-hidden`, o esqueleto é `inert`; com "reduzir movimento" nada se move (a barra vira faixa fixa).
6. **Erro dentro do casco**: `src/app/(app)/error.tsx` mostra "Tentar de novo" mantendo a navegação principal (o `error.tsx` raiz continua para falhas do casco e telas públicas).

## Alternativas descartadas

- `useLinkStatus` em cada link: exigiria editar dezenas de componentes.
- `loading.tsx` por rota: quebra o 404 (acima).
- Biblioteca de barra de progresso ou de animação: peso e dependência nova (constituição II e VI).
- Manter o esqueleto na tela por um tempo mínimo depois de o conteúdo chegar: o React troca os dois juntos, então só atrasaria o conteúdo real. O "não piscar" é obtido pelo atraso de 150 ms e pelo esmaecimento de entrada.

## Consequências

- Uma tela nova herda marca, barra e esqueleto de graça; só precisa de uma linha em `forma-esqueleto.ts` se a forma padrão (cartões) não combinar (o teste de cobertura confere que toda tela tem uma forma válida).
- O esqueleto aparece em navegações de **partida logada**. Na primeira carga de uma página (documento inteiro) não há esqueleto: o servidor responde com a página pronta, como antes.
- Teto de segurança de 60 s para os sinais saírem se o endereço nunca mudar (clique que não vira navegação); conexões lentas comuns ficam bem abaixo disso.
- Nenhum dado novo, nenhuma consulta nova, nenhuma migração.
