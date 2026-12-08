# Contrato de telas e rotas

Os padrões de tela vêm de [docs/navegacao-e-padroes.md](../../../docs/navegacao-e-padroes.md) (012). Toda tela nova entra em `ROTAS` de
`src/lib/navegacao/definicao.ts` (o teste `navegacao-rotas` falha se faltar).

| Rota | Grupo | Quem acessa | O que é |
|---|---|---|---|
| `/meus-dados` | `(titular)` | **qualquer pessoa logada**, de qualquer situação | A tela: seções, atalho de excluir conta, botões de baixar, data do último download |
| `/meus-dados/confirmar` | `(titular)` | qualquer pessoa logada | Confirmar identidade (senha ou Google); aceita `formato` (`leitura` ou `estruturado`) |
| `/meus-dados/baixar` | `(titular)` | qualquer pessoa logada | **Só `POST`** (campo `formato`); devolve o arquivo. `GET` → 405 |
| `/conta` | `(app)` | aprovada | A seção do formulário passa a se chamar "Editar meus dados" e acima dela há o cartão "Meus dados" (link para `/meus-dados`) |
| `/aguardando-aprovacao`, `/cadastro-recusado`, `/acesso-removido` | `(situacao)` | pessoa da situação | Ganham o link "Meus dados" |
| `/privacidade` | `(legal)` | todos | Itens novos (ver §4) |

Na navegação, `/meus-dados` tem `pai: "/conta"` e `area: null` (sem destino próprio no menu). Está em `ROTAS`, **não** em `ACESSO_POR_PAPEL`. `/meus-dados/baixar` (só `POST`, devolve arquivo) **não** está em `ROTAS`: não é uma tela.
`destinoPara` devolve `null` para `/meus-dados` e filhas em **qualquer** situação (e mesmo para pendente com cadastro incompleto).

## 1. Tela `/meus-dados`

1. Título "Meus dados" e uma frase: "É isto que o app guarda sobre você. Você pode baixar uma cópia."
2. Seis seções, cada uma com **título (`h2`)**, a frase "Para que serve", os dados (lista de definição ou tabela, conforme a seção), e "Como corrigir ou apagar".
   Seção vazia: "Não há nada registrado nesta seção."
3. Escalas com troca: "Você pediu a troca de uma vaga (data, ministério, situação)" ou "Você foi indicada(o) para uma troca (…)", sem a outra pessoa.
4. Bloco **"Baixar uma cópia"**: duas ações, "Baixar para ler e imprimir (arquivo .html)" e "Baixar para levar a outro serviço (arquivo .json)", mais o
   aviso "O arquivo tem seus dados pessoais. Guarde-o com cuidado e não o compartilhe." **antes** do botão; uma frase "Para imprimir: abra o arquivo no
   navegador e use Imprimir (você também pode salvar como PDF)."; "Último download: 08/12/2026 às 14:32" (ou "Você ainda não baixou uma cópia").
5. Bloco **"Excluir minha conta"**: o texto "A exclusão apaga os dados descritos nesta tela." e o atalho para a exclusão que já existe (`ExcluirConta`).
   Para pendente, recusada e sem acesso, o atalho leva ao mesmo componente (a exclusão já funciona para qualquer situação).
6. Computador: a partir de `lg`, as seções ficam empilhadas à esquerda e o bloco de baixar e o de excluir ficam numa coluna lateral fixa (padrão "painel" da 012);
   texto de leitura com largura confortável. Celular: uma coluna; botões com área de toque do padrão do app.

## 2. Rota `POST /meus-dados/baixar`

Corpo: `formato=leitura|estruturado` (formulário comum, sem JavaScript obrigatório).

| Situação | Resposta |
|---|---|
| Sem login | redirecionamento a `/entrar` (o `proxy.ts` já faz isso; a rota confere de novo e responde `401` se chamada por fora do navegador) |
| `formato` inválido | volta à tela com mensagem "Escolha um formato válido." |
| Entrada antiga | `303` para `/meus-dados/confirmar?formato=…` |
| Limite atingido | volta à tela com "Você já baixou 5 cópias na última hora. Tente de novo às 15:40." (hora de `liberado_em`, fuso America/Sao_Paulo) |
| Erro ao ler, montar ou registrar | volta à tela com "Não conseguimos gerar sua cópia agora. Tente de novo em instantes." Nada é gravado |
| Sucesso | `200` com o arquivo; cabeçalhos `Content-Type`, `Content-Disposition: attachment; filename="meus-dados-AAAA-MM-DD.html|json"`, `Cache-Control: no-store`, `X-Content-Type-Options: nosniff` |

Mensagens de retorno à tela viajam por um parâmetro curto e fixo (`?aviso=limite&ate=...`, `?aviso=falha`), nunca por texto livre; a tela só mostra mensagens
de uma lista conhecida. A rota confere que o pedido veio do mesmo site (`Origin` ou `Sec-Fetch-Site`) antes de gerar.

## 3. Tela `/meus-dados/confirmar`

- Explica: "Para baixar seus dados, confirme que é você." e mostra o e-mail da conta.
- **Conta que entra por senha**: campo de senha e botão "Confirmar". Erro de senha: "Senha incorreta." (mesma regra de bloqueio do Supabase para tentativas).
- **Conta que entra por Google**: botão "Confirmar com o Google" (a pessoa escolhe a conta no Google de novo).
- Contas com os dois meios: o do **método da sessão atual**; link "Confirmar de outro jeito" para o outro.
- Depois de confirmar: volta a `/meus-dados?formato=…` com o formato marcado e o aviso "Identidade confirmada. Baixe agora." e o botão "Baixar agora".
- Sem `formato` válido: volta a `/meus-dados` sem marcação. O `voltar` passa pela validação existente (`caminhoVoltarSeguro`).

## 4. Página de privacidade (RF-025)

Dois acréscimos, nos textos fixos:

- "**Seus dados, em sua mão.** Em Minha conta > Meus dados você vê tudo o que o app guarda sobre você e pode baixar uma cópia (um arquivo para ler e imprimir e
  um arquivo para levar a outro serviço). A cópia é gerada na hora, não fica guardada no app e só você a obtém. Guardamos apenas a data e a hora em que você a baixou."
- "**Classificações dos líderes.** Líderes dos ministérios, como o Louvor, registram informações para montar as escalas (funções, restrições do mês,
  exceções, grupos familiares e dependências). Elas não aparecem em Meus dados porque são registros de organização, mas você pode pedir informações sobre
  elas ao líder do ministério ou à igreja."

## 5. Acessibilidade

- Seções com `h2` e `aria-labelledby`; listas de definição para pares rótulo/valor; tabelas com `th scope`.
- Avisos de limite, falha e identidade confirmada com `role="status"`/`role="alert"`, ligados ao botão por `aria-describedby`.
- Botões de download com texto completo (sem "clique aqui"); o formato vai no texto do botão.
- Foco: depois de voltar da confirmação, o foco vai para o aviso "Identidade confirmada".
- axe sem violações em celular (375 px) e computador (1280 px), em `tests/e2e/meus-dados.spec.ts`.
