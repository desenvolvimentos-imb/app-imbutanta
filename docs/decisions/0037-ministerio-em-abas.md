# 0037 — Ministério em três abas: Escalas, Equipe e Ajustes

- **Data**: 2026-12-16
- **Situação**: Aceita
- **Origem**: funcionalidade 027 ([spec](../../specs/027-reorganizar-ministerio/spec.md))

## Contexto

A página do ministério misturava escalas, pedidos, participantes e administração; o Louvor tinha um painel próprio com três nomes ("Louvor", "Escalas automáticas", "Gerar escalas"); e a mesma pessoa era editada em quatro telas (Participantes, Funções e aptidões, Cadastros de apoio, grupos e dependências).

## Decisão

1. **Três abas** (máximo da constituição): **Escalas** (a raiz `/ministerios/[id]`), **Equipe** (`/equipe`) e **Ajustes** (`/ajustes`, só líder e administrador). Participante comum vê Escalas e Equipe, em leitura.
2. **Uma pessoa, um lugar**: na Equipe, tocar na pessoa abre o painel com aptidões, papel e contato, grupo familiar, dependências, exceções de acúmulo, selo de sexo informado e remover. As seções do Louvor só aparecem em ministério com geração.
3. **Um só "Nova escala"**: sem geração vai direto à montagem à mão; com geração oferece "Montar à mão" ou "Gerar a partir da disponibilidade". A consulta aberta mais recente já vem escolhida.
4. **Resultado do mês** (`/resultado?visao=conferencia|relatorio|limitacoes`) reúne as três telas de conferência. "Escalas automáticas" sai da interface.
5. **Sem mudança de banco nem de permissão**: o banco continua decidindo. Nome e descrição só o administrador edita (o líder os vê em leitura).
6. **Endereços antigos** (`/escalas`, `/funcoes`, `/louvor`, `/louvor/cadastros`, `/louvor/conferencia|relatorio|limitacoes`) redirecionam (307) em `next.config.ts`, mantendo a query. `escalas/nova`, `escalas/[id]`, `disponibilidade/**`, `louvor/gerar` e `louvor/regras/**` ficam onde estão.

## Alternativas descartadas

- Manter o painel do Louvor e só renomear: deixaria duas portas para a mesma coisa.
- Quatro abas (Resultado à parte): estoura o limite de três.
