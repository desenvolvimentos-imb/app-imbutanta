# ADR 0045: No celular, o conteúdo vem primeiro

**Situação**: aceita (27/12/2026). **Origem**: revisão de design das telas, depois da feature 031.

## Contexto

Cada funcionalidade acrescentava um bloco no topo de telas já prontas. No celular, Agenda e Estudos mostravam mais controles que conteúdo, o
botão flutuante cobria o primeiro item e o Início repetia o estudo em dois cartões.

## Decisão

1. **Sem botão flutuante.** No celular, "Gerenciar" é um link no fim da lista (`RodapeDaArea`) e "Novo …" fica dentro da tela de gestão. No
   computador os dois continuam na linha do título.
2. **Listas em linhas** num cartão só (agenda, estudos no celular, avisos e eventos do Início, histórico, cultos). Avisos continuam em cartões,
   porque a prévia do texto é o conteúdo.
3. **Busca e filtros numa linha**, com os filtros recolhidos atrás de "Filtros" no celular (`BuscaComFiltros`), sempre abertos a partir de 1024 px.
4. **Textos explicativos depois do conteúdo** (Meu progresso, Trilhas, Histórico, Relatórios).
5. **Início em duas colunas fixas** no computador e **um cartão de estudo só**: a trilha "Comece por aqui" ou o resumo.
6. **O resumo de progresso sai da lista de Estudos** (a feature 017 o punha no topo): ele tem aba própria, "Meu progresso", e continua no Início.

## Consequências

- Criar um evento, aviso ou estudo pelo celular passa a exigir um toque a mais.
- A regra entrou na constituição (princípio I, versão 1.6.0), para o Spec Kit conferir em cada plano.
