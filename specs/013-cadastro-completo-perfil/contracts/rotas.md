# Contrato de telas e rotas

Os padrões de tela vêm de [docs/navegacao-e-padroes.md](../../../docs/navegacao-e-padroes.md) (012). Toda tela nova entra em `ROTAS` de `src/lib/navegacao/definicao.ts`
(o teste `navegacao-rotas` falha se faltar).

| Rota | Grupo | Quem acessa | O que é |
|---|---|---|---|
| `/cadastrar` | `(publico)` | visitante | Nome, e-mail, senha, **sexo, telefone**, ministérios, **confirmação de idade** |
| `/completar-cadastro` | `(situacao)` | conta **pendente incompleta** (modo **bloqueante**) ou **aprovada incompleta** (modo **adiável**) | **Uma página só**, dois modos pela situação da conta. Bloqueante: sexo, telefone, ministérios (se não tem pedido), confirmação de idade, sem "Agora não". Adiável: só o que falta, com a explicação de cada dado e **"Agora não"** |
| `/conta` | `(app)` | qualquer aprovada | Minha conta: editar nome, sexo, telefone; ver e-mail (nota "é o login") e papel; sair; excluir conta |
| `/ministerios/[id]` | `(app)` | participantes; quem decide vê telefone | Lista de participantes: líder e administrador veem telefone formatado e **"Abrir conversa no WhatsApp"** |
| `/usuarios` | `(app)` | administrador | Cartão da pessoa com sexo e telefone (aprovadas) e a ação do WhatsApp |
| `/ministerios/[id]/louvor/cadastros` | `(app)` | gestor do Louvor | Sexo **só leitura** ("informado pela pessoa" ou "ainda não informado pela pessoa") |
| `/privacidade` | `(legal)` | todos | Lista nome, e-mail, sexo e telefone: finalidade, quem vê, como corrigir ou apagar |

`/completar-cadastro` é **uma página só** (o Next.js não aceita duas páginas no mesmo endereço) com o componente `FormularioDadosPessoais` em dois modos; o modo depende da situação da conta (pendente: bloqueante; aprovada: adiável).

## Redirecionamentos (`destinoPara` ganha `cadastroCompleto`)

| Situação | Cadastro | Vai para |
|---|---|---|
| pendente | incompleto | `/completar-cadastro` (bloqueante); qualquer outra rota volta para ela |
| pendente | completo | `/aguardando-aprovacao` (como hoje) |
| aprovada | incompleto, **sem** cookie `adiar_cadastro` | ao entrar (`destinoPosLogin`) e ao abrir `/inicio`: `/completar-cadastro` (adiável) |
| aprovada | incompleto, **com** cookie | usa o app normalmente |
| aprovada | completo | como hoje; `/completar-cadastro` redireciona a `/inicio` |
| recusada, acesso removido | qualquer | como hoje |

**"Agora não"**: ação do servidor grava o cookie `adiar_cadastro` (`httpOnly`, `sameSite=lax`, `path=/`, **sem** data de validade, teto de 12 h) e redireciona para a página
pedida (`voltar`, validada por `caminhoVoltarSeguro`) ou `/inicio`. `destinoPosLogin` apaga o cookie ao entrar. Nenhuma rota além de `/inicio` e do pós-login exige a tela.

## Textos fixos da interface

- Sexo, ao lado do campo: "Usado para compor as vozes das escalas do Louvor. Só líderes e administradores veem."
- Telefone, ao lado do campo: "Líderes e administradores usam para entrar em contato sobre escalas. Só eles veem."
- Confirmação de idade: "Tenho 18 anos ou mais, ou tenho autorização de um responsável para usar o app."
- Minha conta, e-mail: "O e-mail é o login da conta e não pode ser alterado aqui."
- Telefone vazio em "Minha conta": "O telefone é obrigatório. Para remover todos os seus dados, use a exclusão da conta."
