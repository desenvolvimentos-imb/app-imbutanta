# Pesquisa e Decisões: Relatórios para a Liderança (020)

## D1. Só funções de leitura, sem tabela de relatório
**Decisão**: relatórios são funções SQL `security definer` que agregam os dados existentes e devolvem `jsonb`/linhas; a porta é `exigir_acesso_relatorio(p_ministerio)` (nulo = visão geral, só administrador).
**Por quê**: custo zero, nada guardado, sempre atual, mesmo padrão das 017 e 019. **Alternativas**: visão materializada (dados velhos, mais coisa a manter); calcular no Next com `select` e RLS (várias idas ao banco e a regra de acesso na aplicação, contra a regra "acesso vive no banco").

## D2. Saídas do ministério: tabela anônima
**Fato**: `remover_participante` e a exclusão de conta **apagam** a linha de `participacoes_ministerio`; não há histórico de saídas. A descrição pede "novas saídas no período" e também "não guardar nada novo".
**Decisão**: `saidas_ministerio(id, ministerio_id, saiu_em date)` com gatilho `after delete` em `participacoes_ministerio`. **Sem `perfil_id`, sem papel, sem nome**: é um contador de eventos, não dado de pessoa. RLS fechada; só as funções `relatorio_*` leem. Conta desde a ativação; a tela e a planilha dizem "contadas desde a ativação dos relatórios".
**Por quê**: é a única forma de atender o pedido sem identificar ninguém. **Alternativas**: omitir saídas (perde item pedido); guardar quem saiu (dado pessoal novo, rejeitado); inferir de `perfis` apagados (impossível). **Ponto para o ADR 0029** por ser a exceção a "nada novo".

## D3. Períodos
**Decisão**: o servidor converte "Este mês", "Mês passado", "Últimos 3 meses" (mês atual e os dois anteriores) e "Personalizado" em `(de, ate)` com `date` no fuso `America/Sao_Paulo` (`hoje_sp()` equivalente em TypeScript); o banco revalida `de <= ate` e `ate - de <= 366 dias`.
**Por quê**: cálculo único e testável; limite aplicado também a quem chama a API direto. **Alternativas**: períodos calculados no navegador (fuso do aparelho diverge).

## D4. Resumo primeiro, detalhes depois, sem recarregar
**Decisão**: página servidor entrega só o casco (filtros e esqueleto) e os escopos permitidos; o componente cliente chama `GET /relatorios/dados?bloco=resumo` e depois `bloco=detalhes`, cada um chamando a função correspondente. Cada pedido recebe um número crescente; resposta de pedido antigo é descartada. Falha mantém os números anteriores e mostra "Tentar de novo".
**Por quê**: cumpre "abre rápido", "mantém o que estava" e "último pedido vale". **Alternativas**: Server Actions (executam em fila e não são GET, ruim para repetir e cancelar); Suspense com `searchParams` (recarrega a navegação a cada filtro).

## D5. Equilíbrio das escalas isolado
**Decisão**: `relatorio_equilibrio(p_ministerio, p_de, p_ate)` só aceita ministério (não aceita nulo), devolve `nome` e `vezes`, ordenada por `lower(unaccent(nome))`; nenhuma coluna de resposta, falta ou ordem por quantidade. Conta escalas **publicadas** em que a pessoa aparece em alguma vaga no período; pessoas do ministério sem escala aparecem com 0. O módulo `csv.ts` e a impressão **não importam** a consulta; teste unitário lê os imports.
**Por quê**: a separação é a garantia estrutural de que nada nominal sai do app. **Alternativas**: um relatório único com nomes marcados para ocultar na saída (um erro de renderização vazaria).

## D6. Estudos, trilhas e quiz: reaproveitar
**Decisão**: `relatorio_estudos(p_ministerio)` percorre os estudos e trilhas **publicados** do ministério e chama `totais_conclusao_estudo`, `totais_conclusao_trilha` e `resumo_quiz`. O quiz só mostra números quando o estudo também tem 5 ou mais pessoas com acesso (a regra do `resumo_quiz` é 3 respondentes; a spec pede o limiar de 5, então soma-se os dois). As funções reaproveitadas travam a linha do estudo, então `relatorio_estudos` é **volátil** (não `stable`).
**Por quê**: uma única fonte do limiar e do "quem tem acesso". **Alternativas**: copiar as contas (duas regras que podem divergir). Estudos da **igreja** não entram em relatório de ministério (a igreja é dos administradores); a visão geral não lista estudos.

## D7. Escolha lembrada
**Decisão**: `localStorage` com a chave `imbutanta:relatorios:escolha` guarda `{escopo, periodo, de, ate}`; ao abrir, valida contra os escopos que a página servidor entregou; se não for permitido, ignora (RF-022, perda de liderança).
**Por quê**: "só no aparelho"; nada no servidor.

## D8. Gráficos
**Decisão**: barras horizontais em CSS (`BarraPercentual`) com `role="img"` e texto, **sempre ao lado** do número e da tabela; sem biblioteca. **Alternativa**: Recharts/Chart.js (peso e dependência nova, sem ADR).

## D9. Privacidade
`saidas_ministerio` entra em `registro.ts` como **conteúdo/operacional sem pessoa** com a justificativa; `meus_dados()` fica igual; a página de privacidade ganha duas frases (finalidade do equilíbrio; relatórios não guardam quem consultou). Nada em log de aplicação: as rotas não registram escopo, pessoa ou período.

## D10. Navegação
**Decisão**: item "Relatórios" em `ITENS_DO_MENU` (`quem: "decide"`), rota `/relatorios` em `ROTAS` (área `null`, pai `/inicio`) e **sem** regra em `REGRAS_DE_ROTA`: a página chama `notFound()` para quem não decide, igual a uma página inexistente (RF-002). As funções do banco recusam do mesmo jeito.
**Por quê**: "mesmo caminho dos demais itens de gestão" (Pedidos e aprovações, Usuários); 2 toques desde o início.

## D11. CSV e impressão
**Decisão**: `GET /relatorios/planilha` monta o CSV com `csv.ts` a partir de `relatorio_resumo`, `relatorio_pendencias` (só data, evento e contagens), `relatorio_disponibilidade`, `relatorio_estudos` e `relatorio_visao_geral`; UTF-8 com BOM, separador `;` (Excel pt-BR), células que começam com `=`, `+`, `-`, `@` recebem aspa simples (injeção de fórmula). `/relatorios/imprimir` é página servidor com `@media print` e botão "Imprimir" (`window.print()`), mesmas funções, **sem** equilíbrio.
