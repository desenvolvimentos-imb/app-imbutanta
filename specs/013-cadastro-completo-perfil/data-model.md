# Modelo de Dados: Cadastro Completo e Perfil

Só o que muda. Tudo que não aparece aqui (perfis, ministérios, participações, pedidos) segue como está. Os nomes de colunas seguem o padrão do projeto
(português, sem acento).

## 1. `dados_pessoais` (nova, tabela fechada)

Uma linha por pessoa. **Sem `grant` e sem política para `anon` e `authenticated`** (ver [research D1](research.md)): só as funções do
[banco-rpc.md](contracts/banco-rpc.md) leem e escrevem. `row level security` ligado, para que um `grant` futuro esquecido continue sem efeito.

| Coluna | Tipo | Regra |
|---|---|---|
| `perfil_id` | `uuid` chave primária | referencia `perfis(id)` com `on delete cascade` (a exclusão da conta apaga a linha: RF-025 e RF-042) |
| `sexo` | `public.sexo_pessoa` (já existe: `masculino`, `feminino`) | nulo até a pessoa informar |
| `telefone_e164` | `text` | nulo ou válido por `validar_telefone` (check no banco); **sem índice único** (RF-018) |
| `telefone_pais` | `text` (2 letras maiúsculas) | país escolhido (`BR` por padrão); nulo se não há telefone; precisa existir em `paises_telefone` |
| `maioridade_confirmada_em` | `timestamptz` | data e hora da confirmação de idade (RF-005); nulo para contas anteriores |
| `atualizado_em` | `timestamptz` | atualizado a cada gravação |

Restrições (`check`): `telefone_e164 ~ '^\+[1-9][0-9]{7,14}$'` quando preenchido; `telefone_pais` e `telefone_e164` ambos nulos ou ambos preenchidos;
`telefone_pais ~ '^[A-Z]{2}$'`. A validação completa por país fica na função `validar_telefone`, chamada pelo gatilho de gravação (um `check` não pode consultar outra
tabela).

Gatilho `antes de inserir ou atualizar`: chama `validar_telefone(telefone_e164)` e levanta `telefone_invalido` se não for nulo e for inválido; atualiza
`atualizado_em`. Gatilho `depois de inserir ou atualizar`: recalcula `perfis.cadastro_completo` (§3).

## 2. `paises_telefone` (nova, dados de apoio, gerada)

Gerada por `scripts/telefone/gerar-paises.ts` a partir de `libphonenumber-js` e gravada em uma migração (cerca de 240 linhas; não é editada à mão). Sem dado
pessoal. Leitura apenas pelas funções de validação (sem `grant` para `anon`; `authenticated` não precisa ler: a lista da tela vem do código).

| Coluna | Tipo | Regra |
|---|---|---|
| `iso` | `text` chave primária | código de 2 letras (`BR`, `PT`, `US`) |
| `ddi` | `text` | código do país, só dígitos (`55`, `351`, `1`); **não é único** (vários países usam `1`, `7`, `44`) |
| `tamanhos` | `int[]` | tamanhos possíveis do número nacional (sem o código do país) |
| `padrao_celular` | `text` nulo | expressão (sintaxe do Postgres) que o número nacional de celular deve casar; **nulo** quando o país não distingue celular de fixo |
| `distingue_celular` | `boolean` | verdadeiro quando `padrao_celular` existe e difere do de fixo |

Regra de uso: um E.164 é válido se existir ao menos um país com o `ddi` do início do número, com o tamanho nacional em `tamanhos` e, se `distingue_celular`, casando
`padrao_celular`. O Brasil (`+55`) tem regra própria, mais estrita (§5).

## 3. `perfis.cadastro_completo` (coluna nova, não sensível)

`boolean not null default false`. Mantida **só por gatilhos** (ninguém escreve direto; o `grant update (nome)` existente não a cobre).

Regra de cálculo, em `recalcular_cadastro_completo(p_perfil)`:

```text
cadastro_completo = (sexo não nulo) E (telefone_e164 não nulo)
                    E ( situacao <> 'pendente'  OU  maioridade_confirmada_em não nulo )
```

Recalculada quando `dados_pessoais` é inserida ou atualizada e quando `perfis.situacao` muda. Uma pessoa sem linha em `dados_pessoais` é incompleta. Na
migração, todas as contas existentes ficam `false` e a regra é aplicada uma vez (contas fictícias do seed ficam completas pelo próprio seed).

Quem lê: a sessão do app (`obterSessao`, `destinoPosLogin`) e a fila de aprovação. Não revela sexo nem telefone.

## 4. Mudanças em objetos existentes

| Objeto | Mudança |
|---|---|
| Gatilho `sincronizar_perfil_auth` (criação do perfil) | Lê `sexo`, `telefone` e `maioridade` dos metadados e grava `dados_pessoais` só com o que for válido; falhas viram aviso no log, nunca impedem a conta (D8) |
| Política `perfis_ler_fila_lider` e a lista da fila do administrador | Passam a exigir `cadastro_completo` além de `pendente` e `email_verificado` (`aprovacoes/page.tsx` e `navegacao/pendencias.ts` leem a fila pelo mesmo critério) |
| `sexos_participantes` (Louvor) | **Removida** com as políticas e o `grant`; valores antigos descartados (D12) |
| `definir_sexo(uuid, uuid, sexo_pessoa)` | **Removida** |
| `listar_dados_apoio`, leitura do mês, leitura de regras vigente (Louvor) | Reescritas: o sexo vem de `dados_pessoais`, só para gestor do ministério e só de participantes aprovados |
| `excluir_minha_conta` | Sem mudança de código: a cascata apaga `dados_pessoais`; ganha teste |

## 5. Regras de validação do telefone (resumo; detalhe em [contracts/telefone.md](contracts/telefone.md))

| Caso | Regra | Motivo devolvido |
|---|---|---|
| Qualquer | `+` e 8 a 15 dígitos, só números | `formato` |
| Brasil (`+55`) | DDD existente (lista dos DDDs do Brasil); nacional de 11 dígitos; o 3º dígito é `9`; não são todos iguais | `ddd`, `tamanho`, `fixo`, `repetido` |
| Outros países | `ddi` existe; tamanho possível; se distingue, casa o padrão de celular | `pais`, `codigo_local`, `numero`, `fixo` |

Os motivos viram mensagens em português na camada do app (`mensagens.ts`).

## 6. Estados e transições

```text
Conta nova (e-mail)  ──signUp com dados válidos──▶ pendente, completa ──▶ fila de aprovação
          │
          └─ dados ausentes/inválidos (acesso direto) ─▶ pendente, INCOMPLETA ─▶ "Complete seu cadastro" (bloqueante) ─▶ completa ─▶ fila
Conta Google nova ─────────────────────────────────▶ pendente, INCOMPLETA ─▶ idem
Conta aprovada sem sexo/telefone ──▶ "Complete seu cadastro" (adiável: "Agora não" = cookie de sessão) ─▶ completa
Pessoa salva "Minha conta" ──▶ dados atualizados (nome em `perfis`, resto em `dados_pessoais`) na mesma transação
Pessoa deixa o ministério / líder deixa de liderar ──▶ `pode_ver_dados_de` passa a negar (sem tarefa de limpeza)
Exclusão da conta ──▶ cascata apaga `dados_pessoais`
```

## 7. Relações

`auth.users 1 — 1 perfis 1 — 0..1 dados_pessoais`; `dados_pessoais.telefone_pais → paises_telefone.iso`; `participacoes_ministerio` (já existe) liga `perfis` a
ministérios e decide, em `pode_ver_dados_de`, quais líderes veem quais pessoas.
