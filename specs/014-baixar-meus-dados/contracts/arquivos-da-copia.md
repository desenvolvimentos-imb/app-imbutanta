# Contrato: arquivos da cópia

Os dois arquivos saem do **mesmo documento** (`montarDocumento`), que é o mesmo que alimenta a tela. Nenhum campo existe em um e falta no outro.

## 1. Arquivo de leitura (`meus-dados-AAAA-MM-DD.html`)

- `Content-Type: text/html; charset=utf-8`. Um único arquivo: CSS embutido (inclui `@media print`), **sem script**, sem imagem e sem recurso externo.
- `<html lang="pt-BR">`, `<title>Meus dados - IM Butantã</title>`, um `h1`, um `h2` por seção, tabelas com `th scope`, listas de definição para pares.
- **Cabeçalho do arquivo**: "Cópia dos seus dados pessoais", data e hora da geração (America/Sao_Paulo) e o aviso "Este arquivo contém dados pessoais. Guarde-o com cuidado e não o
  compartilhe."
- Mesmos textos e a mesma ordem da tela: título da seção, para que serve, dados, como corrigir ou apagar. Seção vazia: "Não há nada registrado nesta seção."
- **Todo valor vindo do banco passa por escape de HTML** (`& < > " '`); teste com nome `<script>alert(1)</script>` e com aspas.
- Impressão: sem faixas coloridas obrigatórias, `break-inside: avoid` nas linhas de tabela, fonte do sistema, contraste alto.

## 2. Arquivo estruturado (`meus-dados-AAAA-MM-DD.json`)

- `Content-Type: application/json; charset=utf-8`; indentado com 2 espaços; UTF-8 sem BOM.

```json
{
  "formato_versao": 1,
  "gerado_em": "2026-12-08T17:32:10.000Z",
  "aviso": "Este arquivo contém dados pessoais. Guarde-o com cuidado e não o compartilhe.",
  "secoes": {
    "conta": {
      "titulo": "Dados da conta",
      "para_que_serve": "…",
      "como_corrigir_ou_apagar": "…",
      "dados": { "nome": "Pessoa 01", "email": "pessoa01@teste.local", "sexo": "feminino", "telefone": "+5511956732628", "papel": "membro", "situacao": "aprovado", "criado_em": "2026-11-20T10:00:00-03:00", "maioridade_confirmada_em": null, "ultimo_download_em": null }
    },
    "ministerios": { "titulo": "…", "para_que_serve": "…", "como_corrigir_ou_apagar": "…", "dados": { "participacoes": [], "pedidos": [] } },
    "escalas": { "…": "…", "dados": { "vagas": [], "respostas": [], "trocas": [] } },
    "disponibilidade": { "…": "…", "dados": { "respostas": [], "observacoes": [] } },
    "quiz": { "…": "…", "dados": { "tentativas": [] } },
    "conteudos": { "…": "…", "dados": { "informativos": [], "estudos": [], "quizzes": [] } }
  }
}
```

- Chaves em português sem acento (snake_case); valores de situação e papel em português, como a tela; datas em ISO 8601 com fuso; telefone em E.164 (a tela mostra
  formatado; o arquivo para outro serviço leva o padrão internacional, que é o **mesmo dado** em outra apresentação).
- Seção sem dados: listas vazias (`[]`), nunca a chave ausente. `formato_versao` sobe se a estrutura mudar de forma incompatível.

## 3. Regras comuns

- Nenhum nome, id ou outro dado de outra pessoa; nenhum id interno de linha do banco (a pessoa não precisa, e ids internos não são dado dela).
- O nome do arquivo usa a data local; não leva o nome da pessoa (o arquivo pode ser guardado em lugar compartilhado).
- Teste unitário de equivalência: para cada item do documento, o valor aparece na tela (renderização de teste), no HTML e no JSON.
