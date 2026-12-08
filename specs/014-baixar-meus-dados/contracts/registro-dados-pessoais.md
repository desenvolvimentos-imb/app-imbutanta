# Contrato: registro de dados pessoais

Arquivo único: `src/lib/meus-dados/registro.ts`. É a **única** lista, no repositório, de onde o app guarda dados ligados a uma pessoa. A tela, o arquivo de
leitura e o arquivo estruturado se apoiam nele (os textos de cada seção) e a verificação automática o compara com o banco.

## Formato

```ts
// Seções da tela e da cópia (ordem de exibição).
export const SECOES = [
  { id: "conta", titulo: "Dados da conta", paraQueServe: "...", comoCorrigirOuApagar: "..." },
  // ministerios, escalas, disponibilidade, quiz, conteudos
] as const;

type Coluna =
  | { entra: true }                    // sai na cópia
  | { entra: false; motivo: string }   // não sai; o motivo é obrigatório
  | { tecnica: true };                 // não é dado da pessoa (id, carimbo de controle)

export const LOCAIS = {
  perfis: {
    secao: "conta",                    // obrigatório se alguma coluna tem entra: true
    colunas: { id: { tecnica: true }, nome: { entra: true }, email: { entra: true }, /* … todas */ },
  },
  aptidoes: {
    colunas: { funcao_id: { tecnica: true }, perfil_id: { tecnica: true }, tipo: { entra: false, motivo: "classificação operacional: função registrada pelo líder para montar escalas" } },
  },
  // …
} satisfies Record<string, LocalPessoal>;

export const SEM_DADOS_PESSOAIS = {
  ministerios: "cadastro dos ministérios; não identifica pessoa",
  paises_telefone: "tabela de apoio com códigos de países",
  // …
} satisfies Record<string, string>;
```

`auth.users` entra em `LOCAIS` com a chave `"auth.users"` (só `email` e `created_at` com `entra`; senha e identificadores com `entra: false` e motivo "credencial").

## O que a verificação faz

`tests/integration/registro-dados-pessoais.test.ts` (roda com o Supabase local, em `npm run test:integracao`, e no CI) chama `locais_de_dados_pessoais()` com a chave
de serviço e confere, nesta ordem, com mensagem em português que diz **qual** local e **o que fazer**:

| Falha | Mensagem (exemplo) |
|---|---|
| Tabela do banco fora do registro | `A tabela "x" não está no registro de dados pessoais. Acrescente-a em LOCAIS (guarda dado de pessoa) ou em SEM_DADOS_PESSOAIS (com o motivo), em src/lib/meus-dados/registro.ts.` |
| Entrada do registro sem tabela no banco | `O registro cita a tabela "x", que não existe mais. Remova-a de registro.ts.` |
| Tabela pessoal com coluna não classificada (ou classificada e inexistente) | `A coluna "x.y" não está classificada. Diga se entra na cópia, se não entra (com o motivo) ou se é técnica.` |
| Coluna que referencia `perfis`/`auth.users` em tabela de `SEM_DADOS_PESSOAIS` | `"x.y" aponta para uma pessoa, então a tabela precisa estar em LOCAIS.` |
| `entra: false` sem motivo; `entra: true` sem `secao` ou com seção que não existe | `…` |

E o **teste de cobertura da cópia** (mesmo arquivo): com uma pessoa fictícia do seed que tem ao menos uma linha em cada local `entra`, `meus_dados()` devolve
cada seção com dados, e cada coluna `entra` está representada no documento montado (o teste mapeia coluna → campo do documento por uma tabela explícita
no próprio teste, para que um campo esquecido apareça).

Teste unitário `tests/unit/meus-dados/registro.test.ts` (sem banco): forma do registro (motivo obrigatório, seção existente, sem duplicatas) e que cada
caminho citado em `comoCorrigirOuApagar` existe em `ROTAS`.

## O que o registro NÃO faz

- Não descobre sozinho que um texto livre guarda um nome (limite honesto, ver [research.md](../research.md) D11): quem cria um campo assim num PR deve
  classificar a tabela como pessoal. A lista de verificação do PR pergunta isso.

## Regra para funcionalidades futuras (vai para o guia e a constituição)

> Toda funcionalidade que guardar dados de pessoas **MUST**, no mesmo PR: (1) acrescentar a tabela e as colunas a `LOCAIS` (ou a `SEM_DADOS_PESSOAIS`,
> com o motivo); (2) se entram na cópia, acrescentar a seção ou os campos em `meus_dados()`, em `SECOES`/`documento.ts` e na tela "Meus dados"; (3) atualizar a
> página de privacidade. A verificação automática falha se o item 1 for esquecido.
