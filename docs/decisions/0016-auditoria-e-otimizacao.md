# 0016 — Auditoria e otimização: medir primeiro, corrigir só o que se prova, e um mapa para quem chega

- **Data**: 2026-12-03
- **Situação**: Aceita e implementada
- **Origem**: especificação e plano de `009-auditoria-otimizacao` ([relatório](../auditoria/relatorio.md), [contrato de proteções](../../specs/009-auditoria-otimizacao/contracts/protecoes-inalteraveis.md))

## Contexto

O app em produção parecia mais lento, o CI a cada alteração demorava mais e entender o projeto exigia ler muita coisa.
Havia suspeitas, mas nenhuma medição. A regra desta funcionalidade foi **não mexer em nada antes de medir** e **não
mudar nada que o usuário veja**, exceto a velocidade.

## Decisão

1. **Auditoria somente leitura, com portão.** Primeiro uma linha de base (`docs/auditoria/medicoes/linha-de-base.json`) e
   um relatório de achados com evidência, impacto, risco e decisão; só o que o mantenedor aprovou foi executado
   (seção 5 do relatório). Os instrumentos de medição ficam em `scripts/auditoria/` e têm testes próprios.
2. **Um perfil de medição fixo** (celular Pixel 7, rede 1600/750 kbps com 150 ms, CPU 4× mais lenta, ao menos 5
   repetições, mediana e faixa). Uma melhora só conta se a diferença das medianas supera a largura das duas faixas;
   contagens exatas (chamadas ao banco, linhas, KB) não precisam de faixa. A comparação **recusa** perfis diferentes.
3. **Prova de que "nada mudou" é um teste de caracterização**: o texto e os links de 37 telas são gravados antes de cada
   passo e comparados depois (`medir-telas.ts --texto [--comparar]`). Não entra no Git (é saída local, gerada da massa
   fictícia). Cada passo de código também roda lint, tipos, testes unitários, de banco, de integração e **todos** os
   ponta a ponta.
4. **Cinco passos pequenos, um commit cada**, desfazíveis um a um (relatório, seção 6): `CI-01` (ponta a ponta sobre o
   build), `DES-01` (perfil e liderança juntos), `DES-03` (Louvor e início com consultas independentes juntas),
   `COD-01` (três itens sem uso) e `CTX-01` (o guia `docs/estrutura.md`).
5. **O que ficou de fora e por quê** está no relatório (16 dos 21 achados têm decisão "adiar" ou "não corrigir"), em especial:
   - **DES-02** (não verificar o login duas vezes) depende de o projeto Supabase usar chaves de assinatura assimétricas
     e ainda não foi confirmado: volta à pauta quando for.
   - **DES-05 e DES-09** (região da função e início a frio) são do plano gratuito, não do código (relatório, seção 8).
   - Índices e a função por linha nas políticas (**BD-01, BD-02**) não têm ganho medido e tocam as regras de acesso.
6. **O guia de estrutura** (`docs/estrutura.md`, ≤ 150 linhas) diz o que há em cada pasta, onde ficam as regras de cada
   área e o que ler (e o que não ler) para cada tipo de tarefa. O `AGENTS.md`, o README e o CONTRIBUTING apontam para ele.
   Os textos históricos das especificações **não foram consolidados** (ganho de 1,6% não paga editar o histórico).

## Consequências

- Qualquer nova otimização começa por `medir-telas.ts`/`comparar.ts` e termina no mesmo perfil: sem número, sem decisão.
- O CI roda o ponta a ponta sobre o build de produção: um erro que só aparece no build agora quebra o CI.
- A lista de achados adiados é a fila de próximos passos; a primeira pergunta é o tipo de chave do login (DES-02) e a
  região da função (DES-05), ambas fora do repositório.
- O guia precisa acompanhar o projeto: quem cria uma área ou documento novo o acrescenta ali (CONTRIBUTING).

## Alternativas descartadas

- **Otimizar por palpite** (cache, índices, troca de dependências): sem medição, o relatório mostrou que nenhum deles
  teria ganho perceptível (BD-01, BD-02, DES-07) e alguns teriam risco.
- **Dividir o ponta a ponta em jobs paralelos** (CI-04): não medido, soma minutos e complica o nome do resultado que a
  proteção da branch espera; fica adiado.
- **Mudar a região da função para São Paulo sem medir**: com o banco no Oregon, cada chamada ficaria mais longa.
