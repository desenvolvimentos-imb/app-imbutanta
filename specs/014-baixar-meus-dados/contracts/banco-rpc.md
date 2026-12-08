# Contrato do banco: funções, permissões, matriz de acesso e sabotagens

Convenção do projeto (ADR 0019/0021): tabela fechada, funções `security definer` com `search_path = public` fixo, `revoke … from public, anon` e `grant execute`
só a quem precisa. Migração: `supabase/migrations/20261208120001_meus_dados.sql`.

## 1. `meus_dados() returns jsonb`

- **Entrada**: nenhuma. A pessoa é sempre `auth.uid()`.
- **Sem login** (`auth.uid()` nulo): `raise exception 'nao_autenticado' using errcode = '28000'`.
- **Saída**: objeto com as chaves `conta`, `ministerios`, `escalas`, `disponibilidade`, `quiz`, `conteudos` ([data-model.md](../data-model.md)).
- **Não olha a situação da conta**: pendente, recusada e sem acesso também recebem os próprios dados.
- **Permissão**: `grant execute … to authenticated`; `revoke … from public, anon`.
- **Garantias** (cada uma tem teste, ver §4): só linhas de `auth.uid()`; nenhum id nem nome de outra pessoa na resposta; sem `decidido_por`/`adicionado_por`/`criada_por` de gestão.

## 2. `registrar_download_meus_dados(p_formato text) returns jsonb`

Ordem das verificações (a primeira que falha encerra, **sem gravar**):

1. `auth.uid()` nulo → `nao_autenticado` (28000).
2. `p_formato` fora de `('leitura', 'estruturado')` → `formato_invalido` (22023).
3. **Entrada recente**: carimbo mais novo em `auth.jwt() -> 'amr'` (campo `timestamp`, segundos) mais velho que **10 minutos**, ou ausente → `entrada_antiga` (42501).
4. `pg_advisory_xact_lock(hashtextextended('meus_dados:' || auth.uid(), 0))` (um download por pessoa por vez).
5. **Limite**: 5 ou mais linhas da pessoa na última hora → devolve `{ "liberado": false, "liberado_em": <timestamptz> }` e **não grava**.
   `liberado_em` = `baixado_em` da 5ª linha mais recente + 1 hora.
6. Grava a linha, apaga as além das 20 mais recentes e devolve `{ "liberado": true, "baixado_em": <timestamptz>, "limite": 5 }`. A resposta de recusa também traz `"limite": 5`.

- **Permissão**: `authenticated`; `revoke … from public, anon`.
- Parâmetros de 10 minutos, 5 por hora e 20 de histórico ficam em constantes **dentro da função** (um lugar só); o texto da tela lê o `limite` da resposta, não repete o número.

## 3. `locais_de_dados_pessoais() returns jsonb`

- Devolve, a partir do catálogo, `{ "tabelas": [ { "nome", "colunas": [ { "nome", "tipo", "referencia": null | "perfis" | "auth.users" } ] } ] }` para todas as tabelas
  do esquema `public` (exceto as do próprio Supabase) mais `auth.users` (só nomes de coluna).
- **Permissão**: **só `service_role`**; `revoke all … from public, anon, authenticated`. Teste pela API confirma que `authenticated` e `anon` levam `42501`.

## 4. Matriz de acesso (pgTAP e API)

Atores do seed (fictícios): Ana (administradora), Lucas (líder do Louvor e do Teatro), Marta (participante comum), Paulo (pendente), uma pessoa recusada,
uma com acesso removido e o visitante sem login.

| Ator | `meus_dados()` | `registrar_download_meus_dados` | `downloads_meus_dados` direto | `locais_de_dados_pessoais()` |
|---|---|---|---|---|
| Visitante (sem login) | `42501` (a execução é negada antes de a função rodar) | `42501` | `42501` | `42501` |
| Ana, Lucas, Marta | só os **próprios** dados | com entrada recente: grava; limite: recusa | `42501` | `42501` |
| Paulo (pendente), recusada, acesso removido | só os próprios dados | idem | `42501` | `42501` |
| `service_role` | (não se aplica) | (não se aplica) | (acesso total, só testes e manutenção) | lista |

Cenários que o pgTAP e o teste pela API **MUST** cobrir:

1. Cada ator recebe de `meus_dados()` somente linhas dele (compara com o conteúdo esperado do seed).
2. Ana e Lucas **não** recebem nada de Marta, nem tentando passar `p_pessoa`/`pessoa_id` extra (a função não tem parâmetro: a chamada com parâmetro extra falha como função inexistente).
3. Pedido de troca entre Marta e Lucas: Marta vê `lado = "pediu"`, Lucas vê `lado = "foi_indicada"`; **a resposta inteira, como texto, não contém o nome nem o id do outro** (varredura).
4. `preenchida_por_lider` é verdadeiro quando um líder preencheu e **não** traz o id dele.
5. Entrada antiga (carimbo de 11 minutos) → `entrada_antiga` e **nenhuma linha gravada**.
6. Limite: a 6ª chamada na mesma hora devolve `liberado = false` com `liberado_em` correto e **não grava**; depois de 1 hora (simulada) volta a gravar.
7. Duas chamadas simultâneas na borda do limite (4 gravadas): exatamente uma entra (teste de integração com chamadas em paralelo).
8. Excluir a conta apaga as linhas de `downloads_meus_dados` da pessoa.
9. A tabela `downloads_meus_dados` e a função de catálogo estão fechadas para `anon` e `authenticated`.
10. Conta recusada e com acesso removido recebem os próprios dados.

## 5. Sabotagens (provam que os testes pegam o erro)

Cada uma é aplicada à mão, o teste correspondente **deve falhar**, e depois é desfeita (como nas funcionalidades 011 e 013; registro no relatório final).

| # | Sabotagem | Teste que deve falhar |
|---|---|---|
| S1 | `meus_dados()` passa a aceitar um parâmetro de pessoa e usá-lo | cenário 2 |
| S2 | O pedido de troca devolve também `indicada_id`/`solicitante_id` | cenário 3 |
| S3 | `preenchida_por` volta a sair no JSON | cenário 4 |
| S4 | A checagem de entrada recente é removida | cenário 5 |
| S5 | O limite passa de 5 para 6 | cenário 6 |
| S6 | A trava por pessoa é removida | cenário 7 |
| S7 | `grant select` em `downloads_meus_dados` para `authenticated` | cenário 9 |
| S8 | `grant execute` de `locais_de_dados_pessoais` para `authenticated` | cenário 9 |
| S9 | Uma tabela nova com `perfil_id` sem entrada no registro | verificação do registro |
| S10 | Uma coluna nova em `dados_pessoais` sem classificação | verificação do registro |
| S11 | O HTML deixa de escapar o nome (nome com `<script>`) | teste unitário do arquivo de leitura |
| S12 | A seção `quiz` some do documento mas continua no registro como "entra" | teste de cobertura da cópia |
