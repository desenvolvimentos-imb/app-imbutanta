# Contrato: rotas e telas — Trilhas de Estudo

| Rota | Quem | O que mostra |
|---|---|---|
| `/estudos/trilhas` | conta aprovada | Aba **Trilhas**: trilhas publicadas que a pessoa lê, com nome, descrição curta, "N passos" e "X de Y" (texto + símbolo + barra com texto equivalente); vazio explicado |
| `/estudos/trilhas/[id]` | quem lê a trilha | Barra de progresso e passos disponíveis lado a lado no computador; passos na ordem com título (link para o estudo), "Concluído" e observação; botão **Continuar**; "Trilha concluída" acolhedora; "N passos disponíveis"; "sem passos disponíveis" no lugar de "0 de 0". Trilha inexistente ou ilegível: página "não encontrada" sem revelar nada |
| `/estudos/trilhas/gerenciar` | administrador e líder | Lista do que gerencia (todas as situações), com estado, passos, totais e a marca; botão "Nova trilha"; mostra os limites ("até 30 passos por trilha; 20 trilhas por escopo") |
| `/estudos/trilhas/gerenciar/novo` | administrador e líder | Formulário: escopo, nome, descrição, escolher estudos, subir/descer/remover, observação |
| `/estudos/trilhas/gerenciar/[id]` | gestor da trilha | Mesmo formulário preenchido; estados (publicar, arquivar, reativar, excluir com confirmação); "Comece por aqui" (só administrador, só trilha da igreja publicada); totais; passos indisponíveis marcados; aviso ao retirar passo de trilha publicada; aviso de conflito sem perder o texto |
| `/estudos/trilhas/gerenciar/[id]/previa` | gestor da trilha | A trilha exatamente como o leitor verá (mesmo componente), sem publicar |
| `/estudos/[id]` (existente) | quem lê o estudo | Acrescenta o aviso discreto "Faz parte da trilha X (passo 3 de 6)" com o link do próximo passo; várias trilhas listadas; nunca esconde o conteúdo |
| `/inicio` (existente) | conta aprovada | Cartão **Comece por aqui** (progresso, **Continuar**, **Dispensar**) |
| `/privacidade` (existente) | todos | Uma frase nova sobre o progresso nas trilhas |

**Server Actions** (`src/app/(app)/estudos/trilhas/acoes.ts`): `salvarTrilha`, `publicarTrilha`, `arquivarTrilha`, `reativarTrilha`, `excluirTrilha`, `marcarComecePorAqui`. Devolvem `ResultadoAcao` (nunca lançam); validam a forma, repassam ao banco e traduzem o erro; revalidam `/estudos/trilhas`, `/estudos/trilhas/gerenciar`, `/estudos/[id]` e `/inicio`.

**Navegação** (`src/lib/navegacao/definicao.ts`): aba "Trilhas" em `ABAS.estudos`; ação "Gerenciar trilhas" (quem decide) em `ACOES_DA_AREA.estudos`; rotas no mapa com `pai` coerente; permissões de rota em `permissoes.ts` (gerenciar: quem decide).
