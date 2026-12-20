# 0041 — Bíblia no app: escopo de versões

- **Data**: 2026-12-19
- **Situação**: Aceita; **escopo de versões substituído em 2026-12-19 pelo [ADR 0042](0042-biblia-nvi-ntlh-escopo.md)** (NVI e NTLH; BLIVRE só futura)
- **Origem**: decisão explícita de Arthur, mantenedor, durante a implementação da feature 030
- **Relacionado**: [ADR 0040](0040-biblia-no-app.md), [spec 030](../../specs/030-biblia-no-app/spec.md), [contrato de conteúdo e licenças](../../specs/030-biblia-no-app/contracts/conteudo-e-licencas.md)

## Contexto

O ADR 0040 registrou corretamente a exclusão provisória da Almeida 1911 por falta de evidência de direitos, mas suas consequências ainda descreviam duas versões como requisito. Arthur decidiu que a Almeida 1911 fica fora da importação por falta de prova de direitos. Não há autorização para importar esse arquivo nem uma decisão de buscar outra tradução.

## Decisão

1. A feature 030 oferece somente a BLIVRE (`2018.2.0`, variante TR), após validar o arquivo exato, seus créditos, integridade e transformações (P-01/T004).
2. A Almeida 1911 não é requisito, gate, promessa nem pendência de decisão desta feature. Não criar pacote, diretório de corpus nem conteúdo para ela.
3. O FR-015 e a História 10 devem ser lidos com essa restrição: versão padrão BLIVRE quando publicada; nenhuma versão real é distribuída antes da validação do arquivo exato.
4. Esta decisão substitui apenas as passagens do ADR 0040 que tratem duas versões como requisito de entrega. As decisões de corpus estático, catálogo sem texto, conflitos, exclusão e consentimento permanecem vigentes.

## Consequências

- T003 registra o escopo excluído e T038 é não aplicável; nenhuma ação de Arthur para provar direitos da Almeida bloqueia a 030.
- A publicação da BLIVRE continua bloqueada até a revisão do arquivo exato. Fixtures permanecem fictícias.
- O desenho mantém extensibilidade técnica para outras versões, sem autorizar incluí-las nesta entrega.
