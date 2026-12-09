# Quickstart de validação: Trilhas de Estudo

Pré-requisitos: Supabase local (`supabase start`), `npm install`; dados fictícios do `seed.sql` (administrador e contas de teste).

## Automático
```bash
npm run test:db                                   # pgTAP 154–160 (e as anteriores, sem alteração)
npm test                                          # unitários, inclui limites espelhados e registro de dados pessoais
npm run test:integracao                          # acesso pela API e concorrência (trilhas-*.test.ts)
npm run test:e2e -- tests/e2e/trilhas-                # celular emulado, axe, teclado
node scripts/ci/verificar-mapa.mjs                # a área "trilhas" está no mapa
```

## Manual (celular emulado, 360 px, e computador)
1. Como administrador: Estudos → Trilhas → Gerenciar trilhas → Nova trilha (igreja). Escolher 3 estudos publicados, usar Subir/Descer, escrever uma observação, abrir a **Prévia**, **Publicar**.
2. Tentar publicar uma trilha sem passos: a mensagem diz o problema.
3. Como administrador: marcar **Comece por aqui**. Como participante: o cartão aparece no início; **Dispensar**, recarregar, o cartão não volta; editar a trilha como administrador, o cartão volta.
4. Como participante: abrir a trilha, **Continuar**, concluir um estudo na página dele, voltar: "1 de 3". Abrir um estudo da trilha: aviso "Faz parte da trilha…".
5. Voltar um estudo da trilha a rascunho: some para o participante ("2 passos disponíveis"); o gestor o vê como indisponível.
6. Concluir os 3: "Trilha concluída"; o cartão some do início.
7. Abrir a mesma trilha editando em duas abas: salvar nas duas, a segunda mostra o aviso e mantém o texto.
8. Como líder de A: só vê e gerencia trilhas de A; não vê "Comece por aqui". Totais: com < 5 pessoas, "poucas pessoas para exibir totais".
9. Conferir "Meus dados": **sem mudança**; privacidade com a frase nova.

Resultados esperados: ver os cenários de aceitação da [spec](spec.md) e as regras T1–T14 da [matriz](contracts/matriz-permissoes.md).
