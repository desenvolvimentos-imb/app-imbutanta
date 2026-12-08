# 0021 — Dados pessoais (sexo e telefone) em tabela fechada, marcador de cadastro completo e visibilidade por função

- **Data**: 2026-12-05
- **Situação**: Aceita
- **Origem**: plano de `013-cadastro-completo-perfil` ([research](../../specs/013-cadastro-completo-perfil/research.md), decisões D1 a D4, D12 e D14)

## Contexto

A constituição 1.4.0 passou a prever sexo e telefone (WhatsApp) como dados de cadastro. O sexo serve à composição vocal do Louvor; o telefone, ao contato de
líderes e administradores sobre escalas. Esses dados só podem ser vistos por quem precisa deles, a regra tem de valer **no banco** (inclusive por acesso direto à API) e
tem de reagir na hora quando alguém sai de um ministério ou deixa de liderar. A tabela `perfis` não serve de casa para eles: tem `grant select` para quem está logado e
uma política que deixa líderes lerem contas **pendentes** (a fila), o que vazaria os dados de quem ainda nem foi aprovado.

## Decisão

1. **`dados_pessoais`** é uma tabela própria (uma linha por pessoa, apagada em cascata com a conta) **sem nenhuma permissão** para `anon` e `authenticated` e sem política.
   Só funções `security definer` a leem e escrevem (mesmo desenho do gabarito do quiz, ADR 0019). Um `select *` mal escrito ou um `grant` futuro não tem o que expor.
2. **`pode_ver_dados_de(alvo)`** é a regra única de leitura, avaliada a cada chamada: a própria pessoa; administrador aprovado (alvo aprovado); líder de ministério ativo de que o
   alvo é participante aprovado. Sem cópia nem cache: sair do ministério ou deixar de liderar vale na hora.
3. **`perfis.cadastro_completo`** é um marcador **não sensível**, mantido por gatilhos. A sessão já lê `perfis` em toda requisição, então o marcador viaja junto, sem chamada
   extra (a auditoria 009 mostrou que cada chamada pesa). A fila de aprovação só mostra contas completas.
4. **Cadastro nunca falha por dados auxiliares**: o gatilho de criação grava `dados_pessoais` só com o que for válido; conta incompleta fica fora da fila até a pessoa completar.
5. **Louvor**: o sexo só vem da própria pessoa. A tabela `sexos_participantes` e a função `definir_sexo` foram removidas; os valores antigos (contas fictícias) foram descartados,
   sem período de transição, porque ainda não há pessoas reais usando o app (decisão do mantenedor em 2026-12-04).
6. **WhatsApp**: o app só abre a conversa (`wa.me`) no aparelho de quem toca; **não envia mensagens**. Mensagens automáticas ou qualquer integração exigirão consentimento
   específico, separado e revogável da pessoa, nova decisão em `docs/decisions/` e atualização da página de privacidade (constituição, princípio V).
7. O nome continua em `perfis`, mas só muda por `salvar_meus_dados` (o `update (nome)` direto foi revogado): a gravação de nome, sexo e telefone é uma transação.

## Consequências

- **Regra de manutenção**: qualquer objeto novo (função, visão, política, exportação) que leia `dados_pessoais` **exige teste novo** de acesso (pgTAP da matriz e teste pela API)
  na mesma mudança.
- O telefone só sai das funções `listar_contatos_ministerio` e `listar_contatos_aprovados`; nenhuma exportação (arquivo para IA, relatório, conferência) traz nome junto de sexo
  ou telefone (teste de varredura).
- Uma função a mais (`pode_ver_dados_de`) concentra a regra: mudar quem vê o quê é mudar um lugar e uma matriz de testes.
