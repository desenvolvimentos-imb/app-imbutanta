# Guia de Validação: Baixar Meus Dados

Como provar, de ponta a ponta, que a funcionalidade funciona. Detalhes em [contracts/](contracts/) e [data-model.md](data-model.md).

## Pré-requisitos

```bash
npx supabase start          # banco local (Docker)
npx supabase db reset       # aplica migrações e o seed (pessoas FICTÍCIAS)
npm run dev
```

Contas de teste do seed (senha `Senha1234`): `admin@teste.local` (Ana), `lider@teste.local` (Lucas), `membro@teste.local` (Marta), `pendente@teste.local` (Paulo).
Nenhum dado real entra no repositório.

## Conceitos de teste usados nesta funcionalidade (explicação para quem está aprendendo)

- **Teste de banco (pgTAP)**: roda SQL dentro do banco e confere o resultado. Aqui, simula cada pessoa ("entra como Marta") e confere que `meus_dados()` só devolve
  dados dela. É o teste mais forte, porque a regra de segurança mora no banco.
- **Teste pela API**: usa a chave pública, como um navegador ou um curioso faria, para provar que quem não deve não consegue chamar a função nem ler a tabela.
- **Sabotagem**: estraga a regra de propósito (por exemplo, devolver o id da outra pessoa na troca) e confere que **algum teste falha**. Se nenhum falhar, o
  teste não protege nada. As sabotagens estão em [contracts/banco-rpc.md](contracts/banco-rpc.md) §5.
- **Varredura de vazamento**: transforma a resposta inteira em texto e procura o nome e o id de quem **não** deveria aparecer.
- **Teste de cobertura do registro**: confere que o que o registro diz que "entra na cópia" realmente aparece na cópia, e que nenhum local do banco ficou
  sem classificação.

## Passo 0: confirmar o carimbo de entrada (risco R1, antes de escrever a tela)

1. Entre como Marta e, em um teste rápido de integração, leia `getClaims()` e confira que `amr` traz `{ method: "password", timestamp: <segundos> }`.
2. Espere a renovação do token (ou force `refreshSession()`) e confira que o `timestamp` **não mudou**.
3. Entre por Google (ambiente de desenvolvimento) e confira `amr` com `method: "oauth"`.
4. Se algum item falhar, use o plano B da D7 (`last_sign_in_at`) e anote o resultado no `research.md`.

## Cenários de validação

| # | O que fazer | Resultado esperado | História |
|---|---|---|---|
| 1 | Marta abre Minha conta e toca em "Meus dados" | Vê as seis seções, cada uma com "Para que serve" e "Como corrigir ou apagar"; seções vazias dizem "Não há nada registrado" | 1 |
| 2 | Marta tem uma troca com Lucas; abre Escalas em "Meus dados" | Vê "Você pediu a troca…" sem nome nem identificação de Lucas | 1 |
| 3 | Marta corrige o telefone em Minha conta e volta | O telefone novo aparece | 1 |
| 4 | Marta baixa o arquivo de leitura | O aviso aparece antes; o arquivo `.html` abre no navegador, tem as mesmas seções e textos da tela e imprime | 2 |
| 5 | Marta baixa o arquivo estruturado | O `.json` abre, é válido e tem os mesmos dados da tela | 2 |
| 6 | Espere 11 minutos (ou use a conta com entrada antiga do teste) e baixe | Vai a "Confirmar identidade"; depois de confirmar, volta com o formato marcado e "Baixar agora" | 3 |
| 7 | Chame `POST /meus-dados/baixar` sem login | Redireciona a `/entrar`; nada é entregue | 3 |
| 8 | Ana e Lucas tentam obter a cópia de Marta (por tela e por API) | Recusado; só conseguem a própria | 3 |
| 9 | Baixe 5 vezes e tente a 6ª | A 6ª não entrega nada e informa o horário em que dá para tentar | 4 |
| 10 | Derrube o banco local no meio (ou faça a função falhar) e baixe | Mensagem em português; nada gravado; "último download" não muda | 4 |
| 11 | Rode a verificação do registro | Passa. Depois crie uma tabela com `perfil_id` sem registrar | Falha dizendo qual tabela falta | 5 |
| 12 | Leia a página `/privacidade` sem login | Mostra os dois itens novos | 6 |
| 13 | Paulo (pendente) e a conta recusada abrem "Meus dados" pelo link da tela de situação | Veem os próprios dados e baixam | 1, 3 |
| 14 | Celular (375 px) e computador (1280 px): tela e fluxo de baixar, só com teclado e com leitor de tela | Sem rolagem horizontal, sem sobreposição, axe sem violações | 7 |
| 15 | Marta exclui a conta (conta de teste descartável) | As datas de download somem junto (confere no banco) | 1 |

## Comandos de teste

```bash
npm run lint && npm run typecheck && npm test          # unitários
npm run test:db                                         # pgTAP (123 a 126 são desta funcionalidade)
npm run test:integracao                                 # acesso pela API e verificação do registro
npm run test:e2e                                        # celular e computador, axe
```

## Verificação manual em celular (obrigatória, constituição)

Abra o arquivo `.html` baixado no celular (Android e iPhone, se possível): confira se abre e se dá para imprimir ou salvar como PDF. Se algum aparelho
não abrir, registre na ADR 0023 como motivo para oferecer PDF depois.
