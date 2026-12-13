# Pesquisa e decisões: Reorganizar a página do ministério

## D1 — Abas do ministério

**Decisão**: Controle segmentado (`Segmentado`) com Escalas, Equipe e Ajustes, desenhado por um componente `AbasDoMinisterio` no topo das três telas; a definição das abas fica em `src/lib/navegacao/definicao.ts` (fonte única), como as das áreas. **Alternativas**: `layout.tsx` do ministério (rejeitado: subtelas como `escalas/[escalaId]` e regras também herdariam as abas); menu em cartões (a central atual; é o que causa a confusão).
**Regra**: abas só em Escalas (raiz), Equipe e Ajustes; as telas abaixo delas (escala, nova escala, gerar, resultado, regras) mostram "voltar" pelo mapa de rotas.

## D2 — Raiz do ministério = aba Escalas

**Decisão**: `/ministerios/[id]` é a aba Escalas (lista de próximas e passadas, que hoje está em `/escalas`); `/escalas` passa a redirecionar para a raiz, preservando `?passadas=1`. Quem não participa vê só cabeçalho e "Participar" (como hoje). **Por quê**: é o que quem gere mais usa; remove um nível.

## D3 — "Nova escala" único

**Decisão**: `BotaoNovaEscala`: em ministério com geração abre uma folha (`FolhaDeAcoes`/`<dialog>`) com "Montar à mão" (`/escalas/nova`) e "Gerar a partir da disponibilidade" (`/louvor/gerar`); sem geração é um link direto. **Alternativas**: página intermediária de escolha (um toque a mais); dois botões (volta a repetir nomes).

## D4 — Endereços que ficam e os que viram redirecionamento

**Decisão**: ficam `escalas/nova`, `escalas/[escalaId]`, `disponibilidade/**`, `louvor/gerar`, `louvor/regras/**`. Viram `redirects()` em `next.config.ts`: `/escalas`→raiz; `/funcoes` e `/louvor/cadastros`→`/equipe`; `/louvor`→raiz; `/louvor/conferencia|relatorio|limitacoes`→`/resultado?visao=…`. **Por quê**: redirecionamento de configuração não deixa páginas-fantasma (o teste `navegacao-rotas` compara ROTAS com as pastas) e a tela de destino já decide "não encontrado" para quem não gere. Verificar no build que a query (`?passadas`, `?consulta`) é preservada.

## D5 — Equipe: lista + painel

**Decisão**: `ListaDaEquipe` usa `ListaDePessoas` (022): colunas Aptidões (etiquetas) e Contato; a linha abre `PainelDaPessoa` na `FolhaDeAcoes`. O painel junta, em seções recolhíveis, o que existia solto: aptidões (formulário de `EditorAptidoes`), papel/WhatsApp/remover (de `ListaParticipantes`) e, só com geração, grupo familiar, dependências e exceções **da pessoa** reaproveitando os formulários e as ações de `louvor/acoes.ts`. As ações de servidor continuam as mesmas. **Limite aceito**: a folha fecha quando o servidor entrega lista nova (comportamento da 022); o aviso de sucesso aparece na linha (etiquetas atualizadas).
**Alternativa rejeitada**: uma página por pessoa (mais toques e uma rota nova).

## D6 — Dados da Equipe

**Decisão**: uma leitura por conjunto, em paralelo: participantes, funções, aptidões (já existem); contatos e pedidos só para quem gere; `listarDadosApoio` só em ministério com geração e para quem gere. Aptidões por pessoa vêm de `listarAptidoes` (nenhuma consulta nova). Pedidos de entrada: o componente `PedidosDeEntrada` atual, dentro de um `<details>` "N pedidos de entrada".

## D7 — Resultado do mês

**Decisão**: `/ministerios/[id]/resultado?visao=conferencia|relatorio|limitacoes` (padrão `conferencia`), com `Segmentado` de 3 visões. Os corpos das telas atuais viram componentes de servidor reutilizados (`montarConferencia`, relatório, `TabelaLimitacoes`). Na aba Escalas aparece um cartão "Resultado do mês" com o selo de situação e o número de vagas abertas, ligando à tela. O aviso de "sem sexo informado" aparece no resultado e na Equipe (com filtro "Sem sexo informado" na lista).
**Limitações no resultado da geração**: `ResultadoGeracao` ganha o link "Ver limitações" para a visão certa (a visão já mostra a última geração).

## D8 — Pré-seleção da consulta

**Decisão**: função pura `consultaPreEscolhida(consultas)` (a aberta mais recente, por data de criação; vazio → `null`). Em `louvor/gerar`, sem `?consulta=`, se houver aberta: `redirect` para `?consulta=<id>` (a tela de trocar continua acessível por "Escolher outra consulta" com `?escolher=1`).

## D9 — Ajustes

**Decisão**: `ajustes/page.tsx` reúne `FormularioEditarMinisterio`, cartão "Regras de geração" (versão vigente/em edição e link para `/louvor/regras`), `EditorExcecoesAcumulo` geral e, só para o administrador, desativar/reativar. "Mais" nas regras: `MaisDasRegras` (menu `<details>`) com histórico, importar e exportar; publicar e testar continuam botões visíveis da tela de regras.

## D10 — Vocabulário

**Decisão**: "Gerar a partir da disponibilidade", "Resultado do mês", "Regras de geração", "Equipe". Somem "Escalas automáticas", "Gerar escalas" (rótulo), "Louvor: …", "Cadastros de apoio". Um teste de varredura (como o de 026) confere as frases proibidas em `src/`.

## D11 — Permissões

**Decisão**: nenhuma mudança. Cada tela repete as verificações atuais (`exigirAcesso`, `ehGestorDoMinisterio`, `ministerioTemGeracao`, RLS). A decisão de mostrar aba/seção sai de `organizacao.ts` (puro) a partir de `{gere, participa, ativo, temGeracao, ehAdmin}`.
