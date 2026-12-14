# 0038 — Acabamento visual: padrões únicos e modo escuro escolhido pela pessoa

- **Data**: 2026-12-14
- **Situação**: Aceita
- **Origem**: funcionalidade 028 ([spec](../../specs/028-acabamento-visual-padronizacao/spec.md))

## Contexto

Depois das repaginações (021 a 027) cada tela ainda resolvia o mesmo controle de um jeito: filtros ora em pílulas, ora numa folha de links, ora em botões com estado local; abas de área estreitas e abas do ministério na largura toda; navegação de mês diferente na Agenda e no Resultado do mês; botão de WhatsApp com texto comprido nas tabelas; nome da pessoa repetido nos rótulos; relatórios com cartões órfãos e tabelas sem envelope comum. O app também só tinha tema claro (`color-scheme: light` fixo), embora todas as cores já fossem tokens.

## Decisão

1. **Todo filtro de dados é uma lista de seleção** nativa (`<select>`) que navega pelo endereço (peça `SeletorDeFiltro`); abas, alternadores de visão e escolhas de formulário não mudam. `FiltroEmFolha` e as pílulas de filtro saem.
2. **Faixas de controles ocupam a largura da área** (sai o `lg:max-w-xl` das abas de área); **um só `NavegacaoDeMes`** na Agenda e no Resultado do mês; **ícone do WhatsApp** nas tabelas e botão com texto onde há espaço; **folha de ações** sempre centralizada e em sanfona nativa (`<details name>`); **Usuários** com linha enxuta e ações só no painel; **um só "Gerenciar"** em Estudos com seletor Estudos | Trilhas.
3. **Símbolos de texto viram ícones** no traço do app (`cruz`, `estrela`, `whatsapp` novos), sem nunca depender só do símbolo.
4. **Relatórios no computador**: faixa única de cartões (colunas por largura, sem órfãos), `EnvelopeDeTabela` comum, Pendências e Disponibilidade lado a lado; celular e impressão intocados.
5. **Modo escuro**: um segundo conjunto de valores para os mesmos tokens, ligado por `data-tema` no `<html>`; escolha **Claro (padrão) / Escuro / Automático** guardada **só no aparelho** (`localStorage`), aplicada por script em linha antes do primeiro quadro; `@media screen` mantém a impressão clara; contraste do escuro conferido pelo mesmo teste do claro; cores fixas (`text-white`, `bg-white`, véu) trocadas por tokens; moldura nas fotos.

## Consequências

- Os filtros passam a exigir JavaScript (antes eram links); o app já depende dele em formulários e na navegação.
- A sanfona nativa `details[name]` não existe em navegadores antigos (Safari < 17.2, Firefox < 130): lá as seções ficam independentes.
- O tema não vai para a conta nem para a cópia dos dados: outro aparelho começa em Claro. A barra do aparelho (`themeColor`) não segue a escolha.
- `bg-white` continua só na logo (que precisa de fundo claro). O botão do Google mantém as cores da marca no desenho e o fundo do botão segue o tema; as fotos recebem a classe `moldura-de-foto` no próprio `<img>` (e não um componente). Lista fixa de exceções no teste de varredura.
- Nenhuma migração e nenhuma permissão mudam; nada novo em `registro.ts`.

## Alternativas descartadas

- Listbox/popover próprio para filtros: mais código e risco de acessibilidade que o `<select>` nativo.
- Tema por cookie ou na conta: expõe ao servidor um dado sem necessidade e muda o cache; o pedido é "guardado no aparelho".
- Tema escuro por inversão de cores (`filter: invert`): não garante contraste e estraga fotos.
- Logotipo oficial colorido do WhatsApp: marca registrada, fora dos tokens, quebra o escuro; usa-se glifo próprio no traço do app.
