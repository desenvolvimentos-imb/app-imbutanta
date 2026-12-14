# Contrato do modo escuro

## Armazenamento e aplicação

- Chave: `localStorage["im-butanta:tema"]` ∈ {`claro`, `escuro`, `automatico`}; ausente ou inválida = `claro`.
- `<html lang="pt-BR" data-tema="claro" suppressHydrationWarning>`; o script em linha do `<head>` (texto de `src/lib/tema/script.ts`) roda antes da primeira pintura e define `data-tema` como `claro` ou `escuro`:
  1. lê a escolha (com `try/catch`);
  2. `automatico` → `matchMedia("(prefers-color-scheme: dark)").matches ? "escuro" : "claro"`;
  3. `claro`/`escuro` → o próprio valor; qualquer outra coisa → `claro`.
- `AplicarTema` (cliente, no layout) registra o ouvinte de `matchMedia` só enquanto a escolha for `automatico` e reaplica `data-tema` quando o aparelho muda.
- `SeletorDeTema` (Conta → "Aparência") grava a escolha e aplica na hora, sem recarregar. Três opções "Claro", "Escuro", "Automático (segue o aparelho)", em radio (`Opcao`).
- Regras puras em `src/lib/tema/escolha.ts`: `lerEscolha(valor: unknown): Escolha`, `resolver(escolha, aparelhoEscuro): "claro" | "escuro"`.

## CSS

- `globals.css`: o claro continua em `@theme` e `:root`. O escuro vive em `@media screen { html[data-tema="escuro"] { color-scheme: dark; --color-…: … } }` (a impressão fica sempre clara).
- Mesmos nomes de token nos dois temas. Tokens novos, definidos nos dois: `na-marca`, `veu`, `superficie-foto`.
- Proposta inicial de valores do escuro em [research.md](../research.md) D12; o valor final é o que passa em `tests/unit/tokens-contraste.test.ts` (que lê o bloco escuro por marcador `/* tema-escuro:inicio */ … /* tema-escuro:fim */` e valida a mesma tabela de pares do claro).

## Regras de troca de cor (varredura)

- Proibido fora das exceções: `text-white`, `bg-white`, `text-black`, `bg-black`, hexadecimais soltos em `src/` (já havia `sem-cores-antigas`; passa a cobrir estes).
- Exceções (lista fixa no teste): `LogoIgreja` (quadro branco), `BotaoGoogle` (as quatro cores da marca Google no desenho; o fundo do botão segue o tema, como qualquer botão secundário, e fica legível), `src/app/(impressao)`, `ImpressaoRelatorio`, `lib/meus-dados/arquivo-leitura.ts`, `lib/avisos/imagem.ts` (canvas), `app/layout.tsx` e `app/manifest.ts` (`themeColor`, `background_color`).
- Texto sobre `bg-marca` usa `text-na-marca`; véu atrás de diálogo usa `bg-veu`; fundos de diálogo e campo usam `bg-superficie`.

## O que não muda com o tema

Impressão, cópia dos dados pessoais, ícone do app instalado (`public/icons`), `manifest`, e-mails do Supabase. `viewport.themeColor` fica na cor da marca.
