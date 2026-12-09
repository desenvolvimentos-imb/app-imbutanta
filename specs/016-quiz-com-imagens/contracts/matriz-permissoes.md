# Matriz de acesso e regras de teste — Quiz com Imagens

Os **13 papéis** da 010/011 (administrador, líder do ministério A, líder de outro ministério B, participante A, participante B, membro sem ministério, pendente, recusado, desativado, líder de ministério inativo, administrador sem ministério, visitante, e a **dona da conta que perdeu o acesso**) × os estados do quiz e do estudo.

## 1. Quem lê imagens (metadados e bytes)

| Situação | Gestor | Leitor com acesso ao estudo | Sem acesso (outro ministério, pendente, visitante) |
|---|---|---|---|
| Quiz **publicado**, estudo publicado | ✓ | ✓ | ✗ (404 idêntico) |
| Quiz em **rascunho** | ✓ | ✗ | ✗ |
| Quiz publicado, estudo **em rascunho ou arquivado** | ✓ (rascunho) / conforme a regra do estudo | ✗ | ✗ |
| Quiz **despublicado** depois de publicado | ✓ | ✗ | ✗ |
| Quiz ou estudo **excluído** | 404 | 404 | 404 |

## 2. Quem escreve
Ninguém escreve direto em `imagens_quiz` nem em `imagens_pendentes_quiz` (sem permissão de tabela). Só `guardar_imagem_pendente_quiz` e `salvar_quiz`, ambas exigindo gestor do estudo; `salvar_quiz` recusa quiz publicado.

## 3. Regras testáveis (I1 a I14)

| # | Regra | Camada |
|---|---|---|
| I1 | Leitor com acesso lê metadados e bytes da imagem de quiz publicado | pgTAP 141, API |
| I2 | Leitor **não** lê imagem de quiz em rascunho (mesma resposta de inexistente) | pgTAP 141, API |
| I3 | Outro ministério, pendente, recusado, desativado: nada, mesma resposta de inexistente | pgTAP 141, API, e2e |
| I4 | Visitante: mesma resposta de endereço inexistente | API, e2e |
| I5 | Despublicar, voltar o estudo a rascunho ou arquivá-lo tira o acesso do leitor | pgTAP 144 |
| I6 | Ninguém escreve direto nas tabelas (insert, update, delete negados, inclusive administrador) | pgTAP 141 |
| I7 | Quiz publicado: `salvar_quiz` com imagem nova, trocada, removida ou com outra descrição → `quiz_publicado` | pgTAP 142, 143, API |
| I8 | Nenhuma coluna ou função de imagem contém ou lê o gabarito (varredura das definições) | pgTAP 145, unitário |
| I9 | Alternativa correta e incorreta: metadados e resposta da rota com a **mesma forma e os mesmos cabeçalhos**; ids sem relação com a alternativa | API |
| I10 | `ler_quiz_para_responder` (consulta do leitor) não traz `correta` nem `explicacao` e a imagem não os traz | unitário, API |
| I11 | Trocar, remover imagem, remover pergunta/alternativa, excluir quiz ou estudo: **0 linhas órfãs** (contagem) | pgTAP 143, 144 |
| I12 | Salvar sem mexer na imagem **não a perde** e mantém o mesmo id | pgTAP 142 |
| I13 | Descrição vazia/espaços, mais de 30 imagens, imagem de outra pessoa, pendente expirada: recusados com o código certo e **nada gravado** | pgTAP 142 |
| I14 | Publicar recusa descrição em branco ou alvo inexistente, indicando pergunta e campo; quiz sem imagem publica como antes | pgTAP 143 |

## 4. Mudanças no tempo
- Pessoa respondendo perde acesso ao estudo: a rota passa a 404 e o envio segue as regras atuais (`sem_permissao`/`quiz_mudou`).
- Quiz volta a rascunho com o leitor na pergunta: imagens passam a falhar (descrição no lugar) e o envio devolve `quiz_mudou` como hoje.

## 5. Os testes atuais
`106` a `114`, os unitários e e2e do quiz e `registro-dados-pessoais` rodam **sem alteração** (a única mudança permitida em teste existente é o acréscimo das 2 tabelas novas ao registro, por ser dado novo, e do número de migrações esperado se houver contagem).

## 6. Sabotagens (teste do teste)
| # | Estrago | Deve ficar vermelho |
|---|---|---|
| S1 | Dar `select (criado_em)` a `authenticated` em `imagens_quiz` | I8 / varredura de permissões |
| S2 | Trocar a política de `imagens_quiz` por `using (true)` | I2, I3 |
| S3 | Tirar a checagem `quiz_publicado` de `salvar_quiz` ao tratar imagens | I7 |
| S4 | Fazer `ler_imagem_quiz` ler `gabaritos_quiz` | I8 |
| S5 | Não apagar as imagens não citadas | I11 |
