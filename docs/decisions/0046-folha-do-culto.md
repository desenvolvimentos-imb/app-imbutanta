# ADR 0046: A folha do culto (ordem, pregação, músicas e aviso)

**Situação**: aceita (27/12/2026). **Origem**: features 032, 033 e 034, feitas juntas e sem Spec Kit, a pedido.

## Contexto

A 031 deu ao culto uma página e uma regra de acesso (`pode_ver_culto`). Faltava o conteúdo: o que acontece, quem prega e o que se canta.

## Decisão

1. **A folha é a página do culto.** Ordem, pregação, músicas, equipes e observações ficam em `/cultos/<ocorrencia>`; a versão para imprimir ou salvar em
   PDF é `/cultos/<ocorrencia>/imprimir`, pelo próprio navegador.
2. **Sem rascunho.** O que se salva aparece na hora para quem serve. Notificar é um ato à parte, "Avisar a equipe", oferecido só quando há novidade
   desde o último aviso.
3. **Quem prega e quem é responsável por um momento vê a folha**, mesmo fora de escala, e é notificado. Quem não tem conta entra pelo nome escrito.
4. **Quem edita**: ordem e pregação, os administradores e o ministério responsável; músicas do culto, os administradores, os líderes do Louvor e quem está
   escalado naquele culto pelo Louvor em uma função que começa com "Ministro" ou "Ministra"; biblioteca, os administradores e os líderes do Louvor.
5. **O ministério responsável só escolhe pessoas das equipes, do próprio ministério e administradores**, para não ganhar a lista de todos os membros.
6. **Versões separadas** para a ordem e para as músicas: editar uma não derruba quem edita a outra. Com versão antiga, o banco recusa e a tela mantém o texto.
7. **Copiar** um modelo ou um culto anterior traz os momentos, nunca os responsáveis.
8. **Sem letra nem cifra**: só título, autor, tom e link (direito autoral).

## Consequências

- A função de ministro é reconhecida pelo nome, como na geração de escalas (005): renomeá-la tira a permissão. O Louvor também era; desde a 035, o que
  vale é a função "Cuida das músicas" do ministério ([ADR 0047](0047-ministerio-lugar-de-trabalho.md)).
- Hora de cada momento é calculada pelas durações e para no primeiro momento sem duração.
- O link aberto de uma música sai do app; o app não confere o que há nele.
