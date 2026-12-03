# Guia Rápido de Validação: Página Pública de Informativos

**Data**: 2026-12-03 | **Plano**: [plan.md](plan.md) | **Matriz**: [contracts/matriz-acesso-publico.md](contracts/matriz-acesso-publico.md)

Como rodar a funcionalidade no seu computador e **provar de ponta a ponta** que ela funciona e que o visitante
só enxerga o que deve. Não contém código de implementação; os detalhes estão nos contratos e nas tarefas.
Só dados **fictícios** (ADR 0004 e 0010: o repositório é público).

## 1. Pré-requisitos

- Node.js 22 e as dependências instaladas (`npm install`).
- Docker em execução e o Supabase local (`npx supabase start`).
- Branch `008-pagina-publica-informativos` (a partir de `develop`, que já tem a 007).
- Arquivo `.env.local` com as variáveis do Supabase local, como nas funcionalidades anteriores.

## 2. Preparar o banco local

```bash
npx supabase db reset   # aplica TODAS as migrações (as 2 novas incluídas) e o seed fictício
```

Esperado: as migrações `20261203120001` e `20261203120002` aplicam sem erro, e o `seed.sql` cria informativos
gerais públicos fictícios (publicado, fixado, com e sem imagem) e alguns **não** públicos para comparar.

## 3. Rodar os testes automáticos

```bash
npm run test           # unitários: texto hostil, cache da imagem, endereço
npm run test:db        # pgTAP: 092 a 095 (e a 077 a 091 da 007 continuam passando)
npm run test:integracao   # API real como visitante e como membro logado
npm run test:e2e -- informativos-publicos   # telas em celular emulado, com axe
npm run lint && npm run typecheck
```

Esperado: tudo verde. **Antes do PR**, faça o "teste do teste" da [matriz §7](contracts/matriz-acesso-publico.md):
estrague de propósito uma regra (por exemplo, `grant select on public.informativos to anon`), veja o teste `095`
**quebrar**, e desfaça.

## 4. Validação manual: roteiro de 10 minutos (celular emulado ou real)

Abra o app local (`npm run dev` → `http://localhost:3000`). Use uma **janela anônima** para ser visitante.

### 4.1 Visitante lê a lista (História 1)

1. Na janela anônima, abra `/informativos-publicos`.
2. Confira: nome da igreja no topo, botão **"Entrar"**, informativos públicos do mais recente ao mais antigo,
   **o fixado no topo**; cada item com título, "Publicado em …", trecho e miniatura (se houver).
3. Confira que **não** aparece autor, ministério nem nenhuma marcação interna.
4. Com mais de 10 públicos (o teste de desempenho cria 200), toque em **"Carregar mais"**: vêm mais 10, sem
   repetir nem pular, e a tela **não pula para o topo**.

### 4.2 Visitante lê um informativo e testa o link (História 2)

1. Toque em um item: título, data, texto formatado (negrito, lista, link) e a imagem com descrição.
2. Link do texto abre em **nova aba**.
3. Copie o endereço (`/informativos-publicos/<id>`) e abra em outra janela anônima: **o mesmo informativo**.
4. Troque um caractere do `id` e abra: tela **"Informativo não disponível"**, status 404 (aba Rede do navegador).
5. Abra o link de um **rascunho**, de um informativo **de ministério** e de um **geral não público**: a
   **mesma** tela, o mesmo status, nenhuma pista de que existem.

### 4.3 Administrador marca como público e copia o link (História 3)

1. Entre como administrador (conta do seed) e abra **Gerenciar informativos**.
2. Edite um informativo geral **já publicado** e marque **"Público (visível na internet, sem login)"**: o aviso
   diz que ele **já está publicado** e que passa a aparecer na página pública; confirme.
3. Na lista de gestão, o item mostra o selo "Público" e o botão **"Copiar link público"** (só nos públicos
   publicados). Toque: aparece **"Link copiado."** Cole em outro lugar e confira o endereço.
4. Em um **rascunho** marcado público, o botão **não** existe e o item **não** aparece na página pública;
   publique-o: passa a aparecer.
5. Num informativo **de ministério** ou **arquivado**, o botão não existe.

### 4.4 Retirada rápida (História 4)

Para cada item abaixo, **na janela anônima**, recarregue a lista, o link e a imagem (`.../imagem?t=leitura`):

| Ação do administrador | Esperado |
|-----------------------|----------|
| desmarcar "público" | some da lista; o link e a imagem dão **404** |
| arquivar | idem |
| definir validade para hoje e esperar virar o dia (ou usar o teste com relógio fixo) | idem |
| excluir | idem; a imagem não existe mais |
| voltar a publicar o arquivado (marcação mantida) | **volta, no mesmo link** |

A lista e o link refletem **na hora**; a imagem pode levar até 5 minutos **só em produção** (cache da CDN, ver o
plano, decisão 4).

### 4.5 Quem está logado (História 6)

1. Na tela `/entrar` (deslogado), confira o link **"Ver informativos públicos"**.
2. Entre como membro e abra `/informativos-publicos`: o botão do topo agora é **"Ir para o app"**, e a lista é
   **idêntica** à do visitante (sem informativos de ministério).
3. Como administrador logado, abra o link de um informativo **não público**: a mesma tela "não disponível".

### 4.6 Privacidade (RF-024)

1. Abra `/informativos-publicos` numa janela anônima com as ferramentas do navegador abertas.
2. **Aplicativo → Cookies**: nenhum cookie. **Rede**: só requisições ao mesmo domínio (nada de analítico, fonte
   ou script externo).

## 5. Validação na Vercel (preview, depois da integração)

1. Abra o endereço de *preview* e repita 4.1, 4.2 e 4.6.
2. Peça duas vezes a mesma imagem (`.../imagem?t=miniatura`) e confira em **Rede → Cabeçalhos de resposta**:
   `cache-control: public, max-age=60, s-maxage=240` e, na segunda vez, `x-vercel-cache: HIT`; **sem `set-cookie`**.
3. Em "Copiar link público" (4.3) no *preview*, o endereço copiado deve ser o do **próprio preview**.

## 6. Validação manual da prévia no WhatsApp (US5, CS-006)

A prévia **não pode ser totalmente testada em máquina local** (o WhatsApp precisa alcançar o endereço):

1. Com o *preview* da Vercel no ar, cole o link de um informativo **público com imagem** em uma conversa de teste:
   deve aparecer **título, trecho e imagem**.
2. Repita com um informativo **público sem imagem**: título e trecho.
3. Repita com o link de um **não público**: prévia genérica ("Informativo não disponível"), **sem** título nem
   imagem do informativo.
4. Se a imagem não aparecer em uma foto grande, anote no PR o tamanho do arquivo (risco 4 do plano).
5. Se o WhatsApp mostrar uma prévia **antiga**, é o cache dele (não do app); teste com outro informativo.

## 7. Verificação de acessibilidade e celular (checklist do PR)

- [ ] 360 px de largura, **sem rolagem horizontal**, nos três estados: lista, leitura, "não disponível".
- [ ] Tudo operável com teclado; foco visível; ordem de foco lógica; alvos de toque ≥ 48 px.
- [ ] Leitor de tela: um `<h1>` por tela; imagem anuncia a descrição; "Carregar mais" é um link; "Link copiado"
      é anunciado.
- [ ] Contraste AA (o axe do teste de tela não aponta violação).
- [ ] Lista utilizável em ≤ 3 s com 200 informativos públicos (teste de desempenho).

## 8. Checklist de release (antes de ir para a `main`)

- [ ] O administrador **revisou os informativos já marcados como "público"** (selo "Público" na gestão): ao
      subir esta funcionalidade, **os que estão publicados passam a aparecer na internet**.
- [ ] Monitor mensal de **Egress** do Supabase e de banda da Vercel anotado no README (alerta do plano).
- [ ] A Política de Privacidade menciona a página pública e que **nada é coletado** de quem a visita.
- [ ] ADR 0015 escrita; README atualizado com a página, o endereço e o comando de teste.

## 9. Solução de problemas

| Sintoma | Provável causa |
|---------|----------------|
| Página pública redireciona para `/entrar` | o caminho não está na lista de rotas abertas do `proxy.ts` |
| Lista vazia mesmo com informativos públicos | informativo ainda em **rascunho**, de **ministério**, **arquivado** ou com **validade vencida** |
| Visitante recebe `permission denied` ao abrir a página | a migração das funções não foi aplicada, ou a função perdeu a concessão para `anon` |
| `og:image` aparece com `localhost` na prévia | a base da requisição não foi lida; conferir os cabeçalhos do servidor |
| Imagem de informativo retirado ainda aparece em produção | cache da CDN (até 5 min); aguarde ou veja se o cache passou de 240 s (teste `cache-imagem-publica`) |
