# Matriz de permissões e provas — Trilhas de Estudo

Papéis de teste (os mesmos da 010/017): **Adm** (administrador aprovado), **LíderA** (líder do ministério A), **PartA** (participante de A), **PartB** (participante de B), **Geral** (aprovado sem ministério), **Pend** (pendente), **Anon**.

## 1. Quem faz o quê

| Ação | Adm | LíderA | PartA / PartB / Geral | Pend / Anon |
|---|---|---|---|---|
| Criar/editar/publicar/arquivar/reativar/excluir trilha **da igreja** | ✅ | ❌ | ❌ | ❌ |
| Idem, trilha **do ministério A** | ✅ | ✅ | ❌ | ❌ |
| Idem, trilha **do ministério B** | ✅ | ❌ | ❌ | ❌ |
| Marcar "Comece por aqui" | ✅ | ❌ | ❌ | ❌ |
| Totais de uma trilha | ✅ todas | ✅ só as de A | ❌ | ❌ |
| Ler trilha **publicada** da igreja | ✅ | ✅ | ✅ | ❌ |
| Ler trilha **publicada** de A | ✅ | ✅ | só PartA | ❌ |
| Ler **rascunho** ou **arquivada** | ✅ | só as de A | ❌ | ❌ |
| Ler o progresso (de si) | ✅ | ✅ | ✅ | ❌ |
| Ler o progresso **de outra pessoa** | ❌ | ❌ | ❌ | ❌ |

## 2. Regras a provar

| # | Regra | Teste |
|---|---|---|
| T1 | Tabelas nascem fechadas: sem `insert/update/delete` direto para ninguém (nem Adm) | pgTAP 154 |
| T2 | Leitura por linha segue a matriz §1 (com **controle positivo** em cada negação) | pgTAP 154 |
| T3 | Escopo: trilha da igreja só aceita estudo da igreja; de A aceita igreja + A; nunca B | pgTAP 155 |
| T4 | Limites: 30 passos, 20 trilhas por escopo, nome/descrição/observação | pgTAP 155 |
| T5 | Publicar confere nome, ≥ 1 passo e estudos publicados; cada falha tem código e mensagem própria | pgTAP 156 |
| T6 | Concorrência: `p_versao` antigo → `conflito_versao`; nada gravado; a segunda tentativa com a versão nova passa | pgTAP 156 + integração (duas sessões) |
| T7 | Fora do escopo ou sem permissão → `sem_permissao` igual para inexistente e proibido (não revela existência) | pgTAP 155/156 + integração |
| T8 | Uma só marca "Comece por aqui"; só trilha da igreja publicada; só Adm; arquivar limpa; marcar outra move | pgTAP 157 |
| T9 | Progresso: estudo em rascunho/arquivado/ministério perdido some de `trilhas_leitura` e `passos_trilha_leitura`; sair e voltar restaura; **nenhum título ilegível** | pgTAP 158 |
| T10 | `trilhas_do_estudo`: posição e total só contam disponíveis; próximo passo é o seguinte disponível; sem título ilegível | pgTAP 158 |
| T11 | Excluir trilha **não** apaga estudos nem conclusões; excluir estudo remove só o passo | pgTAP 156/158 |
| T12 | Totais: < 5 com acesso → só `{suficiente:false}`; ≥ 5 → números; arquivada → indisponível; líder só as de A; ninguém vê quem | pgTAP 159 |
| T13 | **Nada novo sobre pessoas**: nenhuma coluna de `trilhas`/`passos_trilha` referencia `perfis`/`auth.users`; nenhum objeto devolve conclusões de outra pessoa; `meus_dados()` inalterada | pgTAP 160 + `registro-dados-pessoais` (Vitest) |
| T14 | Dispensar o cartão não faz chamada ao servidor | e2e (rede sem POST) + unitário |

## 3. Provas por camada
pgTAP **154–160** (banco, como cada papel) · `tests/integration/trilhas-*.test.ts` (API com sessões reais: acesso, concorrência) · `tests/unit/trilhas-*.test.ts` (ordem, textos, limites espelhados, assinatura) · `tests/e2e/trilhas-*.spec.ts` (celular emulado, axe, teclado; fluxos principais).

## 4. Sabotagens (teste do teste: o teste deve ficar **vermelho**)

| # | Estrago | Teste que deve falhar |
|---|---|---|
| S1 | `passos_trilha_leitura` sem `security_invoker` (ou sem filtro de situação) | T9 (título de estudo ilegível/rascunho aparece) |
| S2 | `pode_ler_trilha` deixa PartB ler trilha de A | T2 |
| S3 | `salvar_trilha` sem conferir o escopo do estudo | T3 |
| S4 | `salvar_trilha` ignora a versão | T6 |
| S5 | `totais_conclusao_trilha` sem o limiar | T12 |
| S6 | Conceder `insert` em `passos_trilha` a `authenticated` | T1 |
