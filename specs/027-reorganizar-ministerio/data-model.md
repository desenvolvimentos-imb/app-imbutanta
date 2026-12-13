# Modelo de dados: Reorganizar a página do ministério

**Não há mudança de banco.** Nenhuma tabela, coluna, função, política ou migração nova; nenhum dado pessoal novo (nada a classificar em `src/lib/meus-dados/registro.ts`).

## Estruturas só de tela (`src/lib/ministerios/organizacao.ts`)

| Estrutura | Campos | Regra |
|---|---|---|
| `ContextoDoMinisterio` | `gere`, `participa`, `ativo`, `temGeracao`, `ehAdmin` | calculado pela tela a partir do que ela já lê |
| `AbasVisiveis` | lista de `{ id: "escalas" \| "equipe" \| "ajustes", rotulo, href }` | Ajustes só se `gere`; quem não participa nem gere: nenhuma aba |
| `Atencao` | `vagasAbertas`, `pedidos`, `consultasAbertas` | itens com valor 0 não aparecem; pedidos e consultas só para quem gere |
| `EtiquetasDeAptidao` | por pessoa: nomes das funções em que é apta (principal antes) | pessoa sem aptidão: "Sem aptidões" |
| `AtalhosDoPainel` | seções do painel visíveis: `aptidoes`, `papel`, `contato`, `remover`, `grupo`, `dependencias`, `excecoes`, `sexo` | grupo, dependências, exceções e sexo só com `temGeracao` e `gere`; tudo só leitura se `!ativo` |
| `consultaPreEscolhida` | `ResumoConsulta[]` → id ou `null` | aberta de criação mais recente |

Entidades persistentes citadas na spec (ministério, participação, aptidão, grupo, dependência, exceção, pedido) **não mudam**.
