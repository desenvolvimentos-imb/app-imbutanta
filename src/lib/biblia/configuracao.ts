// GUARDA DE ACEITE (feature 030, B-02, T013): decide se dados SENSÍVEIS NA CONTA (marcações, posição de leitura e versão padrão
// escolhida) podem ser persistidos ou sincronizados. FAIL-CLOSED: sem aceite ativo e válido, a resposta é "não". Leitura e janela
// de referência NÃO passam por aqui (seguem sem salvar nada). A preferência de versão só do aparelho (visitante, troca temporária)
// também não passa pela guarda.
//
// Decisão de Arthur (spec.md, "Decisão: base legal dos dados sensíveis"): consentimento específico, aviso de finalidade + aceite
// ANTES de persistir/sincronizar. Quem chama (`sincronizacao.ts`, as ações de marcar/posição/preferência) PRECISA consultar
// `exigirAceite`; o banco repete a recusa (T066, `biblia_aplicar_operacoes`).

/**
 * Trava de código, LIGADA em 2026-12-19. Condição que a mantinha desligada (T064–T066 prontas e verificadas: aviso e aceite, persistência da decisão e
 * bloqueio também no banco) está satisfeita, e Arthur já decidiu a base legal (consentimento específico, B-02). Não há condição pendente dele para a
 * persistência. O que protege o dado é o ACEITE: sem aceite ativo da versão atual do aviso nada é gravado, local, remoto ou sincronizado (guarda de código,
 * ações de servidor e RPCs). O gate de licença NVI/NTLH bloqueia o corpus de texto, não a gravação de marcações/posição/preferência (identificadores, sem texto).
 * Desligar de novo exige trocar esta constante e a migração de `biblia_coleta_liberada()` (par no banco).
 */
export const PERSISTENCIA_PESSOAL_LIBERADA = true;

/** Versão do texto do aviso de finalidade. Mudou o texto, sobe o número e o aceite anterior deixa de valer. */
export const VERSAO_ATUAL_DO_AVISO = 1;

export type DecisaoDeConsentimento = {
  decisao: "aceito" | "recusado" | "retirado";
  versao_do_aviso: number;
  /** ISO 8601 do momento da decisão. */
  em: string;
};

export type MotivoDoAceite = "aceito" | "recurso_desligado" | "nao_decidido" | "recusado" | "retirado" | "aviso_desatualizado" | "invalido";
export type EstadoDoAceite = { aceito: boolean; motivo: MotivoDoAceite };

/** Padrão antes de qualquer decisão: não aceitou. */
export const NAO_ACEITOU: EstadoDoAceite = { aceito: false, motivo: "nao_decidido" };

export type OpcoesDaGuarda = { liberada?: boolean; versaoAtualDoAviso?: number };

/** Interpreta a decisão registrada. Qualquer coisa fora do esperado resulta em "não aceitou". */
export function avaliarAceite(decisao: unknown, opcoes: OpcoesDaGuarda = {}): EstadoDoAceite {
  const liberada = opcoes.liberada ?? PERSISTENCIA_PESSOAL_LIBERADA;
  const versaoAtual = opcoes.versaoAtualDoAviso ?? VERSAO_ATUAL_DO_AVISO;
  if (liberada !== true) return { aceito: false, motivo: "recurso_desligado" };
  if (decisao === null || decisao === undefined) return NAO_ACEITOU;
  if (typeof decisao !== "object") return { aceito: false, motivo: "invalido" };
  const d = decisao as Partial<DecisaoDeConsentimento>;
  if (d.decisao === "recusado") return { aceito: false, motivo: "recusado" };
  if (d.decisao === "retirado") return { aceito: false, motivo: "retirado" };
  if (d.decisao !== "aceito") return { aceito: false, motivo: "invalido" };
  if (!Number.isInteger(d.versao_do_aviso) || typeof d.em !== "string" || Number.isNaN(Date.parse(d.em))) return { aceito: false, motivo: "invalido" };
  if (d.versao_do_aviso !== versaoAtual) return { aceito: false, motivo: "aviso_desatualizado" };
  return { aceito: true, motivo: "aceito" };
}

export const podePersistir = (estado: EstadoDoAceite | null | undefined): boolean => estado?.aceito === true && estado.motivo === "aceito";

export class ColetaNaoLiberada extends Error {
  readonly codigo = "coleta_nao_liberada" as const;
  constructor(public readonly motivo: MotivoDoAceite = "nao_decidido") {
    super("Dados pessoais da Bíblia só são guardados depois do aceite do aviso de finalidade.");
    this.name = "ColetaNaoLiberada";
  }
}

/** Para ações que gravam: lança `ColetaNaoLiberada` (código `coleta_nao_liberada`) sem aceite ativo. Nunca grava nada antes. */
export function exigirAceite(estado: EstadoDoAceite | null | undefined): void {
  if (!podePersistir(estado)) throw new ColetaNaoLiberada(estado?.motivo ?? "nao_decidido");
}

/**
 * Lê o aceite da pessoa logada (RPC `biblia_ler_consentimento`, T065) e repassa a `avaliarAceite`. A trava
 * `PERSISTENCIA_PESSOAL_LIBERADA` continua valendo: desligada, a resposta é "recurso_desligado" SEM consultar o banco. Qualquer erro
 * de leitura resulta em "não aceitou" (fail-closed).
 */
export async function lerAceite(
  // Sem leitor, "não aceitou" (fail-closed). Este arquivo também vai para o navegador, então não importa o servidor: quem lê no servidor usa
  // `lerAceiteDoServidor` (aceite-servidor.ts).
  leitor: () => Promise<{ data: unknown; error: unknown }> = async () => ({ data: null, error: new Error("sem_leitor") }),
  opcoes: OpcoesDaGuarda = {},
): Promise<EstadoDoAceite> {
  if ((opcoes.liberada ?? PERSISTENCIA_PESSOAL_LIBERADA) !== true) return avaliarAceite(null, opcoes);
  try {
    const { data, error } = await leitor();
    return error ? { aceito: false, motivo: "invalido" } : avaliarAceite(data, opcoes);
  } catch {
    return { aceito: false, motivo: "invalido" };
  }
}
