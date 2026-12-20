# Bíblia: carregar o texto da BLIVRE em outro ambiente (Preview/produção)

**Quem executa: operador (Arthur).** Este procedimento é reprodutível e **não usa credenciais nem toca produção por si**: ele só prepara um arquivo SQL local. Aplicá-lo
num banco remoto é um passo manual do operador, com a credencial dele, e **não foi feito** (T074 segue aberta até lá). O texto da BLIVRE (CC BY 3.0 BR, [ADR 0043](decisions/0043-biblia-blivre-entrega-nvi-ntlh-extensoes.md))
**não vai ao Git**; o repositório é público.

Sem o texto, o ambiente mostra o leitor com o aviso "O texto desta versão ainda não foi carregado neste ambiente." e a janela de consulta não traz capítulo.

## 1. Preparar o arquivo (qualquer máquina com o repositório)

```bash
npx tsx scripts/biblia/baixar-blivre.ts
npx tsx scripts/biblia/importar-supabase.ts --versao blivre-2018-tr --seco            # valida formato e contagem (31 102 versículos), sem gravar
npx tsx scripts/biblia/importar-supabase.ts --versao blivre-2018-tr --exportar-sql    # gera dados-locais/biblia/blivre-2018-tr.importacao.sql
```

- `baixar-blivre.ts` baixa **só** `bliv-tr_vpl.zip` do release oficial `2018.2.0` e recusa qualquer SHA-256 diferente (zip `af8d9876…e2f1`, `.txt` `43e41dc7…8d52`).
- O `.sql` fica em `dados-locais/biblia/` (ignorado pelo Git), tem ~5 MB, roda em **uma transação**, é **idempotente** (apaga a revisão e grava de novo) e confere a contagem no fim.
- Nada é enviado a rede alguma por estes comandos (além do download do asset oficial).

## 2. Garantir que o catálogo está publicado no destino

A migração `20261219120010_biblia_blivre_catalogo.sql` (só números e crédito) já faz parte das migrações do app. Confirme que ela foi aplicada no destino antes de carregar o texto.

## 3. Aplicar (somente o operador, com a credencial dele)

```bash
psql "$URL_DO_BANCO_DE_DESTINO" -v ON_ERROR_STOP=1 -f dados-locais/biblia/blivre-2018-tr.importacao.sql
```

A conexão precisa de um papel que escreva em `public.biblia_versiculos` (dono do banco ou `service_role`; a tabela não tem escrita para `anon`/`authenticated`). Não coloque a URL em arquivo versionado.

## 4. Conferir

```sql
select count(*), count(distinct livro) from public.biblia_versiculos where versao = 'blivre-2018-tr' and revisao = '2018.2.0-tr';  -- 31102 | 66
```

Depois, entre no app com uma conta e abra `/biblia?livro=joao&capitulo=3` (36 versículos, crédito com links da fonte e da licença). Sem login, `/biblia` leva à tela de entrada.

## Reverter

```sql
delete from public.biblia_versiculos where versao = 'blivre-2018-tr' and revisao = '2018.2.0-tr';
```

O leitor volta ao aviso de "texto ainda não carregado". Não há outro estado a limpar.
