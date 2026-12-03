# Contrato de Rotas e Telas: página pública de informativos

**Data**: 2026-12-03 | **Plano**: [../plan.md](../plan.md) | **Spec**: [../spec.md](../spec.md)

## 1. Rotas novas (acessíveis sem login)

| Rota | Tipo | O que faz |
|------|------|-----------|
| `/informativos-publicos` | tela | Lista dos informativos públicos. `?limite=` (10, 20, … até 100) controla "Carregar mais" |
| `/informativos-publicos/<id>` | tela | O informativo completo. Metadados da prévia do link |
| `/informativos-publicos/<id>/imagem?t=leitura\|miniatura&v=<versão>` | arquivo | A imagem JPEG de um informativo **público** |

Todas leem **só** pelo cliente sem sessão (`anonimo.ts`) e só pelas 3 funções de [banco-rpc.md](banco-rpc.md).
**Nenhuma** lê cookie de sessão para decidir o que mostrar; só o botão do topo pergunta se há login (§3).

### 1.1 Tela: lista (`/informativos-publicos`)

| Aspecto | Contrato |
|---------|----------|
| Título da página (`<h1>`) | "Informativos" |
| Topo (todas as telas da área) | nome da igreja ("Igreja Metodista no Butantã"); botão **"Entrar"** (ou **"Ir para o app"**, §3) |
| Item | **um único link** com título, "Publicado em *data*", trecho (~160 caracteres, sem formatação) e miniatura se houver; leva ao informativo completo |
| Ordem | a do banco: fixados no topo, depois os mais recentes |
| Mais itens | link **"Carregar mais"** para `?limite=<+10>`, só quando há mais (a página pede `limite + 1`); `scroll={false}` |
| Vazio | "Não há informativos no momento." (RF-005), sem botão de "Carregar mais" |
| Erro de conexão | `error.tsx`: "Não foi possível carregar os informativos agora." e botão **"Tentar de novo"** |
| Rodapé | links de Política de Privacidade e Termos (`RodapeLegal`) |
| Não mostra | autor, ministério, situação, validade, "Novo", "Fixado", "Público" |
| Miniatura | `<img>` com `alt` = `imagem_alt`, `loading="lazy"`, 96 × 96, sem aviso se falhar |
| Prévia do endereço | título "Informativos"; descrição "Avisos e comunicados da Igreja Metodista no Butantã." |

### 1.2 Tela: informativo (`/informativos-publicos/<id>`)

| Aspecto | Contrato |
|---------|----------|
| Conteúdo | `<h1>` com o título; "Publicado em *data*" e, se houver, "· Editado em *data*"; imagem de leitura com `alt`; texto formatado (`TextoInformativo`) |
| Voltar | link **"Ver todos os informativos públicos"** no fim |
| Links do texto | `target="_blank"` e `rel="noopener noreferrer"`, com aviso "(abre em nova aba)" para leitores de tela (já é assim em `TextoInformativo`) |
| Imagem que não carrega | o texto e a descrição (o `alt`) continuam |
| Não mostra | autor, ministério, "Novo", "Fixado", situação, validade, "Público" |
| Não público | **HTTP 404** + `InformativoIndisponivel` (§1.3), **igual em todos os casos** |
| Erro de conexão | `error.tsx` (mesmo da lista) |

**Metadados (prévia do link)** — saem no HTML inicial, sem JavaScript:

| Caso | Título | Descrição | Imagem |
|------|--------|-----------|--------|
| público | o título do informativo | o trecho (~160 caracteres, sem formatação) | se houver: endereço **absoluto** da imagem de leitura, com texto alternativo; cartão grande (`summary_large_image`); sem imagem: cartão simples (`summary`) |
| não público | "Informativo não disponível" | nenhuma | nenhuma; marcado `noindex` |

Também: `og:type = article`, `og:site_name = IM Butantã`, `og:locale = pt_BR`, `og:url` = endereço canônico do
link, `article:published_time` = a data de publicação (só no público).

### 1.3 Tela única "não disponível" (`InformativoIndisponivel`)

- `<h1>`: "Informativo não disponível".
- Texto: "Este informativo não está disponível no momento." (**o mesmo** para todos os casos: não existe, rascunho,
  de ministério, não público, arquivado, vencido, excluído, endereço mal formado).
- Botão: **"Ver informativos públicos"** → `/informativos-publicos`.
- Resposta HTTP **404**. Sem `loading.tsx` na rota (plano, risco 3).

### 1.4 Arquivo: imagem (`/informativos-publicos/<id>/imagem`)

| Aspecto | Contrato |
|---------|----------|
| Parâmetros | `t` = `leitura` (padrão) ou `miniatura`; `v` só serve de chave de cache |
| Sucesso | `200`, `Content-Type: image/jpeg`, `X-Content-Type-Options: nosniff` |
| Cache | `Cache-Control: public, max-age=60, s-maxage=240` (soma ≤ 300 s, RF-015) |
| Sem cookies | a resposta **não** tem `Set-Cookie` |
| Não público, sem imagem, `id` ou `t` inválidos | **404** sem corpo útil, `Cache-Control: no-store`, **sempre igual** |
| Erro do banco | **503** com `no-store` (diferente do 404, para não "guardar" um erro como se fosse ausência) |

## 2. Telas existentes ajustadas

| Tela | Ajuste |
|------|--------|
| `/entrar` | abaixo de "Ainda não tem conta? Criar conta", novo link **"Ver informativos públicos"** (RF-022) |
| `/informativos/gerenciar` | em cada informativo **geral, público e publicado**, o botão **"Copiar link público"** (RF-018). Ver §4 |
| `/informativos/gerenciar/novo` e `/<id>` (formulário) | `ConfirmarPublico` com o aviso novo e as variantes por situação (RF-016, RF-021). Ver §5 |

## 3. O botão do topo

`estaLogado()` (função leve) decide, **só** o rótulo e o destino:

| Situação | Botão | Destino |
|----------|-------|---------|
| sem login | "Entrar" | `/entrar` |
| com login (qualquer situação de conta) | "Ir para o app" | `/` (que já encaminha pela situação da conta) |

O **conteúdo** é idêntico nos dois casos. O botão tem alvo de toque ≥ 48 px de altura, rótulo em texto e foco
visível.

## 4. "Copiar link público" (gestão)

| Aspecto | Contrato |
|---------|----------|
| Aparece quando | `ministerio_id` nulo **e** `publico` **e** `situacao_efetiva = publicado` **e** a pessoa é administradora |
| Endereço copiado | `<origem do navegador>/informativos-publicos/<id>` |
| Sucesso | mensagem "Link copiado." em região `role="status"` (anunciada a leitores de tela) |
| Falha de cópia automática | mostra o endereço em um campo de texto somente leitura, selecionado, com o rótulo "Copie o link abaixo" |
| Nome acessível | "Copiar link público: *título*" (distingue os botões de cada item da lista) |

## 5. `ConfirmarPublico` (aviso ao marcar "público")

| Variante (situação do informativo) | Texto principal |
|-------------------------------------|-----------------|
| novo ou rascunho | "Este informativo ficará visível na internet, a qualquer pessoa, assim que for publicado." |
| publicado | "Este informativo já está publicado. Ao confirmar, ele passa a aparecer na página pública, visível na internet a qualquer pessoa, em poucos minutos." |
| arquivado | "Este informativo ficará visível na internet, a qualquer pessoa, assim que for publicado de novo." |

Texto comum, em seguida: "Não inclua dados pessoais (telefones, endereços, nomes de crianças) no título, no
texto ou na imagem." Rótulo da caixa: **"Público (visível na internet, sem login)"**. Botões: "Cancelar" (foco
inicial) e "Marcar como público". Desmarcar não pede confirmação.

## 6. `proxy.ts`

- Caminhos que começam com `/informativos-publicos`: **devolve a requisição sem renovar a sessão e sem exigir
  login** (entram também em `ROTAS_PUBLICAS`).
- Nada muda para as demais rotas.

## 7. Acessibilidade e celular (RF-029)

- Um `<h1>` por tela; cabeçalho e rodapé como regiões nomeadas; `lang="pt-BR"` (já no layout raiz).
- Contraste AA nas cores já usadas pelo projeto (azul `blue-900` sobre branco etc.); foco visível em todo
  elemento interativo; alvos de toque ≥ 48 px.
- Leitura a 360 px sem rolagem horizontal; texto longo quebra linha (`break-words`).
- Imagens: `alt` sempre preenchido (obrigatório desde a 007); `loading="lazy"` nas miniaturas.
- Navegação por teclado completa; "Carregar mais" é um link comum.
- Verificação axe nos testes de tela para lista, leitura (com imagem e sem) e "não disponível".
