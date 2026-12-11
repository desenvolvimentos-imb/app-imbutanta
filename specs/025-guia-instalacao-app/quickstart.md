# Guia de Validação Rápida: Guia de Instalação do App

Pré-requisitos: `npx supabase start` e `npm run dev` (veja o README). Para o contador, entre como uma conta de teste; para o cartão de Relatórios, como administrador do `seed.sql`.

## 1. Detecção e guias (sem navegador de verdade)

```bash
npx vitest run tests/unit/instalacao-detectar.test.ts tests/unit/instalacao-guias.test.ts tests/unit/instalacao-estado.test.ts
```

Esperado: todos os textos de navegador da lista dão a combinação certa; todo par aceito tem guia; a regra de 30 dias e de "nunca mais" passa.

## 2. Convite e guia no celular emulado

No Playwright (ou nas ferramentas do navegador, em modo celular com o texto de iPhone/Safari): entrar, ver o cartão no Início, tocar em "Ver como instalar" e conferir o título "Instalar no iPhone, pelo Safari". Repetir com Android/Chrome (botão "Instalar agora" só quando o navegador ofereceu), com o texto do Instagram (primeiro "Abrir no navegador") e com um texto desconhecido (guia genérico e "Não é o meu aparelho?").

```bash
npx playwright test tests/e2e/instalacao-
```

## 3. Confirmação

Simular tela cheia (`matchMedia` do modo `standalone`): a mensagem "Pronto! O app está instalado neste aparelho" aparece **uma vez**; depois, o cartão e o guia dizem "Instalado neste aparelho".

## 4. Computador

Abrir `/instalar` no computador: explicação curta, nenhum botão de instalar; Início sem cartão.

## 5. Contadores e Relatórios

```bash
npx supabase db reset && npm run test:db
npx vitest run --config vitest.integration.config.mts tests/integration/instalacao-
```

Esperado: valores fora do previsto recusados, teto respeitado, só administrador lê. Em `/relatorios` como administrador: cartão "Instalação do app" com os totais; como líder: sem o cartão.

## 6. Privacidade

`npx vitest run --config vitest.integration.config.mts tests/integration/registro-dados-pessoais.test.ts` passa; a página `/privacidade` cita os contadores anônimos.

Contratos: [banco-rpc.md](contracts/banco-rpc.md) · [rotas-e-telas.md](contracts/rotas-e-telas.md) · [data-model.md](data-model.md).
