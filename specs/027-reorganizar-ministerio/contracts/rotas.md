# Contrato: telas, abas e redirecionamentos do ministério

## Telas (padrão em `ROTAS`; `[id]` = ministério)

| Endereço | Rótulo | Tela-pai | Quem vê (o banco confirma) |
|---|---|---|---|
| `/ministerios/[id]` | Ministério (aba **Escalas**) | `/ministerios` | participante, líder, administrador; quem não participa vê só "Participar" |
| `/ministerios/[id]/equipe` | Equipe (aba) | `/ministerios` | participante (leitura), líder, administrador |
| `/ministerios/[id]/ajustes` | Ajustes (aba) | `/ministerios` | líder e administrador |
| `/ministerios/[id]/resultado` | Resultado do mês | `/ministerios/[id]` | líder e administrador, ministério com geração |
| `/ministerios/[id]/escalas/nova` | Nova escala | `/ministerios/[id]` | líder e administrador |
| `/ministerios/[id]/escalas/[escalaId]` | Escala | `/ministerios/[id]` | como hoje |
| `/ministerios/[id]/louvor/gerar` | Gerar a partir da disponibilidade | `/ministerios/[id]` | líder e administrador, com geração |
| `/ministerios/[id]/louvor/regras` e filhas | Regras de geração (e filhas como hoje) | `/ministerios/[id]/ajustes` | líder e administrador, com geração |
| `/ministerios/[id]/disponibilidade` e filhas | Consultas de disponibilidade (como hoje) | `/ministerios/[id]` | líder e administrador |

## Redirecionamentos (`next.config.ts`, permanentes = não; usar 307 enquanto a organização assenta)

| De | Para |
|---|---|
| `/ministerios/:id/escalas` | `/ministerios/:id` (mantém `passadas`) |
| `/ministerios/:id/funcoes` | `/ministerios/:id/equipe` |
| `/ministerios/:id/louvor` | `/ministerios/:id` |
| `/ministerios/:id/louvor/cadastros` | `/ministerios/:id/equipe` |
| `/ministerios/:id/louvor/conferencia` | `/ministerios/:id/resultado?visao=conferencia` |
| `/ministerios/:id/louvor/relatorio` | `/ministerios/:id/resultado?visao=relatorio` |
| `/ministerios/:id/louvor/limitacoes` | `/ministerios/:id/resultado?visao=limitacoes` |

Quem não pode ver o destino recebe "não encontrado" da própria tela de destino (nada é revelado pelo redirecionamento).

## Abas (`ABAS` do ministério em `definicao.ts`)

`Escalas` → `/ministerios/[id]`; `Equipe` → `/ministerios/[id]/equipe`; `Ajustes` → `/ministerios/[id]/ajustes` (só líder e administrador). No máximo 3.

## Mensagens e rótulos proibidos na interface

"Escalas automáticas", "Louvor: escalas automáticas", "Gerar escalas" (como rótulo de destino), "Cadastros de apoio", "Funções e aptidões" (a seção vira "Aptidões" dentro do painel e "Funções" dentro da Equipe).
