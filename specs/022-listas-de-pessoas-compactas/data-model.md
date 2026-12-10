# Modelo de Dados: Listas de Pessoas Compactas (022)

**Banco: nada muda.** Sem tabelas, colunas, funções, políticas ou migrações. Só tipos de tela.

| Tipo (tela) | Campos | Origem |
|---|---|---|
| `PessoaDaLista` | `id`, `nome`, `papel` (líder/participante ou administrador/membro), contato opcional | consultas existentes (`listarParticipantes`, `listarContatosMinisterio`, `perfis`, `listarContatosAprovados`) |
| `ResumoDoMinisterio` | `quantidade`, `lideres: string[]` | calculado em "Meus ministérios" a partir de `listarParticipantes` |
| `EstadoDaLista` | `busca`, `filtro`, `quantidadeVisivel`, `pessoaDaFolha` | só na tela (`useState`); não é guardado nem vai ao endereço |

Regras: busca ignora acentos e maiúsculas e compara com o nome; filtro "Líderes" mantém `papel = lider`; "Mostrar mais" soma 20 (10 nas filas em cartão); a contagem do título é do total, não do filtrado.

Privacidade: nenhum dado novo guardado, logo nada entra em `registro.ts` nem em "Meus dados".
