# Plano de Implementação: Relatórios para a Liderança

**Branch**: `020-relatorios-lideranca` | **Data**: 2026-12-09 | **Status**: Planejada | **Spec**: [spec.md](spec.md)

**Entrada**: Especificação em `specs/020-relatorios-lideranca/spec.md`

## Resumo

Vigésima funcionalidade do app IM Butantã: a tela **Relatórios** (menu da pessoa, ao lado de "Pedidos e aprovações") mostra à liderança números **agregados e calculados na hora** sobre escalas, respostas, trocas, disponibilidade, pessoas, estudos, trilhas e quiz, num período escolhido, e a administração ganha a **visão geral** de todos os ministérios. Há **baixar planilha (CSV)** e **imprimir / salvar em PDF**, ambos só com números.

A stack **não muda** (Next.js 16 + Supabase + Vercel), **nenhuma dependência e nenhum serviço novo**, **sem biblioteca de gráficos** (barras em CSS, sempre com a mesma informação em tabela). Padrão de acesso da 010/017/019: **o banco decide** (funções `security definer` que conferem quem chama); a tela só esconde.

> **O centro do desenho é: (1) só administradores e líderes **do ministério** leem, decidido no banco; (2) a única informação por pessoa é o "equilíbrio das escalas", que existe numa função separada, nunca é chamada pela planilha nem pela impressão; (3) nada novo é guardado sobre pessoas, nem quem consultou.** O plano trata o **vazamento por escopo** (R1) e o **dado pessoal novo** (R2) como riscos principais.

Pontos centrais (detalhes em [research.md](research.md)):

- **Só funções de leitura** (D1): 6 funções `relatorio_*` (mais 2 auxiliares de porta e de período), todas com a mesma porta `exigir_acesso_relatorio`; **nenhuma tabela de relatório**, nenhuma visão materializada, nenhum contador.
- **Uma única exceção de armazenamento anônimo** (D2): o histórico de **saídas** do ministério não existe hoje (a participação é apagada ao sair). Entra a tabela `saidas_ministerio` com **só o ministério e a data**, preenchida por gatilho, **sem nenhuma coluna de pessoa**; as saídas contam **a partir da ativação** e a tela diz isso.
- **Resumo primeiro, detalhes depois** (D4): `relatorio_resumo` (cartões) e `relatorio_detalhes` (listas) em duas chamadas; a tela troca os números sem recarregar a página (rota GET + componente cliente com guarda de "último pedido vence").
- **Equilíbrio separado** (D5): `relatorio_equilibrio` é chamada só pela tela; um teste confirma que o módulo da planilha e a impressão **não a importam**.
- **Totais de estudos reaproveitados** (D6): `totais_conclusao_estudo`, `totais_conclusao_trilha` e `resumo_quiz` (limiar 5 da 017 somado ao do quiz) como única fonte; nada de regra copiada.
- **Períodos** (D3): calculados em `America/Sao_Paulo` no servidor (`periodo.ts`), máximo 12 meses, validados de novo no banco.
- **Escolha lembrada** (D7): `localStorage` (só no aparelho), revalidada contra os escopos permitidos.
- **Privacidade** (D9): `saidas_ministerio` classificada como **não pessoal** no registro; `meus_dados()` não muda; frase na página de privacidade; nenhum log de consulta.
- **Prova do acesso em três camadas** (pgTAP 161–167, API, e2e): regras **R-T1 a R-T12** e **5 sabotagens** ([contracts/matriz-permissoes.md](contracts/matriz-permissoes.md)).

## Contexto Técnico

**Linguagem/Versão**: TypeScript 5.x em Node.js 22 LTS; SQL (Postgres 17 do Supabase), igual às anteriores

**Dependências principais**: as da 001 a 019. **Nenhuma dependência nova.**

**Armazenamento**: 1 tabela nova (`saidas_ministerio`, sem pessoa), 1 gatilho, 9 funções novas (ver [data-model.md](data-model.md)). **5 migrações novas** (`20261213120001` a `…0005`). `meus_dados()` **não** é redefinida.

**Testes**: Vitest (períodos, CSV sem nomes, textos, percentuais sem divisão por zero, escolha lembrada, o módulo da planilha não importa o equilíbrio, registro de dados pessoais), pgTAP via `supabase test db` (161 a 167), Vitest com sessões reais (acesso pela API), Playwright (abrir, trocar período, planilha, impressão, celular emulado, axe, teclado).

**Plataforma alvo**: navegadores móveis modernos e desktop; PWA

**Tipo de projeto**: aplicação web única (Next.js com o Supabase como backend)

**Metas de desempenho** (CS-008): resumo em até 2 s com 12 meses; cada função é uma consulta agregada com índices existentes (`escalas(ministerio_id, data)`, `vagas_escala(escala_id)`, `pedidos_troca(escala_id, situacao)`); nada lê conteúdo de estudos.

**Restrições**: custo zero; pt-BR; WCAG AA; mobile-first (360 px sem rolagem lateral); nenhum dado novo de pessoa; nenhuma migração existente editada; sem nota, ranking, certificado nem "quem faltou".

**Escala/Escopo**: dezenas de ministérios, centenas de escalas por ano: milhares de linhas lidas por consulta. 1 tela principal + 1 impressão + 2 rotas GET, ~9 componentes novos, 3 pontos existentes ajustados (menu/rotas da navegação, página de privacidade, registro de dados).

### Limites gratuitos e o que acontece ao ultrapassar (constituição VI)

Nenhum serviço novo; os limites da 001 continuam valendo.

| Serviço | Limite relevante | Impacto desta funcionalidade |
|---------|------------------|------------------------------|
| Supabase Postgres (500 MB) | espaço | `saidas_ministerio`: 1 linha pequena por saída; < 100 KB no ano |
| Supabase (saída, 5 GB/mês) | banda | respostas de poucos KB (contagens e listas curtas) |
| Vercel Hobby | tempo das funções | 2 chamadas leves por troca de filtro; CSV gerado na hora com os mesmos dados |

## Verificação da Constituição

*Portão: deve passar antes da Fase 0. Reavaliado após o design da Fase 1.*

| Princípio | Avaliação | Como o plano atende |
|-----------|-----------|---------------------|
| I. Mobile-first, PWA, pt-BR, WCAG AA | ✅ | Cartões empilhados no celular, lado a lado no computador; tabelas largas viram listas empilhadas; filtros são `select` e `input date` com rótulo; variações com texto e símbolo; barras sempre com tabela; `aria-live` na troca de números; teste axe; 2 toques desde o início (menu da pessoa → Relatórios) |
| II. Simplicidade e YAGNI | ✅ | Sem tabela de relatório, sem cache, sem biblioteca de gráficos, sem histórico de consultas; a única tabela nova é a de saídas, que não existe de outro jeito |
| III. Robustez onde importa | ✅ | Acesso e período validados no banco; resposta antiga não sobrescreve a nova; falha mostra mensagem e mantém a tela; percentuais sem base viram "nada neste período" |
| IV. Testes automatizados | ✅ | Permissões são área obrigatória: matriz, **R-T1 a R-T12**, **5 sabotagens**; contagens conferidas contra dados fictícios; testes atuais rodam sem alteração (CS-010) |
| V. Privacidade/LGPD | ✅ | Nenhum dado pessoal novo (`saidas_ministerio` não tem pessoa e é classificada como tal); a única informação por pessoa (equilíbrio) já é visível a quem a vê e tem finalidade declarada na página de privacidade; sexo/telefone nunca lidos; nada registra quem consultou |
| VI. Custo zero | ✅ | Nenhum serviço novo |
| VII. Documentação pt-BR | ✅ | ADR 0029; `docs/estrutura.md` (linha da área e tarefa); matriz de permissões; comentários com o porquê |
| Migrações automatizadas (constituição 1.3.0) | ✅ | 5 migrações novas pelo `migracoes.yml`; nenhuma existente editada |
| Fluxo de branches | ✅ | Branch `020-relatorios-lideranca` saiu de `develop` (já com a 019, PR #34) |
| Fluxo Spec Kit | ✅ | specify → **plan** (este) → tasks → analyze → implement → converge → PR |

**Resultado do portão**: aprovado, sem violações. **Ponto a registrar**: a tabela de saídas é a única exceção ao "não guarda nada novo" da descrição; ela não guarda pessoa (D2) e está no ADR 0029.

**Reavaliação pós-design (Fase 1)**: mantida a aprovação.

## Estratégia de testes

Conceitos (constituição IV), os mesmos da 017 e 019:

- **pgTAP** testa dentro do banco **como cada pessoa** (participante, líder de A, líder de A e B, administrador), nunca como dono.
- **Controle positivo** em toda negação: quem não pode vê é recusado **e** quem pode vê recebe o número certo.
- **Contagem à mão**: os dados fictícios do teste têm números pequenos e conhecidos; o teste compara com o valor esperado escrito no teste.
- **Teste do teste (sabotagem)**: estragar de propósito a porta de acesso e ver o teste ficar vermelho (5 sabotagens).
- **Teste de igualdade de erro**: participante comum e ministério inexistente recebem o **mesmo** erro.

Camadas: unitários (`tests/unit/relatorios-*.test.ts`), banco (`supabase/tests/161…167`), API (`tests/integration/relatorios-*.test.ts`), ponta a ponta (`tests/e2e/relatorios-*.spec.ts`).
**CI** (ADR 0027): nova área `relatorios` no mapa (`codigo` e `e2e`); `node scripts/ci/verificar-mapa.mjs`.

## Estrutura do código

```text
supabase/migrations/20261213120001_relatorios_saidas.sql       # saidas_ministerio + gatilho (sem pessoa) + RLS fechada
supabase/migrations/20261213120002_relatorios_acesso.sql       # exigir_acesso_relatorio, validar_periodo_relatorio
supabase/migrations/20261213120003_relatorios_escalas.sql      # relatorio_resumo, relatorio_pendencias
supabase/migrations/20261213120004_relatorios_detalhes.sql     # relatorio_equilibrio, relatorio_disponibilidade, relatorio_estudos
supabase/migrations/20261213120005_relatorios_visao_geral.sql  # relatorio_visao_geral
supabase/tests/161…166_*.test.sql
src/lib/relatorios/{periodo,tipos,consultas,texto,percentual,csv,escolha}.ts
src/app/(app)/relatorios/{page.tsx,dados/route.ts,planilha/route.ts,imprimir/page.tsx}
src/components/{PainelRelatorios,FiltrosRelatorio,CartaoNumero,BarraPercentual,TabelaEmpilhavel,EquilibrioEscalas,VisaoGeralMinisterios,BotoesSaidaRelatorio}.tsx
docs/decisions/0029-relatorios-para-a-lideranca.md · docs/estrutura.md · .github/mapa-de-areas.json
```

## Complexidade e riscos

| Risco | Como é tratado |
|-------|----------------|
| **R1** Líder vê ministério alheio ou participante vê algo | Toda função começa por `exigir_acesso_relatorio` (administrador ou `eh_lider_de`); mesmo erro para "sem permissão" e "não existe"; R-T1 a R-T5, S1 |
| **R2** Dado pessoal novo ou log de consulta | Nenhuma coluna de pessoa; nada grava consulta; R-T9, R-T10 e teste do registro |
| **R3** Equilíbrio vazar na planilha, impressão ou visão geral | Função própria, chamada só pela tela; teste de importação; R-T6, R-T7 |
| **R4** Título ou total de estudo/trilha/quiz identificar pessoas | Reuso das funções de totais com limiar 5; R-T8, S4 |
| **R5** Números diferentes entre pessoas ou entre tela e CSV | Mesma função de dados para tela, CSV e impressão; R-T11 |
| **R6** Peso com 12 meses | Agregações com índices existentes; resumo antes dos detalhes; medição (CS-008) |
| **R7** Contagem de saídas começar do zero | Aviso explícito na tela e na planilha (D2) |
