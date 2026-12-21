# ADR 0044 — Folha do culto por ocorrência

## Contexto

A folha reúne a ordem do culto e as escalas publicadas de todos os ministérios que servem naquela data. A especificação 031 registra a autorização do mantenedor em 20 de dezembro de 2026.

## Decisão

Cada folha usa a chave da ocorrência na Agenda. A escala aponta para no máximo uma ocorrência por `escalas.culto_ocorrencia_id`. A ordem e os momentos têm RLS ativa sem políticas e sem privilégios diretos para os papéis da API, incluindo `service_role`. Apenas as RPCs previstas no contrato recebem execução por `authenticated`.

`pode_ver_folha` exige conta aprovada e dá acesso ao administrador e a quem ocupa vaga em escala publicada ligada à ocorrência. A pessoa escalada pode ver a folha de culto restrito à liderança sem ganhar acesso ao detalhe na Agenda (Q2). Líder sem vaga segue sem acesso (Q7). A folha amplia a visibilidade de nome e função entre ministérios daquele culto. Respostas, justificativas e dados de contato ficam fora da leitura.

O vínculo de responsável é uma atribuição operacional e fica fora da cópia em “Meus dados” (Q3). A pessoa precisa de vaga apenas quando é escolhida para um momento. Uma atribuição mantida no mesmo momento sobrevive à saída da escala (Q9). Ao copiar a ordem, o nome atual vai inteiro para o campo de texto, cujo limite de 100 caracteres acompanha `perfis.nome`. A finalidade é identificar quem conduz cada parte. A base legal é a execução da finalidade declarada, conforme o tratamento da 013. O administrador corrige ou apaga a pedido (Q10).

O administrador pode editar cultos passados (Q4). Se o evento deixar de ser culto, a ordem e a ligação ficam dormentes até o tipo voltar (Q5). Excluir uma ocorrência remove a ordem e limpa o vínculo da escala. Ligar uma escala a um culto de outra data é permitido e recebe aviso enquanto houver divergência (Q6). A exportação em PDF usa o diálogo de impressão do navegador (Q8).

Salvar, publicar, despublicar e copiar conferem a versão lida e travam primeiro a ocorrência de destino e depois a ordem. A ligação trava a escala e lê a ocorrência com trava compartilhada. O histórico registra a ordem na área Agenda e a ligação na área Escalas, sem copiar nomes ou os textos dos momentos.

## Consequências

O direito à folha acompanha as vagas atuais. Uma versão nova da ordem publicada aparece na leitura seguinte. A cópia fica em edição até nova publicação. Os catálogos de histórico e dados pessoais acompanham a Fundação para que a integração confira as tabelas já nesse ponto.

[Especificação 031](../../specs/031-folha-do-culto/spec.md) · [Contrato do banco](../../specs/031-folha-do-culto/contracts/banco-rpc.md)
