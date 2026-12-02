# 0014 — Informativos: imagem no Postgres, reduzida no navegador, e texto como Markdown restrito

- **Data**: 2026-12-02
- **Situação**: Aceita e implementada
- **Origem**: plano de `007-informativos-igreja-ministerios` ([research](../../specs/007-informativos-igreja-ministerios/research.md), decisões 4 e 5)

## Contexto

Informativos têm texto formatado (parágrafos, negrito, listas e links) e uma imagem opcional com descrição.
O texto vem de pessoas, inclusive colado de outros lugares, e **nunca** pode executar nada. A imagem precisa
seguir exatamente a regra de acesso do informativo e caber no plano gratuito (constituição VI).

## Decisão

### Imagem

1. Fica na tabela `imagens_informativo` (uma linha por informativo), em **dois tamanhos JPEG**: `leitura`
   (até 500 KB, lado maior até ~1280 px) e `miniatura` (até 60 KB, ~320 px), com a **mesma política de
   leitura** do informativo. Excluir o informativo apaga a imagem na mesma transação (cascata).
2. A **redução acontece no navegador** (canvas, sem biblioteca): a foto original (até 10 MB) vira ~0,3 MB antes
   do envio, abaixo do limite de 1 MB das Server Actions e dos 4,5 MB da Vercel. O app aponta alvos
   (~300 KB e ~40 KB) mais baixos que os limites do banco.
3. O **banco confere** o que recebe: tamanho, assinatura JPEG (`ffd8ff`) e descrição de 1 a 200 caracteres.
   Não há como guardar outro tipo de arquivo, mesmo burlando o navegador.
4. A imagem é entregue por uma **rota autenticada** (`/informativos/[id]/imagem?t=miniatura|leitura`) que lê
   com a sessão da pessoa (RLS aplicada); sem permissão ou inexistente, o mesmo 404. Cabeçalho
   `private, max-age=31536000, immutable`: o endereço leva a versão (`?v=`), então trocar a imagem muda o
   endereço e cada aparelho baixa cada miniatura uma vez (conferido no teste de cache).
5. **Números do plano gratuito** (banco de 500 MB): ~100 informativos por ano, 60% com imagem, ~0,3 MB cada,
   dá ~18 MB por ano. **Plano B**: se o banco passar de ~300 MB, mover as imagens para o Supabase Storage;
   só a rota de imagem muda.

### Texto

6. O texto é guardado como **subconjunto de Markdown** (parágrafos, `**negrito**`, listas, links) e desenhado
   pelo app como **elementos React, nunca como HTML**. Defesa em **três camadas**: o banco recusa texto fora
   do contrato (`texto_invalido`: até 10 mil caracteres, nenhuma marca HTML e nenhum link `javascript:` ou `data:`), o app valida e normaliza ao gravar,
   e a leitura só gera elementos conhecidos, com links só `http`/`https` abertos com `rel` seguro.

## Consequências

- Uma única regra de acesso vale para texto e imagem; sem URL pública adivinhável e sem arquivo órfão.
- O CI continua sem o serviço de Storage (menos contêineres por PR).
- O PostgREST devolve `bytea` em hexadecimal (2× o tamanho); as Server Actions convertem para `\x…`. O custo é
  pequeno por causa do cache.
- Fotos de câmera em formatos que o navegador não decodifica (por exemplo HEIC em alguns aparelhos) mostram a
  mensagem "Não foi possível abrir esta imagem"; a verificação em celular real está no roteiro manual (T079).

## Alternativas descartadas

- Supabase Storage agora: exige subir o serviço no CI, duplica a regra de acesso e a exclusão do arquivo vira
  chamada separada (órfãos). Fica como plano B.
- Redução no servidor (`sharp`): dependência nativa, e a Vercel recebe a foto grande com tempo de execução curto.
- Transformação de imagens do Supabase: exige plano pago.
- WebP: o Safari antigo cai para PNG sem avisar; JPEG funciona em todo aparelho.
- Guardar HTML sanitizado: a sanitização é a parte que costuma falhar; elementos desenhados pelo app não têm
  esse risco.
