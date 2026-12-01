# Contrato dos Dados Locais (testes com a situação real, sem versionar nada)

O repositório é **público** ([ADR 0004](../../../docs/decisions/0004-repositorio-publico.md)): nomes,
parentescos, dependências, restrições e respostas reais **nunca** entram no git
([Decisão 9](../research.md#decisao-9)). Este contrato define como o mantenedor fornece os dados
reais de um mês para testar o motor **somente na própria máquina**.

## Onde ficam

| Caminho | Versionado? | Conteúdo |
|---------|-------------|----------|
| `dados-locais/` | **não** (`.gitignore`) | dados reais do mês e as saídas geradas |
| `dados-locais/<aaaa-mm>.json` | não | entrada real (formato abaixo), ex.: `dados-locais/2026-11.json` |
| `dados-locais/saida/` | não | resultado, limitações, relatório e conferência produzidos pelos scripts |
| `scripts/louvor/exemplo-ficticio.json` | **sim** | exemplo **fictício** do mesmo formato (Pessoa 01, Pessoa 02…); é o único usado por testes e CI |

A linha `/dados-locais/` entra no `.gitignore` na **primeira tarefa** da implementação, antes de
qualquer arquivo real, e um teste automatizado falha se ela sumir.

## Como rodar

```bash
# Modo 1: só o motor, em memória (sem banco, sem rede). Escreve em dados-locais/saida/
npm run louvor:local -- dados-locais/2026-11.json

# Modo 2 (opcional): carrega o mesmo arquivo no Supabase LOCAL para ver nas telas
npx supabase start
npm run louvor:carregar-local -- dados-locais/2026-11.json
```

Proteções (testadas): os dois scripts só leem arquivos dentro de `dados-locais/` ou o exemplo
fictício; escrevem só em `dados-locais/saida/`; o modo 2 **se recusa** a rodar se a URL do
Supabase não for `127.0.0.1` ou `localhost` (nunca toca desenvolvimento online nem produção); e nada
é impresso em log além de contagens e dos próprios resultados pedidos, que ficam em
`dados-locais/saida/`.

## Formato do arquivo

Pessoas e funções são referidas **pelo nome**, para facilitar a escrita e a conferência humana. O
script converte para o retrato do motor ([motor-geracao.md](motor-geracao.md#retrato-de-entrada)).

```json
{
  "mes": "2026-11",
  "hoje": "2026-11-01",
  "pessoas": [
    {
      "nome": "Pessoa 01",
      "sexo": "feminino",
      "aptidoes": [
        { "funcao": "Vocal", "tipo": "principal" },
        { "funcao": "Ministro de Louvor", "tipo": "secundaria" }
      ]
    },
    { "nome": "Pessoa 02", "sexo": "masculino", "aptidoes": [{ "funcao": "Guitarra", "tipo": "principal" }] }
  ],
  "grupos": [{ "nome": "Família Exemplo", "integrantes": ["Pessoa 03", "Pessoa 04"] }],
  "dependencias": [{ "dependente": "Pessoa 05", "requerida": "Pessoa 04" }],
  "excecoesAcumulo": [{ "pessoa": "Pessoa 02", "funcoes": ["Ministro de Louvor", "Guitarra"] }],
  "consultas": [
    {
      "titulo": "Escala de novembro",
      "aberta": false,
      "datas": [
        {
          "data": "2026-11-08",
          "respostas": { "Pessoa 01": "disponivel", "Pessoa 02": "indisponivel" }
        }
      ]
    }
  ],
  "escalasExistentes": [
    {
      "data": "2026-11-01",
      "situacao": "publicada",
      "vagas": [{ "funcao": "Teclado", "pessoa": "Pessoa 06" }]
    }
  ],
  "restricoesMes": [
    { "tipo": "funcao_proibida", "pessoa": "Pessoa 07", "funcao": "Ministro de Louvor" },
    { "tipo": "funcao_em_datas", "pessoa": "Pessoa 08", "funcao": "Ministro de Louvor", "datas": ["2026-11-29"] },
    { "tipo": "limite_participacoes", "pessoa": "Pessoa 09", "limitePreferido": 2, "limiteMaximo": 3 }
  ],
  "pedido": {
    "datas": ["2026-11-08", "2026-11-15", "2026-11-22", "2026-11-29"],
    "evento": "Culto",
    "horario": "19:00",
    "ministros": [{ "pessoa": "Pessoa 01", "data": null }]
  }
}
```

Regras do formato:

- `mes` e todas as datas no mesmo mês; datas em `AAAA-MM-DD`; `hoje` é opcional (padrão: o dia do
  primeiro dia do mês) e serve para simular o momento da geração.
- Resposta ausente para uma pessoa em uma data = **sem resposta** (nunca "indisponível").
- `regras` é **opcional**: se faltar, o script usa as regras padrão do Louvor (`regras-padrao.ts`,
  conferidas contra a migração por um teste de integração). Dá para sobrescrever parâmetros para
  experimentar, sem alterar nada versionado.
- `escalasExistentes` são as escalas **fora** das datas do pedido (que contam participações) e as
  publicadas **nas** datas do pedido (que serão puladas), exatamente como o app as leria.
- Nomes de funções iguais aos do ministério (comparados sem acento e sem diferenciar caixa).

## O que o mantenedor precisa fornecer (checklist)

Para o teste com novembro, em um único arquivo no formato acima:

1. **Participantes ativos do Louvor**, cada um com **sexo** e **funções com aptidão** (principal ou
   secundária), incluindo quem só faz Vocal 3 e funções fora do modelo (que serão ignoradas).
2. **Grupos familiares** e **dependências entre pessoas** (A só com B).
3. **Exceções de acúmulo** (quem pode exercer duas funções e quais pares).
4. **Respostas da consulta de disponibilidade** de novembro, por pessoa e por data, com "sem
   resposta" onde ninguém respondeu.
5. **Escalas já existentes no mês** (de preferência as publicadas) fora das datas a gerar.
6. **Ministros do mês** (com ou sem datas) e **restrições do mês**, como o Louvor faz hoje.
7. *(Opcional, para comparação)* o resultado que o processo atual (formulário + IA) produziu para o
   mesmo mês, em `dados-locais/comparacao.md`, para conferir diferenças com o motor.

Nada disso é enviado a este repositório nem a serviços externos de hospedagem: o arquivo só precisa
existir em `dados-locais/` na máquina de quem roda os scripts. **Autorização registrada
(2026-11-25)**: o mantenedor autorizou que o assistente de desenvolvimento **leia** esse arquivo e as
saídas em `dados-locais/saida/` **localmente**, com os nomes reais, para depurar o motor; por isso não
há modo de pseudonimização. Mesmo assim, nomes reais **nunca** vão para commits, PRs, issues, testes,
seeds, logs versionados ou capturas de tela versionadas, e o assistente evita repeti-los fora do
necessário.

## Saídas (em `dados-locais/saida/`)

- `escalas.md`: uma tabela por data com as 11 vagas ("-" para vaga em aberto);
- `limitacoes.md`: limitações por data com o motivo;
- `relatorio.md`: relatório de participações (todos os participantes, inclusive zero);
- `conferencia.md`: violações obrigatórias, preferências flexibilizadas e a situação do mês;
- `resultado.json`: a saída completa do motor, para comparar execuções.
