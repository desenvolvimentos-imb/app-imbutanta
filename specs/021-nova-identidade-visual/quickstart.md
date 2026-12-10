# Guia de Validação (quickstart): Nova Identidade Visual e Usabilidade das Telas

Roteiro para provar, de ponta a ponta, que a funcionalidade está pronta. Não repete detalhes: veja [contracts/](contracts/) e o [guia visual](../../docs/design/guia-visual.md). **Só dados fictícios** (`@teste.local`, "Pessoa NN"); nunca dados reais.

## Pré-requisitos

- Node 22, dependências instaladas (`npm ci`) e **internet no primeiro build** (as fontes são baixadas nele; ver D4).
- Supabase local rodando e populado com os dados de teste, como nas funcionalidades anteriores (README, seção de testes).
- Contas de teste: membro, líder e administrador do `seed.sql` (membro `membro@teste.local`, líder `lider@teste.local`).

## 1. Verificações automáticas (a cada camada)

```bash
npm run lint
npm run typecheck
npm test
node scripts/ci/verificar-mapa.mjs
```

Esperado: tudo verde. `tokens-contraste` e `sem-cores-antigas` (camada 1 em diante) devem passar.

## 2. Suíte de ponta a ponta (ao fim das camadas 1, 3, 5 e 7)

```bash
npm run test:e2e
```

Esperado: tudo verde, incluindo `identidade-visual.spec.ts`, `identidade-visual.computador.spec.ts` e `cadastro-dois-passos.spec.ts`. Testes de escalas, permissões/login e quiz **passam sem mudar de lógica** (CS-005, CS-006).

## 3. Conferência visual (celular 360 px e computador 1280 px; 1920 px em leitura e tabela)

Abra o app (`npm run dev`), entre com cada papel e compare **com a imagem de referência** em `docs/design/previas/`:

| Tela | Referência | O que conferir |
|---|---|---|
| Entrar (com e sem erro) | `entrar`, `entrar-com-erro` | Google primeiro, "Mostrar", faixa com logo e horário do culto, erro com ícone + texto + borda |
| Criar conta | `cadastro-passo-1`, `cadastro-passo-2` | "Passo 1 de 2", Voltar sem perder o digitado; erro no passo 2 leva ao passo 2; recarregar recomeça |
| Início (com escala, sem escala, sem ministério) | `inicio-celular`, `inicio-computador`, `inicio-novo-membro` | cartão de destaque, **confirmar em 1 toque**, "Pedir troca" leva à tela da escala, "Tudo em dia" |
| Escalas, Estudos, Ministérios | `escalas`, `estudos`, `ministerios` | controle segmentado sem rolagem lateral; contadores; rótulos curtos com nome completo para leitor de tela |
| Informativos e Estudos (lista) | `informativos`, `informativos-computador`, `estudos` | botão flutuante no celular, botão na linha do título no computador; só para quem pode criar; "Ver … arquivados" ao fim |
| Leitura, quiz | `leitura-estudo`, `quiz-pergunta`, `quiz-resultado` | texto 17 px; barra fixa; **barra inferior some** no celular e a coluna lateral fica no computador |
| Formulários | `nova-escala`, `responder-disponibilidade` | campos de 52 px com rótulo; opções grandes; barra fixa; teclado do aparelho aberto não esconde campo |
| Menu da pessoa | `menu-da-pessoa` | folha de baixo; `Esc`, toque fora e foco de volta |
| Avisos, Conta | `avisos`, `conta` | não lido = ponto **e** negrito; ícones desenhados |
| Pedidos e aprovações, Relatórios | `pedidos-e-aprovacoes`, `relatorios-computador` | decisão no cartão; tabela com cabeçalho; **impressão continua preto no branco** |
| Estados | `escalas-vazio`, `sem-conexao`, `aguardando-aprovacao` | texto + próximo passo; falha de conexão em âmbar, nunca vermelho |

Telas **sem desenho**: percorra o mapa do capítulo 5 do guia e confirme que cada uma segue o padrão indicado (sem componente do visual antigo e sem largura própria).

## 4. Acessibilidade

- **Zoom de 200%** (e fonte maior no aparelho): nada cortado nem sobreposto; barra inferior e segmentado quebram em linhas.
- **Só teclado** nas telas principais: ordem lógica, foco visível, barra fixa e botão flutuante alcançáveis, sem armadilha.
- **Leitor de tela** (VoiceOver ou TalkBack) no Início, Entrar e numa leitura: abas com nome completo, `aria-current`, "Mostrar"/"Ocultar", contadores com texto.
- **Contraste**: o teste dos tokens passa; o axe nas telas principais não aponta violações.

## 5. Instalação (PWA)

1. Build de produção (`npm run build && npm run start`) e abrir no celular de teste (ou no emulador).
2. Instalar o app: o **ícone** mostra a logo da igreja na nova identidade, o nome é "IM Butantã" e a barra do sistema usa `#2C5663`.
3. Abrir o app instalado: início em `/inicio`, fundo `#F6F3EE` na abertura.
4. Na aba de rede do navegador, confirmar que **nenhuma fonte é pedida a serviço externo** (as fontes saem do próprio domínio).

## 6. Privacidade do cadastro

No navegador, abra o cadastro, preencha o passo 1 e clique em **Continuar**; confira que **não há nada novo** em `localStorage`, `sessionStorage` nem em cookies e que **não houve nenhuma chamada de rede** nesse clique. Recarregue: o cadastro recomeça vazio no passo 1.

## 7. Medidas de sucesso (spec)

| Critério | Como se mede aqui |
|---|---|
| CS-001, CS-003 | passo 3 e `identidade-visual*.spec.ts` |
| CS-002 | `tokens-contraste.test.ts` e axe |
| CS-004 | passo 3: "confirmar a próxima escala" = 1 toque; "criar um informativo" e "responder uma consulta de disponibilidade" ≤ 3 toques a partir do Início |
| CS-005, CS-006, CS-008 | passo 2 (suíte e2e verde sem mudar lógica; nomes acessíveis iguais) |
| CS-007 | roteiro com 5 pessoas (2 com mais de 60 anos), contas de teste, **antes de produção**; anotar no PR |
| CS-009 | passo 5 |

## Se algo falhar

- Cor antiga que voltou: o teste `sem-cores-antigas` aponta o arquivo; troque pelo token da tabela do contrato.
- Teste de aba/cadastro vermelho: veja [contracts/testes-afetados.md](contracts/testes-afetados.md) para o que mudou de propósito.
- Build sem internet: use `next/font/local` (D4) e registre no ADR.
