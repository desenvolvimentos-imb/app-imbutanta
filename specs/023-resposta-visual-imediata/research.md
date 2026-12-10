# Pesquisa: Resposta Visual Imediata ao Toque

## R-01 Marca no item tocado: ouvinte global + atributo, não `useLinkStatus` em cada link
- **Decisão**: um ouvinte de `click` (fase de captura) no documento acha o `<a>` mais próximo; se for navegação interna válida, liga `data-carregando` nele (e desliga no anterior). Todo o visual (estado pressionado, indicador) é CSS em `globals.css`.
- **Por quê**: o app tem dezenas de lugares com `<Link>` (barra, abas, cartões, menu, sino, resultados de busca). `useLinkStatus` exigiria mexer em todos e criar um filho por link. O ouvinte resolve todos de uma vez, é síncrono (a marca aparece no mesmo quadro do clique, bem abaixo de 100 ms) e custa poucas linhas.
- **Alternativas**: `useLinkStatus` por link (invasivo, muitos componentes); `onNavigate` do Link (não cobre todos os casos e exige edição por link); só `:active` em CSS (some ao soltar o dedo, antes de a tela chegar).
- **Regras do que conta**: clique primário sem tecla modificadora, `<a>` com `href` do mesmo site, sem `target` (ou `_self`), sem `download`, endereço diferente do atual (caminho ou busca) e sem `aria-current="page"` (RF-005). Âncoras `#` e links externos não contam. `data-sem-marca` permite excluir um link.
- **Quando sai**: ao mudar caminho ou busca (a tela de destino apareceu), ao próximo clique válido (a marca passa ao novo item, RF-003) e em `pagehide`.

## R-02 Quando a navegação termina ou falha
- **Decisão**: o componente cliente `SinalDeNavegacao` lê `usePathname()` e `useSearchParams()` (dentro de `Suspense`) e considera a navegação concluída quando mudam. Em falha, o Next monta a tela de erro (outro conteúdo do mesmo caminho do clique ou fallback de navegação completa), o que também tira os sinais: o `error.tsx` novo de `(app)` troca o conteúdo mas o caminho do destino já foi confirmado, então a mudança de caminho sinaliza o fim.
- **Teto de segurança**: se nada mudar em 60 s, os sinais saem (evita barra eterna se o clique não gerar navegação, por exemplo redirecionamento de volta à mesma tela). Em conexão lenta comum (≤ 30 s) nada fecha sozinho, e nada repete "carregando" em ciclo.

## R-03 Esqueleto desenhado no navegador, não `loading.tsx` (revisado na implementação)
- **Decisão**: `SinalDeNavegacao` avisa, quando a navegação passa de ~150 ms, o endereço de destino (`destino-lento.ts`); `ConteudoDoCasco` (dentro do casco) esconde por CSS o conteúdo da tela de partida e desenha o esqueleto da forma do destino, deduzida do endereço por `formaDoEsqueleto` (função pura em `src/lib/navegacao/forma-esqueleto.ts`). O casco (cabeçalho, navegação, abas, título da área) não muda.
- **Por quê**: a ideia inicial era um `loading.tsx` por rota. Ao implementar, o teste `sem-cache-publico` falhou e mostrou o motivo: um `loading.tsx` faz o Next fluir a resposta (status 200) em telas que devem responder 404; os testes de acesso (`louvor-acesso`, `visibilidade-ministerios`, `disponibilidade-responder`, `informativos-acesso`) exigem o 404 de verdade. Enfraquecer esses testes está fora de questão (acesso é área crítica). Desenhar o esqueleto no navegador evita o problema e ainda dispensa 30 arquivos. O teste `esqueletos-cobertura` proíbe `loading.tsx` em `src/app` e confere que toda tela tem uma forma válida.
- **Padrão de tela**: as peças em `padroes/Esqueleto.tsx` usam as mesmas larguras, espaços e cartões das telas reais (`Pagina`, grade de 1, 2 e 3 colunas, cartão da identidade). Só `<div>`, sem texto; `aria-hidden` e `inert`.
- **Não piscar (RF-013)**: o esqueleto só entra depois de 150 ms de navegação, esmaecendo em 200 ms; navegação mais rápida não mostra nada. Manter o esqueleto depois de o conteúdo chegar não é possível sem atrasar o conteúdo (o React troca os dois juntos); o "mínimo breve" fica garantido pelo esmaecimento de entrada.
- **Animação "respirar"**: opacidade entre 100% e 55% em 1,8 s; sem movimento de posição. Com `prefers-reduced-motion: reduce`, sem animação.
- **Limitação**: na primeira carga de uma página (documento inteiro, por exemplo ao abrir um link de fora) não há esqueleto: o servidor responde com a tela pronta, como antes.
- **Alternativas**: `loading.tsx` por rota (quebra o 404); `Suspense` por tela (muda cada página, mesmo efeito no status).

## R-04 Barra de progresso só em CSS
- **Decisão**: um `<div aria-hidden>` fixo no topo (3 px, cor `marca`), controlado por `data-fase="espera|avancando|completando"`; o JavaScript só troca a fase: 150 ms depois do clique entra em `avancando` (animação CSS de `scaleX(0.05)` a `0.9`, curva desacelerada, ~8 s), ao fim vai a `completando` (vai a 100% e esmaece em 250 ms). Movimento reduzido: faixa fixa a 100% de largura com 60% de opacidade enquanto `avancando`, sem animar.
- **Não cobre nada**: fica nos 3 px superiores, que o cabeçalho deixa livres (`pt-4`/`lg:pt-5` acima do conteúdo) e a coluna lateral também (`pt-6`); `pointer-events: none`.
- **Alternativa descartada**: biblioteca de barra de progresso (peso e dependência nova, vedada pelo RF-030).

## R-05 Botões de gravação
- **Decisão**: `BotaoEnviar` (50 usos) ganha o indicador `Girando`, a propriedade `textoEnviando` (padrão "Enviando...", em vez de "Aguarde...") e largura estável: guarda a largura medida quando está em repouso e a aplica como `min-width` enquanto envia, sem duplicar texto no DOM (não quebra `toHaveText` dos testes). Os botões com `useTransition` usam o mesmo gancho `useLarguraEstavel` e o mesmo indicador.
- **Segundo toque**: `BotaoEnviar` já fica `disabled` durante o envio; os botões com `useTransition` ignoram toques com `if (pendente) return` (como o `BotaoConclusao`). A tarefa de varredura confere que nenhum botão de gravação ficou sem uma das duas proteções.
- **Resultado só depois de gravar**: as ações sem troca de tela já esperam a resposta do servidor antes de mostrar o resultado; a revisão confere cada uma (concluir estudo, responder escala, marcar aviso lido, ativar avisos) e acrescenta o texto "Confirmado"/"Concluído" onde faltar, no mesmo padrão do `BotaoConclusao`.

## R-06 Acessibilidade
- **Decisão**: uma única região `role="status"` (`aria-live="polite"`, `sr-only`) dentro de `SinalDeNavegacao` diz "Carregando a próxima tela" quando a navegação passa de 150 ms e "Tela carregada" ao terminar, uma vez por navegação. Navegações rápidas (< 150 ms) não anunciam nada, para não interromper a leitura à toa; o foco no título da nova tela continua como hoje.
- **Não só cor/movimento**: marca = fundo mais escuro + indicador giratório (forma) + texto `sr-only`; esqueleto = formas; barra = faixa fixa com movimento reduzido.
- **Contraste**: o esqueleto usa `--color-trilho` sobre `--color-superficie`/`--color-fundo`, par já validado pelo teste `tokens-contraste` como decorativo; o indicador usa `--color-marca` sobre `--color-superficie` (≥ 7:1). O teste de tokens é estendido com os novos pares.

## R-07 Erro dentro do casco
- **Decisão**: `src/app/error.tsx` hoje envolve o casco inteiro. Um novo `src/app/(app)/error.tsx` mostra a mesma mensagem e o "Tentar de novo" dentro do `<main>`, mantendo cabeçalho e navegação (RF-012). O `error.tsx` raiz continua valendo para as rotas públicas.

## R-08 Medição antes e depois
- **Decisão**: `scripts/auditoria/medir-resposta.ts` (Playwright, perfil de celular, rede e CPU limitadas como `medir-telas.ts`) mede por toque: (a) toque → primeiro sinal (aparecimento de `data-carregando`, do esqueleto ou da barra, via `MutationObserver`), (b) toque → conteúdo real. O "antes" é feito no `develop` (sem sinais, o primeiro sinal é o próprio conteúdo) e o "depois" na branch, com a mesma conta de teste fictícia do Supabase local. A conclusão vai em `docs/auditoria/resposta-visual.md`.
- **Dados**: só a conta de teste do `seed.sql`; nada de dados reais.

## R-09 Páginas públicas
- O ouvinte e a barra ficam no layout raiz, então valem também para entrar, cadastrar e informativos públicos; esqueleto só onde há consulta lenta (informativos públicos).
