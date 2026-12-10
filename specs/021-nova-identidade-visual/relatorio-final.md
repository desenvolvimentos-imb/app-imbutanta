# Relatório final: Nova Identidade Visual e Usabilidade das Telas (021)

> Preenchido ao longo da implementação e fechado na tarefa T081 (2026-12-10).

## Linha de base (T002, 2026-12-10)

| Verificação | Resultado antes de mexer |
|---|---|
| `npm run lint` | limpo |
| `npm run typecheck` | limpo |
| `npm test` | 141 arquivos, **1.444 testes passando** |
| `npm run test:e2e` | **não rodado antes de editar**: o e2e usa o servidor de desenvolvimento (recarrega a cada edição), então uma linha de base completa travaria a implementação por muito tempo. Escolha: rodar a suíte inteira ao fim da camada 1 e, para **cada falha**, conferir no código original (`git stash`) se ela já existia |

Ambiente: Docker Desktop e `npx supabase start` ligados nesta sessão para permitir o e2e.


## Portão da camada 1 (T011)

Build de produção (`npm run build`, sem erro) e suíte e2e completa com `CI=1 npx playwright test`: **530 passaram, 2 ignorados, 1 falhou**. A falha foi `acessibilidade.computador.spec.ts › administrador e líder: centrais, aprovações, usuários e telas de gestão`, com **estouro de tempo de 30 s** dentro do `page.evaluate` do axe (o teste percorre dezenas de telas numa só execução) — **passou sozinho em 44 s** logo depois, então é carga da suíte inteira e não regressão. Os 141 arquivos / 1.444 testes unitários continuaram passando (um teste de desempenho do Louvor, `desempenho.test.ts`, oscila com a máquina ocupada e passa isolado).

## Decisões e diferenças em relação aos contratos (registradas durante a implementação)

| Ponto | O que o contrato dizia | O que foi feito e por quê |
|---|---|---|
| `CampoSenha` | botão com `aria-pressed` | **sem** `aria-pressed`: o nome do botão já muda ("Mostrar"/"Ocultar"), e os dois juntos fariam o leitor de tela anunciar o oposto |
| `Segmentado` | `aria-label` com o nome completo quando o texto visível é curto | o nome completo vai num `<span class="sr-only">` **antes** do texto curto (`aria-hidden`): assim o nome acessível continua completo **e** o texto do contador ("2 pendências") dentro do link sobrevive (um `aria-label` o apagaria) |
| `Opcao` | `<input>` nativo escondido com `sr-only` | o `<input>` cobre o cartão inteiro, transparente e **por cima** do desenho. Com `sr-only` o `check()` do Playwright falhava ("`<span>` intercepts pointer events") em todos os testes que marcam sexo, idade e ministérios; assim o toque, o teclado e os testes continuam como antes |
| Cadastro em dois passos | a senha "nunca volta preenchida depois de um erro" (efeito do formulário do React ser limpo após o envio) | com dois passos, um erro só do passo 2 obrigaria a pessoa a voltar ao passo 1 apenas para digitar a senha de novo. O campo de senha do cadastro (`manterAposErro`) guarda o valor **só na memória da tela** (nunca no aparelho nem no servidor, RF-022); em Entrar e nas demais telas continua sendo limpo |
| `AcoesDoFormulario` | usa `BarraDeAcao` | a barra é uma fileira **invertida** no celular (o 1º filho, o botão principal, fica à direita e ocupa mais espaço) e volta à ordem normal a partir de 1024 px |
| Botão da barra inferior × `BarraDeAcao` | `:has()` no casco | feito por `group/casco` + `group-has-[[data-barra-de-acao]]/casco:max-lg:hidden`, sem `matchMedia` (T071 confere) |
| "Arquivados" | aba | virou o link "Ver informativos/estudos arquivados" no fim da lista (`LinkArquivados`); o endereço é o mesmo |
| Logo | `next/image` direto | o `proxy.ts` redirecionava `/logo/…` para `/entrar` (sem sessão); `logo/` entrou na lista de exceções do `matcher` |


## O que foi feito por camada

1. **Fundação**: tokens semânticos em `@theme` (`globals.css`), fontes Montserrat e Figtree pelo `next/font` (servidas pelo próprio app), manifesto, ícones do app instalado (`scripts/identidade/gerar-icones.mjs` fica como documentação de como nascem), troca das cores antigas em `src/` e teste que impede o retorno delas.
2. **Componentes básicos** (`src/components/base/`): `Icone` (SVG próprio, nunca emoji), `Cartao`, `Etiqueta`, `Contador`, `Opcao`, `EstadoVazio`, `BarraDeProgresso`, `LogoIgreja`, `Segmentado`, `BotaoFlutuante`, `CirculoDeIniciais`; botões, campos e `CampoSenha` no novo visual.
3. **Casco e navegação**: barra inferior (some abaixo de 1024 px quando a tela tem barra de ação), cabeçalho, menu da pessoa em folha de baixo, abas com no máximo 3 por área, link "Ver … arquivados", botão flutuante "Novo …".
4. **Padrões de tela**: `BarraDeAcao`, `FormularioEmSecoes`, `LeituraComLateral`, `CentralDeArea`, tabelas, `PaginaDeEntrada`, `PaginaPublica`.
5. **Telas desenhadas**: Início, escalas e disponibilidade, informativos, estudos, quiz, trilhas, gestão, avisos, conta, aprovações, ministérios e cadastro em dois passos.
6. **Telas sem desenho**: Louvor, relatórios, usuários, meus dados, páginas legais, erros e estados de situação, reaproveitando os padrões da camada 4.
7. **Conferência final**: testes novos `identidade-visual*.spec.ts` (axe e rolagem horizontal em 360, 1280 e 1920 px) e `cadastro-dois-passos.spec.ts`; documentação (`docs/estrutura.md`, `docs/navegacao-e-padroes.md`, guia visual); ADR 0030 aceita; script de troca de cores removido.

## Linha de base × resultado final

| Verificação | Antes | Depois |
|---|---|---|
| `npm run lint` | limpo | limpo |
| `npm run typecheck` | limpo | limpo |
| `npm test` | 141 arquivos, 1.444 testes | **146 arquivos, 1.500 testes passando** |
| `npm run test:e2e` (produção, `CI=1`) | não rodado antes | **564 passaram, 2 ignorados, 0 falhas** (10 min) |
| `git diff origin/develop --stat -- supabase/` | vazio | **vazio** (nenhuma migração, tabela ou função) |
| `verificar-mapa` | ok | ok |
| `package.json` / `AGENTS.md` | | sem alteração |

## Problemas achados pela suíte completa e como foram resolvidos

- **Nome acessível diferente do texto visível** (axe `label-content-name-mismatch`, WCAG 2.5.3): o botão de recusa mostrava "Não posso" com nome "Recusar: …"; o painel de atenção e o botão "Salvar minhas respostas" tinham `aria-label` diferente do texto. Agora o texto visível é o próprio nome ("Recusar", "Salvar respostas").
- **Alternativas de disponibilidade** (`OpcoesDeDisponibilidade`): campo de marcar transparente por cima do cartão, como em `Opcao`.
- **Quiz — "Rascunho salvo."** sumia: a página recria o editor quando o servidor devolve a versão nova depois de salvar (`key` = versão). O aviso agora sobrevive a essa recriação (`EditorQuiz.tsx`). Era um defeito real de usabilidade, não só de teste.
- **Testes que dependiam do visual antigo** foram atualizados sem trocar nenhum nome acessível de botão, link ou campo (CS-008), exceto: "Arquivados" deixou de ser aba (agora link "Ver … arquivados"), os símbolos ✓ ✗ ✎ viraram ícones desenhados e a central em grade virou grupos em cartões.
- **Banco local acumulado**: dois testes falharam por dados acumulados (301 ministérios); `npx supabase db reset` (só banco local de teste) resolveu.

## Diferenças aceitas e pontos de decisão do produto

- **Filtro por ministério em folha** (pedido ao testar o app local): com muitos ministérios a lista de pílulas ficava enorme. Agora, a partir de 6 opções, vira um botão que abre uma folha (`FiltroEmFolha`); abaixo disso, as pílulas continuam. Não estava no guia: decisão do mantenedor, tarefa T086.

- `rounded-lg` ainda aparece em cerca de 10 arquivos (controles pequenos, não cartões); aceito.
- Textos mantidos como estavam por serem regra de negócio: "Cadastro recebido" (a referência diz "Aguardando aprovação"); a "próxima escala" por ministério da referência **não** foi implementada (exigiria consulta nova; a feature é só visual).
- "Publicar" ficou como botão secundário nos formulários de informativo e quiz.
- Visível "Salvar respostas" na disponibilidade (antes "Salvar minhas respostas") para o nome acessível bater com o texto.
- Impressão dos relatórios intocada.

## O que NÃO pôde ser verificado (fica para o mantenedor)

- **Comparação visual tela a tela com `docs/design/previas/`** (portões T065 e T072) em 360 e 1280 px: a conferência feita foi por teste automático (axe, rolagem horizontal, nomes, fluxos), não por inspeção humana imagem a imagem.
- **T077**: teclado do aparelho aberto (cadastro, leitura, quiz), zoom de 200% e leitor de tela real (VoiceOver/TalkBack): não há como simular aqui.
- **T075**: o manifesto (`theme_color` #2c5663, ícones novos) e a ausência de fontes externas foram conferidos no código e no build (nenhuma referência a `fonts.googleapis`/`gstatic`; fontes em `.next/static/media`); a **instalação real** no aparelho não foi feita.
- **T076**: privacidade do cadastro: o teste `cadastro-dois-passos` confirma que "Continuar" não faz requisição nem grava nada; a senha só existe no estado do React.
- **CS-007** (teste com 5 pessoas, 2 com mais de 60 anos): pendência do mantenedor. Roteiro: com conta de teste de membro, pedir (1) achar a próxima escala e confirmá-la, (2) achar o informativo mais recente, sem ajuda, na primeira tentativa; sucesso = pelo menos 4 de 5.
- **CS-001 a CS-006, CS-008, CS-009**: cobertos pelos testes automáticos e pelo portão final; CS-002 medido por `tokens-contraste.test.ts`.

## Subagentes

As camadas 5 e 6 foram escritas por quatro subagentes; o resultado passou pelo portão completo (lint, tipos, 1.500 testes unitários, 564 e2e), mas **a revisão humana do código deles ainda não foi feita**.
