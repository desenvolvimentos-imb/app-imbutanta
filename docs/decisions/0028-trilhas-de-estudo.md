# 0028 — Trilhas de estudo: guia ordenado sem guardar quem segue

- **Data**: 2026-12-09
- **Situação**: Aceita
- **Origem**: `019-trilhas-de-estudo` ([research](../../specs/019-trilhas-de-estudo/research.md))

## Contexto

A igreja e os ministérios querem organizar estudos já existentes em caminhos ordenados ("Primeiros passos", "Preparação para o batismo"). Estar num caminho como o do batismo é informação
sensível de vida de fé: o app não pode guardar nem mostrar à liderança quem escolheu seguir uma trilha.

## Decisão

1. **Nenhum dado novo sobre pessoas.** As tabelas `trilhas` e `passos_trilha` só guardam conteúdo (nome, descrição, escopo, ordem, observação). Não há `criado_por`, inscrição, atribuição nem
   lista de participantes. O progresso é **derivado** das conclusões da 017 (`conclusoes_estudo`), lidas só pela própria pessoa. `registro.ts` classifica as duas tabelas como conteúdo da igreja.
2. **Escopo imutável e validado no banco.** Trilha da igreja só aceita estudos da igreja; trilha de ministério aceita os da igreja e os do ministério (gatilho). Assim nenhum passo fica invisível a quem lê a trilha.
3. **Escrita só por funções** (`salvar_trilha`, `publicar_trilha`, `arquivar_trilha`, `reativar_trilha`, `excluir_trilha`, `marcar_comece_por_aqui`), com permissão decidida no banco (mesmas pessoas que gerenciam
   estudos do escopo) e concorrência otimista por `versao` (`conflito_versao`). Leitura por visões `security_invoker`.
4. **Totais com o limiar da 017** (`limiar_totais_conclusao()` = 5): abaixo disso, "poucas pessoas para exibir totais". "Concluiu" = tem conclusão em todos os passos publicados.
5. **"Comece por aqui"**: marca única, só para trilha da igreja publicada, só pela administração; arquivar tira a marca. Dispensar o cartão fica **só no aparelho** (`localStorage`, assinatura `id:versao`).
6. **Subir/descer** em vez de arrastar; consultas leves (só ids, títulos e contagens, sem o conteúdo dos estudos). Limites: 30 passos por trilha e 20 trilhas por escopo.

## Consequências

- Nada novo em "Meus dados"; a privacidade ganhou só uma frase.
- Retirar um passo muda o progresso de quem já o concluiu (a tela avisa antes de salvar).
- Excluir uma trilha não afeta estudos nem conclusões. `ministerio_id` é `on delete restrict`.
- Testes: pgTAP 154–160, unitários `trilhas-*`, integração `trilhas-acesso-api` e `trilhas-concorrencia`, e2e `trilhas-*`.
