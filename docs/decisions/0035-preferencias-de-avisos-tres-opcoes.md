# 0035 — Preferências de avisos: uma escolha de três opções por categoria

- **Data**: 2026-12-12
- **Situação**: Aceita
- **Origem**: simplificação da tela "Preferências de avisos" da funcionalidade 015 ([contrato da tela](../../specs/015-notificacoes-avisos/contracts/rotas-e-telas.md))

## Contexto

Cada categoria tinha duas chaves ("No app" e "No aparelho"), uma dependendo da outra, o que exigia um parágrafo de explicação e criava um estado sem sentido ("aparelho" ligado sem "app"). "No app" e "No aparelho" soam parecidos para quem não é da área.

## Decisão

1. Uma escolha por categoria, com três opções: **Não me notificar**, **Só dentro do app** (aparece no sino) e **Dentro do app e notificação no celular**. "Notificação" é o termo que as pessoas já conhecem do celular; "no celular" sozinho confundiria, porque o app também roda no celular.
2. **Banco e regras de envio não mudam.** A ação `salvarEscolhaDeCategoria` traduz a escolha nos dois canais existentes (`app`, `aparelho`); "só aparelho" deixa de ser possível. Padrões inalterados.
3. A escolha é marcada na hora e desfeita se o servidor recusar (decisão 0032).

## Alternativas descartadas

- Um interruptor geral para o celular mais um por categoria: mudaria o comportamento (Informativos, Estudos e Agenda passariam a notificar no celular).
- Só reescrever os rótulos: manteria as 12 chaves e a dependência.

## Consequências

- Os nomes "Avisos" (conteúdo da igreja, hoje "Informativos") e "Notificações" (o que chega no sino e no celular) serão aplicados em uma funcionalidade própria; esta tela já usa "notificação". O "Meus dados" ainda exporta "No app"/"No aparelho".
