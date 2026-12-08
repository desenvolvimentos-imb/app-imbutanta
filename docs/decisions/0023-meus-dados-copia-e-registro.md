# 0023 — "Meus dados": cópia gerada na hora e registro de dados pessoais

- **Data**: 2026-12-08
- **Situação**: Aceita
- **Origem**: plano de `014-baixar-meus-dados` ([research](../../specs/014-baixar-meus-dados/research.md), decisões D1, D3, D4, D6, D7 e D11)

## Contexto

A LGPD garante à pessoa o acesso aos dados que o app guarda sobre ela e a portabilidade. A 013 já deixa ver e corrigir nome, sexo e telefone; faltava o restante
(ministérios, escalas, disponibilidade, quiz, conteúdos) e uma cópia que a pessoa possa levar. Também faltava um jeito de garantir que as próximas funcionalidades não
guardem dados de pessoas sem decidir se eles entram nessa cópia.

## Decisão

1. **`meus_dados()`** é uma função de banco sem parâmetro de pessoa: lê só as linhas de `auth.uid()`. Administradores e líderes não conseguem pedir a cópia de outra
   pessoa, nem por acesso direto, **por construção**. Dados que citam outra pessoa saem sem identificá-la (pedido de troca: só o lado da pessoa, a situação e a data).
2. **Um documento, três saídas**: `montarDocumento` junta a resposta do banco com os textos das seções; a tela, o arquivo de leitura e o arquivo estruturado leem o
   mesmo objeto. A cópia é, por construção, o que a tela mostra.
3. **Arquivo de leitura em HTML autocontido** (sem script, com estilo de impressão), não PDF: abre em qualquer navegador, imprime ou salva como PDF, é acessível e não
   exige biblioteca. **Arquivo estruturado em JSON** UTF-8. PDF fica como possibilidade futura se pessoas relatarem dificuldade de abrir HTML no celular.
4. **Download por `POST`** (`/meus-dados/baixar`), gerado na hora, `Cache-Control: no-store`, sem gravar nada e sem endereço compartilhável (`GET` responde 405).
5. **Entrada recente (10 minutos), conferida no banco**: o token traz o carimbo do método de entrada (`amr`), que não muda quando o token é renovado. A função
   `registrar_download_meus_dados` recusa com `entrada_antiga`; a rota só decide antes se leva a pessoa à confirmação (senha ou Google, com `prompt=login`).
   Verificado em teste de integração com tokens reais.
6. **Limite de 5 por hora** com trava por pessoa (duas abas não furam o teto) e **só a data** do download (as 20 mais recentes), em tabela fechada. A data só é
   gravada depois de a cópia estar pronta; falha antes disso não grava nada.
7. **Registro de dados pessoais** em `src/lib/meus-dados/registro.ts`: classifica **todas** as tabelas do banco e **todas** as colunas das tabelas pessoais (entra,
   não entra com motivo, ou técnica). Um teste de integração compara o registro com o catálogo do banco (função `locais_de_dados_pessoais`, só `service_role`) e falha
   dizendo qual tabela ou coluna falta.
8. **Qualquer pessoa logada**, de qualquer situação de conta, vê e baixa os próprios dados (grupo de rotas `(titular)`).

## Consequências

- **Regra de manutenção** (também no guia, no `CONTRIBUTING.md` e na constituição): toda funcionalidade que guardar dados de pessoas classifica-os no registro e, se entram na
  cópia, acrescenta-os em `meus_dados()` (migração nova), na tela e na página de privacidade, no mesmo PR.
- **Limite honesto**: um texto livre que guarde o nome de alguém numa tabela sem chave para a pessoa não é detectável sozinho; a lista do PR e a revisão cobrem.
- A data de download registrada é a da **entrega** pelo servidor: se a conexão da pessoa cair depois do envio, a data já conta.
- `aptidoes` e a autoria de atos de gestão ficam **fora** da cópia (classificações operacionais). A revisão jurídica pendente na constituição pode reavaliar.
- Quem baixa o arquivo `.html` no celular depende do aparelho para abri-lo; a verificação manual registra o resultado.
