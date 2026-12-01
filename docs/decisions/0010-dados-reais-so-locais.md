# 0010 — Dados reais só locais: repositório público, `dados-locais/` e execução em memória

- **Data**: 2026-11-25
- **Situação**: Aceita e implementada
- **Origem**: especificação e plano de `005-geracao-escalas-louvor` (ver também a [ADR 0004](0004-repositorio-publico.md))

## Contexto

O repositório é **público** (ADR 0004). Para validar o gerador do Louvor é preciso testar com a
situação real de um mês (nomes, famílias, dependências, restrições e respostas de disponibilidade),
que são dados de pessoas. Nada disso pode aparecer no Git, em pull requests, issues, logs de CI,
mensagens de commit nem em capturas de tela.

## Decisão

1. **Dados reais só em `dados-locais/`**, pasta ignorada pelo Git (`.gitignore`) e **protegida por
   um teste unitário** que falha se a pasta deixar de ser ignorada. O arquivo de entrada
   (`dados-locais/AAAA-MM.json`) e as saídas (`dados-locais/saida/`) nunca são versionados.
2. **Execução em memória**: `npm run louvor:local -- <arquivo>` converte o arquivo em retrato, roda o
   motor e grava `escalas.md`, `limitacoes.md`, `relatorio.md`, `conferencia.md` e `resultado.json`
   dentro de `dados-locais/saida/`. Não usa banco nem rede.
3. **Carga só no Supabase local**: `npm run louvor:carregar-local -- <arquivo>` leva o mesmo arquivo
   ao banco para ver as telas. Recusa qualquer destino que não seja a máquina local
   (`validarDestinoLocal`: `127.0.0.1`, `localhost`, `[::1]`), com teste unitário.
4. **Testes, seed e exemplos usam só pessoas fictícias** ("Pessoa 01"...). `scripts/louvor/exemplo-ficticio.json`
   é o único arquivo de entrada versionado; o CI roda apenas com ele. Todo ajuste do motor motivado
   pelos dados reais vira **primeiro um teste com o caso equivalente em dados fictícios**.
5. **Executor de scripts**: `tsx` (devDependency). Os scripts reaproveitam o motor em TypeScript e os
   mesmos tipos do app sem etapa de compilação separada; é só desenvolvimento, não entra no pacote
   que vai para a Vercel. Alternativas: compilar com `tsc` antes de cada execução (passo a mais e
   saídas para limpar) ou reescrever o motor em JavaScript (perderia os tipos). Rejeitadas.
6. **Regra de bolso**: nenhum dado real em Git, PR, issue ou log. Antes de cada commit final, o
   `git status` e o `git diff` não podem listar nada de `dados-locais/`.

## Consequências

- Quem clonar o repositório consegue rodar tudo com o exemplo fictício; só o mantenedor tem os dados
  reais, e eles não saem da máquina dele.
- O risco restante é humano (copiar um nome para um teste ou uma mensagem); por isso a varredura antes
  do commit final faz parte das tarefas da funcionalidade.
- A dependência `tsx` é nova e foi justificada aqui (constituição: dependências novas precisam de motivo).
