# 0042 — Bíblia no app: NVI e NTLH substituem BLIVRE/Almeida 1911 como versões de entrega

- **Data**: 2026-12-19
- **Situação**: **Escopo de versões substituído pelo [ADR 0043](0043-biblia-blivre-entrega-nvi-ntlh-extensoes.md)** (BLIVRE é a entrega; NVI/NTLH são extensões futuras). O gate abaixo segue valendo para NVI/NTLH. Antes: aceita quanto ao **escopo**; **importação e publicação BLOQUEADAS** até a comprovação de licença escrita dos titulares (gate G-NVI-NTLH, abaixo)
- **Origem**: decisão explícita de Arthur, mantenedor, durante a implementação da feature 030
- **Substitui parcialmente**: [ADR 0041](0041-biblia-uma-versao-blivre.md) (escopo de versões). Relacionados: [ADR 0040](0040-biblia-no-app.md), [spec 030](../../specs/030-biblia-no-app/spec.md), [contrato de conteúdo e licenças](../../specs/030-biblia-no-app/contracts/conteudo-e-licencas.md)

## Decisão de escopo (de Arthur)

1. As versões de entrega da feature 030 passam a ser **NVI (Nova Versão Internacional)** e **NTLH (Nova Tradução na Linguagem de Hoje)**. A **BLIVRE** deixa de ser a versão de entrega e fica como **versão futura**; a **Almeida 1911** segue fora.
2. O uso pretendido é **interno e sem fins lucrativos**, na igreja. Esta é a autorização de Arthur **do escopo do projeto**. Ela **não é** licença dos titulares dos direitos e não a substitui.

## Fonte técnica registrada (nada foi baixado)

Release pública [`damarals/biblias` v1.0.0](https://github.com/damarals/biblias/releases/tag/v1.0.0), publicada em 2026-06-12, commit `154a2fd`. Formato: JSON.

| Versão | Asset | SHA-256 |
|---|---|---|
| NVI | `NVI.json` | `cdb6561abaf060002334b4b2ab00bbd8a1f448cfc25ee167490bc0cc3e879628` |
| NTLH | `NTLH.json` | `189f042fb52e41a5b92e6428defb1aae0a33a14571c0e9c0cf1085096af18b34` |

> Conferir os SHA-256 por cópia: o script de importação os traz fixos em `scripts/biblia/importar-corpus.ts` e recusa arquivo com outro digest.

## O que a fonte NÃO prova

- O README do repositório upstream diz que traduções **fora do domínio público pertencem às editoras**. A licença MIT do repositório cobre o **software**, não os textos.
- **NVI © Biblica**. Página oficial: <https://www.biblica.com/permissions/> e <https://www.biblica.com/general-use-guidelines/>. Aplicativo com texto integral ou com mais de 500 versículos exige **licença escrita**; o Express Licensing existe apenas por parceiros e com condições próprias.
- **NTLH © Sociedade Bíblica do Brasil (SBB)**. Aviso de copyright oficial: <https://www.sbb.org.br/biblia/NTLH/2CO.3>; informações das traduções: <https://www.sbb.org.br/traducoes-da-biblia>.
- Portanto o **release público não prova autorização para importar, hospedar ou exibir** os textos. Nem a MIT nem o link do release valem como permissão.

## Gate obrigatório G-NVI-NTLH

Nada de NVI/NTLH é baixado, importado, copiado ou publicado até existir, **para cada versão**:

1. **Licença escrita do titular** cobrindo texto integral em aplicativo (NVI: Biblica; NTLH: SBB), no uso interno sem fins lucrativos, com as condições de crédito e de hospedagem. Quem obtém: **Arthur (mantenedor), em nome da igreja**, junto à Biblica e à SBB.
2. O comprovante fica **fora do Git** (`dados-locais/biblia/autorizacao-<versao>.json` aponta para ele); no repositório entra só o registro de que existe, com data e responsável.
3. A importação confere o **SHA-256** do arquivo contra a tabela acima e a **autorização** local (script `scripts/biblia/importar-corpus.ts`); qualquer divergência para sem gravar nada.
4. Revisão dos créditos exigidos pelos titulares na tela, na janela e no modo offline.

## Invariantes (valem em qualquer cenário)

- **O repositório de código é público.** Nenhum texto bíblico real nem asset real entra no Git; testes só usam fixtures originais fictícias (`teste-*`).
- O arquivo real, se um dia autorizado, fica em **`dados-locais/`** (ignorado pelo Git) e vai para o banco, não para o repositório.
- Não abrir nem inspecionar arquivos reais enquanto o gate não for satisfeito.

## Decisão de leitura (Arthur, 2026-12-19): menor exposição

1. Versão padrão: **NVI** (primeira listada).
2. O texto só chega a **pessoa autenticada**, por **leitura de capítulo no servidor** (um capítulo por chamada, sem listagem em massa).
3. `biblia_versiculos` **permanece sem SELECT direto** para `anon` e `authenticated`.
4. **Sem pacote estático público e sem cache público** do texto.
5. **Anônimo não acessa texto** (consistente com uso interno): referências em páginas públicas aparecem como texto comum.

## Consequências para a arquitetura

- A importação é **para o Supabase** (`biblia_versiculos`), não para arquivos em `public/biblia/`; a tabela fica fechada e a leitura passa por uma função de servidor (T071, a implementar).
- Sem pacote público: não há janela para visitante nem download de versão para ler offline sem login. O offline, se mantido, guarda só capítulos já lidos por pessoa autenticada, em armazenamento privado e limpo na saída (T044 a rever).
- **Formato de origem** confirmado por Arthur no código do upstream (commit `154a2fd`, `src/exporters/json.py`): lista de livros `{abbrev, chapters: [[texto por versículo]], name}`.
- Continua o único gate: **licença escrita de Biblica (NVI) e SBB (NTLH)**, a obter por Arthur/igreja. A execução real fica bloqueada até lá.
