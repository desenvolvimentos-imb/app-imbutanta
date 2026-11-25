# Contrato de Rotas (telas) e Acesso: Geração de Escalas do Louvor

Complementa [rotas.md da 003](../../003-escalas-ministerios/contracts/rotas.md) e da
[004](../../004-disponibilidade-participantes/contracts/rotas.md). A regra efetiva de segurança está
no banco ([banco-rpc.md](banco-rpc.md)); este contrato define a experiência. Toda a interface em
pt-BR, mobile-first, alvos ≥ 44 px, situação por ícone + texto + cor (nunca só cor).

## Rotas novas e ajustadas

Todas exigem **gestor** (líder do ministério ou administrador) de um ministério **com regras de
geração**. Participante comum, líder de outro ministério e ministério sem regras recebem "não
encontrado" (sem revelar existência); o banco barra mesmo por acesso direto.

| Rota | Função |
|------|--------|
| `/ministerios/[id]` (ajustada) | Para gestor de ministério com geração: atalho **"Louvor: escalas automáticas"** levando ao painel |
| `/ministerios/[id]/louvor` | **Painel**: atalhos grandes (Gerar escalas, Conferência do mês, Relatório, Limitações, Regras, Cadastros de apoio), situação do mês atual ("sem pendências", "com exceções do líder", "com pendências"), alerta de vagas em aberto e de pessoas sem sexo informado |
| `/ministerios/[id]/louvor/cadastros` | **Cadastros de apoio**: seções (1) Sexo dos participantes, (2) Grupos familiares, (3) Dependências, (4) Exceções de acúmulo. Cada seção lista, adiciona, altera e remove; mensagens claras para os erros (pessoa já em outro grupo, dependência mútua…). Aviso de privacidade: "Visível apenas a líderes e administradores" |
| `/ministerios/[id]/louvor/gerar` | **Gerar escalas** em passos (ver abaixo) |
| `/ministerios/[id]/louvor/limitacoes` | Limitações da **última geração**, agrupadas por data: vaga ou regra e motivo; faixa "Gerada em … por …"; estado vazio "Nenhuma geração feita ainda." Destaque para "Decisão do líder" (Áudio sem ninguém) |
| `/ministerios/[id]/louvor/relatorio?mes=AAAA-MM` | **Relatório de participações** do mês: tabela nome × participações × observações (todos os participantes, inclusive zero); seletor de mês; calculada das escalas atuais |
| `/ministerios/[id]/louvor/conferencia?mes=AAAA-MM` | **Conferência do mês**: faixa de situação; lista de regras obrigatórias descumpridas (data, pessoa, motivo; rótulo "Exceção feita pelo líder" quando houver registro); lista de preferências flexibilizadas; lista informativa de vagas em aberto |
| `/ministerios/[id]/louvor/regras` | **Regras do Louvor** (somente leitura): "Obrigatórias" e "Preferências", cada regra em texto, mais o aviso sobre ministros definidos e restrições do mês. Sem botão de editar |
| `/ministerios/[id]/escalas/[escalaId]` (ajustada) | Na edição de vaga, aviso "Continuar mesmo assim" para limite obrigatório (`limite_regra`) e selo "Exceção do líder" ao lado da pessoa, só para gestor |

## Gerar escalas (passos)

Em celular, um passo por tela, com "Voltar" e resumo ao fim; no computador, tudo numa página.

1. **Consulta e datas**: lista as consultas do ministério (abertas e fechadas) e as datas da
   escolhida, com caixas de seleção ("todas" como atalho). Aviso **sem bloquear** se a consulta
   estiver aberta ou houver pessoas sem resposta ("N pessoas ainda não responderam"). Recusa datas de
   meses diferentes e datas passadas.
2. **Evento e horário**: nome do evento (padrão "Culto") e horário de início.
3. **Ministros do mês** *(opcional)*: lista de pessoas com aptidão em Ministro de Louvor, cada uma
   com uma data opcional. Mostra a **divergência** ("3 nomes para 4 datas") e só deixa seguir quando a
   quantidade bate ou a lista fica vazia. Pré-preenchida se o mesmo mês já foi gerado antes.
4. **Restrições do mês** *(opcional)*: três tipos (não pode a função no mês; só pode a função em certas
   datas; limite de participações diferente, com preferido e máximo). Valem só para o mês; pré-
   preenchidas só ao gerar de novo o **mesmo** mês.
5. **Conferir e gerar**: resumo de tudo, **avisos** do `validarPedido` (consulta aberta, pessoas sem
   resposta, ministro indisponível, pessoas sem sexo informado, datas com publicada que serão
   puladas) e, se houver rascunhos nas datas, a confirmação **"Substituir os rascunhos de …?"**
   (só então o botão "Gerar e substituir" fica ativo). Botão principal **Gerar escalas**.
6. **Resultado**: mostra as escalas criadas em cartões por data (vagas em aberto com "-" e destaque),
   as limitações e a lista "Pessoas com zero participações", com atalhos para editar cada escala
   (telas da 003), ver a conferência e o relatório. Se a leitura ficou velha (`geracao_dados_desatualizados`),
   avisa e oferece "Gerar de novo".

## Estados e mensagens importantes

- **Áudio sem ninguém em uma data**: cartão de destaque "Decisão sua: ninguém disponível para o
  Áudio em 15/11" no resultado, nas limitações e no painel.
- **Vaga em aberto**: mostrada como "-" nas listas do resultado (e como "em aberto" nas telas de escala
  da 003, como já é hoje).
- **Falta de funções**: se o ministério não tem alguma função do modelo, o app lista quais faltam, com
  link para a tela de funções da 003, e não gera.
- **Sem aptidão/sexo para a composição vocal**: os avisos do passo 5 dizem exatamente quem falta
  preencher e levam aos cadastros.
- Mensagens de erro vêm de `lib/auth/mensagens-erro.ts` em pt-BR; nunca texto técnico cru.
- **Privacidade**: nenhuma das telas desta funcionalidade aparece para participante comum; a tela
  "Minhas escalas" e as escalas publicadas continuam como na 003.
