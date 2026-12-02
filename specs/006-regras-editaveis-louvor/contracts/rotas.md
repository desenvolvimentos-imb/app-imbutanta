# Contrato de Rotas (telas) e Acesso: Regras Editáveis do Louvor

Complementa o [rotas.md da 005](../../005-geracao-escalas-louvor/contracts/rotas.md). A regra efetiva de
segurança está no banco ([banco-rpc.md](banco-rpc.md)); este contrato define a experiência. Toda a
interface em pt-BR, mobile-first (360 px), alvos ≥ 44 px, situação por **ícone + texto + cor** (nunca
só cor), foco visível, rótulos ligados aos campos e erros anunciados (WCAG AA).

## Acesso

Todas as rotas abaixo exigem **gestor** (líder do Louvor ou administrador) de um ministério **com
regras**. Participante comum, líder de outro ministério e ministério sem regras recebem "não
encontrado" (sem revelar existência), como na 005; o banco barra mesmo por acesso direto. Ações do
servidor repetem a verificação e **nunca** confiam em valores vindos do formulário (revalidam tudo).
Participante comum **não vê** nenhum atalho para estas telas.

## Rotas

Base: `/ministerios/[id]/louvor/regras`.

| Rota | Função |
|------|--------|
| `/` (ajustada) | **Regras do Louvor**: faixa da **versão vigente** ("Versão 3, publicada em 28/11/2026 por … · nota …") e, se houver, da **versão em edição** ("Em edição, começada em … a partir da versão 3", com selo "com erros" ou "sem erros"). Mostra as regras da edição (ou da vigente, se não houver edição) em cartões, **obrigatórias** e **preferências**, cada um com texto em português, selos (ativa/desativada, essencial) e observação. Com edição, a faixa da edição vem **antes** da vigente, com o botão **Continuar editando** (leva às regras da edição) e a lista **O que já mudou nesta edição**, com um link **Editar** por regra alterada. Ações: **Começar a editar** / **Continuar editando**, **Testar**, **Publicar**, **Histórico**, **Exportar**, **Editar o JSON / importar de uma IA** (as que dependem da edição só aparecem com edição) |
| `/editar/[codigo]` | **Formulário da regra** (só com edição): campos do tipo com rótulo e ajuda; classificação (só se o tipo permitir as duas; senão, texto "Sempre obrigatória/preferência" com o porquê); ativar/desativar (desabilitado nas essenciais, com o motivo); observação opcional; **descartar alterações**. Confirmação de consequência ao afrouxar uma obrigatória |
| `/nova` | **Nova regra**: lista dos tipos disponíveis (hoje, só "Limite de participações por função"; os demais mostram "já existe, edite a existente") com explicação; ao escolher, o formulário do tipo |
| `/testar` | **Testar as regras em edição**: escolher consulta e datas do mesmo mês; resultado com a **comparação** (ver abaixo) |
| `/publicar` | **Publicar**: validação (lista de erros por regra e campo; sem erros, botão habilitado), resumo das mudanças em relação à vigente, campo de nota (até 300), e o **aviso de base mudada** quando for o caso |
| `/historico` | **Histórico**: versões publicadas, da mais recente à mais antiga: número, data, quem publicou, nota; a vigente marcada |
| `/historico/[numero]` | **Uma versão**: o que mudou em relação à anterior (texto legível) e botão **Restaurar esta versão** (com confirmação quando houver edição a substituir) |
| `/exportar` | **Exportar**: aviso sobre IA externa, de qual versão se trata, **Baixar o arquivo de regras**, **Copiar o prompt** (com a caixa do prompt visível e selecionável) |
| `/?importada=1` | Mensagem de sucesso depois de uma importação confirmada |
| `/importar` | **Importar**: caixa para colar (com edição aberta, **já vem com o JSON da edição**, para continuar ajustando e revalidar) e botão para escolher arquivo; **Validar**; erros por regra e campo **ou** diferenças + **Confirmar importação** |

Ajustadas fora desta pasta: as telas de **geração** (resultado), **limitações** e **conferência**
mostram a faixa `Regras: versão N, de <data>` (RF-025); o **painel** do Louvor mantém o atalho
"Regras" e mostra um selo "Em edição" quando houver versão em edição.

## Tela principal (regras)

- **Sem edição**: texto "Nada em edição. Para mudar uma regra, comece uma edição: ela nasce como uma
  cópia da versão vigente e só vale quando você publicar." Botão **Começar a editar**.
- **Com edição**: o líder abre cada cartão; o selo da edição resume "N regras alteradas" (calculado
  com `compararConjuntos`) e "sem erros"/"com erros" (calculado com `validarConjunto`).
- Cartão de regra: título do tipo, **texto gerado** (`descrever`), selos, **observação**. Essencial
  traz "Essencial: <motivo>". Regra de classificação fixa traz "Sempre obrigatória/preferência".
- **Descartar edição**: botão com confirmação ("A versão em edição será apagada. A versão vigente não
  muda.").

## Formulário da regra

- Gerado do **catálogo** (um componente por tipo de campo: número, sim/não, função, lista de vagas,
  opções, **ordem de termos** com botões "Subir"/"Descer" e "regras obrigatórias" fixa no topo).
- Salvar envia a `revisao` da regra. `regra_alterada` mostra: "Esta regra foi alterada por outra
  pessoa. Recarregue a página antes de salvar." com botão **Recarregar**.
- **Confirmação de consequência**: ao desativar ou afrouxar uma regra obrigatória, a ação devolve o
  texto de `afrouxa(...)`; a tela mostra uma faixa de atenção e o botão **Entendi, alterar**; só então
  grava. A confirmação vale só para **alterações** em regra já existente; criar uma regra nova não a
  exige.
- Erros de validação (campo a campo) aparecem junto ao campo e num resumo no topo.
- A **observação** é recusada se citar o nome de um participante (mensagem do `validarConjunto`).

## Tela de teste

1. **Escolha**: consulta (lista das do Louvor) e datas **do mesmo mês** (reusa o seletor de datas da
   geração). Botão **Testar**. Sem edição, a rota explica que é preciso começar uma edição.
   Edição com erros: o botão fica desabilitado e a lista de erros aparece.
2. **Resultado**, em duas colunas no computador e **empilhado** no celular, sempre rotulado:
   **Regras vigentes (versão N)** × **Regras em edição**:
   - **Resumo** no topo: "X vagas passaram a ser preenchidas, Y passaram a ficar em aberto, Z pessoas
     mudaram de participações" ou "Sem diferenças".
   - **Vagas**: lista por data com a vaga e a mudança, destacadas por ícone + texto.
   - **Participações**: tabela nome × antes × depois, só de quem mudou.
   - Cada lado também traz suas **limitações** e o **relatório de participações** completo
     (recolhíveis).
3. Faixa fixa: "Este teste não criou escalas nem mudou nada. O resultado some quando você sai desta
   tela."
4. Tempo: o servidor responde com o resultado das duas execuções numa só resposta; indicador de
   progresso acessível ("Testando as regras…") durante a espera.

## Publicação

1. **Validação** com `validarConjunto`: erros impedem; avisos (ex.: "não há alterações em relação à
   vigente") não impedem, mas pedem confirmação.
2. **Resumo das mudanças** com `compararConjuntos(vigente, edicao)`, com as explicações de
   consequência.
3. **Nota** opcional (até 300 caracteres, contador visível).
4. **Base mudou** (`base_mudou`): a tela mostra "Outra pessoa publicou a versão {vigente} depois que
   você começou a editar a partir da versão {base}." e as **diferenças entre a edição e a vigente
   atual**; o botão passa a **Publicar mesmo assim** (reenvia com `p_confirmar_base_mudada`). O app
   **não mescla**.
5. Sucesso: "Versão N publicada. A geração e a conferência já usam as novas regras." com atalho para
   o histórico.

## Histórico e restauração

- Lista com a vigente destacada. A página de uma versão mostra "O que mudou em relação à versão N-1"
  (a versão 1 mostra "Versão inicial").
- **Restaurar**: sem edição, cria a edição e leva a `/regras`; com edição, pede confirmação ("A versão
  em edição será substituída pelas regras da versão K. A versão vigente não muda."). Depois, o fluxo é
  o de sempre (testar e publicar). O app sugere a nota "Restaura a versão K" na publicação.

## Importação

1. Caixa "Cole aqui o arquivo de regras devolvido pela IA" + **Escolher arquivo** (lê no navegador). Com uma versão em edição, a caixa já vem preenchida com o JSON da edição (gerado das regras, não do último texto colado, que não é guardado); validar sem mexer dá "Sem diferenças".
2. **Validar**: erros agrupados por regra, cada um com o campo; nada é importado.
3. Arquivo válido: tela de **diferenças** (criadas, alteradas, ativadas/desativadas, inalteradas; sem
   JSON), com a origem da comparação ("em relação à versão em edição" ou "em relação à vigente"), e o
   botão **Confirmar importação**. Se já houver edição com alterações, aviso: "A versão em edição será
   substituída pelo conteúdo do arquivo."
4. Sucesso: "Importado para a versão em edição. A versão vigente não mudou. Teste e publique quando
   estiver pronto."

## Acessibilidade e celular (verificações de PR)

- Telas novas testadas a 360 px **sem rolagem horizontal da página inteira** (tabelas viram cartões).
- Comparação do teste: leitura por leitor de tela na ordem "vigente, edição, diferenças"; ícones com
  texto alternativo.
- Foco gerenciado ao abrir erros, ao confirmar e ao concluir uma ação; `aria-live` para os
  resultados do teste e da validação.
- `axe` sem violações nas telas novas (Playwright).

## Códigos de erro e mensagens

`src/lib/auth/mensagens-erro.ts` ganha os códigos de [banco-rpc.md](banco-rpc.md#novos-códigos-de-erro).
Nenhum erro técnico chega à tela. Falhas inesperadas mostram "Não foi possível salvar agora. Tente de
novo." e registram o detalhe só no log do servidor.
