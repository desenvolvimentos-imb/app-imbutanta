# Pesquisa e Decisões: Baixar Meus Dados

Nenhum item ficou como "NEEDS CLARIFICATION". Cada decisão abaixo tem o motivo e o que foi descartado.

## D1. Como montar os dados: uma função de banco sem parâmetro de pessoa

- **Decisão**: função `meus_dados()` (`security definer`, `search_path` fixo), executável só por `authenticated`, que usa `auth.uid()` e devolve um `jsonb` com
  todas as seções. Não existe parâmetro "de quem": o RF-018 (ninguém vê a cópia de outra pessoa) vale **por construção**, não por checagem.
- **Por quê**: o padrão do projeto é regra no banco (ADR 0021/0019). Uma chamada só pesa menos que dez consultas (auditoria 009). Várias tabelas são
  fechadas ou têm política por papel; uma função única lê todas com a mesma regra.
- **Descartado**: consultar cada tabela pelo servidor com o cliente da pessoa (várias chamadas; `dados_pessoais` e outras nem permitem leitura direta);
  função com parâmetro `p_pessoa` e checagem de dono (um erro de checagem viraria vazamento).

## D2. Dados de outra pessoa: o que sai e o que não sai

- **Decisão**: só entra o que é da pessoa. Colunas que apontam para **outra** pessoa (`decidido_por`, `adicionado_por`, `criada_por` de gestão,
  `solicitante_id`/`indicada_id` do outro lado do pedido) nunca saem. Pedido de troca sai como: "você pediu troca" ou "você foi indicada(o) para uma troca",
  situação, data, escala e ministério. `respostas_disponibilidade.preenchida_por` vira o aviso "preenchida por um líder" (sem quem).
  O texto livre que a pessoa escreveu (motivo da resposta, observação de disponibilidade) sai como é: é dela.
- **Por quê**: spec, RF-005 e RF-010. Verificado por sabotagem: um teste cria dados que citam outra pessoa e confere que o nome e o id dela não aparecem
  em nenhum lugar da resposta (varredura do texto da resposta inteira, como a varredura da 013).
- **Descartado**: mostrar "Pessoa indicada: Fulano" (identifica terceiro); mostrar o id da outra pessoa (também identifica).

## D3. Um modelo de documento para tela, arquivo de leitura e arquivo estruturado

- **Decisão**: `montarDocumento(resposta, registro)` devolve seções (id, título, para que serve, como corrigir ou apagar, itens). A tela, o HTML e o JSON
  são renderizações **do mesmo objeto**. O JSON leva os mesmos campos com os mesmos nomes de rótulo.
- **Por quê**: o RF-010 diz "a cópia traz exatamente o que a tela mostra". Se os três lerem o mesmo objeto, não há como divergir; um teste confere que cada
  item do modelo aparece nos três.
- **Descartado**: montar cada saída por conta própria a partir do banco (três lugares para esquecer um campo).

## D4. Arquivo de leitura: HTML autocontido, não PDF

- **Decisão**: um único arquivo `.html` com estilo embutido e `@media print`, `lang="pt-BR"`, títulos de seção e tabelas semânticas, sem script e sem
  recurso externo. Nome: `meus-dados-AAAA-MM-DD.html`.
- **Por quê**: abre em qualquer navegador de celular ou computador, imprime (e "salvar como PDF" está no diálogo de impressão), é acessível a leitores de
  tela, e **não exige biblioteca** (princípio II). PDF exigiria biblioteca nova (e fontes) ou escrever o formato à mão, com quebra de página própria.
- **Descartado**: PDF com biblioteca (peso, fontes, manutenção; hoje sem necessidade comprovada). Fica como possibilidade futura registrada na ADR 0023,
  caso pessoas relatem dificuldade de abrir HTML no celular.
- **Risco**: em alguns celulares o `.html` baixado abre pelo gerenciador de arquivos e não direto no navegador. Mitigação: a tela explica como abrir e
  imprimir (uma frase), e a verificação manual em celular entra no `quickstart.md`.

## D5. Arquivo estruturado: JSON

- **Decisão**: JSON em UTF-8, indentado, com `formato_versao`, `gerado_em` (fuso America/Sao_Paulo) e uma chave por seção ([arquivos-da-copia.md](contracts/arquivos-da-copia.md)). Nome:
  `meus-dados-AAAA-MM-DD.json`. Datas em ISO 8601; rótulos e valores em português; sem nada de outras pessoas.
- **Por quê**: formato aberto, legível por qualquer serviço, simples de gerar. É o formato mais usado para portabilidade.
- **Descartado**: CSV (várias seções com colunas diferentes não cabem em um arquivo plano); XML (mais pesado sem ganho).

## D6. Entrega: Route Handler `POST`, gerado na hora, sem guardar

- **Decisão**: `POST /meus-dados/baixar` com o campo `formato`. A rota lê, monta em memória e responde com `Content-Disposition: attachment`,
  `Cache-Control: no-store` e `X-Content-Type-Options: nosniff`. `GET` na mesma rota devolve 405. Nada é gravado (sem storage, sem disco, sem cache).
  Proteção contra pedido forjado vem do `sameSite` do cookie de sessão do Supabase e da checagem de `Origin` do próprio Next.js para ações; a rota também
  confere o cabeçalho `Origin`/`Sec-Fetch-Site` (mesmo site) antes de gerar.
- **Por quê**: "sem endereço compartilhável" (RF-012): não há URL que, aberta por outra pessoa, devolva o arquivo; só `POST` com o cookie de quem está logado.
  Um `GET` poderia ser pré-carregado por navegador ou extensão e contaria (ou vazaria) sem a pessoa querer.
- **Descartado**: URL assinada com validade (é um endereço compartilhável); gravar o arquivo no storage e dar link (RF-012 proíbe); ação de servidor
  (não devolve arquivo para download de forma simples).

## D7. Entrada recente: carimbo do método de entrada, conferido no banco

- **Decisão**: "recente" = entrada nos **últimos 10 minutos**. O token da sessão traz `amr`, uma lista de métodos com o **carimbo de quando cada método foi
  usado**, e esse carimbo **não muda** quando o token é renovado (só quando a pessoa entra de novo). `registrar_download_meus_dados` lê
  `auth.jwt() -> 'amr'` e recusa com o código `entrada_antiga` se o carimbo mais novo for mais velho que 10 minutos. A rota lê os mesmos dados (por
  `getClaims()`, que confere a assinatura) só para decidir **antes** se leva a pessoa à tela de confirmação, e o método que ela usa (`password` ou `oauth`).
- **Por quê**: a regra de segurança fica no banco (princípio V) e vale mesmo que a rota seja trocada por outra. É de sessão (não do usuário), então entrar
  em outro aparelho não deixa este "recente".
- **Confirmar**: senha, com o formulário de e-mail (já preenchido, só leitura) e senha, por `signInWithPassword`; Google, com `signInWithOAuth` e
  `queryParams: { prompt: "login" }` (o Google pede a conta de novo) e retorno por `/auth/callback` com `voltar=/meus-dados?formato=…`. Depois da
  confirmação a pessoa volta a "Meus dados" com o formato já marcado e um botão "Baixar agora" (um clique de novo: um download não pode começar sozinho
  depois de um redirecionamento externo).
- **Se o carimbo não vier no token** (versão do serviço de autenticação sem `amr`): plano B, sem mudar o resto: usar `last_sign_in_at` de `auth.users`
  lido por uma função `security definer`. Isso é verificado no primeiro passo do `quickstart.md` (marco de risco R1) antes de escrever a tela.
- **Descartado**: pedir senha a toda cópia (pior para quem entra por Google e cansa quem baixa dois formatos); pedir e-mail de confirmação (envio de
  mensagens tem limite gratuito e é mais lento); confiar só no cookie (não prova que é a própria pessoa).

## D8. Limite por hora sem corrida

- **Decisão**: tabela fechada `downloads_meus_dados (id, perfil_id, formato, baixado_em)`. `registrar_download_meus_dados(p_formato)` pega
  `pg_advisory_xact_lock` da pessoa, conta os downloads da última hora; com 5 ou mais, **não grava** e devolve `{ liberado_em }` (momento em que o mais
  antigo da última hora completa 1 hora); senão grava e devolve `{ baixado_em }`. Mantém só os 20 mais recentes por pessoa. Duas abas ao mesmo tempo
  esperam uma a outra, então o teto não é furado.
- **Por quê**: spec, casos limite ("duas abas"). A trava é a forma simples de garantir isso no banco.
- **Descartado**: contador em memória do servidor (várias instâncias, reinício); limite no navegador (não vale contra acesso direto).

## D9. Falha, nada parcial, e o que o "download feito" significa

- **Decisão**: ordem na rota: (1) confirma sessão e entrada recente; (2) lê `meus_dados()`; (3) monta o arquivo em memória; (4) chama
  `registrar_download_meus_dados` (se limite: responde com a mensagem e **não** envia o arquivo); (5) responde com o arquivo. Qualquer erro até o passo 4
  devolve a tela com a mensagem "Não conseguimos gerar sua cópia agora. Tente de novo em instantes." e **não grava a data**. Nada é guardado em arquivo.
- **O que não dá para garantir**: se a rede cair **depois** de o servidor enviar a resposta, o servidor não sabe e a data já está gravada. O registro diz
  "data em que o servidor entregou a cópia". **Ajuste na spec**: o caso limite "download interrompido não conta" foi reescrito para refletir isso (ver
  spec, casos limite).
- **Por quê**: gravar antes de gerar contaria falhas; gravar depois da resposta é impossível (a resposta já foi). O passo 4 logo antes do 5 é o mais perto possível.

## D10. Quem acessa a tela: qualquer pessoa logada, de qualquer situação

- **Decisão**: rota num grupo novo `(titular)`; `meus_dados()` e `registrar_download_meus_dados` não olham a situação. O layout usa o casco do app para
  conta aprovada e um contêiner simples (padrão de leitura) para pendente, recusada e sem acesso, que ganham o link "Meus dados" nas suas telas.
  `destinoPara` passa a deixar `/meus-dados` em paz para toda situação (inclusive pendente com cadastro incompleto).
- **Por quê**: a LGPD vale também para quem foi recusado ou perdeu o acesso, e a spec exige (casos limite).
- **Descartado**: só aprovadas (deixaria recusados sem como ver os dados que o app guarda deles).

## D11. O registro: todas as tabelas, todas as colunas das pessoais, verificado contra o catálogo do banco

- **Decisão**: `registro.ts` classifica **toda tabela** do esquema `public` (e `auth.users`) como `pessoal` (com todas as colunas classificadas como
  `entra`, `nao_entra` com motivo, ou `tecnica`) ou `sem_dados_pessoais` (com motivo). A verificação (teste de integração) lê o catálogo pela função
  `locais_de_dados_pessoais()` (só `service_role`) e falha em quatro casos: tabela do banco ausente no registro; tabela do registro que não existe mais;
  coluna de tabela pessoal ausente ou sobrando; coluna que referencia `perfis`/`auth.users` numa tabela classificada como `sem_dados_pessoais`. Mensagem
  de falha em português diz **qual** local e **o que fazer** (ver [registro-dados-pessoais.md](contracts/registro-dados-pessoais.md)).
- **Por quê**: classificar só as tabelas com chave estrangeira deixaria passar um dado pessoal em tabela sem chave para a pessoa (texto livre com nome, por
  exemplo). Obrigar a classificar **tudo** faz da decisão uma etapa do PR.
- **Limite honesto**: coluna nova numa tabela `sem_dados_pessoais` que guarde dado pessoal **sem** chave para a pessoa (por exemplo, um texto com um nome) não
  é detectável sozinha; por isso a lista do PR e o guia pedem a decisão, e a revisão confere.
- **Descartado**: gerar o registro a partir do banco (o ponto é uma pessoa **decidir** por local); registro em tabela do banco (precisaria de migração a
  cada mudança e não ficaria no mesmo PR da mudança de dados).

## D12. Decisões de classificação das tabelas de hoje

| Local | Entra? | Seção / motivo |
|---|---|---|
| `auth.users` (e-mail, data de criação) | sim (e-mail e data de criação) | Conta. Senha criptografada e identificadores internos não entram: credencial, a pessoa não precisa deles e entregá-los seria risco |
| `perfis` | sim | Conta (nome, e-mail, papel, situação, data de criação) |
| `dados_pessoais` | sim | Conta (sexo, telefone, data da confirmação de idade) |
| `participacoes_ministerio`, `pedidos_entrada_ministerio` | sim | Ministérios |
| `vagas_escala`, `respostas_escala`, `pedidos_troca` | sim (troca sem a outra pessoa) | Escalas |
| `respostas_disponibilidade`, `observacoes_disponibilidade` | sim | Disponibilidade |
| `tentativas_quiz` | sim | Quiz (acertos, total, data; o app não guarda as alternativas marcadas) |
| `informativos.criado_por`, `estudos.criado_por`, `quizzes.criado_por` | sim | Conteúdos que criou (só título e data; o quiz aparece como "Quiz do estudo X") |
| `downloads_meus_dados` (nova) | sim | Conta (data do último download) |
| `aptidoes` (funções que o líder registra para a pessoa) | não | Classificação operacional registrada pelo líder para montar escalas |
| `restricoes_mes`, `excecoes_acumulo`, `excecoes_do_lider`, `integrantes_grupo`, `dependencias_pessoas` | não | Classificações operacionais do Louvor (spec, definições) |
| `escalas.criada_por`, `consultas_disponibilidade.criada_por`, `geracoes_escala.gerada_por`, `versoes_regras.criada_por`/`publicada_por`, `*.decidido_por`, `adicionado_por` | não | Autoria de ato de gestão (quem criou ou decidiu um registro de liderança); não é dado que a pessoa informou nem dado de uso dela |
| `imagens_pendentes_estudo` | não | Envio temporário de imagem, apagado automaticamente |
| Demais tabelas (ministérios, funções, textos, perguntas, regras, países) | não é pessoal | `sem_dados_pessoais`, cada uma com o motivo |

- **Ponto para confirmar** (não bloqueia o plano): `aptidoes` não está na lista da spec, mas é a mesma natureza das classificações do Louvor (o líder diz
  quais funções a pessoa pode fazer). Fica como "não entra", e a página de privacidade diz "funções, restrições, exceções e grupos" **dos ministérios**, não só do
  Louvor, para cobrir. Se preferir incluir as funções na cópia, é uma linha no registro e uma seção a mais.
- **Ponto para confirmar**: a autoria de ato de gestão ("a líder X criou esta escala") fica fora. É um dado **sobre** o ato, não **da** pessoa titular; a spec lista
  só informativos e estudos. A revisão jurídica já pendente na constituição pode reavaliar.

## D13. Texto "como corrigir ou apagar" por seção

| Seção | O que a pessoa faz |
|---|---|
| Conta | "Edite nome, sexo e telefone em Minha conta. O e-mail é o login e não muda. Para apagar tudo, use Excluir conta." |
| Ministérios | "Peça ao líder do ministério para sair ou cancele o pedido em Meus ministérios." |
| Escalas | "Responda ou peça troca em Minhas escalas. Para apagar, peça ao líder do ministério ou exclua a conta." |
| Disponibilidade | "Altere suas respostas em Disponibilidade enquanto a consulta estiver aberta; depois, peça ao líder." |
| Quiz | "Os resultados não podem ser editados. Para apagá-los, exclua a conta." |
| Conteúdos que criou | "Edite ou arquive em Informativos ou Estudos; ou peça a um administrador." |

(Os textos finais ficam em `src/lib/meus-dados/secoes.ts`; a conferência de que cada caminho citado existe é um teste unitário.)

## D14. Histórico das datas de download e exclusão da conta

- **Decisão**: a tabela tem `on delete cascade` para `perfis`, então a exclusão de conta que já existe apaga as datas de download junto (RF-027) sem mudar a
  exclusão. Teste novo confirma. A tela mostra a **última** data; o histórico (até 20 linhas) existe para o limite por hora.

## D15. "Minha conta": nome repetido

- **Decisão**: "Minha conta" já tem uma seção chamada "Meus dados" (o formulário de editar nome, sexo e telefone). Ela passa a se chamar **"Editar meus
  dados"**, e a opção nova **"Meus dados"** (ver e baixar) aparece logo acima, como link/cartão. Sem isso, duas coisas diferentes teriam o mesmo nome.

## D16. Página de privacidade, guia e constituição

- **Decisão**: a página de privacidade ganha dois itens (RF-025). O guia (`docs/estrutura.md`, seção 4, e a lista de verificação do PR em
  `CONTRIBUTING.md`) ganha a regra do registro (RF-023). A **constituição** ganha uma emenda MINOR (1.5.0) no princípio V: titulares podem **baixar** a
  cópia e todo dado pessoal novo entra no registro. Emenda em tarefa própria, no mesmo PR, com o Sync Impact Report.
- **Por quê**: a regra "toda funcionalidade futura MUST" é de governança e só vale se estiver na constituição (que prevalece sobre as demais práticas).

## D17. Desempenho e a auditoria 009

- A tela faz `obterSessao` (já existente) + `meus_dados()`: **uma chamada nova**. O download faz `getClaims` (local, confere assinatura), `meus_dados()` e
  `registrar_download_meus_dados`: duas chamadas ao banco. A medição entra em `docs/auditoria` como as demais telas (tarefa de convergência).
