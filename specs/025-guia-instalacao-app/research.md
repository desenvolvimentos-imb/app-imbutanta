# Pesquisa e Decisões: Guia de Instalação do App

Decisões de desenho da funcionalidade 025. Nenhum ponto da especificação ficou aberto.

## D1 — Identificar o aparelho no navegador, em uma função pura

**Decisão**: `detectar({ userAgent, maxTouchPoints, standalone })` devolve `{ aparelho: celular|tablet|computador, sistema: android|ios|outro, navegador, versaoIos, seguro }`. Regras: iPhone/iPad/iPod pelo texto; **iPad como Mac** = `Macintosh` com `maxTouchPoints > 1`; Android sem `Mobile` = tablet; navegador por marcas (`SamsungBrowser`, `OPR/`, `EdgA`/`EdgiOS`/`Edg/`, `FxiOS`/`Firefox`, `CriOS`/`Chrome`, `Safari`); **embutido** por `FBAN|FBAV|Instagram|Line/|MicroMessenger|Twitter|; wv)` e, no iOS, pela ausência de `Safari/` sem marca de outro navegador. Qualquer ambiguidade (por exemplo, "site para computador" no Android) marca `seguro: false`.
**Alternativas**: biblioteca de detecção (dependência nova, e o texto do navegador muda); `navigator.userAgentData` (não existe no Safari nem no Firefox).

## D2 — Guias são dados, ícones são desenhos com nome

**Decisão**: `guias.ts` tem uma tabela `combinação → { titulo, preAviso?, passos[], causas[] }`. Cada passo: `texto`, `botao` (nome exato) e `icone` (nome de um SVG próprio em `IconesDeInstalacao.tsx`: compartilhar, três pontos, três linhas, adicionar à tela, instalar). O ícone é decorativo (`aria-hidden`) e o **nome vem sempre escrito** ao lado. Sem capturas de tela.
**Alternativas**: imagens do aparelho (ficam desatualizadas, pesam); texto sem ícone (a pessoa não acha o botão).

## D3 — "Instalar agora" só quando o navegador ofereceu

**Decisão**: `captura.ts` (módulo do navegador) escuta `beforeinstallprompt` (guarda o aviso e impede o mini-aviso do navegador) e `appinstalled`; `MonitorDeInstalacao` no casco o ativa no primeiro desenho. O guia assina esse estado com `useSyncExternalStore`. Recusa na janela do sistema → passos manuais.

## D4 — A confirmação oficial é a abertura em tela cheia

**Decisão**: `standalone` = `matchMedia('(display-mode: standalone)')` ou `navigator.standalone` (iOS). Na primeira vez em um aparelho: `instalado = true`, `confirmacaoVista` só depois de mostrar a mensagem, e um contador "instalação confirmada". `appinstalled` (Chrome) mostra "Instalado! Procure o ícone IM Butantã na tela inicial" e conta, uma vez por aparelho.
**Limite conhecido (R2)**: no iOS o app instalado tem armazenamento separado do Safari; na aba do Safari o convite só some se a pessoa dispensar ou escolher "Não quero instalar". No Android/Chrome o armazenamento é compartilhado e o convite some sozinho.

## D5 — Estado só no aparelho

**Decisão**: chave `imbutanta:instalacao:v1` em `localStorage` com `{ dispensadoEm, naoQuero, instalado, confirmacaoVista, confirmacaoEnviada }`. `estado.ts` lê e grava com tratamento de erro (modo privado: segue sem lembrar). Regra do convite (`convite.ts`): mostra se é celular/tablet, não está em tela cheia, não está `instalado` nem `naoQuero`, e (`dispensadoEm` vazio ou há mais de 30 dias). Espelha o padrão de `avisos/convite.ts` (015), mas sem servidor.
**Alternativas**: guardar no servidor (criaria dado pessoal e contradiz RF-029).

## D6 — Contador anônimo com teto

**Decisão**: tabela `instalacao_contadores (dia, sistema, navegador, evento, total)` com chave `(dia, sistema, navegador, evento)`, valores fechados por `check`, RLS ligada **sem política e sem permissão**. A função `registrar_evento_instalacao(sistema, navegador, evento)` (security definer; só conta aprovada) valida valores (`valor_invalido`), soma 1 e **para** no teto de 300 por linha e 2 000 por dia (devolve `false`, sem erro). O "limite por aparelho" é feito **no aparelho** (um "guia visto" por visita ao guia; uma "instalação confirmada" por aparelho, marcada em `confirmacaoEnviada`), porque identificar o aparelho no servidor contradiria a privacidade; o teto no servidor limita o estrago de quem fraudar. A leitura `relatorio_instalacao_app()` usa `exigir_acesso_relatorio(null)` (só administrador) e soma os últimos 30 dias (dia de Brasília).
**Alternativas**: tabela de eventos com uma linha por envio (cresce sem necessidade); ferramenta externa de estatística (serviço novo, dado de terceiros).

## D7 — Onde aparece

**Decisão**: rota `/instalar` em `(app)` (`ROTAS`: pai `/inicio`, sem destino marcado; esqueleto "leitura"); item "Instalar o app" em `ITENS_DO_MENU` (`quem: todos`); `ConviteInstalacao` no Início (cliente, decide depois do primeiro desenho, sem consulta); `CartaoInstalacaoApp` (servidor) no topo de `/relatorios` **só para administrador**, fora de planilha e impressão; em `AtivarAvisosNoAparelho`, o estado `ios_no_navegador` troca os passos próprios por um link "Ver como instalar" para `/instalar`.

## D8 — Privacidade

**Decisão**: `instalacao_contadores` entra em `SEM_DADOS_PESSOAIS` (motivo: contadores agregados, sem pessoa, conta, aparelho nem endereço de rede); `meus_dados()` não muda; a página de privacidade ganha uma frase. ADR 0034 registra o desenho e o limite do iOS.

## Resumo dos pontos abertos

Nenhum.
