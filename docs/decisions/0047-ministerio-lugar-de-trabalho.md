# ADR 0047: O ministério como lugar de trabalho

**Situação**: aceita para teste (27/12/2026). **Origem**: feature 035, feita sem Spec Kit, a pedido. Regras completas em
[docs/ministerio-lugar-de-trabalho.md](../ministerio-lugar-de-trabalho.md).

## Contexto

Montar o culto exigia sair do ministério: a ordem ficava na agenda, as músicas na folha do culto, a configuração em uma terceira tela. A equipe da
Liturgia abria o próprio ministério e só achava pessoas e disponibilidade.

## Decisão

1. **Funções do ministério** (colunas de `ministerios`, ligadas pelo administrador nos Ajustes): `serve_no_culto`, `organiza_culto` (com
   `so_lideres_organizam`) e `cuida_das_musicas`. As duas últimas são de um ministério por vez, por índice único; ligar em um tira do outro.
2. **As músicas seguem a função, não o nome.** O "Louvor" deixa de ser reconhecido pelo nome para isso (muda o que dizia o ADR 0046). O nome da função
   de escala "Ministro(a)" continua valendo.
3. **Ver e editar são coisas diferentes**: `acompanho_cultos()` diz quem vê todas as folhas; `organizo_cultos()`, quem edita. Com "Só os líderes", o
   resto da equipe continua vendo.
4. **A aba Cultos substitui a aba Escalas** nos ministérios com alguma função. Uma função do banco (`cultos_do_ministerio`) devolve cada culto só com o
   que cabe ao ministério, e o rascunho de escala só para quem gere.
5. **O Voltar leva ao ministério** quando a tela foi aberta de lá: `?de=<id>` no endereço, só com o id (`src/lib/navegacao/volta.ts`).
6. **Lembretes no Início** (`lembretes_dos_cultos`), sete dias antes, só para os líderes do ministério e para quem ele escalou naquele culto.
7. **"Novo" some depois de aberto, só no aparelho.** O app promete não registrar quem leu avisos e estudos (008 RF-024, 010 RF-044), então o que foi
   aberto fica no `localStorage`; em outro aparelho o selo continua até o sétimo dia.

## Consequências

- `/cultos/configuracao` deixou de existir; "Organizar cultos" fica em "Gerenciar agenda", para administradores.
- Desativar o ministério que tem uma função deixa a função sem ninguém: os administradores passam a receber os lembretes.
- A geração de escalas do Louvor (005) ainda semeia as regras pelo nome.
