# 0043 — Bíblia no app: BLIVRE é a versão de entrega; NVI e NTLH são extensões futuras sob permissão

- **Data**: 2026-12-19
- **Situação**: Aceita. **Substitui o escopo de versões do [ADR 0042](0042-biblia-nvi-ntlh-escopo.md)** (que fica como registro do gate de NVI/NTLH, agora das extensões) e retoma o [ADR 0041](0041-biblia-uma-versao-blivre.md) (BLIVRE) com a fonte e o digest medidos.
- **Origem**: decisão explícita de Arthur, mantenedor, na feature 030.

## Decisão de escopo

1. **BLIVRE (Bíblia Livre, edição de fevereiro de 2018, variante TR)** é a **versão de entrega** da 030.
2. **NVI e NTLH** são **extensões futuras**, condicionadas à **permissão escrita dos titulares** (Biblica e SBB). O gate G-NVI-NTLH do ADR 0042 continua valendo **para elas**: nenhum texto de NVI/NTLH é baixado, importado ou publicado sem essa permissão.
3. **Almeida 1911** fica **fora**.

## Fonte, asset e licença da BLIVRE (conferidos em 2026-12-19)

| Campo | Valor |
|---|---|
| Projeto oficial | [`blivre/BibliaLivre`](https://github.com/blivre/BibliaLivre) |
| Release / tag | [`2018.2.0`](https://github.com/blivre/BibliaLivre/releases/tag/2018.2.0), publicada em 2018-02-25, commit `a386942daee9984c654ebc8cea95ec9d3661b183` |
| Variante | **TR** (há também N4; a feature usa TR) |
| Asset exato | `bliv-tr_vpl.zip` (VPL, um versículo por linha), 1 275 470 bytes |
| SHA-256 do zip (medido) | `af8d9876919c4ca67195b8d8adcb9998a63f25ea4509750574ab6a7eedb9e2f1` |
| Conteúdo | `bliv-tr_vpl.txt`, 4 225 844 bytes, UTF-8 com BOM, CRLF, 31 102 linhas, 66 livros |
| SHA-256 do `.txt` (medido) | `43e41dc7a979c2f668fce941d10c2ecd564912a3a02554706f78d66602248d52` |
| Licença | [Creative Commons Atribuição 3.0 Brasil (CC BY 3.0 BR)](https://creativecommons.org/licenses/by/3.0/br/) — [`LICENCA.md` do tag](https://github.com/blivre/BibliaLivre/blob/2018.2.0/LICENCA.md) |
| Atribuição exigida | [`README.md` do tag](https://github.com/blivre/BibliaLivre/blob/2018.2.0/README.md): menção "de qualquer maneira razoável" à obra |

A CC BY 3.0 BR permite compartilhar e adaptar (inclusive converter o formato), exige **crédito apropriado**, **link da licença** e **nenhuma restrição adicional**, e não pode sugerir apoio dos autores.

### Atribuição (preservar nome, título, autores, fonte, URI e licença)

Texto sugerido pelo README, que o app reproduz junto ao leitor e à janela de consulta (e aqui, nos documentos):

> Todas as Escrituras em português citadas são da Bíblia Livre (BLIVRE), Copyright © Diego Santos, Mario Sérgio, e Marco Teles, http://sites.google.com/site/biblialivre/ - fevereiro de 2018. Licença Creative Commons Atribuição 3.0 Brasil (http://creativecommons.org/licenses/by/3.0/br/). Reprodução permitida desde que devidamente mencionados fonte e autores.

Na tela o crédito traz também links clicáveis para a fonte (release oficial) e para a licença, e o aviso de adaptação: **o texto foi convertido do formato VPL (um versículo por linha) para o banco de dados do app, sem alterar o conteúdo dos versículos**. O crédito **não** sugere apoio, endosso ou vínculo dos autores com o app.

## Onde fica o corpus (decisão)

- O texto **não** vai ao Git. A licença permitiria versionar (com NOTICE e cópia da licença), mas não é obrigatório e não há ganho: o repositório é público, o texto tem ~4 MB e o app lê do banco, não de arquivos.
- A obtenção é **reprodutível e fixada por digest**: `scripts/biblia/baixar-blivre.ts` baixa só o asset oficial para `dados-locais/biblia/` (ignorado pelo Git), confere o SHA-256 do zip e do `.txt` e recusa qualquer divergência. `scripts/biblia/importar-supabase.ts --versao blivre-2018-tr` grava no Supabase **local**.
- Versão no banco: `versao = blivre-2018-tr`, `revisao = 2018.2.0-tr`. A estrutura (só números) e a identidade (créditos, licença, fonte) vão ao Git na migração de catálogo; o texto, não.
- Os testes usam só fixtures fictícias (`teste-*`).

## O que não muda

A decisão de leitura **T070** (ADR 0042) continua: texto só para pessoa autenticada, **um capítulo por vez, no servidor** (`biblia_ler_capitulo`), `biblia_versiculos` sem SELECT direto para `anon` e `authenticated`, sem pacote estático público e sem cache público. A licença permitiria redistribuir, mas o acesso **não é ampliado** (menor exposição). Importar no ambiente de produção é um passo operacional separado (credencial de serviço), fora desta decisão.

## Extensões futuras (NVI e NTLH)

Continuam descritas no ADR 0042 (fonte técnica `damarals/biblias` v1.0.0, digests, Biblica e SBB como titulares). Dependem de **permissão escrita** de cada titular; o importador mantém o gate (`autorizacao-<versao>.json`) só para elas. Evidências verificadas: [Biblica Permissions](https://www.biblica.com/permissions/) (permissão escrita se não cumprir todas as condições: até 500 versículos, sem livro completo, abaixo de 25% e atribuição; uso em app ou site também exige permissão) e, para a SBB, a [página da NTLH](https://www.sbb.org.br/biblia/NTLH/2CO.3) (© 2000 SBB) e o [EULA da plataforma SBB](https://www.sbb.org.br/acordo-de-licenca-de-usuario-final-eula) (conteúdo protegido; veda copiar, distribuir ou modificar sem permissão).
