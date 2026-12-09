# Quickstart: validar a Conclusão e o Progresso dos Estudos

Pré-requisitos: Supabase local no ar (`npx supabase start`), `.env.local` do projeto, dados de teste fictícios (`npx supabase db reset` aplica o `seed.sql`).

## 1. Banco
```bash
npm run test:db
```
Esperado: todos os arquivos pgTAP passam, inclusive `147` a `153` (conclusões); os anteriores seguem passando sem alteração.

## 2. Unitários e integração
```bash
npm test
npm run test:integracao
```
Esperado: verdes; `registro-dados-pessoais` confere a tabela nova; os testes de progresso conferem o texto do resumo, a ordem e a concorrência.

## 3. Ponta a ponta (celular emulado)
```bash
npx playwright test tests/e2e/progresso-*.spec.ts
```
Cenários: marcar e desmarcar (data e botão), toque duplo, falha de rede (erro e estado anterior), estudo editado depois de concluir, filtro Todos/Não concluídos/Concluídos, resumo "X de Y" com barra e texto, Meu progresso (ordem e "Carregar mais"), Continuar, sem estudos e sem conclusão, saída e volta ao ministério, totais da liderança (≥ 5 e < 5), Limpar meu progresso com confirmação, Meus dados e cópia, axe e só teclado.

## 4. Conferência manual rápida (5 min)
1. Entrar como participante fictício, abrir um estudo e rolar até o fim: aparece **Marcar como concluído** antes do quiz.
2. Tocar: o botão mostra "Salvando…" e depois "Concluído em {data}" e **Desmarcar conclusão**; recarregar mantém o estado.
3. Abrir **Estudos**: marca "✓ Concluído" no item, resumo "1 de N concluídos" com barra; filtrar por **Concluídos**.
4. Abrir **Meu progresso** (pelo card da tela inicial): não concluídos primeiro, depois concluídos; **Continuar** abre o estudo mais recente não concluído.
5. Entrar como líder do ministério: **Estudos → gerenciar → estudo** mostra "X de Y concluíram" (ou "poucas pessoas para exibir totais") e nenhum nome.
6. Em **Meus dados**, a seção "Estudos concluídos" lista título e data; **Limpar meu progresso** pede confirmação e zera tudo.
