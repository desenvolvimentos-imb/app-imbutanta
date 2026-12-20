# Contrato de conteúdo e licença

> **ESCOPO ATUALIZADO (Arthur, 2026-12-19; [ADR 0043](../../docs/decisions/0043-biblia-blivre-entrega-nvi-ntlh-extensoes.md)).** A versão de entrega da 030 é a **BLIVRE TR** (release oficial `2018.2.0`, commit `a386942`, asset `bliv-tr_vpl.zip`, SHA-256 `af8d9876919c4ca67195b8d8adcb9998a63f25ea4509750574ab6a7eedb9e2f1`, licença **CC BY 3.0 BR**, crédito obrigatório na leitura e na janela de consulta e nos documentos). **NVI e NTLH são extensões futuras**, condicionadas à permissão escrita dos titulares (gate G-NVI-NTLH, só para elas); **Almeida 1911 fica fora**. Onde este documento ainda diz que NVI/NTLH são as versões de entrega (ADR 0042), vale este aviso; a decisão de leitura T070 (autenticado, capítulo por capítulo no servidor, sem pacote nem cache públicos) **não muda**.

> **DECISÃO DE ESCOPO (Arthur, 2026-12-19; [ADR 0042](../../docs/decisions/0042-biblia-nvi-ntlh-escopo.md)).** As versões de entrega passam a ser **NVI** e **NTLH**, para **uso interno, sem fins lucrativos**; a **BLIVRE** é só **versão futura** e a **Almeida 1911** segue fora. Fonte técnica: release [`damarals/biblias` v1.0.0](https://github.com/damarals/biblias/releases/tag/v1.0.0) (publicada em 2026-06-12, commit `154a2fd`), assets `NVI.json` (SHA-256 `cdb6561abaf060002334b4b2ab00bbd8a1f448cfc25ee167490bc0cc3e879628`) e `NTLH.json` (SHA-256 `189f042fb52e41a5b92e6428defb1aae0a33a14571c0e9c0cf1085096af18b34`), formato JSON. **Isto é a autorização de Arthur do escopo do projeto, separada da licença dos titulares.** NVI © Biblica e NTLH © SBB; o README upstream diz que traduções fora do domínio público pertencem às editoras e a MIT cobre só o software. A Biblica exige **licença escrita** para app com texto integral ou mais de 500 versículos ([permissões](https://www.biblica.com/permissions/), [uso geral](https://www.biblica.com/general-use-guidelines/); Express Licensing só por parceiros e condições próprias); a SBB ([NTLH](https://www.sbb.org.br/biblia/NTLH/2CO.3), [traduções](https://www.sbb.org.br/traducoes-da-biblia)) detém o copyright da NTLH. **O release público NÃO prova autorização para importar nem hospedar.** **Gate G-NVI-NTLH: nenhum texto de NVI/NTLH é baixado, importado ou publicado sem a licença escrita de Biblica (NVI) e de SBB (NTLH) comprovada; quem obtém é Arthur, pela igreja.** O repositório de código é **público**: nenhum texto ou asset real entra no Git; testes usam só fixtures originais fictícias; o arquivo real, se um dia autorizado, fica em `dados-locais/` (ignorado). Onde este documento ainda diz "BLIVRE" como versão de entrega, valem NVI e NTLH (texto histórico mantido). O corpus passa a ser planejado **no Supabase** (tabela `biblia_versiculos`, fechada e vazia) em vez de arquivos estáticos; a leitura pública/offline fica em aberto (ver [validacao.md](validacao.md)).

> **Decisão de leitura (Arthur, 2026-12-19; fecha T070), de menor exposição:** (1) versão padrão **NVI** (a primeira listada); (2) o texto só chega a **pessoa autenticada**, por **leitura de capítulo no servidor** (uma função/rota que devolve um capítulo por vez, sem listagem em massa); (3) `biblia_versiculos` **permanece sem SELECT direto** para `anon` e `authenticated`; (4) **sem pacote estático público e sem cache público** do texto; (5) **anônimo não acessa texto**, coerente com o uso interno: em páginas públicas a referência aparece como texto comum e a leitura convida a entrar. **Consequências** (revisar T044–T047): sem pacote público não há download de versão para leitura offline sem login nem janela para visitante; o offline, se mantido, só pode guardar capítulos já lidos por pessoa autenticada, em armazenamento privado do aparelho e limpo na saída da conta (a definir em T044). **Formato de origem confirmado** no código do upstream (commit `154a2fd`, `src/exporters/json.py`, verificado por Arthur): lista de livros `{abbrev, chapters: [[texto por versículo]], name}`, que é o formato aceito por `scripts/biblia/importar-corpus.ts`. A execução real segue **bloqueada** só pelo gate de licença escrita de Biblica e SBB.


**Consultado em 2026-12-19.** Este documento contém metadados e evidências; não contém, baixa nem autoriza a importação de texto real nesta etapa.

## Versões de entrega: NVI e NTLH (decisão de 2026-12-19, ADR 0042)

Esta seção **prevalece** sobre a tabela BLIVRE/Almeida abaixo, mantida como histórico e para a BLIVRE futura. Este documento não contém, não baixa e **não autoriza** a importação de texto real.

| Campo | NVI | NTLH |
|---|---|---|
| Identificador técnico | `nvi` | `ntlh` |
| Nome | Nova Versão Internacional | Nova Tradução na Linguagem de Hoje |
| Titular dos direitos | © Biblica | © Sociedade Bíblica do Brasil (SBB) |
| Evidência oficial de direitos | [biblica.com/permissions](https://www.biblica.com/permissions/) e [general-use-guidelines](https://www.biblica.com/general-use-guidelines/): app com texto integral ou mais de 500 versículos exige **licença escrita**; Express Licensing só por parceiros e condições próprias | [aviso de copyright da SBB](https://www.sbb.org.br/biblia/NTLH/2CO.3) e [informações das traduções](https://www.sbb.org.br/traducoes-da-biblia) |
| Fonte técnica (não é licença) | release [`damarals/biblias` v1.0.0](https://github.com/damarals/biblias/releases/tag/v1.0.0), publicada em 2026-06-12, commit `154a2fd`, asset `NVI.json` | idem, asset `NTLH.json` |
| SHA-256 do asset | `cdb6561abaf060002334b4b2ab00bbd8a1f448cfc25ee167490bc0cc3e879628` | `189f042fb52e41a5b92e6428defb1aae0a33a14571c0e9c0cf1085096af18b34` |
| Formato | JSON (confirmado; estrutura interna só conferida depois da autorização) | JSON (idem) |
| Autorização de escopo (Arthur) | uso interno, sem fins lucrativos | idem |
| Licença escrita do titular | **NÃO obtida/comprovada** | **NÃO obtida/comprovada** |
| Situação | **Bloqueada**: não baixar, não importar, não publicar | **Bloqueada**: não baixar, não importar, não publicar |

O README do repositório upstream diz que traduções fora do domínio público pertencem às editoras; a licença **MIT** do repositório cobre o software, **não os textos**. O link do release **não é** permissão.

### Gate G-NVI-NTLH (obrigatório, por versão)

1. **Licença escrita** do titular (NVI: Biblica; NTLH: SBB) cobrindo texto integral em aplicativo, no uso interno sem fins lucrativos, com as condições de crédito e hospedagem. Quem obtém: Arthur, pela igreja.
2. Comprovante **fora do Git** (`dados-locais/biblia/`); no repositório fica só o registro de que existe, data e responsável.
3. Arquivo local conferido por **SHA-256** contra a tabela acima e por **autorização** (`autorizacao-<versao>.json`: titular, referência da licença escrita, escopo `texto-integral-em-aplicativo`, data, responsável, digest). Só então `scripts/biblia/importar-supabase.ts` lê o arquivo e grava no Supabase **local**; MIT ou link de release recusados.
4. Créditos e aviso de direitos exigidos pelos titulares na leitura, na janela e no offline, antes de publicar o catálogo (`publicada`).

Repositório de código **público**: nenhum texto/asset real no Git; testes só com fixtures fictícias (`teste-*`); `dados-locais/` é ignorado.

## BLIVRE (versão de entrega, ADR 0043) e Almeida 1911 (fora)

| Campo | BLIVRE | Almeida 1911 |
|---|---|---|
| Identificador técnico | `blivre-2018-tr` | `almeida-1911` |
| Edição | Fevereiro de 2018, TR | Revista e Corrigida, impressão de Lisboa de 1911; transcrição ainda não aprovada |
| Origem escolhida/candidata | Projeto oficial `blivre/BibliaLivre`, release `2018.2.0`, commit exibido `a386942` | Candidato Gutenberg eBook 62383; não aprovado para importação |
| Evidência de direitos | README e LICENCA na mesma release | Catálogo Gutenberg declara domínio público nos EUA; CrossWire do módulo declara GPL |
| Licença confirmada | CC BY 3.0 Brasil | Não confirmada para a edição/transcrição e distribuição pretendidas no Brasil |
| Autoria/crédito | Diego Santos, Mario Sérgio e Marco Teles; edição de fevereiro de 2018 | João Ferreira d’Almeida; catálogo identifica Júlio Reis, abi278, Sergio Queiroz e Distributed Proofreaders como transcritores |
| Situação | **VERSÃO DE ENTREGA (ADR 0043).** Arquivo exato, licença e atribuição confirmados em 2026-12-19; importada no banco local. Asset `bliv-tr_vpl.zip` (SHA-256 `af8d9876919c4ca67195b8d8adcb9998a63f25ea4509750574ab6a7eedb9e2f1`; `.txt` `43e41dc7a979c2f668fce941d10c2ecd564912a3a02554706f78d66602248d52`); versão `blivre-2018-tr`, revisão `2018.2.0-tr`; conversão VPL → banco registrada no crédito; texto fora do Git | **Fora da importação** por falta de prova de direitos (decisão de Arthur, 2026-12-19); não é requisito de entrega |

Proveniência BLIVRE: [site oficial](https://blivre.org/) → [release oficial](https://github.com/blivre/BibliaLivre/releases/tag/2018.2.0) → [README](https://github.com/blivre/BibliaLivre/blob/2018.2.0/README.md) e [LICENCA](https://github.com/blivre/BibliaLivre/blob/2018.2.0/LICENCA.md). Licença canônica: [CC BY 3.0 Brasil](https://creativecommons.org/licenses/by/3.0/br/). A licença exige crédito, vínculo com a obra/licença e sinalização das adaptações aplicáveis; não sugerir endosso nem adicionar restrições ao texto. O corpus público não terá DRM nem dependerá de autenticação; a restrição de visitante é da interface de leitura completa, não dos direitos de redistribuição.

Evidências Almeida: [catálogo do Gutenberg](https://www.gutenberg.org/ebooks/62383), [política territorial do Gutenberg](https://www.gutenberg.org/policy/license.html), [ficha CrossWire](https://www.crosswire.org/sword/modules/ModInfo.jsp?modName=PorAlmeida1911). Não equiparar data antiga ou domínio público de uma tradução-base à permissão da transcrição/revisão. Não usar um corpus chamado genericamente “Almeida” nem uma ARC contemporânea. Estas evidências registram o motivo da exclusão; não há promessa de entrega da Almeida nem pendência de decisão nesta feature.

## Gate de importação e publicação

1. O mantenedor registra a origem oficial, edição/variante exata, titulares/transcritores, licença ou comprovação de domínio público aplicável, URLs e data da conferência; declaração genérica de um agregador não basta.
2. Depois dessa confirmação, conferir os termos que acompanham o arquivo selecionado, fixar revisão e digest do pacote, registrar transformações e manter somente texto/estrutura autorizados. Se houver divergência entre arquivo e evidência, parar sem importar. A release BLIVRE candidata fornece `bliv-tr_vpl.zip`; não baixar neste plan.
3. O processo de geração aceita apenas entradas explicitamente aprovadas; versão bloqueada, licença ausente, evidência incompleta ou origem diferente causam falha, sem saída parcial. Fixtures próprias usam identidade `teste-*`, nunca são apresentadas como uma tradução publicada.
4. O build de produto só aceita manifestos aprovados, corpus íntegro e créditos presentes. FR-015 é a BLIVRE: a publicação fica bloqueada até a validação do arquivo exato ser aprovada. A Almeida 1911 está fora da importação por falta de prova (decisão registrada) e não condiciona a entrega de FR-015.
5. Atribuição aparece na leitura, na janela e no pacote offline. Guardar aviso de direitos, nomes, edição, fonte e link da licença; conversão de formato e qualquer outra alteração devem constar no registro. A tela offline mostra o crédito mesmo sem abrir links externos.

Crédito de interface para BLIVRE deve identificar **Bíblia Livre, edição de fevereiro de 2018**, os três autores, o projeto oficial e CC BY 3.0 Brasil. Usar esses campos para compor o crédito, preservando o aviso autoral da fonte. Não copiar créditos 4.0 de espelhos nem adotar a recomendação de licença mais nova como se fosse relicenciamento.

## Formato dos pacotes públicos

Manifesto JSON com `esquema = 1`, `versao`, `nome`, `edicao`, `variante`, `revisao`, `licenca`, `fonte`, `evidencias`, `verificado_em`, `atribuicao`, `alteracoes`, `indice`, `arquivos` e `bytes_totais`. Cada arquivo tem caminho relativo permitido, tamanho e digest de integridade. Não aceitar URL fornecida pelo usuário, caminhos ascendentes ou conteúdo HTML.

O índice lista livros em ordem, aliases autorizados, capítulos e números/segmentos existentes por capítulo. JSON de capítulo contém versão/revisão, livro, capítulo e lista ordenada de unidades `{numero, segmento, texto}`. `texto` é texto simples; grupos/segmentos do original não são renumerados para simular outra versão. Títulos editoriais, imagens, notas e materiais com direitos próprios ficam fora do pacote inicial; qualquer remoção/formatação fica documentada. Não remover texto de um versículo sob pretexto de remover nota.

Endereços previstos: `/biblia/conteudo/manifesto.json` e `/biblia/conteudo/{versao}/{revisao}/indice.json`, com capítulos em `livros/{livro}/{capitulo}.json`. Arquivos por revisão são imutáveis; manifesto usa revalidação. Respostas 404 para pacote inexistente; nenhuma leitura de conta ou chave privilegiada. Cache público permite visitante consultar os mesmos arquivos.

Download: `ausente → baixando → verificando → pronta`; falha retorna a `interrompida` com retry. `pronta` exige todos os arquivos e atribuição conferidos em transação local. Atualização prepara revisão separada e troca o ponteiro apenas depois da verificação completa. Falta de espaço, perda de arquivo ou limpeza do navegador remove o estado de pronta e oferece baixar novamente; nunca exibir versão parcial como completa.

## Numeração e testes

Resolver referência por chave em cada versão, conservar ordem dos trechos e retornar `encontrados` e `ausentes`. Versículo ausente não é substituído pelo próximo nem inferido por posição. Se nenhum trecho existir em qualquer versão aprovada, não gerar link; se existir em outra versão, a janela informa indisponibilidade na versão selecionada e permite trocar. Intervalo parcialmente existente gera link com aviso das partes ausentes.

Testes usam frases originais como “Texto fictício criado para testar a leitura.” e catálogos sintéticos com lacunas/segmentos; não copiam nem parafraseiam passagens reais. Testes automatizados não baixam nem abrem corpus real. Validação de conteúdo licenciado na publicação é uma verificação operacional separada, condicionada ao gate acima.
