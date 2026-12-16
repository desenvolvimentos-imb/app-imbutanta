# 0039 — Histórico de atividades: registro no banco, só leitura, 24 meses

- **Data**: 2026-12-16
- **Situação**: Aceita
- **Origem**: funcionalidade 029 ([spec](../../specs/029-historico-atividades/spec.md))

## Contexto

Um estudo foi apagado e ninguém soube dizer quem nem quando. O app precisa de prestação de contas: registrar quem fez o quê, sem criar um segundo lugar com dados privados (reações, presenças, conclusões, respostas de quiz) nem com valores sensíveis (telefone, sexo, senha, chaves), e sem que nem os administradores consigam alterar o que foi registrado.

## Decisão

1. **Gatilhos no banco**, genéricos e configurados por tabela, gravam o registro **na mesma transação** da ação: se o registro falha, a ação desfaz. Valem para telas, RPCs, API direta e rotinas ("Sistema").
2. **Só acrescenta**: a tabela não tem permissão para ninguém (nem `service_role`); gatilho bloqueia `UPDATE`, `DELETE` e `TRUNCATE` salvo para o papel `NOLOGIN` `historico_manutencao`, dono apenas da limpeza de 24 meses e da anonimização na exclusão de conta.
3. **Leitura só por funções** que aplicam a regra: administrador vê tudo; líder só os ministérios que lidera; os demais recebem a resposta de "não existe". Planilha só para administrador e o download vira registro.
4. **Privacidade**: o registro guarda ids (não nomes) de pessoas; sensíveis só como "alterou"; textos longos como "alterou o texto"; privados ficam fora (cobertura marca "não registrada" com motivo); entra em `registro.ts`, em "Meus dados" e na página de privacidade; conta excluída vira "Conta excluída".
5. **Cobertura verificada**: `src/lib/historico/cobertura.ts` classifica toda tabela e o teste de catálogo falha se uma tabela nova não for coberta nem justificada.

## Consequências

- Cada gravação soma um `INSERT` por ação (< 25 MB em 24 meses, dentro do plano gratuito).
- O dono do banco (superusuário do provedor) sempre pode desligar gatilhos; isso é do provedor, fora do alcance do app.
- Texto digitado por pessoas em descrições que cite alguém pelo nome não é varrido na anonimização.
- Atividades anteriores ao deploy não existem; a tela mostra a data de início.
- Toda funcionalidade futura que crie tabela precisa classificá-la em `cobertura.ts`.

## Alternativas descartadas

- Registrar nas ações do app (TypeScript): deixa buracos, não vê a API direta e não é atômico.
- Variável de sessão para liberar a limpeza: qualquer chamada poderia ligá-la.
- Guardar o JSON inteiro e esconder na tela: vazaria na planilha e por acesso direto.
- Serviço externo de auditoria: custo e dados de pessoas fora do controle da igreja.
