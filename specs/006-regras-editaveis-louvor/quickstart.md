# Guia de Execução e Validação: Regras Editáveis do Ministério de Louvor

Como preparar o ambiente e provar que a funcionalidade funciona de ponta a ponta. Dados e contratos:
[data-model.md](data-model.md), [contracts/](contracts/). A preparação (Node, Docker, Supabase local,
`.env.local`) é a mesma da 001–005:
[001](../001-login-papeis-acesso/quickstart.md), [005](../005-geracao-escalas-louvor/quickstart.md).
Os comandos exatos podem ser ajustados na implementação (`/speckit-implement`).

> **Dados reais nunca entram no repositório** (ADR 0010). Tudo que está versionado usa pessoas
> fictícias. Esta funcionalidade **não precisa** de dados reais: as regras não têm pessoas.

## 0. Antes de mexer no motor: a "fotografia" da 005

A primeira tarefa de implementação é gravar a saída do motor **atual** (ver [motor-regras.md](contracts/motor-regras.md#34-garantias-de-não-regressão)):

```bash
npm test -- tests/unit/louvor/equivalencia      # cria a referência na 1ª vez e confere nas seguintes
```

O arquivo de referência fica em `tests/unit/louvor/referencia-005/` (dados fictícios). Depois das
mudanças no motor, o mesmo teste tem de passar **sem alterar a referência**.

## 1. Rodar localmente

```bash
npm install
npx supabase start     # sobe Postgres, Auth e Mailpit locais
npx supabase db reset  # aplica TODAS as migrações (001 a 006) e o seed.sql
npm run dev             # http://localhost:3000
```

Depois do `db reset`, o Louvor fictício do `seed.sql` já tem a **versão 1** (as regras padrão da 005)
como vigente, sem nenhuma configuração.

## 2. Testes automatizados

```bash
npm run lint
npm run typecheck
npm test                # Vitest: catálogo, validação, textos, diferenças, arquivo, comparação, motor, equivalência
npm run test:integracao # constante do código = versão 1 do banco; publicações simultâneas
npx supabase test db    # pgTAP: acesso, versões, edição, publicação, restauração, geração com versão
npm run test:e2e        # Playwright em tela de celular, com email/senha
```

Resultado esperado: tudo verde. O CI roda o mesmo conjunto a cada PR.

## 3. Roteiro de validação manual (celular ou tela estreita)

Entre como o **líder do Louvor** fictício (conta do seed; senha `Senha1234`, só local).

| # | Faça | Resultado esperado |
|---|------|--------------------|
| 1 | Abra Louvor → **Regras do Louvor** | Faixa "Versão 1, publicada em …"; regras em cartões, separadas em obrigatórias e preferências; selo "Essencial" na elegibilidade, composição vocal, uma função por culto, dependência e ordem de conflito |
| 2 | **Começar a editar** | Faixa "Em edição, a partir da versão 1". Gere escalas ou abra a conferência: nada muda (usam a versão 1) |
| 3 | Edite o limite mensal: de duas para três participações | Texto da regra passa a dizer "três"; a vigente continua "duas" |
| 4 | Tente **desativar** a elegibilidade | Botão desabilitado, com o motivo da regra ser essencial |
| 5 | Passe o limite mensal para **obrigatória** e salve | Salva sem confirmação (endurecer não afrouxa). Teste: ninguém passa do limite e vagas podem ficar em aberto |
| 5b | Passe a regra do **Vocal 3** para preferência e salve | Pede confirmação explicando a consequência ("poderá ser escalada mais de uma vez…"); só grava após **Entendi, alterar**. Tente mudar a classificação da composição vocal: não há opção, com a explicação de que é sempre obrigatória |
| 6 | Digite um limite **negativo** ou uma função inexistente | Erro em português junto ao campo e no resumo; **Publicar** e **Testar** ficam bloqueados |
| 7 | Em **Nova regra**, crie "Limite por função" para outra função (ex.: Áudio, máximo 2) | Regra criada com código gerado; texto em português; as demais opções dizem "já existe, edite a existente" |
| 8 | **Testar**: escolha a consulta do seed e as datas do mês | Resultado com **vigente × edição**, resumo das diferenças, vagas e participações destacadas; faixa "não criou escalas". Confira que **nenhuma escala nem limitação mudou** |
| 9 | **Publicar** com nota | "Versão 2 publicada"; a edição some; a vigente é a 2; **Gerar** e **Conferência** mostram "Regras: versão 2, de …" |
| 10 | **Histórico** → versão 2 | Lista de mudanças em texto legível; versão 1 mostra "Versão inicial" |
| 11 | **Restaurar** a versão 1 | Cria edição igual à 1; a vigente continua 2; teste e publique como versão 3 |
| 12 | Com **duas abas**: aba A começa a edição; aba B (outro gestor) publica uma versão; aba A tenta publicar | Aviso de **base mudou** com as diferenças; só publica após "Publicar mesmo assim" |
| 13 | **Exportar** | Aviso sobre IA externa; baixar `regras-louvor.json`; copiar o prompt; confira que **não há nomes de pessoas** em nenhum dos dois |
| 14 | **Importar** o mesmo arquivo | "Sem diferenças". Mude um número no arquivo e importe: aparece a diferença em texto; confirme: a edição passa a ter o conteúdo; a vigente não muda |
| 15 | Importe arquivos com defeitos (tipo inventado, limite negativo, código repetido, função inexistente, campo `idade`, nome de participante na observação) | Nada é importado; cada problema indica regra e campo, em português; o tipo inventado explica que exige desenvolvimento |
| 16 | Entre como **participante comum** e como **líder de outro ministério**; abra `/ministerios/<id>/louvor/regras` e as sub-rotas pelo endereço | "Não encontrado" em todas; nenhum atalho aparece |

## 4. Validar com uma IA externa (opcional, manual)

1. Exporte o prompt, cole numa IA de sua escolha e escreva no espaço marcado, por exemplo: "Deixe o
   limite mensal de participações em três e desative a afinidade familiar."
2. Cole a resposta em **Importar** (com edição aberta, apague antes o JSON que já vem na caixa). O arquivo deve ser aceito (se a IA devolveu dentro de uma cerca
   ```` ```json ````, o app a remove) e as diferenças devem mostrar exatamente esses dois pontos.
3. **Teste**, depois **publique** (ou descarte a edição).

Nenhum dado de pessoa sai do app nesse processo, e o app não fala com a IA: o líder faz a ponte.

## 5. O que conferir no PR (constituição)

- Testes verdes (Vitest, pgTAP, integração, Playwright) e **equivalência com a 005 sem alterar a
  referência**.
- Telas novas em 360 px sem rolagem horizontal da página; `axe` sem violações; descrição da
  verificação manual no PR.
- ADR 0011 e ADR 0012 escritos; README atualizado; migrações **novas** (nenhuma aplicada foi editada).
- Nenhum nome real em código, seed, testes ou texto do prompt.
