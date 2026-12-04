# Roteiro de Validação: Estudos

Como rodar e **provar de ponta a ponta** que a funcionalidade 010 funciona. Não traz código: os contratos estão em
[contracts/](contracts/) e o modelo em [data-model.md](data-model.md). Só dados fictícios ("Pessoa NN", `@teste.local`).

## 1. Pré-requisitos

- Node 22, Docker rodando e as dependências instaladas (`npm ci`), como no [README](../../README.md).
- Variáveis do app em `.env.local` (as mesmas das funcionalidades anteriores).
- Nenhuma variável nova é obrigatória: `YOUTUBE_OEMBED_URL` e `YOUTUBE_IMAGENS_URL` só são definidas para **testes** (aponte
  para o servidor falso de vídeo); sem elas o app fala com o YouTube de verdade.

## 2. Subir o ambiente

```bash
npx supabase start
npx supabase db reset
npm run dev
```

`db reset` aplica as migrações novas e o `seed.sql`, que traz estudos fictícios (geral só texto, geral com capa e fotos,
de ministério com vídeo, rascunho e arquivado) e as contas de teste do seed (administrador e membros).

## 3. Verificações automáticas (todas devem passar)

| O que | Comando | Esperado |
|-------|---------|----------|
| Estilo, tipos e unitários (texto, vídeo, validação, imagem, editor, caracterização do texto) | `npm run lint`, `npm run typecheck`, `npm test` | verdes |
| Banco (matriz de acesso, escrita, imagens, estados, gatilho, busca) | `npm run test:db` | verdes, sem células omitidas |
| Integração (acesso pela API com sessões reais e gravações simultâneas) | `npm run test:integracao` | verdes |
| Telas no celular, com acessibilidade (axe) | `npm run test:e2e` | verdes |

A prova de que os testes de acesso **de fato vigiam** a regra (sabotar `pode_ler_estudo` e `pode_gerir_estudo`) está no
[plan.md](plan.md#estratégia-de-testes) e é feita antes do PR.

## 4. Roteiro manual no celular (uma vez, antes do PR)

Use o navegador em modo celular (ou um aparelho real). Cada passo cita o requisito que prova.

| # | Passo | Resultado esperado | Prova |
|---|-------|--------------------|-------|
| 1 | Entre como **membro** e toque em **Estudos** na tela inicial | Lista abre em **1 toque**; estudos do mais recente ao mais antigo, com capa, título, resumo, escopo, data e "Novo" nos de até 7 dias | RF-014 a RF-016, CS-002 |
| 2 | Filtre por **Da igreja** e por um ministério seu; busque `estudo` e depois uma palavra com acento sem digitá-lo | Lista muda; a busca ignora maiúsculas e acentos | RF-017 |
| 3 | Com mais de 10 estudos, toque em **Carregar mais** | Aparecem mais 10 | RF-018 |
| 4 | Abra um estudo com texto, vídeo e fotos | **Texto aparece primeiro**; fotos chegam depois sem a página pular; o vídeo mostra imagem, título e **Assistir** | RF-021, RF-026 |
| 5 | Abra a aba de rede do navegador, recarregue o estudo e **não toque** no vídeo | **Nenhuma** requisição a `youtube.com`, `youtube-nocookie.com` ou `ytimg.com` | RF-023, CS-006 |
| 6 | Toque em **Assistir** | Vídeo carrega ali, na largura da tela; aparece "Este vídeo é exibido pelo YouTube." | RF-023, RF-045 |
| 7 | Toque em uma foto; use **Próxima**, **Anterior**, setas do teclado e **Fechar** | Ampliação abre, navega entre as fotos do estudo, `Esc` e Fechar voltam ao ponto de origem | RF-025 |
| 8 | Abra um endereço `/estudos/<id>` de um estudo de **outro ministério** e um que não existe | **A mesma** tela "Estudo não disponível" | RF-011, CS-003 |
| 9 | Saia da conta e abra `/estudos` e `/estudos/<id>` | Vai para a tela de entrada; a página pública não mostra estudos | RF-010 |
| 10 | Entre como **líder** → **Gerenciar estudos** → **Novo estudo** | Escopo já definido (um só ministério) ou a escolha entre os seus; lembrete de não incluir dados pessoais | RF-006, RF-036 |
| 11 | Escreva título e resumo; adicione um bloco de **texto** (use Título, Negrito, Itálico, Lista, Link), um de **vídeo** e um de **fotos** | Cada bloco aparece no cartão com número e tipo | RF-028 |
| 12 | No vídeo, cole um link de **outro site**; depois um link válido do YouTube e toque em **Verificar** | Recusa clara; depois título preenchido e prévia visível | RF-030 |
| 13 | Nas fotos, escolha 2 imagens (uma de 8 MB) e **deixe uma sem descrição**; toque em **Salvar** | Recusa clara que explica a descrição; **nada se perde** na tela | RF-031, RF-037 |
| 14 | Escolha um arquivo `.pdf` | Recusa clara de formato | RF-032 |
| 15 | Use **Subir** e **Descer** nos blocos e nas fotos; **Remover** um bloco | Ordem muda sem arrastar; remoção pede confirmação | RF-028 |
| 16 | **Salvar e ver a prévia** | Item da lista e página completa como o leitor verá, com a faixa "Prévia" | RF-033 |
| 17 | Desligue a rede e toque em **Salvar** | Mensagem diz o que fazer; texto, blocos e arquivos continuam na tela; religar e salvar funciona **sem reenviar** o que já subiu | RF-037, CS-008 |
| 18 | Altere um texto sem salvar e toque em um link, no **Voltar** do aparelho e feche a aba | Aviso de alterações não salvas nos três casos | RF-038 |
| 19 | **Publicar** | Estudo aparece para um membro na lista; sem "editado em" | RF-034, RF-035 |
| 20 | Edite o estudo publicado e salve | Leitores veem o novo conteúdo e aparece "editado em" com a data | RF-035 |
| 21 | **Voltar a rascunho**, **Publicar** de novo, **Arquivar**, **Desarquivar** | Cada passo reflete na lista; a data de publicação não muda | RF-034, RF-039 |
| 22 | **Excluir** um estudo com fotos | Confirmação diz que não pode ser desfeito; depois o endereço do estudo **e das imagens** deixam de existir | RF-040 |
| 23 | Como administrador, **desative** um ministério com estudos publicados | Eles passam a **arquivados**; tentar publicar ou desarquivar dá a mensagem de ministério desativado | RF-041 |
| 24 | Rode o axe (ou o teste de acessibilidade) nas telas de lista, leitura, editor e gestão | Sem violações; foco visível; alvos ≥ 44 px; contraste AA | RF-047 |
| 25 | Em **aparelho real** (iPhone e Android), escolha uma foto tirada na câmera | Foto é aceita, reduzida e legível; arquivo HEIC não aceito mostra a mensagem do formato | RF-032, CS-005 |
| 26 | Em aparelho real, toque em **Assistir** | O vídeo toca (confere o `referrerpolicy`, o `sandbox` e a incorporação do YouTube, que o teste automático não alcança) | RF-023 |

## 5. Medições a registrar no PR (CS-007 e custo zero)

| Medição | Como | Meta |
|---------|------|------|
| Criar e publicar um estudo (título, resumo, 1 texto, 1 vídeo e 3 fotos), só pela tela | Cronômetro, a partir da abertura da tela de criação (CS-001) | ≤ 10 min |
| Texto legível de um estudo com 20 fotos e 3 vídeos | Perfil de celular da 009 (`scripts/auditoria/`), com a rede limitada | ≤ 3 s |
| Lista utilizável com 200 estudos publicados | Mesmo perfil, massa fictícia local | ≤ 3 s |
| Tamanho guardado de uma foto de 10 MB | Consulta ao banco local | ≤ 500 KB (alvo ~200 KB) |
| Espaço do banco local depois da massa de teste | `pg_total_relation_size` das 4 tabelas | registrado, para conferir a estimativa do plano |
| Tráfego de uma foto lida (hex × binário) | Medir a rota de imagem | decide o risco R4 |

## 6. Limpeza

`npx supabase stop`. As contas de teste e os estudos do seed são fictícios e vivem só no banco local.
