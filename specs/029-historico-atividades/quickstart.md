# Guia de validação: Histórico de atividades

Pré-requisitos: `npx supabase start`, `npx supabase db reset`, `npm install`. Contas de teste do `seed.sql`: administrador, uma líder do ministério A, uma líder do ministério B, um participante.

## 1. Banco

```bash
npm run test:db
```
Esperado: testes `179…18x_historico_*` passam (imutabilidade, autor/papel/hora, atomicidade, ocultar sensíveis, lote e cascata, acesso, cursor, anonimização, limpeza, `meus_dados`).

## 2. Integração (API)

```bash
npm run test:integracao -- historico
```
Esperado: sabotagens da [matriz](contracts/matriz-permissoes.md) falham como devem; `historico-cobertura` confere o catálogo.

## 3. Cenário de ponta a ponta (manual ou e2e)

1. Entre como participante, **exclua um estudo** (ou peça a uma líder). Entre como administrador: **Menu → Histórico de atividades** mostra "<nome> excluiu o estudo '<título>'", hoje, com hora.
2. Toque na linha: o detalhe mostra os dados básicos do estudo excluído.
3. Edite o título e o texto de um estudo: o detalhe mostra título antes/depois e "alterou o texto".
4. Altere o telefone de um perfil: aparece só "alterou o telefone".
5. Reaja a um evento e marque um estudo como concluído: **nada** novo no histórico.
6. Gere uma escala: **um** registro resumido ("gerou a escala de ...: N vagas").
7. Entre como a líder A: só aparecem atividades do ministério A; abra o endereço de uma atividade do ministério B: "não existe".
8. Como administrador, filtre por área e pessoa, baixe a planilha: as linhas batem e aparece "baixou a planilha do histórico".
9. Em "Meus dados", a cópia traz as atividades da pessoa.
10. Exclua uma conta de teste: o autor passa a "Conta excluída".

## 4. Telas

```bash
npm run test:e2e
```
Esperado: e2e do histórico em celular (360 px) e computador (1280 px), tema claro e escuro, sem rolagem horizontal.

## 5. Verificação de cobertura

Crie localmente uma tabela de teste sem classificá-la: `npm run test:integracao -- historico-cobertura` deve **falhar** apontando a tabela; classifique e ele passa.
