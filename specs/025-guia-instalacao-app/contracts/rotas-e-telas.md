# Contrato de telas e endereços

| Endereço / lugar | Quem | O que mostra |
|---|---|---|
| `/instalar` | conta aprovada | Guia na combinação detectada; computador: explicação curta; "Não é o meu aparelho?" quando `seguro` é falso |
| Início | celular/tablet no navegador | Cartão "Instale o app no seu aparelho" (Ver como instalar · Agora não · Não quero instalar); "Instalado neste aparelho" quando instalado |
| Menu da pessoa | todos | "Instalar o app" → `/instalar` |
| Qualquer tela (primeira abertura em tela cheia) | todos | Mensagem única "Pronto! O app está instalado neste aparelho" |
| `/relatorios` | administrador | Cartão "Instalação do app" (30 dias: guias vistos, instalações confirmadas, por sistema e navegador); fora de planilha e impressão |
| Avisos no aparelho (015), iPhone/iPad sem o app | todos | Link "Ver como instalar" → `/instalar` no lugar dos passos próprios |

## Guia (conteúdo)

Título "Instalar no {iPhone|iPad|Android}, pelo {navegador}" (genérico: "Instalar o app"). Ordem: aviso de navegador embutido ("Abrir no navegador") → botão "Instalar agora" (se o navegador ofereceu) → passos numerados (texto, botão exato, ícone com nome) → aviso de variação de menus → "Já instalei" → "Não apareceu?" (causas aplicáveis + pedir ajuda à liderança) → "Não quero instalar". iOS antigo: aviso "use o Safari".

## Regras de reconhecimento (resumo)

| Situação | Resultado |
|---|---|
| iPhone/iPad/iPod no texto | sistema iOS; iPad = `Macintosh` + toque (> 1) |
| Android sem "Mobile" | tablet Android |
| `CriOS`, `FxiOS`, `EdgiOS` | Chrome, Firefox, Edge no iOS; exigem iOS 16.4 ou mais |
| `SamsungBrowser`, `OPR/`, `EdgA`, `Firefox` | os respectivos no Android |
| `FBAN`, `FBAV`, `Instagram`, `Line/`, `MicroMessenger`, `Twitter`, `; wv)`; iOS sem `Safari/` | embutido |
| computador | sem convite; `/instalar` só explica |
| qualquer dúvida | `seguro: false` → guia genérico + seletor |

Acessibilidade: botões ≥ 44 px; cada ícone com nome escrito; passos em lista ordenada; foco visível; sem rolagem lateral em retrato e paisagem.
