# Contrato do banco: funções (RPC)

Convenções do projeto: a mensagem do erro é o código; o app traduz para português. Toda função é `security definer`, com `search_path = public`, e tem
`revoke execute … from public, anon` e `grant execute … to authenticated` (exceto as marcadas "interna", sem `execute` para ninguém).

Erros desta funcionalidade: `sem_permissao`, `nome_invalido`, `sexo_invalido`, `telefone_invalido` (com `detail` = motivo: `formato`, `pais`,
`codigo_local`, `numero`, `fixo`, `ddd`, `tamanho`, `repetido`), `maioridade_obrigatoria`, `nao_encontrado`.

## 1. `validar_telefone(p_e164 text) → text` (pura, `stable`)

Devolve **nulo** se o número é válido e o **motivo** (código acima) se não. Regras em [telefone.md](telefone.md). Chamada pelo gatilho de `dados_pessoais`, por
`salvar_meus_dados` e pelo gatilho de criação do cadastro. `grant execute` a `authenticated` (a tela pode usar para dar a mensagem certa se quiser; o app usa a biblioteca).

## 2. `pode_ver_dados_de(p_alvo uuid) → boolean` (interna, `stable`)

Verdadeiro quando: `auth.uid() = p_alvo`; **ou** quem chama é administrador aprovado e o alvo está aprovado; **ou** o alvo está aprovado e participa de um ministério
ativo que quem chama lidera. Sem `execute` para ninguém: só outras funções a chamam. Sem sessão (`auth.uid()` nulo): falso.

## 3. `ver_meus_dados() → jsonb`

Devolve `{ sexo, telefone_e164, telefone_pais, maioridade_confirmada }` da pessoa logada (campos nulos se não preenchidos). Sem sessão: nulo.

## 4. `salvar_meus_dados(p_nome text, p_sexo public.sexo_pessoa, p_telefone text, p_pais text, p_maioridade boolean) → void`

Uma transação, sempre sobre `auth.uid()`:

1. Sem sessão: `sem_permissao`.
2. Nome (2 a 100 caracteres, sem espaços nas pontas): senão `nome_invalido`. Atualiza `perfis.nome`.
3. `p_sexo` nulo: `sexo_invalido`.
4. `p_telefone` (E.164) e `p_pais` válidos por `validar_telefone` e `paises_telefone`: senão `telefone_invalido` com o motivo. **Vazio é recusado** (o telefone é obrigatório; para
   apagar tudo, a exclusão da conta).
5. `p_maioridade`: se a conta está `pendente` e ainda não confirmou, precisa ser verdadeiro (`maioridade_obrigatoria`); se verdadeiro, grava `maioridade_confirmada_em = now()` (só
   na primeira vez); em conta aprovada é ignorado.
6. Grava/atualiza `dados_pessoais`; o gatilho recalcula `cadastro_completo`. Falha em qualquer passo desfaz tudo (nada parcial, princípio III).

## 5. `listar_contatos_ministerio(p_ministerio uuid) → table (perfil_id uuid, sexo public.sexo_pessoa, telefone_e164 text, telefone_pais text)`

Só quem **gere** o ministério (`eh_gestor_de`: líder dele ou administrador). Devolve uma linha por **participante aprovado** do ministério para o qual `pode_ver_dados_de`
é verdadeiro. Quem não gere, ministério inexistente ou sem sessão: **zero linhas** (sem revelar nada). Para ministério desativado, só o administrador.

## 6. `listar_contatos_aprovados() → table (perfil_id uuid, sexo …, telefone_e164 text, telefone_pais text)`

Só administrador aprovado: todas as pessoas **aprovadas**. Os demais: zero linhas. Alimenta o cartão da pessoa em **Usuários**.

## 7. Louvor (reescritas)

| Função | Mudança |
|---|---|
| `listar_dados_apoio(p_ministerio)` | `'sexo'` de cada participante vem de `dados_pessoais.sexo`; continua só para gestor; sem telefone |
| Leitura do mês e leitura de regras vigente | Pessoas com `sexo` de `dados_pessoais` (nulo = sem sexo informado); sem telefone |
| `definir_sexo` | **Removida** |

O motor (`src/lib/louvor/gerar.ts`) não muda: continua recebendo `sexo: "masculino" | "feminino" | null`.

## 8. Gatilho de criação do perfil (`sincronizar_perfil_auth`)

Na criação (`insert` em `auth.users`), lê `raw_user_meta_data` (`sexo`, `telefone`, `telefone_pais`, `maioridade = 'true'`), valida com as mesmas funções e grava
`dados_pessoais` só com o que for válido. Qualquer falha vira `raise warning`, nunca impede a conta (como `criar_pedidos_do_cadastro`). Alterar metadados depois **não** altera
`dados_pessoais` (só o `insert` conta).

## 9. Efeito em funções existentes (sem mudança de código)

`excluir_minha_conta` apaga `dados_pessoais` por cascata. `listar_participantes` **não** muda e **não** devolve sexo nem telefone (colegas veem só nome e papel, RF-030).
