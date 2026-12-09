# Pesquisa e Decisões: Conclusão e Progresso dos Estudos

Cada decisão: o que, por quê, alternativas descartadas.

## D1 — Onde e como a conclusão é guardada
**Decisão**: tabela `conclusoes_estudo(estudo_id → estudos on delete cascade, pessoa_id → perfis on delete cascade, concluido_em timestamptz default now(), primary key (estudo_id, pessoa_id))`. RLS ligada, política de leitura `pessoa_id = auth.uid()`, **nenhuma** permissão de escrita.
**Por quê**: é o desenho das tentativas do quiz (011): só a dona lê, a conta excluída leva os dados (RF-016), o estudo excluído leva as conclusões (RF-014), e a chave composta dá "no máximo uma por estudo" (RF-004) sem código.
**Alternativas**: coluna/array no perfil (inconsultável e sem cascata do estudo); guardar "progresso" pronto (valor derivado que ficaria errado a cada mudança de acesso).

## D2 — Como se marca, desmarca e limpa
**Decisão**: funções `security definer` que usam só `auth.uid()`: `marcar_conclusao_estudo(p_estudo)` (insere `on conflict do nothing`, devolve a data da conclusão que ficou), `desmarcar_conclusao_estudo(p_estudo)` (apaga a própria; idempotente), `limpar_meu_progresso()` (apaga todas as próprias; devolve quantas).
Marcar exige estudo **publicado** que `pode_ler_estudo`; senão `estudo_indisponivel`, o mesmo erro para inexistente e proibido (RF-007).
**Por quê**: a regra de acesso fica no banco (constituição V); a Server Action só traduz o erro. Estudo arquivado não pode ser marcado porque "sai do cálculo" (RF-014); desmarcar e limpar valem sempre (a pessoa corrige o que é dela).
**Alternativas**: insert direto com política (exigiria copiar a regra de leitura na política de insert e daria erro de chave duplicada no toque duplo).

## D3 — Progresso e listas sem copiar a regra de acesso
**Decisão**: visão `estudos_com_progresso` com `security_invoker = true`: as colunas de `estudos_leitura` mais `concluido_em` (left join com `conclusoes_estudo` da própria pessoa). `resumo_progresso()` é `security invoker` e devolve `{total, concluidos}` contando `estudos_com_progresso` onde `situacao = 'publicado'`.
**Por quê**: a RLS de `estudos` (010) já decide o que a pessoa pode ler; rascunho, outro ministério, ex-participante e excluído **não aparecem**, então não contam nem têm título exposto (RF-014, RF-015, RF-017). Como a conclusão nunca é apagada ao sair do ministério, voltar restaura o progresso (RF-015). `estudos_leitura` **não muda** (compatibilidade com a gestão e os testes atuais).
**Alternativas**: contador materializado por pessoa (fica errado a cada mudança de acesso); recalcular no TypeScript (copia a regra de acesso).

## D4 — Lista, "Meu progresso" e "Continuar"
**Decisão**: a lista de `/estudos` ganha o parâmetro `c` (`todos` padrão, `nao`, `sim`) que vira `concluido_em is null` / `is not null`, combinável com os filtros de escopo e busca atuais. "Meu progresso" (`/estudos/meu-progresso`) faz **uma** consulta ordenada por `concluido_em desc nulls first, publicado_em desc` (não concluídos do mais recente ao mais antigo, depois os concluídos pelo mais recente), pagina com o mesmo "Carregar mais" da lista e separa em "Não concluídos" e "Concluídos" na tela. "Continuar" = primeiro `concluido_em is null` por `publicado_em desc`.
**Por quê**: sem blocos nem texto (RF-030), uma ida ao banco, sem novo padrão de paginação. Ordem estável: desempate por `id`.
**Alternativas**: duas listas e duas paginações (mais telas e consultas); paginação numerada (diferente do resto do app).

## D5 — Totais para a liderança
**Decisão**: `totais_conclusao_estudo(p_estudo)` `security definer` (usa `exigir_gestor_estudo`, como `resumo_quiz`) devolve `{"suficiente": false}` quando as pessoas com acesso são **menos de 5** (sem nenhum número) e `{"suficiente": true, "concluiram": n, "com_acesso": m}` caso contrário. "Com acesso" = contas aprovadas que podem ler o estudo (geral: todas as aprovadas; de ministério: participantes aprovados mais administradores aprovados). "Concluíram" conta só essas pessoas, então nunca passa de "com acesso".
**Por quê**: mesmo padrão do resumo do quiz (limiar sem número, sem datas, sem ids, sem lista). A consulta é por **um** estudo, com índices, e roda só na tela de gerenciamento dele: leve (RF-021); o resultado é o mesmo para todos que podem vê-lo porque a função não depende de quem pergunta, só de poder gerenciar.
**Alternativas**: contador materializado com gatilhos (mais peças para manter, e teria de reagir a entrada e saída de ministério); cache de aplicação (segunda cópia da regra de acesso e risco de mostrar o total a quem perdeu o direito). Se algum dia a contagem pesar, o gatilho de troca está descrito na ADR 0026.
**Limiar**: 5 (a spec diz "por exemplo, menos de cinco"); fica em **uma constante no banco** e em `limites.ts`, conferida por teste.

## D6 — Privacidade, "Meus dados" e exclusão
**Decisão**: `conclusoes_estudo` classificada no registro (`secao: "progresso"`, só `concluido_em` entra; as chaves são técnicas); nova seção "Estudos concluídos" em `secoes.ts` (finalidade, como corrigir: desmarcar ou "Limpar meu progresso", como apagar); `meus_dados()` redefinida (migração nova, `create or replace`) com `progresso.conclusoes: [{estudo, concluido_em}]`. O título vem de `estudos` **só se a pessoa ainda pode ler** (`pode_ler_estudo`); senão a linha traz o texto genérico "Estudo de um ministério do qual você não participa mais" com a data (RF-017 junto com RF-024). Página de privacidade atualizada.
**Por quê**: a regra da constituição (registro, cópia e privacidade no mesmo PR) e o teste `registro-dados-pessoais` falham se faltar. A exclusão da conta já cascateia pelo perfil; "Limpar meu progresso" é uma função própria com confirmação em página separada.
**Alternativas**: mostrar sempre o título na cópia (contradiz RF-017); omitir as conclusões ilegíveis (a pessoa não veria um dado que o app guarda sobre ela).

## D7 — Botão de concluir
**Decisão**: `BotaoConclusao` (componente de cliente) chama uma Server Action; enquanto envia, mostra "Salvando…" e fica desabilitado (`aria-busy`); só depois da resposta do banco mostra "Concluído em {data}" e troca o rótulo para "Desmarcar conclusão"; erro aparece em `role="alert"` e o botão volta ao estado anterior. O estado vem do servidor ao abrir a página. Posição: depois do último bloco e antes do `BlocoQuiz`; só na leitura real (não na prévia) e só em estudo **publicado**.
**Por quê**: "nunca mostra concluído quando não foi guardado" (RF-006) vale mais que a ideia de resposta imediata; a chamada é uma só e rápida (CS-001), então o "Salvando…" dura frações de segundo. O aviso "Editado depois de concluir" compara `estudos.editado_em` com `concluido_em`.
**"Sem rolar de volta ao topo"**: o botão e o estado ficam juntos no fim do estudo (onde a pessoa termina de ler); a pessoa não precisa voltar ao topo para ver ou desfazer.
**Alternativas**: atualização otimista com desfazer (arrisca mostrar "concluído" sem estar guardado); botão fixo na tela (cobre o conteúdo no celular).

## D8 — Navegação
**Decisão**: aba "Meu progresso" na área Estudos (`/estudos/meu-progresso`), card de resumo na tela inicial com link para ela (2 toques desde o início: início → card → tela; o próprio "Continuar" é 1 toque + abre o estudo), e o mesmo resumo no topo de `/estudos`. Tudo declarado em `src/lib/navegacao/definicao.ts` e `permissoes.ts` (rota de qualquer conta aprovada).
**Por quê**: a navegação já é definida em um só lugar (012); respeita as 3 interações do princípio I.

## D9 — Texto do progresso
**Decisão**: uma função pura `textoProgresso({total, concluidos})` devolve o resumo ("5 de 12 concluídos"), o texto para leitor de tela ("5 estudos concluídos de 12 disponíveis agora"), a nota ("12 estudos disponíveis agora; o percentual pode mudar quando entram estudos novos"), e os casos sem estudo (sem "0 de 0") e sem conclusão (mensagem acolhedora). Barra = `role="progressbar"` com `aria-valuenow/min/max` e `aria-valuetext`; o número e o texto aparecem sempre (nunca só cor).
**Por quê**: testável sem navegador e igual em todas as telas.
