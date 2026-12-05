# 0022 — Validação de telefone em duas camadas, tabela de países gerada e `libphonenumber-js` só no servidor

- **Data**: 2026-12-05
- **Situação**: Aceita
- **Origem**: plano de `013-cadastro-completo-perfil` ([research](../../specs/013-cadastro-completo-perfil/research.md), decisões D5 a D7)

## Contexto

O telefone (WhatsApp) é obrigatório e só serve se for um celular real, brasileiro ou de outro país. Validar números de cerca de 240 países à mão (tamanhos, códigos de
área, padrões de celular) seria frágil, e uma validação só no app deixaria o servidor de dados aceitar qualquer número enviado direto pela API.

## Decisão

1. **Duas camadas.** O app (servidor) usa a biblioteca `libphonenumber-js` (MIT, gratuita) para dar mensagens precisas em português (país, código local, número, fixo) e normalizar
   para o formato E.164. O **banco** valida de novo com a função `validar_telefone`: formato E.164, regras brasileiras completas (DDD existente, nove dígitos começando por 9,
   sem dígitos repetidos) e, para os demais países, a tabela `paises_telefone` (código do país, tamanhos possíveis e padrão de celular quando o país distingue celular de fixo).
2. **Tabela gerada, não escrita à mão.** `scripts/telefone/gerar-paises.ts` lê os metadados da biblioteca e gera a migração e os exemplos de teste. Os arquivos gerados são
   versionados; o gerador **não roda em CI**. Atualizar a biblioteca e regenerar é uma nova migração (nunca se edita a antiga).
3. **Risco da sintaxe de expressões.** Os padrões da biblioteca são expressões regulares de JavaScript; o Postgres usa outra sintaxe. O gerador **falha** se algum padrão não for
   aceito pelo Postgres, e o teste pgTAP 118 prova a equivalência com o celular e o fixo de exemplo de cada país.
4. **Biblioteca só no servidor.** O navegador recebe apenas a máscara brasileira escrita à mão e a lista de países já pronta (nomes por `Intl.DisplayNames`), para não pesar nas telas
   de cadastro (princípio I e metas da 009). O campo de país é um `<select>` nativo.
5. **Duplicados aceitos**: duas pessoas podem usar o mesmo número (famílias); não há índice único nem verificação por código.

## Alternativas descartadas

- Validar só no app (acesso direto grava número inválido); expressão regular fixa no banco (aceita fixo e números impossíveis); serviço externo de validação (envia dado pessoal
  e pode ter custo, contra os princípios V e VI); levar a biblioteca ao navegador (centenas de KB nas telas de cadastro).

## Consequências

- Uma dependência nova (`libphonenumber-js`), justificada acima; nenhum serviço novo, custo zero.
- Países que mudarem a numeração entram por atualização da biblioteca e nova migração gerada.
- O código fino do problema (`codigo_local` ou `numero`) é só mensagem de tela; no banco o motivo geral é `numero`.
