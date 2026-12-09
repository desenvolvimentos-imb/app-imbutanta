# Pesquisa e Decisões: Trilhas de Estudo

Cada decisão segue o padrão já provado pela 010 (estudos), 011 (quiz) e 017 (progresso). Nada de dependência ou serviço novo.

## D1. Duas tabelas de **conteúdo**, nenhuma de pessoas
- **Decisão**: `trilhas` (nome, descrição, escopo, situação, marca "Comece por aqui", `versao`, datas) e `passos_trilha` (trilha, estudo, posição, observação). **Nenhuma coluna de pessoa**: sem `criado_por`, sem inscrição, sem lista.
- **Por quê**: RF-029/030. Trilha é conteúdo da igreja; o progresso é derivado. Sem dado pessoal novo, `meus_dados()` e a página de privacidade quase não mudam (só uma frase).
- **Alternativas**: tabela de "pessoa segue trilha" (descartada: informação sensível de fé); `criado_por` como nos estudos (descartada: obrigaria classificar e expor autoria sem necessidade).

## D2. Quem lê e quem gerencia: reaproveitar funções dos estudos
- **Decisão**: `pode_gerir_estudo(ministerio)` decide quem gerencia (administrador; líder do ministério; geral só administrador). Ler: `publicado` — geral para qualquer conta aprovada, de ministério para participantes e administradores; `rascunho` e `arquivado` — só quem gerencia. Função nova `pode_ler_trilha(ministerio, situacao)`.
- **Por quê**: "as mesmas pessoas que gerenciam estudos do mesmo escopo" (spec). Uma regra única no banco; a tela só esconde.

## D3. A regra de escopo (nenhum passo invisível) é do banco
- **Decisão**: `salvar_trilha` recusa estudo que não cabe (trilha da igreja: só `ministerio_id is null`; de ministério: nulo ou o mesmo ministério). Como o escopo de estudo e de trilha **não muda depois de criado**, todo passo de uma trilha é legível por quem lê a trilha, e a visão só filtra pela situação do estudo.
- **Por quê**: RF-002. Com a RLS de `estudos` por baixo, mesmo um erro de dados nunca vaza título (R2).
- **Consequência para totais**: o conjunto de passos disponíveis é **o mesmo para todas as pessoas com acesso** (publicados da trilha). Isso torna "quem concluiu" uma contagem simples e barata.

## D4. Progresso derivado por visões `security_invoker` (sem copiar acesso)
- **Decisão**: `trilhas_leitura` (trilha + `disponiveis` + `concluidos` da própria pessoa), `passos_trilha_leitura` (passos com título e `concluido_em` da pessoa, só estudos publicados) e `passos_trilha_gestao` (todos os passos, com a situação do estudo). Todas `security_invoker`: a RLS de `estudos`, `trilhas`, `passos_trilha` e `conclusoes_estudo` vale com a identidade de quem consulta.
- **Por quê**: igual à 017 (`estudos_com_progresso`). Estudo em rascunho/arquivado/ministério perdido some sozinho; sair e voltar do ministério restaura o progresso porque nada é apagado. Nenhum conteúdo de estudo é lido (RF-035).
- **Alternativas**: contador materializado (descartado: dado a mais, mesma razão do ADR 0026).

## D5. Aviso na página do estudo
- **Decisão**: função `trilhas_do_estudo(p_estudo)` (`security invoker`, `stable`) devolve, para cada trilha publicada que a pessoa lê e que contém o estudo: id, nome, posição entre os passos **disponíveis**, total disponível e o próximo passo (id e título) — tudo calculado com `row_number()`/`lead()` sobre a visão de leitura. Uma chamada só.
- **Por quê**: "passo 3 de 6" tem de contar só os disponíveis (RF-019). Estudos fora do alcance nunca aparecem (D4).

## D6. Edição segura e atômica
- **Decisão**: `salvar_trilha(p_id, p_ministerio, p_nome, p_descricao, p_passos jsonb, p_versao)` cria ou substitui **tudo** (dados e passos) numa transação, trava a linha (`exigir_gestor_trilha`, `for update`) e compara `p_versao` com `trilhas.versao`: diferente → erro `conflito_versao`; igual → grava e soma 1. Estados (`publicar`, `arquivar`, `reativar`, `excluir`) também exigem a versão vista pela tela e a somam.
- **Por quê**: RF-010. O erro é tratado pela tela **sem limpar o formulário** (o texto fica no estado do cliente; link "Ver a versão atual" abre em outra aba).
- **Alternativa**: `atualizado_em` como token (descartada: versão inteira é mais simples de comparar e testar).
- **Regras de conteúdo no banco** (a tela só espelha em `limites.ts`): nome 1–80 sem ser só espaços; descrição até 300; observação até 200; 1–30 passos para trilha **publicada** (rascunho pode ter 0 enquanto monta); estudo repetido recusado; estudo **novo** no passo precisa estar publicado; estudo já passo pode ficar mesmo que tenha voltado a rascunho (para a pessoa poder reordenar e retirá-lo); até **20 trilhas por escopo** (todas as situações).

## D7. Publicar, arquivar, "Comece por aqui"
- **Decisão**: `publicar_trilha` confere nome, ≥ 1 passo e todos os estudos publicados e diz qual falhou (`nome_vazio`, `sem_passos`, `passo_nao_publicado` com os títulos). `arquivar_trilha` (de publicada) limpa a marca; `reativar_trilha` volta a publicada; `excluir_trilha` apaga trilha e passos (estudos e conclusões intactos: os `on delete cascade` vão de estudo → passo, nunca o contrário). `marcar_comece_por_aqui(p_trilha, p_marcar)`: só administrador, só trilha da igreja **publicada**; índice único parcial garante **uma** marca; marcar outra move a marca na mesma transação.
- **Por quê**: RF-007, RF-009, RF-022.

## D8. "Comece por aqui" e dispensar só no aparelho
- **Decisão**: o servidor entrega o cartão (trilha marcada, `disponiveis`, `concluidos`) só quando `disponiveis > 0` e `concluidos < disponiveis`. O cartão é um componente de cliente que compara a **assinatura** `id:versao` com `localStorage["trilha-dispensada"]`; "Dispensar" grava a assinatura. Nada vai ao servidor.
- **Por quê**: RF-024. Mudar a trilha soma a versão e o cartão volta. O cartão só aparece depois da hidratação (evita piscar para quem já dispensou).
- **Limite honesto**: limpar os dados do navegador traz o cartão de volta (casos limite da spec).

## D9. Totais da liderança
- **Decisão**: `totais_conclusao_trilha(p_trilha)` (`security definer`, só quem gerencia a trilha, sem trava): pessoas "com acesso" como na 017 (aprovadas; geral: todas; ministério: participantes e administradores) e "concluíram" = quem tem conclusão em **todos** os passos publicados da trilha (e há ≥ 1). Menos de `limiar_totais_conclusao()` (5) com acesso → só `{"suficiente": false}`. Trilha não publicada → `{"indisponivel": true}` (arquivada não entra em totais).
- **Por quê**: RF-025 a RF-028; mesmo limiar e mesmo desenho da 017. Nenhuma função devolve quem.
- **Risco R3 (dedução)** é o mesmo da 017 e aceito da mesma forma.

## D10. Telas e navegação
- **Decisão**: aba **Trilhas** na área Estudos (`/estudos/trilhas`, `/estudos/trilhas/[id]`); gestão em `/estudos/trilhas/gerenciar` (lista com estado e totais), `.../novo`, `.../[id]` (editor, passos, estados, totais), `.../[id]/previa`. Atalho "Gerenciar trilhas" nas ações da área. Segmentos estáticos vencem o `[id]` dinâmico (como `meu-progresso`). Do início: atalho "Estudos" → aba "Trilhas" → trilha = **3 toques**; cartão → trilha = **1 toque**.
- **Ordenar**: botões "Subir" e "Descer" (função pura `ordem.ts`), com foco que acompanha o item movido e anúncio por `aria-live`.
- **Escolher estudos**: lista dos publicados que cabem no escopo (título, sem conteúdo), com busca no cliente; até 30 passos.

## D11. Privacidade e registro
- **Decisão**: `registro.ts` classifica `trilhas` e `passos_trilha` como **conteúdo da igreja** (sem dado pessoal); um teste automático confirma que nenhuma tabela nova tem coluna de pessoa e que nenhum objeto liga `trilhas` a `perfis`. `meus_dados()` **não muda**. A página de privacidade ganha uma frase.
- **Por quê**: RF-029 a RF-031.

## D12. Testes e CI
- **Decisão**: nova área `trilhas` no `.github/mapa-de-areas.json` (código e e2e), `obrigatoria: false`; pgTAP 154 a 160; integração; e2e enxutos (a maior parte da prova está no banco, ADR 0027). A área `estudos` e a `inicio` continuam rodando quando seus arquivos mudam.
