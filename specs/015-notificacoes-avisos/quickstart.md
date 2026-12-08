# Guia de Validação: Notificações, Lembretes e Avisos no Celular

Como provar, de ponta a ponta, que a funcionalidade funciona. Detalhes em [contracts/](contracts/) e [data-model.md](data-model.md).

## Pré-requisitos

```bash
npx supabase start          # banco local (Docker)
npx supabase db reset       # aplica migrações e o seed (pessoas FICTÍCIAS)
npx web-push generate-vapid-keys   # gera as chaves de envio; copie para .env.local (NUNCA para o Git)
npm run dev            # para as telas; para ativar avisos no aparelho use: npm run build && npm start
```

`.env.local` (valores só locais): `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_ASSUNTO=mailto:teste@teste.local`, `SEGREDO_ENVIO_AVISOS` (qualquer texto longo),
`SUPABASE_SERVICE_ROLE_KEY` (a exibida por `supabase start`).
Contas do seed (senha `Senha1234`): `admin@teste.local` (Ana), `lider@teste.local` (Lucas), `membro@teste.local` (Marta), `pendente@teste.local` (Paulo). Nenhum dado real entra no repositório.

## Conceitos de teste usados (explicação para quem está aprendendo)

- **Teste de banco (pgTAP)**: roda SQL no banco simulando cada pessoa. Aqui confere quem recebe aviso em cada acontecimento, a deduplicação e as políticas de leitura.
- **Tempo controlado**: `gerar_lembretes(p_agora)` e `entrega_apos_de(instante)` recebem o "agora" como parâmetro, então o teste escolhe 21h59, 22h00, 6h59, 7h00 e a véspera sem esperar o relógio.
- **Teste pela API**: usa a chave pública como um curioso faria, para provar que ninguém lê avisos, aparelhos ou preferências de outra pessoa e que `anon` e `authenticated` não executam as funções do envio.
- **Enviador falso (dublê)**: nos testes, no lugar do serviço de entrega do fabricante entra um objeto que apenas anota o que "enviaria". Assim se prova **o que** seria enviado e **quantas vezes**, sem aparelho nem internet.
- **Sabotagem**: estraga a regra de propósito e confere que **algum teste falha** ([contracts/banco-rpc.md](contracts/banco-rpc.md) §6).
- **Varredura de vazamento**: transforma a notificação e a cópia em texto e procura título, nome de pessoa, sexo e telefone que não deveriam estar lá.

## Cenários

### 1. Avisos no app e sino (história 1)
1. Entre como Marta. Peça a Lucas (outra janela) para publicar uma escala com Marta: o sino de Marta passa a mostrar 1 ao navegar; o leitor de tela diz "Avisos, 1 não lido".
2. Abra `/avisos`: o aviso aparece em "Hoje" com selo "Novo". Abra-o: vai a Minhas escalas, o sino zera. Responda à escala em outro aviso e confira "Resolvido".
3. Com 21 avisos de teste, a tela mostra 20 e "Carregar mais" traz o restante. "Marcar todos como lidos" zera o sino.

### 2. Quem recebe e quem não recebe (história 2)
Rode o pgTAP: `npm run test:db`. Confere cada linha da tabela de gatilhos do [contracts/banco-rpc.md](contracts/banco-rpc.md) §3, incluindo ator, conta pendente, rascunho, edição, republicação e troca aprovada sem aviso duplicado.

### 3. Preferências (história 3)
Em `/conta/avisos`, desligue "No app" de Disponibilidade, abra uma consulta como Lucas e confira que Marta **não** recebe aviso; ligue de novo e confira que o aviso perdido **não** aparece.

### 4. Lembretes (história 4)
```bash
npx supabase db query "select public.gerar_lembretes('2026-12-12 08:30:00-03')"   # escala em 2026-12-13
npx supabase db query "select public.gerar_lembretes('2026-12-12 08:45:00-03')"   # de novo: nada novo
```
Confira um lembrete por pessoa e que a segunda execução não cria outro.

### 5. Ativar no aparelho (história 5), no computador
0. Suba o app em modo de produção (`npm run build && npm start`): o service worker só é registrado assim.
1. Em `/conta/avisos`, leia a explicação e toque "Ativar avisos neste aparelho"; o navegador pede autorização **só agora**.
2. O aparelho aparece na lista com a data. "Enviar aviso de teste" mostra a notificação na tela.
3. Rode o envio local: `curl -X POST http://localhost:3000/api/avisos/enviar -H "Authorization: Bearer $SEGREDO_ENVIO_AVISOS"`; um aviso criado fora de 22h–7h chega ao aparelho. Sem o cabeçalho, a resposta é **401** (não um redirecionamento para `/entrar`).

### 6. No celular de verdade (roteiro manual, descrito no PR)
- **Android (Chrome)**: instale o app (opcional), ative, peça a um aviso e toque na notificação: abre `/avisos/<id>` e leva à tela certa.
- **iPhone**: no Safari, a tela mostra o passo a passo; depois de "Adicionar à Tela de Início", abra pelo ícone, ative, receba e toque. Confira que o texto na tela de bloqueio é genérico.
- Em ambos: sair da conta remove o aparelho (a lista de outra conta que entrar no mesmo aparelho não o mostra).

### 7. Cópia de dados e privacidade (história 8)
Em `/meus-dados`, as seções de avisos, preferências e aparelhos aparecem; baixe os dois arquivos e confira que **não** há endereço de envio nem chaves. `/privacidade` cita os avisos e o aparelho. `npm run test:integracao` roda o teste do registro, que falha se uma tabela nova não foi classificada.

### 8. Acesso e acessibilidade (histórias 7 e 9)
`npm run test:integracao` (acesso pela API) e `npm run test:e2e` (celular e computador, axe, teclado, leitor de tela com os nomes acessíveis do sino e das chaves).

## Verificações de fechamento
`npm run lint`, `npm run typecheck`, `npm test`, `npm run test:db`, `npm run test:integracao`, `npm run test:e2e`, mais o roteiro do cenário 6 descrito no PR.

## Ligar em produção (uma vez; depois do merge e da aprovação das migrações)
1. Gerar chaves VAPID e cadastrar as cinco variáveis na Vercel (Production e Preview).
2. No Supabase (SQL do projeto), criar no Vault `url_envio_avisos` e `segredo_envio_avisos`.
3. Reconferir os limites gratuitos (Supabase: `pg_cron`, `pg_net`, pausa por inatividade; Vercel: invocações) e anotar a data no ADR 0024.
4. Fazer o teste de ponta a ponta com um aparelho real.
