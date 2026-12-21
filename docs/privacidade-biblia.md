# Privacidade da Bíblia no app (feature 030)

> **ESCOPO ATUALIZADO (Arthur, 2026-12-19; [ADR 0043](decisions/0043-biblia-blivre-entrega-nvi-ntlh-extensoes.md)).** A versão de entrega é a **BLIVRE TR** (CC BY 3.0 BR); NVI e NTLH são extensões futuras sob permissão dos titulares; Almeida 1911 fora. A decisão de leitura (só autenticado, capítulo por capítulo, sem pacote nem cache públicos) não muda.

> **DECISÃO DE ESCOPO (Arthur, 2026-12-19; [ADR 0042](decisions/0042-biblia-nvi-ntlh-escopo.md)).** As versões de entrega passam a ser **NVI** e **NTLH**, para **uso interno, sem fins lucrativos**; a **BLIVRE** é só **versão futura** e a **Almeida 1911** segue fora. Fonte técnica: release [`damarals/biblias` v1.0.0](https://github.com/damarals/biblias/releases/tag/v1.0.0) (publicada em 2026-06-12, commit `154a2fd`), assets `NVI.json` (SHA-256 `cdb6561abaf060002334b4b2ab00bbd8a1f448cfc25ee167490bc0cc3e879628`) e `NTLH.json` (SHA-256 `189f042fb52e41a5b92e6428defb1aae0a33a14571c0e9c0cf1085096af18b34`), formato JSON. **Isto é a autorização de Arthur do escopo do projeto, separada da licença dos titulares.** NVI © Biblica e NTLH © SBB; o README upstream diz que traduções fora do domínio público pertencem às editoras e a MIT cobre só o software. A Biblica exige **licença escrita** para app com texto integral ou mais de 500 versículos ([permissões](https://www.biblica.com/permissions/), [uso geral](https://www.biblica.com/general-use-guidelines/); Express Licensing só por parceiros e condições próprias); a SBB ([NTLH](https://www.sbb.org.br/biblia/NTLH/2CO.3), [traduções](https://www.sbb.org.br/traducoes-da-biblia)) detém o copyright da NTLH. **O release público NÃO prova autorização para importar nem hospedar.** **Gate G-NVI-NTLH: nenhum texto de NVI/NTLH é baixado, importado ou publicado sem a licença escrita de Biblica (NVI) e de SBB (NTLH) comprovada; quem obtém é Arthur, pela igreja.** O repositório de código é **público**: nenhum texto ou asset real entra no Git; testes usam só fixtures originais fictícias; o arquivo real, se um dia autorizado, fica em `dados-locais/` (ignorado). Onde este documento ainda diz "BLIVRE" como versão de entrega, valem NVI e NTLH (texto histórico mantido). O corpus passa a ser planejado **no Supabase** (tabela `biblia_versiculos`, fechada e vazia) em vez de arquivos estáticos; a leitura pública/offline fica em aberto (ver [validacao.md](../specs/030-biblia-no-app/validacao.md)).


Registro da base legal e do aviso exibido antes do primeiro uso que grava dados pessoais. Fonte da decisão: [spec 030](../specs/030-biblia-no-app/spec.md#decisão-base-legal-dos-dados-sensíveis) (Arthur, 2026-12-19).

## Escopo aprovado

Arthur (mantenedor) aprovou, em 2026-12-19, o briefing da feature 030 e, à parte, a base legal acima (consentimento específico com aviso e aceite antes da primeira persistência, com retirada e exclusão em Meus dados/privacidade); o registro completo está em [spec.md](../specs/030-biblia-no-app/spec.md#aprovação-do-escopo), conforme a constituição 1.5.0 (a 2.0.0 do Conductor foi desfeita no #53; o registro de aprovação em spec.md permanece válido). Nesse escopo, a única versão prevista é a **BLIVRE, bloqueada até a validação do arquivo exato**; a **Almeida 1911 fica fora da importação por falta de prova de direitos** e não é requisito de entrega nem pendência de decisão desta feature.

## Dados e base legal

| Dado | Por que é sensível | Base legal |
|---|---|---|
| Versículos marcados, posição de leitura (capítulo) e versão padrão escolhida | Podem revelar convicção religiosa (LGPD, art. 5º, II) | **Consentimento específico e destacado** (LGPD, art. 11, I), dado com um aceite afirmativo depois de ler o aviso de finalidade |

- Sem aceite (ou sem decisão), vale "não aceitou": **nada** é guardado, nem no servidor nem no aparelho. Leitura e janela de referência continuam funcionando.
- Recusa ou retirada interrompe a persistência, descarta a fila local e oferece apagar o que já foi guardado (Meus dados, seção Bíblia).
- Os dados são só da própria pessoa (políticas no banco); nem liderança nem administração leem dados alheios; nada entra no histórico de atividades.

## Texto do aviso (versão 1)

O texto vive em `src/lib/biblia/aviso.ts` (`AVISO_DE_FINALIDADE`). Mudou o texto, sobe `VERSAO_ATUAL_DO_AVISO` em `src/lib/biblia/configuracao.ts` e o aceite anterior deixa de valer.

### Capítulos lidos, só no aparelho (offline privado, PR 5)

Com aceite ativo, o capítulo que a pessoa lê também fica guardado **no banco do aparelho** (nunca no servidor), no máximo 60 capítulos (o mais antigo sai primeiro), para reabri-lo sem internet. Regras:

- Não há download de versão inteira, pacote nem cache público: só o que a pessoa já abriu, depois de aceitar.
- Mora no banco **pessoal** do aparelho: sai junto na saída da conta, na troca de conta ou de geração e na retirada do aceite (`limparBibliaDoAparelho`).
- A tela sem internet (`/biblia-offline`) é pública e neutra (não traz dado de ninguém); o service worker só guarda essa tela e os arquivos dela. A página autenticada nunca é guardada.
- **Limite conhecido:** sem internet não dá para conferir a sessão. Se a pessoa **não** saiu da conta e outra pessoa usa o mesmo aparelho sem rede, a tela sem internet mostra os capítulos guardados. Ao entrar com internet na conta de outra pessoa, o banco é apagado. A saída da conta apaga tudo.
- O texto do aviso de finalidade (versão 1) ainda não cita os capítulos guardados no aparelho; mudar o texto exige novo aceite de todos (decisão de Arthur).

## Situação da implementação

- **Pronto e verificado:** texto do aviso, guarda de aceite fail-closed (`configuracao.ts`, trava `PERSISTENCIA_PESSOAL_LIBERADA = true`, com o aceite ativo sempre obrigatório) e testes. A página pública de privacidade ([privacidade](../src/app/(legal)/privacidade/page.tsx)) tem a seção "Bíblia no app" com o aviso, o aceite antes da primeira persistência, a retirada e a exclusão.
- **Parcial (T064–T067, tarefas não marcadas):** componente de aviso pronto e não exibido na leitura; decisão de consentimento persistida (migrações de 2026-12-19) e incluída na cópia de Meus dados, mas ainda sem a seção Bíblia completa em Meus dados, sem a exibição integrada do aviso e sem o bloqueio no banco (T010). A trava só será ligada quando estes itens estiverem concluídos e testados; até lá, sem aceite nada é guardado.
