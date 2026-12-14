# Relatório final: Acabamento visual e padronização das telas (028)

## Antes (linha de base, 2026-12-14, `origin/develop` em `917aaba`)

- `npm run typecheck`: sem erros. `npm run lint`: sem erros. `npm test`: 1.822 testes unitários passando.
- Docker/Supabase local estavam parados e foram religados para os testes de banco, integração e e2e.

## Depois

### Suítes (2026-12-14, Docker/Supabase local, `npx supabase db reset` antes de cada rodada de banco e de e2e)

| Suíte | Resultado |
|---|---|
| `npm run typecheck` e `npm run lint` | sem erros |
| `npm test` (unitários) | 1.894 passando (eram 1.822 na linha de base; +72 de tema, contraste nos dois temas, faixa, seletor, mês, símbolos, textos) |
| `npm run test:db` (pgTAP, 178 arquivos) | 4.247 testes passando; nada em `supabase/` foi tocado |
| `npm run test:integracao` | 464 passando e 4 falhando em `notificacoes-envio.test.ts` (envio ao aparelho). **A mesma falha aparece na linha de base** (`33b6b0d`, medido em um worktree limpo): problema de ambiente local, sem relação com esta funcionalidade |
| `npm run test:e2e:completo` (build de produção) | 713 passando, 3 ignorados. Uma falha em `notificacoes-preferencias.spec.ts` (a Marta do seed vira líder de um ministério de teste em `louvor-acesso`/`regras-acesso`, na mesma rodada); o teste passou a usar uma pessoa nova e passa. Todas as verificações de contraste no escuro (axe) passaram sem ajustar token |

### Celular e impressão dos relatórios (RF-029 / SC-012)

Capturas pontuais com `scripts/auditoria/capturar-relatorios.ts` (celular 390 px; impressão em mídia `print` na largura de uma folha A4, 794 px), da linha de base e da versão final, comparadas pixel a pixel (imagens em `/private/tmp/capturas-028`, não versionadas):

- Impressão do relatório (`/relatorios/imprimir`) e celular da mesma tela: **idênticos**. Limitações do Resultado do mês: idênticas.
- Relatórios no celular: a única diferença é o ícone desenhado no lugar do símbolo ⓘ do aviso da Visão geral (RF-024, pedido pela própria funcionalidade); o resto da página é igual (o cartão de instalação do administrador continua no mesmo lugar no celular e vai ao fim só no computador).
- Resultado do mês no celular: a navegação de mês mudou (nome numa linha, botões abaixo e "Hoje"), como pede o RF-007 da mesma funcionalidade. A impressão do Resultado do mês é a própria tela (o app não tem versão de impressão dele) e acompanha essas duas mudanças de tela.
- A primeira captura de impressão revelou números alinhados à direita também na impressão do relatório; corrigido (alinhamento à direita só na tela) e conferido de novo.

### Conferência visual (modo escuro)

Entrar, Início, Relatórios (computador), Conta, Agenda e Equipe vistos no navegador com o tema Escuro guardado, em 390 e 1280 px: textos legíveis, logo com fundo próprio e botão do Google com o fundo do tema, cartão de destaque com texto escuro sobre `marca` clara, tabelas e cartões no mesmo envelope. O axe (`color-contrast`) passou nas telas do `tema-escuro-contraste.spec.ts`.

### Limites conhecidos

- `viewport.themeColor` (barra do navegador/aparelho) fica na cor da marca: não acompanha o tema escolhido.
- A sanfona do painel da pessoa (`<details name>`) degrada para seções independentes em navegador antigo, sem perda de função.
- Os filtros em lista de seleção que navegam dependem de JavaScript (como as pílulas que eles substituem).
- Filtros e botões dos Relatórios ficam na mesma linha a partir de 1280 px (`xl`); abaixo disso ficam um sobre o outro, como sempre. Com "Personalizado" (quatro campos) a linha pode quebrar.
- A moldura de foto é uma classe (`moldura-de-foto`) aplicada ao próprio `<img>`, e não um componente (decisão registrada no contrato e no ADR 0038).
