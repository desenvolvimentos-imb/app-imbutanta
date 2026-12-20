// Fonte única, para a INTERFACE, de quem pode ver o quê (contracts/rotas.md).
// Atenção: esconder uma opção não é segurança. A segurança de verdade está no banco (RLS e
// funções SQL); isto só decide para onde levar a pessoa e o que mostrar.

export type Situacao = "pendente" | "aprovado" | "recusado" | "acesso_removido";
// Desde a funcionalidade 002 não existe papel global "líder": a liderança é por ministério.
// Quem lidera ao menos um ministério ativo chega às funções abaixo como `lidera = true`
// (derivado das participações, lido do banco a cada requisição).
export type Papel = "membro" | "administrador";

const TELA_DA_SITUACAO: Record<Exclude<Situacao, "aprovado">, string> = {
  pendente: "/aguardando-aprovacao",
  recusado: "/cadastro-recusado",
  acesso_removido: "/acesso-removido",
};

export const INICIO = "/inicio";

export function rotaDaSituacao(situacao: Situacao): string {
  return situacao === "aprovado" ? INICIO : TELA_DA_SITUACAO[situacao];
}

// Rotas restritas. As demais rotas do grupo (app) valem para qualquer pessoa aprovada.
type RegraDeRota = { base: string; permite: (papel: Papel, lidera: boolean) => boolean };

const ADMINISTRADOR = (papel: Papel) => papel === "administrador";
const ADMINISTRADOR_OU_LIDER = (papel: Papel, lidera: boolean) => papel === "administrador" || lidera;

const REGRAS_DE_ROTA: RegraDeRota[] = [
  { base: "/aprovacoes", permite: ADMINISTRADOR_OU_LIDER },
  { base: "/usuarios", permite: ADMINISTRADOR },
  { base: "/ministerios/novo", permite: ADMINISTRADOR },
  // Avisos: ler vale para toda pessoa aprovada (a barreira é do banco); gerenciar, só para quem
  // administra ou lidera algum ministério (o banco recusa o resto do mesmo jeito).
  { base: "/avisos/gerenciar", permite: ADMINISTRADOR_OU_LIDER },
  // Agenda (024): gerenciar e criar só para administração e liderança; ler (`/agenda`, detalhe, .ics) vale para toda conta aprovada. A barreira de verdade é do banco.
  { base: "/agenda/gerenciar", permite: ADMINISTRADOR_OU_LIDER },
  // Estudos (010): mesma lógica dos avisos. Ler (`/estudos`, `/estudos/<id>`, imagens) vale para toda
  // pessoa aprovada; a barreira de verdade é do banco.
  { base: "/estudos/gerenciar", permite: ADMINISTRADOR_OU_LIDER },
  // Trilhas de estudo (019): ler vale para toda pessoa aprovada; gerenciar, só para quem administra ou lidera (o banco recusa o resto do mesmo jeito).
  { base: "/estudos/trilhas/gerenciar", permite: ADMINISTRADOR_OU_LIDER },
];

/** Tela do titular (feature 014): fora do grupo `(app)`, aberta a qualquer situação de conta. */
export const MEUS_DADOS = "/meus-dados";

/** Bíblia (030): também fora do grupo `(app)`, aberta a qualquer pessoa logada, de qualquer situação de conta (FR-001). Não libera nenhuma outra tela. */
export const BIBLIA = "/biblia";

const corresponde = (rota: string, base: string) => rota === base || rota.startsWith(`${base}/`);

/** A rota é "Meus dados" ou uma filha? Usada também no retorno do login, para não mandar quem confirmou a identidade para outra tela. */
export const ehMeusDados = (rota: string) => corresponde(rota.split(/[?#]/)[0], MEUS_DADOS);

/** A rota é a leitura da Bíblia (ou uma filha)? */
export const ehBiblia = (rota: string) => corresponde(rota.split(/[?#]/)[0], BIBLIA);

// Tela de "Complete seu cadastro" (funcionalidade 013): UMA página, dois modos. Pendente incompleto: bloqueante. Aprovado incompleto: adiável.
export const COMPLETAR_CADASTRO = "/completar-cadastro";

// Devolve para onde redirecionar, ou null se a pessoa pode ficar na rota pedida.
// `cadastroCompleto` (sexo e telefone informados) é lido junto do perfil; o padrão `true` mantém o comportamento anterior para quem não o informa.
export function destinoPara(situacao: Situacao, papel: Papel, rota: string, lidera: boolean, cadastroCompleto = true): string | null {
  const telasDeSituacao = Object.values(TELA_DA_SITUACAO);

  // "Meus dados" (014): o direito de ver e baixar os próprios dados vale para QUALQUER pessoa logada, de qualquer situação da conta (aprovada,
  // pendente, recusada ou sem acesso). O que a pessoa recebe é decidido pelo banco, que só devolve os dados de quem chama.
  if (ehMeusDados(rota)) return null;
  // Bíblia (030): a leitura vale para qualquer pessoa logada, de qualquer situação; o que ela guarda de pessoal depende de aceite (T013).
  if (ehBiblia(rota)) return null;

  if (situacao !== "aprovado") {
    // Conta pendente com o cadastro incompleto só usa a tela de completar (ela é a porta de entrada para a fila de aprovação).
    if (situacao === "pendente" && !cadastroCompleto) return rota === COMPLETAR_CADASTRO ? null : COMPLETAR_CADASTRO;
    const propria = TELA_DA_SITUACAO[situacao];
    return rota === propria ? null : propria;
  }

  // Aprovado: a tela de completar só vale enquanto falta algo; depois disso, não há o que completar.
  if (rota === COMPLETAR_CADASTRO) return cadastroCompleto ? INICIO : null;

  if (telasDeSituacao.some((t) => corresponde(rota, t))) return INICIO;

  const regra = REGRAS_DE_ROTA.find((r) => corresponde(rota, r.base));
  if (regra && !regra.permite(papel, lidera)) return INICIO;
  return null;
}
