## Contexto

<!-- Que problema ou necessidade motivou a mudança? -->

## O que mudou

## Por que assim

<!-- Decisões e alternativas descartadas, se houver. -->

## Como testar

<!-- Testes automatizados e, para telas visuais, a verificação manual feita. -->

## Checklist

- [ ] Testes passando (obrigatórios para escalas, login/permissões e quiz)
- [ ] Lint sem erros
- [ ] Telas novas verificadas no celular e no computador, e com acessibilidade básica
- [ ] **CI:** funcionalidade ou e2e novo? A **área está no mapa** (`.github/mapa-de-areas.json`) e a regra de dados foi para teste de banco ou integração antes de e2e. Quer rodar tudo neste PR? Ponha o rótulo `suite-completa`
- [ ] Guarda dados de pessoas? Atualizei o registro (`src/lib/meus-dados/registro.ts`), `meus_dados()`, "Meus dados" e a página de privacidade
- [ ] Cria um acontecimento relevante para alguém? Gera notificação por gatilho (`criar_notificacao`), com texto genérico para o aparelho
- [ ] Documentação atualizada (README, comentários, `docs/decisions/`)
- [ ] Segue a constituição (desvios justificados)
