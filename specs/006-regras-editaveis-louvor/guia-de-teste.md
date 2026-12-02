# Guia de teste manual: Regras editáveis do Louvor (006)

Roteiro para quem vai testar a mão, no navegador (de preferência com a janela estreita, como um celular, e
também larga). Todos os dados são fictícios.

## 1. Ambiente

| O quê | Onde |
|-------|------|
| App | http://localhost:3000 |
| Supabase Studio (banco) | http://127.0.0.1:54323 |
| E-mails de teste (Mailpit) | http://127.0.0.1:54324 |

Subir de novo, se precisar (na raiz do projeto): `npx supabase start` e `npm run dev`.
Para voltar tudo ao estado inicial depois de testar: `npx supabase db reset`.

**Contas** (senha de todas: `Senha1234`)

| Conta | Papel | O que esperar |
|-------|-------|---------------|
| `lider@teste.local` | Líder do Louvor | Acesso total às telas de regras |
| `admin@teste.local` | Administrador | Acesso total, igual ao líder |
| `membro@teste.local` | Participante comum do Louvor | **Nenhum** acesso às regras |
| `louvor01@teste.local` … `louvor14@teste.local` | Participantes (Pessoa 01–14) | Nenhum acesso às regras |

**Ministério Louvor**: `22222222-2222-2222-2222-222222222201`. Tela das regras:
http://localhost:3000/ministerios/22222222-2222-2222-2222-222222222201/louvor/regras

Estado inicial: **versão 1 vigente**, 12 regras, nada em edição.

**Consultas do seed** (usadas no teste e na geração): "Escala de dezembro" (09, 16, 23 e 30/12/2026),
"Escala do próximo mês (exemplo)" (03, 10, 17 e 24/01/2027) e "Escala de novembro" (fechada, passada).

Atalhos (substitua `ID` pelo id do Louvor acima): `/ministerios/ID/louvor/regras` seguido de
`/editar/limite_mensal`, `/nova`, `/testar`, `/publicar`, `/historico`, `/historico/1`, `/exportar`, `/importar`.

## 2. Roteiro

Entre como `lider@teste.local`, salvo onde indicado. Cada item diz o que fazer e o resultado esperado.

### A. Ver as regras (US1)
1. Abra a tela de regras. **Esperado:** faixa "Versão 1 publicada em …", texto "Nada em edição…", botão
   **Começar a editar**; as regras em cartões, separadas em **obrigatórias** e **preferências**, cada uma
   com o texto em português, selos (ativa, essencial) e a observação.
2. Confira que nenhum cartão mostra JSON, código técnico ou texto em inglês.
3. As regras **essenciais** trazem "Essencial: …" com o motivo.

### B. Editar uma regra (US1)
1. Clique **Começar a editar**. **Esperado:** aparece a faixa "Em edição… a partir da versão 1", com
   "sem erros", e as ações Testar, Publicar, Exportar e "Editar o JSON / importar de uma IA". A faixa da edição vem antes da vigente, com o botão **Continuar editando**. O painel do Louvor ganha o
   selo "Em edição".
2. Abra a regra **Limite de participações por pessoa** (pelo link **Editar** do cartão) (`/editar/limite_mensal`). Troque o limite para
   **1**. **Esperado:** o texto da regra se atualiza ("O limite é de uma participação por pessoa no mês…").
3. Troque a classificação para **Obrigatória** e salve. **Esperado:** como é uma mudança que torna a regra
   mais rígida, salva sem aviso. Volte ao contrário (Obrigatória → Preferência, ou limite maior) e
   **Esperado:** aparece uma faixa de atenção explicando a consequência e o botão **Entendi, alterar**.
4. Tente desativar uma regra **essencial**. **Esperado:** o controle está desabilitado, com o motivo.
5. Escreva em "Observação" o nome de um participante (ex.: "Pessoa 04"). **Esperado:** é recusado com
   mensagem em português. Uma observação sem nome é aceita.
6. Digite um valor inválido (ex.: 0 ou texto). **Esperado:** erro junto ao campo e resumo no topo.
7. Salve e volte à tela principal. **Esperado:** a lista "O que já mudou nesta edição" mostra a regra com um link **Editar** direto. Com limite 1, o texto diz "uma participação" (singular).
8. **Descartar alterações** (na regra) desfaz o que não foi salvo; **Descartar edição** (na tela
   principal) pede confirmação e apaga a edição, sem mexer na vigente.

### C. Testar antes de publicar (US3)
Com a edição do item B (limite 1, obrigatório) salva:
1. Abra **Testar**, escolha **Escala do próximo mês (exemplo)**, marque as 4 datas e clique **Testar as regras**.
2. **Esperado:** faixa "Este teste não criou escalas nem mudou nada…"; resumo do tipo "21 vagas passaram a
   ficar em aberto, 7 vagas mudaram de pessoa, 13 pessoas mudaram de participações…"; lista por data;
   tabela "Participações que mudaram"; e as duas colunas **Regras vigentes (versão 1)** × **Regras em
   edição** (empilhadas no celular), cada uma com suas limitações e relatório.
   Os números exatos podem variar um pouco, mas deve haver diferença clara.
3. Confirme que nada foi gravado: a tela de **Escalas** continua sem escala nova para janeiro.
4. Teste sem diferenças: desfaça a mudança (descartar edição, começar de novo, não alterar nada) e rode o
   teste. **Esperado:** "Sem diferenças".
5. Com uma edição **com erros** (não é fácil criar pela tela; veja o item G), o botão Testar fica desabilitado
   e a lista de erros aparece.

### D. Publicar, histórico e restaurar (US4)
1. Com a edição do item B, abra **Publicar**. **Esperado:** validação sem erros, resumo das mudanças em
   texto legível, campo de nota com contador (até 300).
2. Escreva uma nota e publique. **Esperado:** "Versão 2 publicada. A geração e a conferência já usam as
   novas regras." A tela principal volta a "Nada em edição" e a faixa mostra versão 2.
3. Abra **Histórico**. **Esperado:** versões 2 e 1, a vigente marcada; a 2 mostra data, quem publicou e a nota.
4. Abra a versão 2: "O que mudou em relação à versão 1". Abra a versão 1: "Versão inicial".
5. Na versão 1, clique **Restaurar esta versão**. **Esperado:** cria uma edição com as regras da 1 e leva
   às regras; a vigente continua a 2 até você publicar (sugere a nota "Restaura a versão 1").
6. Com a edição aberta, restaure de novo outra versão. **Esperado:** pede confirmação ("A versão em edição
   será substituída…").
7. Publicar sem nenhuma alteração: **Esperado:** aviso "não há alterações em relação à vigente", pede confirmação.

### E. Geração usa a versão e mostra qual (US4)
1. Depois de publicar (D), gere uma escala do Louvor (consulta "Escala do próximo mês (exemplo)") pelo fluxo
   normal de geração.
2. **Esperado:** a conferência, as limitações e o resultado mostram "Regras: versão N, de <data>", com a
   versão que estava vigente na hora de gerar. Gerações antigas continuam mostrando a versão com que foram feitas.

### F. Criar uma regra nova (US2)
1. Com uma edição aberta, entre em **Nova regra** (`/nova`). **Esperado:** lista de tipos; só
   "Limite de participações por função" está disponível, os demais dizem "já existe, edite a existente".
2. Escolha o tipo, selecione uma função (ex.: Bateria) e um máximo; salve. **Esperado:** a regra aparece
   nos cartões, e o **Testar** a considera.
3. Repetir a mesma função deve ser recusado ou aceito conforme o catálogo (mensagem clara, sem erro técnico).

### G. Exportar e importar para IA externa (US5 e US6)
1. **Exportar**. **Esperado:** aviso sobre IA externa, de qual versão se trata, botão **Baixar o arquivo de
   regras** (JSON) e **Copiar o prompt**, com a caixa do prompt visível. O app **não** chama nenhuma IA.
2. Abra o JSON baixado: tem `"formato": "regras-escala-louvor"` e `"versao_formato": 1`.
3. **Importar** (sem edição aberta a caixa vem vazia): cole o JSON, ou escolha o arquivo, e **Validar**. Sem mudanças, **Esperado:** "sem diferenças".
4. Edite o JSON na mão (ex.: `maximo_por_mes`, ou `"preferido": 1`), cole e valide. **Esperado:** tela de
   diferenças em texto (criadas, alteradas, ativadas/desativadas, inalteradas), sem JSON, e **Confirmar
   importação**. Depois: "Importado para a versão em edição. A versão vigente não mudou."
5. Erros esperados (nada é importado em nenhum deles):
   - apagar uma chave obrigatória, ou acrescentar um campo desconhecido;
   - colocar `"formato"` diferente;
   - valor fora do limite (ex.: `"preferido": 99` ou `0`);
   - observação com o nome de um participante.
   Cada erro vem agrupado por regra, com o campo, em português.
6. **Continuar ajustando o JSON:** com uma edição aberta, entre em **Editar o JSON / importar de uma IA**. **Esperado:** a caixa já vem preenchida com o JSON da edição (gerado das regras, pode ter formatação diferente da que a IA devolveu). Altere, **Validar**, **Confirmar importação**.
7. Com uma edição já alterada, importar mostra o aviso "A versão em edição será substituída pelo conteúdo do arquivo."

### H. Acesso restrito (US7)
1. Saia e entre como `membro@teste.local` (ou `louvor03@teste.local`). **Esperado:** nenhum atalho "Regras"
   no painel do Louvor; abrir qualquer URL de `/louvor/regras…` direto resulta em "não encontrado".
2. Entre como `admin@teste.local`. **Esperado:** acesso total, igual ao líder.
3. Entre como líder de outro ministério, se houver: sem acesso às regras do Louvor.
4. (Avançado) No Studio, a tabela `regras_ministerio` não deve ser lida nem alterada diretamente pelo app com
   um usuário comum; só pelas funções.

### I. Concorrência (duas pessoas ao mesmo tempo)
1. Abra duas janelas, uma como líder e outra como admin (use uma janela anônima). Ambas na mesma regra em edição.
2. Salve a regra na primeira, depois salve na segunda. **Esperado:** "Esta regra foi alterada por outra pessoa.
   Recarregue a página antes de salvar." com botão **Recarregar**.
3. Peça às duas para publicar: só uma publica; a outra vê o aviso de que a edição mudou ou que a base mudou
   ("Outra pessoa publicou a versão … depois que você começou a editar…") e o botão **Publicar mesmo assim**.

### J. Celular e acessibilidade
1. Reduza a janela a ~360 px de largura. **Esperado:** nenhuma tela das regras rola para o lado; tabelas
   viram cartões; botões e links com área de toque confortável.
2. Navegue só pelo teclado (Tab/Enter): foco sempre visível, rótulos ligados aos campos, erros anunciados.
3. Situação (ativa, desativada, com erros, diferenças) nunca depende só de cor: sempre há ícone e texto.

## 3. Depois de testar

- Registre o que estranhou (tela, passo, o que esperava e o que aconteceu).
- Para limpar: `npx supabase db reset` (apaga versões, edição e gerações criadas no teste).
- Os testes automatizados cobrem tudo isso (`npm test`, `npx supabase test db`, `npx playwright test`); este
  guia serve para a leitura humana: clareza dos textos, facilidade de uso e uso no celular de verdade.
