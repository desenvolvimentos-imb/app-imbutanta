# 0034 — Guia de instalação do app: detecção no aparelho, estado local e contadores anônimos

- **Data**: 2026-12-11
- **Situação**: Aceita (implementada na funcionalidade 025)
- **Origem**: `025-guia-instalacao-app` ([spec](../../specs/025-guia-instalacao-app/spec.md), [plano](../../specs/025-guia-instalacao-app/plan.md), [pesquisa](../../specs/025-guia-instalacao-app/research.md))

## Contexto

O app é um PWA, mas muita gente o usa só pelo navegador do celular ou do tablet e não sabe instalá-lo; no iPhone e no iPad a instalação é o único jeito de receber avisos na tela (015). Os menus mudam por sistema e navegador, e o navegador não diz, de dentro de uma aba, se o app foi instalado.

## Decisão

1. **A identificação acontece no aparelho**, em uma função pura (`src/lib/instalacao/detectar.ts`): aparelho, sistema, navegador, versão do iOS e "seguro ou não". iPad que se apresenta como Mac é reconhecido por Mac + toque. Navegador embutido (Instagram, Facebook, WebView e janela interna do iOS sem `Safari/`) é um valor próprio. Na dúvida, o guia é o geral com o seletor "Não é o meu aparelho?". Sem biblioteca nova.
2. **Os guias são dados** (`guias.ts`): uma tabela por combinação, com o nome exato do botão e o nome de um ícone **desenhado** (SVG próprio) que vem sempre com o nome escrito. Sem capturas de tela. Um teste exige guia para todo par aceito.
3. **A confirmação oficial é a abertura em tela cheia** (`display-mode: standalone` ou `navigator.standalone`), uma vez por aparelho. Quando o navegador avisa (`appinstalled`), o guia confirma sem esperar. "Já instalei" só orienta.
4. **O estado fica só no aparelho** (`localStorage`, chave `imbutanta:instalacao:v1`): dispensar (volta em 30 dias), "Não quero instalar" (nunca mais), instalado, confirmação já mostrada. Não é dado pessoal e não vai ao servidor.
5. **Contadores anônimos** em `instalacao_contadores (dia, sistema, navegador, evento, total)`: tabela fechada (RLS sem política, sem permissão), escrita só por `registrar_evento_instalacao` (conta aprovada, valores fechados, teto de 300 por linha e 2 000 por dia) e leitura só por `relatorio_instalacao_app` (administrador). O "limite por aparelho" é feito no aparelho (um "guia visto" por visita, uma "instalação confirmada" por aparelho), porque identificar o aparelho no servidor contradiria a privacidade; o teto diário limita o estrago de quem tentar inflar. Falha do contador nunca aparece à pessoa.
6. **Lugares**: cartão no Início (celular e tablet, no navegador), item "Instalar o app" no menu, tela `/instalar` (no computador só explica), cartão "Instalação do app" em Relatórios (só administrador, fora de planilha e impressão) e o convite de avisos do iPhone/iPad, que passa a levar ao guia.

## Consequências

- **Limite conhecido (iOS)**: o app instalado tem armazenamento separado do Safari. O estado "instalado" nasce dentro do app instalado; na aba do Safari o convite só some se a pessoa dispensar ou escolher "Não quero instalar". No Android/Chrome o armazenamento é compartilhado e o convite some sozinho.
- **Limite conhecido (Android)**: a janela interna do WhatsApp no Android (Chrome Custom Tab) é indistinguível do Chrome; o guia do Chrome e "Não apareceu?" cobrem o caso.
- Mudar o texto de um navegador novo é mexer só na lista de `tests/unit/instalacao-detectar.test.ts` e em `detectar.ts`.
- A função `relatorio_instalacao_app` entra na contagem das funções `relatorio_*` (pgTAP 166, agora 7); ela só devolve contagens e não escreve.
- `instalacao_contadores` é classificada como "sem dados pessoais" no registro (014); a página de privacidade ganhou uma frase.
- O mapa de áreas do CI ganha a área `instalacao-app`; como o PR toca o layout e a navegação, ele roda a suíte completa.
