# Quickstart: validar o Quiz com Imagens

Pré-requisitos: Supabase local no ar (`npx supabase start`), `.env.local` do projeto, dados de teste fictícios (`npx supabase db reset` aplica o `seed.sql`).

## 1. Banco
```bash
npx supabase test db
```
Esperado: todos os arquivos pgTAP passam, inclusive `142` a `147` (imagens do quiz); `106` a `114` seguem passando sem alteração.

## 2. Unitários e integração
```bash
npm run test:unit
npm run test:integration
```
Esperado: verdes; `limites-quiz` confere os números do banco; `registro-dados-pessoais` confere as 2 tabelas novas.

## 3. Ponta a ponta (celular emulado)
```bash
npx playwright test tests/e2e/quiz-imagens-*.spec.ts
```
Cenários: acrescentar imagem à pergunta e à alternativa com descrição; recusa sem descrição e de arquivo inválido; trocar e remover; prévia com imagens sem contar tentativa; publicar; responder com imagem lenta e com imagem quebrada ("Tentar de novo"); ampliar e fechar sem perder a resposta, no toque e no teclado; resultado com imagens e correta por texto e símbolo; acesso negado (404 idêntico) a rascunho, outro ministério e visitante; quiz antigo inalterado; axe.

## 4. Conferência manual rápida (5 min)
1. Entrar como líder fictício, abrir **Estudos → gerenciar → Quiz** de um estudo em rascunho.
2. Em uma pergunta, **Adicionar imagem** (use uma imagem fictícia), escreva a descrição, **Salvar**.
3. Abrir a **prévia**: a imagem aparece como o leitor verá; nenhuma tentativa é contada.
4. **Publicar**; entrar como participante, abrir o quiz: texto primeiro, imagem depois; tocar na imagem amplia e fechar volta à pergunta com a alternativa marcada.
5. Voltar o quiz a rascunho: o endereço da imagem passa a responder como inexistente para o participante.
