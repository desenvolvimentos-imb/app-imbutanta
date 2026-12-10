# Plano de Implementação: Listas de Pessoas Compactas e Fáceis de Gerenciar

**Branch**: `022-listas-de-pessoas-compactas` | **Data**: 2026-12-10 | **Status**: Planejada | **Spec**: [spec.md](spec.md)

**Entrada**: Especificação em `specs/022-listas-de-pessoas-compactas/spec.md`; visual definido em [docs/design/guia-visual.md](../../docs/design/guia-visual.md) (continua valendo).

## Resumo

Vigésima segunda funcionalidade: **trocar pilhas de cartões de pessoas por apresentações compactas** (tabela no computador, linha compacta com folha de ações no celular, cartão-resumo em "Meus ministérios", busca, filtro e "Mostrar mais"). É **só de interface**: nenhuma migração, tabela, função de banco, dependência ou serviço novo; nenhuma permissão, dado mostrado, endereço ou nome acessível muda.

O centro do desenho (detalhes em [research.md](research.md)):

- **Duas peças compartilhadas, uma só vez** (D1): `ListaDePessoas` (tabela ≥ 1024 px + linhas compactas + folha de ações, com busca, filtro e "Mostrar mais") e `FilaDeCartoes` (cartões com busca e "Mostrar mais"). Cada tela fornece só as colunas e as ações **com os mesmos botões de hoje**, então os nomes acessíveis não mudam.
- **Regras puras testáveis** (D2): `src/lib/pessoas/lista.ts` (normalizar texto, buscar, filtrar, paginar) e `src/lib/ministerios/resumo.ts` (texto dos líderes "A, B e mais N"), com testes unitários.
- **Folha de ações em `<dialog>` nativo** (D3): Esc, foco preso e devolução do foco ao botão que abriu já vêm do navegador; só o visual (de baixo no celular) é nosso, no padrão do menu da pessoa e do filtro por ministério.
- **Busca e "Mostrar mais" no próprio aparelho** (D4): sobre a lista que a consulta existente já devolve; nenhuma consulta nova, nada vai para o endereço.
- **Cartão-resumo sem consulta nova** (D5): "Meus ministérios" continua chamando `listarParticipantes` por ministério, mas só envia ao cartão a quantidade e os nomes dos líderes.
- **Apresentação por tipo de tela** (D6): tabela/linha compacta onde há várias ações (Participantes, Usuários); cartão com busca onde a decisão é o centro (cadastros pendentes, pedidos); só leitura em tabela/linha (sexo do Louvor); linha que abre o formulário sob demanda onde há formulário por pessoa (aptidões, preencher respostas).
- **Registro**: ADR [0031](../../docs/decisions/0031-listas-de-pessoas-compactas.md), área no mapa de CI, linha em `docs/estrutura.md` e o inventário final em [inventario-telas.md](inventario-telas.md).

## Contexto Técnico

**Linguagem/Versão**: TypeScript 5.x em Node.js 22 LTS; **Next.js 16.4.6** (versão com mudanças: antes de escrever código de Next, ler `node_modules/next/dist/docs/`, como pede o `AGENTS.md`), React 19.3, Tailwind 4.3.3 (tokens em `globals.css`).

**Dependências principais**: as da 001 a 021. **Nenhuma dependência nova.**

**Armazenamento**: **nenhum.** Sem migrações, tabelas, funções de banco, mudança em `meus_dados()` nem no registro de dados pessoais (nada novo é guardado; busca, filtro e quantidade exibida vivem só na tela).

**Testes**: Vitest (regras puras de busca, filtro, paginação e resumo de líderes), Playwright (testes existentes das telas afetadas atualizados + duas especificações novas, `listas-de-pessoas.spec.ts` no celular e `listas-de-pessoas.computador.spec.ts` em 1280 e 1920 px, com axe, rolagem horizontal, teclado e Esc), conferência manual descrita no PR. Nenhum teste de banco muda: nada no banco muda.

**Plataforma alvo**: navegadores móveis modernos e desktop; PWA instalável. `<dialog>` com `showModal()` é suportado desde 2022 (Chrome 37, Safari 15.4, Firefox 98).

**Tipo de projeto**: aplicação web (Next.js, App Router) com Supabase.

**Metas de desempenho**: com 60 pessoas, a seção abre sem atraso perceptível; o DOM inicial tem no máximo 20 linhas por apresentação (o resto entra no "Mostrar mais").

**Restrições**: nenhuma rolagem horizontal da página no celular; tabela sem faixas vazias em 1280 e 1920 px; só tokens do guia visual; nomes acessíveis existentes preservados.

**Escala/Alcance**: 9 telas/blocos do inventário; ministérios de até algumas centenas de pessoas.

## Verificação da Constituição

| Princípio | Situação |
|---|---|
| I. Usabilidade, mobile-first e computador | **Atende e é o objetivo**: celular primeiro (linha compacta, folha de baixo, ≤ 2 toques), tabela em tela larga sem faixas vazias, WCAG AA, teclado. |
| II. Simplicidade e YAGNI | **Atende**: `<dialog>` nativo e filtragem no aparelho em vez de biblioteca de tabela, de menu ou nova consulta; duas peças compartilhadas só porque 5+ telas as usam hoje. |
| III. Robustez | **Atende**: erros das ações continuam aparecendo (também dentro da folha); a folha fecha quando a lista atualiza; busca sem resultado tem mensagem. |
| IV. Testes | **Atende**: regras puras com teste unitário escrito antes; e2e por papel (nada novo aparece para quem não gere); telas visuais com conferência manual no PR. Conceitos explicados em "Testes, em palavras simples". |
| V. Privacidade (LGPD) | **Atende**: nenhum dado novo; contato, sexo e telefone aparecem exatamente a quem já aparecem (o banco decide); a busca filtra só o que a consulta já entregou. |
| VI. Custo zero | **Atende**: nada novo. |
| VII. Documentação pt-BR | **Atende**: ADR 0031, `docs/estrutura.md`, inventário. |

Sem violações; a tabela de complexidade não é necessária. **Reavaliação após o desenho: continua sem violações.**

## Testes, em palavras simples

- **Teste unitário** confere uma regra pequena sem abrir o app (ex.: "buscar 'jose' acha 'José Álvares'").
- **Teste ponta a ponta (e2e)** abre o app de verdade num navegador, como uma pessoa, e confere o que ela vê e consegue fazer; aqui, por papel (líder, participante, administrador).
- **axe** é uma ferramenta que procura problemas de acessibilidade (contraste, nomes que faltam).
- **Teste de "nada novo aparece"**: entra como participante comum e confere que não há botões de gestão nem telefone; é a prova de que só mudou a aparência.

## Estrutura do Projeto

### Documentação (esta funcionalidade)

```text
specs/022-listas-de-pessoas-compactas/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── inventario-telas.md
├── contracts/ui-listas.md
├── checklists/requirements.md
└── tasks.md
```

### Código-fonte

```text
src/
├── lib/
│   ├── pessoas/lista.ts              # NOVO: buscar, filtrar, paginar (puro)
│   └── ministerios/resumo.ts         # NOVO: resumo dos líderes do cartão (puro)
├── components/
│   ├── base/FolhaDeAcoes.tsx         # NOVO: <dialog> de baixo no celular / central no computador
│   ├── padroes/ListaDePessoas.tsx    # NOVO: tabela + linhas compactas + busca/filtro/Mostrar mais
│   ├── padroes/FilaDeCartoes.tsx     # NOVO: cartões com busca e Mostrar mais
│   ├── ListaParticipantes.tsx        # usa ListaDePessoas
│   ├── ListaSexoLeitura.tsx          # usa ListaDePessoas (só leitura)
│   ├── EditorAptidoes.tsx            # linhas que abrem o formulário
│   ├── PreencherResposta.tsx         # idem (já é <details>)
│   ├── TabelaDisponibilidade.tsx     # busca e Mostrar mais nas pessoas
│   └── CartaoResumoMinisterio.tsx    # NOVO: cartão de "Meus ministérios"
└── app/(app)/
    ├── meus-ministerios/page.tsx     # cartão-resumo
    ├── ministerios/[id]/page.tsx     # contagem, lista, filas
    ├── usuarios/lista.tsx            # usa ListaDePessoas
    └── aprovacoes/{fila,pedidos}.tsx # usam FilaDeCartoes

tests/
├── unit/pessoas-lista.test.ts, resumo-ministerio.test.ts
└── e2e/listas-de-pessoas*.spec.ts, e os existentes ajustados
```

**Decisão de estrutura**: projeto único Next.js existente; as duas peças novas entram em `padroes/` (transversais) e a folha em `base/`, como pede `docs/estrutura.md`.

## Riscos

- **R1 — nomes acessíveis duplicados** (tabela e folha mostram as mesmas ações): a tabela só existe a partir de 1024 px e as linhas compactas abaixo (`hidden`/`lg:hidden`, fora da árvore de acessibilidade), e o conteúdo da folha só é montado quando aberta; ids de campos ganham prefixo por contexto.
- **R2 — testes e2e existentes dependem de cartões** (`listitem` com o nome): são atualizados na mesma mudança e a regressão de nomes é conferida pela nova especificação.
- **R3 — âncora `#corrigir-<pessoa>`** da grade de disponibilidade pode apontar para pessoa ainda escondida por "Mostrar mais": a fila expande o suficiente para mostrar a pessoa do endereço.
- **R4 — folha aberta durante atualização da lista**: a folha guarda só o id da pessoa e fecha quando a lista nova chega ou a pessoa sai dela.
