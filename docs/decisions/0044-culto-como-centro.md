# ADR 0044: O culto é a ocorrência da agenda, e o acesso à página segue a escala

**Situação**: aceita (22/12/2026). **Feature**: specs/031-culto-como-centro.

## Contexto

Escalas e consultas de disponibilidade identificavam o culto só pela data, o que não distingue dois cultos no mesmo dia. A futura folha de culto
precisa de um lugar único por culto, e mostrar nomes de outras equipes é uma ampliação de quem vê dados pessoais.

## Decisão

1. **Culto = ocorrência da agenda do tipo "culto"**. Não há tabela própria de cultos; escalas e datas de consulta apontam para a ocorrência
   (opcional, `set null`). Excluir o evento não apaga escalas.
2. **A escala ligada copia data e horário** da ocorrência, mantidos por gatilho. Todo o resto do app (lembretes, listas, Louvor) continua lendo os
   campos da escala.
3. **O acesso à página do culto é decidido no banco** (`pode_ver_culto`): escalado sem recusa em escala publicada, líder de equipe, ministério
   responsável ou administrador. Sem acesso, a resposta é a de uma tela que não existe.
4. A página mostra só **nomes e funções** de escalas publicadas, por uma função própria; as tabelas de escala continuam com as mesmas regras.

## Consequências

- Mudar o horário do culto zera as respostas das escalas publicadas, como uma edição manual.
- Mudar a data do culto apaga as respostas de disponibilidade daquela data.
- Culto de dia inteiro (sem horário) entra em consulta, mas não pode ser escolhido numa escala.
