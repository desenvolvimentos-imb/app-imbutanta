# Roteiro de Validação: Cadastro Completo e Perfil

Guia para provar que a funcionalidade funciona de ponta a ponta. Não traz código; os detalhes estão nos [contratos](contracts/) e no [modelo de dados](data-model.md).
Só dados fictícios: "Pessoa NN", e-mails `@teste.local` e telefones de teste (por exemplo, `(11) 95673-2628` é o exemplo de formato; números de teste ficam no seed).

## Pré-requisitos

```bash
npx supabase start
npx supabase db reset
npm run dev
```

O `seed.sql` cria o administrador e contas fictícias, todas com sexo e telefone fictícios (exceto as criadas de propósito sem eles para testar o "Complete seu cadastro").

## Verificações automáticas

| Comando | O que prova |
|---|---|
| `npm run lint` e `npm run typecheck` | código e tipos |
| `npm test` | máscara, normalização, mensagens, completude, destinos e a varredura de exportações (sem telefone e sem nome junto de sexo) |
| `npm run test:db` | pgTAP 115 a 121: tabela fechada, matriz de quem vê o quê, validação do telefone por país, salvar, completude e fila, Louvor, exclusão |
| `npm run test:integracao` | acesso direto à API com o token de cada papel |
| `npm run test:e2e` | os fluxos abaixo, no celular e no computador, com axe |

## Roteiro manual (celular 375 px e computador 1440 px)

1. **Cadastro novo (US1, US2)**: em `/cadastrar`, conferir os campos novos e as explicações ao lado de sexo e telefone. Tentar concluir sem sexo, sem telefone, sem a caixa
   de idade: o app diz quais campos corrigir e não apaga o digitado. Digitar `11956732628`: vira `(11) 95673-2628`. Colar `+55 11 95673-2628`: ajusta. Testar: letras, 10 dígitos,
   DDD `20`, `(11) 3456-7890` (fixo), `(11) 99999-9999`. Cada recusa traz o motivo e o exemplo.
2. **Outro país (US3)**: marcar "Meu número é de outro país", escolher Portugal (+351), digitar `912 345 678` (aceito) e `12345` (recusado, motivo de número). Voltar ao modo brasileiro:
   o que foi digitado antes continua lá. Usar o mesmo número em duas contas: ambas aceitas.
3. **Google ou conta incompleta (US1)**: conta nova sem dados completos cai em "Complete seu cadastro" bloqueante, não aparece na fila de aprovação e, ao completar, aparece.
4. **Conta antiga (US4)**: entrar com uma conta aprovada sem sexo e telefone: vê "Complete seu cadastro". "Agora não" leva ao app; ler escalas, informativos e estudos funciona; ao
   fechar o navegador e entrar de novo a tela volta. Completar: some.
5. **Minha conta (US5)**: editar nome, sexo e telefone; ver o aviso do e-mail; apagar o telefone e salvar é recusado com a explicação; excluir a conta apaga tudo (conferir no
   banco local que `dados_pessoais` ficou sem a linha).
6. **Quem vê (US6)**: com as contas de teste (administrador, líder de X, participante, sem ministério, pendente): conferir o telefone na lista de participantes (só administrador e líder do
   ministério), no cartão em Usuários (administrador) e a ausência para os demais. Remover um participante de X: o líder de X deixa de vê-lo na hora.
7. **WhatsApp (US7)**: como líder, tocar em "Abrir conversa no WhatsApp" em um número brasileiro e em um internacional: abre o WhatsApp (ou o WhatsApp Web) com o número certo e sem texto.
8. **Louvor (US8)**: em `/ministerios/<louvor>/louvor/cadastros`, o sexo aparece só para leitura; quem não informou aparece como "ainda não informado pela pessoa" e o painel avisa. Trocar o
   sexo em "Minha conta" e gerar a escala: a composição vocal usa o novo valor. Conferir o arquivo para IA externa: sem nome junto de sexo ou telefone.
9. **Privacidade (US9)**: abrir `/privacidade` e conferir nome, e-mail, sexo e telefone, cada um com finalidade, quem vê e como corrigir ou apagar.
10. **Teclado e leitor de tela**: percorrer cadastro, "Complete seu cadastro" e "Minha conta" só com teclado (Tab, Backspace, setas, colar com Ctrl/Cmd+V); o campo de telefone tem rótulo e leitor
    de tela lê o exemplo e o erro.

## Sabotagens (provam que os testes protegem)

Aplicar uma a uma, confirmar vermelho e desfazer (lista completa em [matriz-permissoes.md](contracts/matriz-permissoes.md) §5): conceder `select` em `dados_pessoais`; deixar o líder ler
pendentes; aceitar telefone fixo brasileiro; deixar o líder gravar sexo; incluir telefone no arquivo para IA.

## Desempenho

Repetir `scripts/auditoria` (medição das telas `/conta` e `/ministerios/<id>`) antes e depois; critério: sem piora acima da variação medida e **nenhuma chamada nova** por tela logada, além de
`listar_contatos_ministerio` na lista de participantes para quem decide.
