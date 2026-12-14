# Plano de Implementação: Acabamento visual e padronização das telas

**Branch**: `028-acabamento-visual-padronizacao` | **Data**: 2026-12-14 | **Especificação**: [spec.md](spec.md)

## Resumo

Acabamento **só de interface**: nenhuma migração, função de banco, permissão nem dado novo no servidor. O trabalho se divide em cinco frentes, nesta ordem de dependência:

1. **Peças comuns novas** (pequenas, reaproveitadas pelas telas): `SeletorDeFiltro` (lista de seleção que navega), `NavegacaoDeMes`, `MolduraDeFoto`, `FaixaDeCartoes` e `EnvelopeDeTabela` (relatórios), ícones novos (`cruz`, `estrela`, `whatsapp`) e a variante "ícone" do `AcaoWhatsApp`.
2. **Padronização das telas**: filtros viram lista de seleção; faixas de controles passam a ocupar a largura da área; navegação de mês igual na Agenda e no Resultado do mês; funções com título e lápis; folha de ações centralizada e em sanfona; Usuários com linha enxuta; um só "Gerenciar" em Estudos.
3. **Textos e símbolos**: frases removidas, texto novo das notificações, ícones dos tipos de evento e revisão dos símbolos de texto, remoção de `simbolo` do quiz.
4. **Relatórios no computador**: uma faixa de cartões, envelope único de tabelas, Pendências e Disponibilidade lado a lado, filtros e botões na mesma linha, instalação por último, Resultado do mês no mesmo padrão. Celular e impressão intocados (toda classe nova é `md:`/`lg:` ou neutralizada em `print:`).
5. **Modo escuro**: tokens escuros em `globals.css` ligados por `data-tema` no `<html>`, escolha guardada no aparelho (`localStorage`) e aplicada por um script em linha antes do primeiro quadro, seção "Aparência" em Conta, troca mecânica das cores fixas (`text-white`, `bg-white`, véu do fundo) por tokens, moldura das fotos e testes de contraste do tema escuro.

Decisões e alternativas em [research.md](research.md); contratos das peças em [contracts/](contracts/).

## Contexto Técnico

**Linguagem/Versão**: TypeScript, Next.js 16 (App Router; `params` e `searchParams` são Promises; o guia "preventing-flash-before-hydration" de `node_modules/next/dist/docs/` fundamenta o script do tema), React 19.
**Dependências principais**: as de sempre (Supabase, Tailwind v4); **nenhuma nova** (ícones continuam SVG próprio).
**Armazenamento**: N/A no servidor. Só `localStorage` do aparelho, chave `im-butanta:tema` (`claro` | `escuro` | `automatico`). Sem migração; `registro.ts` e `meus_dados()` não mudam (a preferência não vai à conta nem à cópia, ver ADR 0038).
**Testes**: Vitest (puros: escolha do tema, script do tema, colunas da faixa, contraste escuro, varredura de cores fixas e de símbolos); pgTAP e integração **inalterados** (rodar inteiros); Playwright e2e no build de produção (`npm run test:e2e`, e `:completo` no fim, porque muitos specs mudam).
**Plataforma**: PWA responsivo (celular primeiro; tablet e computador); Chromium nos e2e.
**Tipo de projeto**: aplicação web única (`src/app`, `src/components`, `src/lib`).
**Metas**: nenhuma consulta nova ao banco; nenhum `loading.tsx` (ADR 0032); tema aplicado antes do primeiro quadro (sem piscar); contraste do escuro igual ao do claro (4,5:1 texto, 3:1 controle).
**Restrições**: nenhuma largura de contêiner fora de `padroes/` e `casco/` (teste `sem-larguras-proprias`; por isso o `max-w-xl` das abas de área **sai** em vez de ser trocado); só tokens de cor (`sem-cores-antigas` passa a barrar também `text-white`/`bg-white`/`bg-black` fora das exceções); botões que gravam usam `BotaoEnviar`/`BotaoDeAcao`; nunca trocar componente por JavaScript conforme a largura (só CSS `sm:`/`lg:`); esconder não é segurança.
**Escala**: ~25 telas tocadas, ~45 arquivos de componente, ~30 specs e2e ajustados, 6 peças novas.

## Verificação da Constituição

| Princípio | Resultado |
|---|---|
| I. Usabilidade, mobile-first e computador | Atende e reforça: padrões iguais no celular e no computador, faixas na largura da área, relatórios organizados em colunas; teste e2e de celular e de computador por frente |
| II. Simplicidade | Atende: sem biblioteca; `<select>` nativo, `<details name>` nativo (sanfona), `localStorage` e CSS puro para o tema; seis peças novas, cada uma com uso em ≥ 2 telas (exceto `MolduraDeFoto` e `SeletorDeTema`, justificadas em research.md) |
| III. Robustez | Atende: valor guardado inválido do tema volta a Claro; filtro com opção inexistente cai na padrão (parsers já toleram); erro ao renomear função mantém a edição aberta |
| IV. Testes | Atende: unitários das regras puras (tema, colunas, contraste, varreduras); e2e dos fluxos novos e dos ajustados; testes de acesso (banco, integração, e2e de visibilidade) **inteiros e sem mudança de comportamento**. Verificação visual descrita no PR |
| V. Privacidade | Atende: nenhum dado novo no servidor; o tema fica só no aparelho, fora da conta e da cópia; o ícone do WhatsApp só aparece a quem já via o telefone; nome acessível continua com o nome. Nada a registrar em `registro.ts`; a página de privacidade ganha uma linha sobre a preferência guardada no aparelho |
| VI. Custo zero | Atende: sem serviço novo |
| VII. Documentação | ADR 0038 (acabamento visual e tema escuro); atualizar `docs/design/guia-visual.md` (seção do escuro, padrões de filtro/mês/envelope), `docs/navegacao-e-padroes.md`, `docs/estrutura.md`; relatório final |

Reavaliada após o desenho: sem violações. **Complexidade a justificar: nenhuma** (uma exceção de regra registrada no ADR: `bg-white` permanece na logo e no botão do Google, por serem marcas que precisam de fundo claro).

## Estrutura do Projeto

### Documentação

```text
specs/028-acabamento-visual-padronizacao/
├── spec.md, plan.md, research.md, data-model.md, quickstart.md
├── contracts/componentes.md     # API das peças novas e dos ajustes
├── contracts/tema.md            # tokens escuros, armazenamento, script, regras de troca de cores
├── contracts/textos-e-simbolos.md   # textos exatos e mapa símbolo → ícone
├── checklists/requirements.md
└── tasks.md                     # /speckit-tasks
```

### Código-fonte (o que muda)

```text
src/app/globals.css                       # bloco escuro (@media screen, html[data-tema="escuro"]); tokens novos: na-marca, veu, superficie-foto
src/app/layout.tsx                        # <html suppressHydrationWarning data-tema="claro">, script do tema no <head>
src/lib/tema/                             # NOVO, puro: escolha.ts (validar/resolver), script.ts (texto do script em linha)
src/components/base/
├── SeletorDeFiltro.tsx                   # NOVO (cliente): <select> que navega
├── NavegacaoDeMes.tsx                    # NOVO: anterior | mês | próximo | Hoje (+ atalho opcional)
├── MolduraDeFoto.tsx                     # NOVO: moldura das fotos (estudos, avisos, quiz)
├── Icone.tsx                             # + cruz, estrela, whatsapp
├── FolhaDeAcoes.tsx                      # sempre centralizada, margens iguais
└── Segmentado.tsx                        # sem mudança (abas e alternadores)
src/components/padroes/
├── ListaDePessoas.tsx                    # filtro vira <select>; ícone do WhatsApp na tabela; ações em folha
├── EnvelopeDeTabela.tsx                  # NOVO: título dentro, cabeçalho, números à direita
└── FaixaDeCartoes.tsx                    # NOVO: faixa única, colunas fixas sem órfãos
src/components/casco/AbasDeSecao.tsx      # remove lg:max-w-xl; "Gerenciar" único
src/components/ (filtros)                 # FiltroEmFolha → SeletorDeFiltro (FiltroDaAgenda, FiltroAvisos, FiltroEstudos, FiltroGestao, FiltroConclusao), ListaDeNotificacoes
src/components/SeletorDeGestao.tsx        # NOVO: Segmentado Estudos | Trilhas no topo das duas gestões
src/components/ (demais)                  # AlternadorDeVisao (largura), PainelDaPessoa (sanfona, recuo), EditorFuncoes (lápis), AcaoWhatsApp (variante), CartaoNumero/SecoesRelatorio/EquilibrioEscalas/TabelaEmpilhavel/TabelaRelatorio/TabelaLimitacoes/VisoesDoResultado, TextoRegra, BarraDeReacoes, PresencaDoEvento, VisaoGeralMinisterios, GuiaDeInstalacao, ConviteInstalacao, AtivarNotificacoesNoAparelho, ImagemQuiz/GaleriaFotos/Miniaturas/CampoImagem/CampoCapa
src/components/conta/SeletorDeTema.tsx    # NOVO (cliente), usado em (app)/conta/page.tsx
src/app/(app)/ (telas)                    # agenda/page, relatorios/page, usuarios/lista, estudos/gerenciar e trilhas/gerenciar (seletor Estudos | Trilhas), ministerios/[id]/resultado/page, instalar/page, conta/page
src/lib/navegacao/definicao.ts            # remove "Gerenciar trilhas" de ACOES_DA_AREA.estudos
src/lib/agenda/tipos.ts                   # simbolo → icone
src/lib/quiz/pontuacao.ts                 # remove simbolo
src/lib/instalacao/mensagens.ts           # frases removidas
tests/unit/ (novos e ajustados), tests/e2e/ (novos: tema-escuro, padroes-acabamento; ajustados: os citados em research.md §Testes)
docs/decisions/0038-acabamento-visual-e-tema-escuro.md, docs/design/guia-visual.md, docs/navegacao-e-padroes.md, docs/estrutura.md, .github/mapa-de-areas.json
```

**Decisão de estrutura**: peças novas em `components/base/` e `components/padroes/` (as pastas transversais já existentes, ADR 0020/0030); regras puras do tema em `src/lib/tema/` (testáveis sem navegador); nada de pasta por área. O `FiltroEmFolha` é **substituído** (a folha de busca para ≥ 8 ministérios deixa de existir: `<select>` nativo já rola e tem busca por digitação no teclado).

## Conceitos de teste usados (constituição IV)

- **Teste unitário puro**: roda uma função sozinha, sem navegador nem banco (ex.: `resolver(escolha, aparelhoEscuro)` do tema, `colunasDaFaixa(total)`); rápido e exato.
- **Teste de varredura**: lê os arquivos de `src/` como texto e falha se achar algo proibido (símbolos de texto, frases removidas, `text-white`/`bg-white` fora das exceções); impede que o padrão volte por descuido.
- **Teste de contraste**: calcula a razão entre duas cores pela fórmula da WCAG e falha se ficar abaixo de 4,5:1 (texto) ou 3:1 (contorno); agora vale para os dois temas.
- **Script executado em simulação**: o texto do script do tema roda em `node:vm` com `localStorage` e `matchMedia` falsos, para provar que escolhe o tema certo e que não quebra se o armazenamento falhar.
- **axe (acessibilidade automática)**: ferramenta que percorre a página no navegador e aponta falhas de contraste e de nome acessível; roda no tema escuro nas telas principais.
- **e2e (ponta a ponta)**: o Playwright abre o app de verdade (build de produção), clica e mede (larguras, margens, posição na linha); **primeiro quadro sem piscar** é provado lendo `data-tema` antes da hidratação.

## Complexity Tracking

Sem violações a justificar.
