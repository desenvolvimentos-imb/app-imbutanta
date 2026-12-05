# Pesquisa e Decisões: Cadastro Completo e Perfil

Cada decisão segue **Decisão / Motivo / Alternativas descartadas**. Nenhuma dúvida da especificação ficou aberta; os pontos técnicos abaixo estão resolvidos.

## D1. Onde guardar sexo e telefone

- **Decisão**: tabela nova `dados_pessoais` (uma linha por pessoa, chave `perfil_id` com `on delete cascade` para `perfis`), **sem nenhum `grant` e sem
  política** para `anon` e `authenticated`. Só funções `security definer` leem e escrevem.
- **Motivo**: `perfis` tem `grant select to authenticated` e uma política que deixa líderes lerem **pendentes** (a fila). Colunas novas ali vazariam
  sexo e telefone a quem a especificação proíbe (RF-030, RF-031). Uma tabela sem permissão não pode vazar por um `select *` futuro, por uma visão nova
  ou por um `grant` esquecido; é o mesmo desenho do gabarito do quiz ([ADR 0019](../../docs/decisions/0019-quiz-gabarito-fechado-versao-e-resultados-do-dono.md)).
- **Descartado**: colunas em `perfis` com política por coluna (frágil: política é por linha); visão com `security_invoker` (um erro de `grant` expõe tudo).

## D2. Marcador `perfis.cadastro_completo`

- **Decisão**: coluna booleana não sensível em `perfis`, **mantida por gatilhos** em `dados_pessoais` (insert/update) e em `perfis` (mudança de `situacao`).
  Regra: `sexo` e `telefone_e164` preenchidos **e**, enquanto a conta está `pendente`, `maioridade_confirmada_em` preenchida.
- **Motivo**: `obterSessao` já lê `perfis` em toda requisição; o marcador viaja junto, sem chamada extra (a 009 mostrou que cada chamada pesa). A fila de
  aprovação passa a filtrar por ele, o que resolve "só então a conta segue para a aprovação" (RF-006) e "não concluir o cadastro por acesso direto" (RF-008).
- **Descartado**: calcular a cada tela (uma chamada a mais); guardar a data em `dados_pessoais` e consultar (idem).

## D3. Quem pode ver (função única)

- **Decisão**: `pode_ver_dados_de(p_alvo uuid) → boolean`, `security definer`, `stable`, avaliada a cada leitura:
  1. `auth.uid() = p_alvo` (a própria pessoa, qualquer situação, para poder corrigir);
  2. quem chama é administrador **aprovado** e o alvo está **aprovado**;
  3. o alvo está **aprovado** e é participante de um ministério **ativo** que quem chama **lidera** (participação `lider` aprovada).
  Sem cache e sem cópia dos dados: sair do ministério (RF-029) ou deixar de liderar tem efeito imediato.
- **Motivo**: uma só regra, testada em uma só matriz; as funções de leitura (`listar_contatos_ministerio`, `listar_contatos_aprovados`, Louvor) chamam a
  mesma função. Reutiliza `eh_lider_de` e `papel_aprovado_atual` que já existem.
- **Descartado**: duplicar a regra em cada função (diverge com o tempo).

## D4. Operações do banco

- **Decisão**: `salvar_meus_dados` (nome, sexo, telefone, confirmação de idade; **uma transação**), `ver_meus_dados`, `listar_contatos_ministerio(ministério)`
  (líder do ministério ou administrador), `listar_contatos_aprovados()` (só administrador, para a tela Usuários). Contratos em [contracts/banco-rpc.md](contracts/banco-rpc.md).
- **Motivo**: salvar nome, sexo e telefone juntos evita estado parcial (princípio III) e dá um único ponto de validação. O nome continua em `perfis`.
- **Descartado**: editar `perfis.nome` direto pelo `grant update (nome)` na tela de conta (duas gravações, uma falha deixaria meio salvo). O `grant` existente
  pode continuar, mas a tela passa a usar a função.

## D5. Validação do telefone: duas camadas

- **Decisão**:
  - **App (servidor)**: `libphonenumber-js` com metadados completos. Classifica o problema em *país*, *código local*, *número* ou *fixo*, e devolve mensagem
    em português com exemplo (RF-011, RF-014). Normaliza para E.164.
  - **Banco**: função `validar_telefone(p_e164 text) → text` (nulo se válido; senão um código de motivo). Regras: formato `+` e 8 a 15 dígitos; se começa
    por `+55`, regra brasileira completa (DDD existente, nove dígitos começando por 9, sem todos os dígitos iguais); senão, o código do país precisa existir em
    `paises_telefone`, o tamanho nacional precisa estar entre os possíveis e, quando o país distingue celular de fixo, o número precisa casar o padrão de celular.
  - `salvar_meus_dados` e o gatilho do cadastro chamam `validar_telefone`; um número recusado levanta `telefone_invalido` (nunca é gravado).
- **Motivo**: o banco é a barreira que vale para o acesso direto (RF-015). A tabela vem **da mesma biblioteca** (gerada por script), então as duas camadas não
  discordam. Um teste compara a lista de exemplos de celular de cada país (que a biblioteca fornece) com a função do banco.
- **Risco conhecido e tratado**: padrões de celular da biblioteca são expressões regulares de JavaScript; o Postgres usa outra sintaxe (ARE). Os padrões de
  telefone usam só dígitos, grupos, alternância e quantificadores, compatíveis. O script gerador **rejeita** (falha o build do script) qualquer padrão que o
  Postgres não aceite, e o teste de exemplos por país prova a equivalência.
- **Descartado**: só validar no app (acesso direto grava lixo); regex fixa de comprimento no banco (aceita fixo e números impossíveis); serviço externo de validação
  (pago ou com envio de dados pessoais; fere os princípios V e VI).

## D6. Biblioteca e peso no navegador

- **Decisão**: `libphonenumber-js` só em código de servidor (ações e script gerador); o navegador recebe só a **máscara brasileira** escrita à mão (poucas
  linhas) e valida no envio. Nome de país em português por `Intl.DisplayNames` (grátis, embutido); o campo de país é um `<select>` nativo (acessível e leve).
- **Motivo**: a biblioteca completa tem alguns milhões de bytes de metadados; levá-la ao celular pioraria a tela de cadastro (princípio I e metas da 009).
- **Descartado**: validar ao vivo no navegador com a biblioteca (peso); máscara internacional ao vivo (cada país tem a sua; sem ganho para o público, que é
  quase todo brasileiro).

## D7. Formato guardado e exibição

- **Decisão**: `telefone_e164` (ex.: `+5511956732628`) e `telefone_pais` (código ISO, ex.: `BR`, para escolher a máscara e a bandeira de exibição). Exibição:
  Brasil como `(11) 95673-2628`; demais países no formato internacional da biblioteca (`+351 912 345 678`), calculado no servidor.
- **Motivo**: um único formato; a exibição é derivada. Duplicados são aceitos: **sem** índice único (RF-018).

## D8. Telefone no cadastro por e-mail (metadados) e acesso direto

- **Decisão**: `signUp` leva `sexo`, `telefone` (E.164) e `maioridade` nos metadados. O gatilho de criação do perfil chama a mesma validação e grava
  `dados_pessoais` **só com o que for válido**; o que for inválido fica vazio e **nunca impede a criação da conta** (mesma regra que `criar_pedidos_do_cadastro`
  já segue). A conta incompleta não aparece na fila (D2) e a pessoa vai para "Complete seu cadastro" bloqueante ao confirmar o e-mail.
- **Motivo**: cobre RF-007 e RF-008: ninguém "conclui o cadastro" sem dados válidos, nem chamando a API direto, e o app continua sem falha de criação.
- **Descartado**: recusar a criação da conta pelo gatilho (a constituição e a 001 já decidiram que o cadastro não falha por causa de dados auxiliares; e falha no
  gatilho gera erro técnico cru).

## D9. Google e "Complete seu cadastro"

- **Decisão**: **uma página só**, `(situacao)/completar-cadastro` (esse grupo exige login, não aprovação, e cada página confere a situação da pessoa), com o
  componente `FormularioDadosPessoais` em **dois modos** escolhidos pela situação da conta: **bloqueante** para `pendente` incompleto (Google ou metadados inválidos;
  pede sexo, telefone, ministérios e confirmação de idade; sem "Agora não") e **adiável** para `aprovado` incompleto (pede só o que falta, sem confirmação de idade, com
  "Agora não"). `destinoPara` ganha o parâmetro `cadastroCompleto`.
- **Por que uma página**: o Next.js recusa duas páginas que resolvem para o mesmo endereço, mesmo em grupos de rota diferentes (o build quebra). Resolvido na análise
  (achado C1).
- **"Agora não"**: cookie de **sessão** `adiar_cadastro` (sem data de validade; some ao fechar o navegador, com teto de 12 h), gravado por ação do servidor.
  Entrar de novo (`destinoPosLogin`) apaga o cookie e leva à tela. A tela também aparece ao abrir `/inicio` sem o cookie. Nunca é exigida por outras telas
  (RF-020: não bloqueia leitura de escalas, informativos e estudos).
- **Motivo**: "no acesso seguinte" = próxima visita; cookie de sessão não exige tabela nem dado novo.
- **Descartado**: guardar "adiado em" no banco (dado novo sem finalidade); bloquear qualquer rota até completar (contraria RF-020).

## D10. Ministérios para quem entra pelo Google

- **Decisão**: a tela bloqueante mostra o `SeletorMinisterios` existente para quem não tem pedido nem participação, e envia os pedidos pela função que já
  existe (`pedir_entrada`, que já aceita conta pendente). Nada novo no banco.
- **Motivo**: reaproveita o que a 002 entrega ("quem entrou por Google escolhe os ministérios na tela de espera").

## D11. Confirmação de idade

- **Decisão**: caixa de seleção obrigatória no cadastro e na tela bloqueante; grava `maioridade_confirmada_em` (data e hora). Texto: "Tenho 18 anos ou mais, ou
  tenho autorização de um responsável para usar o app", com links para termos e privacidade. Contas antigas não a recebem (premissa da spec).
- **Motivo**: é a decisão sobre menores que a constituição deixou pendente; guardar só a data da declaração é o mínimo.

## D12. Louvor: sexo só da pessoa

- **Decisão**: migração `…0006` (a) reescreve com `create or replace` as funções que juntavam `sexos_participantes` (`listar_dados_apoio`,
  leitura do mês, leitura de regras vigente: arquivos `20261125120004`, `…0005` e `20261201120002`) para ler `dados_pessoais.sexo`; (b) remove
  `definir_sexo`, `sexos_participantes` e as políticas/grants dela; (c) descarta os valores antigos (contas fictícias, decisão de 2026-12-04). Quem não informou
  continua sendo `null`, e o motor (`gerar.ts`) já trata `null` como "sem sexo informado".
- **App**: `salvarSexos` e `EditorSexo` saem; entra `ListaSexoLeitura` na tela de cadastros do Louvor, que mostra o sexo ou "ainda não informado pela pessoa".
- **Motivo**: o motor não muda (usa `sexo | null`); só muda a origem do dado. Menos código que a tabela de transição (YAGNI).
- **Impacto em testes existentes**: pgTAP 055, 056, 058, 060, 065, e2e `louvor-*`, `regras-publicar`, `acessibilidade`, massa `scripts/auditoria/massa-ficticia.sql`,
  `scripts/louvor/carregar-local.ts` e `seed.sql` usam sexo por líder; passam a usar `dados_pessoais`. O teste 058 é reescrito (sexo só leitura; escrita pelo líder recusada).

## D13. Telefone só onde é necessário

- **Decisão**: o telefone sai **somente** de `listar_contatos_ministerio` (lista de participantes do ministério) e `listar_contatos_aprovados` (Usuários, administrador).
  Nenhuma outra função o devolve, nem exportação (`relatorio.ts`, `prompt-ia.ts`, arquivo de regras). Um teste de **varredura** (Vitest) falha se `telefone` ou `sexo`
  aparecerem juntos de `nome` em módulos de exportação; um pgTAP confere que as funções do Louvor para IA não devolvem telefone.
- **"Detalhe da pessoa"**: não há tela própria hoje; o cartão da pessoa na tela **Usuários** (administrador) cumpre o papel. Líderes veem na lista de participantes.

## D14. WhatsApp

- **Decisão**: `AcaoWhatsApp` é um link `https://wa.me/<dígitos do E.164>` (`target="_blank"`, `rel="noopener noreferrer"`). Abre o app no celular e o WhatsApp Web
  no computador; sem texto pré-preenchido; sem API paga; nada é enviado pelo app.
- **Registrado**: mensagens automáticas e qualquer integração exigirão consentimento próprio, separado e revogável, e decisão em `docs/decisions/`
  (constituição, princípio V); a ADR 0021 registra a restrição.
- **Descartado**: API do WhatsApp Business (custo e consentimento); `tel:` (não abre o WhatsApp).

## D15. Privacidade e documentação

- Página de privacidade: lista nome, e-mail, sexo e telefone com finalidade, quem vê e como corrigir/apagar; remove a frase "únicos dados pessoais" e atualiza a data;
  menciona a confirmação de idade e que não há mensagens automáticas. Texto novo no **mesmo PR** (constituição V).
- ADR 0021 (tabela fechada, marcador, visibilidade, Louvor) e ADR 0022 (validação de telefone, biblioteca, tabela gerada, risco ARE).
- `docs/estrutura.md`: nova linha da área **Perfil e contato** e o pgTAP 115–121.

## D16. Medição e desempenho

- `obterSessao` não ganha chamada; `destinoPosLogin` lê `cadastro_completo` junto de `situacao` e `papel` (já no mesmo `select`). A lista de participantes ganha **uma**
  chamada (`listar_contatos_ministerio`) **somente para quem decide** (paralela à de participantes). A medição da 009 (`scripts/auditoria`) é repetida nas telas de
  conta e participantes antes e depois (critério: sem piora acima da variação medida).
