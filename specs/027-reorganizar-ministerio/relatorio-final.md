# Relatório final — 027 Reorganizar o ministério

Data: 2026-12-13. Sem mudança de banco, de permissão ou de dependência.

## O que foi entregue

- Ministério em três abas: **Escalas** (raiz), **Equipe** (`/equipe`) e **Ajustes** (`/ajustes`, só gestão). Resultado do mês em `/resultado?visao=conferencia|relatorio|limitacoes`.
- Um só "Nova escala" (com geração oferece "Montar à mão" ou "Gerar a partir da disponibilidade"; a consulta aberta mais recente já vem escolhida).
- Painel da pessoa na Equipe (aptidões, papel e contato, grupo familiar, dependências, exceções, selo de sexo, remover); aviso de "sem sexo informado" com filtro.
- Endereços antigos redirecionam (307) em `next.config.ts`; telas, componentes e e2e antigos removidos ou reescritos; ADR 0037 e docs atualizados.
- Ajustes durante os testes: o painel fica aberto enquanto a lista de pessoas não muda de verdade (erro e sucesso ficam visíveis); WhatsApp na coluna Contato da tabela; nomes acessíveis de "Remover exceção" corrigidos (axe).

## Verificação

| Verificação | Resultado |
|---|---|
| `npm run typecheck`, `npm run lint` | passam, sem avisos |
| `npm test` (unitários) | 173 arquivos, 1822 testes, todos passam (inclui `ministerio-organizacao`, `ministerio-vocabulario` e o mapa de áreas) |
| `npm run test:e2e` (build de produção) | 1ª rodada: 621 passaram, 34 falharam; depois de corrigir os testes e dois ajustes de código, as 2 rodadas parciais seguintes passaram, exceto os itens abaixo |
| `npm run test:integracao` | 6 falhas (avisos fixados/públicos e `seguranca-api`), em testes que não tocam no que mudou |
| `npm run test:db` | 177 e 178 (instalação: contadores e relatório) falham; nenhuma migração foi alterada |

### Rodada em banco novo (`supabase db reset`, 2026-12-13)

- `test:db`: passa (178 arquivos, 4247 testes). As falhas de 177/178 eram do banco sujo.
- `test:e2e:completo`: 650 passaram, 5 falharam. Uma era desta feature e foi corrigida (axe `label-content-name-mismatch` no botão da tabela da Equipe: o texto visível passou de "Gerenciar" para "Ações"); depois disso `acessibilidade.computador` passa.
- Ainda falham, sem relação com a feature: `aprovacao` e `cadastro-completo` (a fila de aprovações mostra só 10 cartões e o banco já tem pendentes de outros testes), `notificacoes` (lista por dia, "Ontem") e `notificacoes-preferencias` (seção "Gestão").
- `test:integracao`: 4 falhas em `avisos-publicos-api` (lista dos 4 públicos), sem relação com o ministério.

### Não verificado

- Conferência visual a 360, 1280 e 1920 px, teclado e zoom de 200%: só pelos testes (axe, sem rolagem lateral, foco).
- `quickstart.md` de ponta a ponta.
- Linha de base de lint e testes antes das mudanças não foi registrada.
