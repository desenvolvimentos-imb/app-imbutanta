// Períodos dos relatórios (feature 020, decisão D3). Tudo em datas `AAAA-MM-DD` do calendário de São Paulo, sem horas: o servidor calcula e o banco
// confere de novo (no máximo 366 dias). Este arquivo é puro (sem acesso a banco), então a tela também o usa para avisar de um período inválido antes de pedir.

export type ChavePeriodo = "este-mes" | "mes-passado" | "ultimos-3-meses" | "personalizado";

export const PERIODOS: readonly { chave: ChavePeriodo; rotulo: string }[] = [
  { chave: "este-mes", rotulo: "Este mês" },
  { chave: "mes-passado", rotulo: "Mês passado" },
  { chave: "ultimos-3-meses", rotulo: "Últimos 3 meses" },
  { chave: "personalizado", rotulo: "Personalizado" },
];

/** O limite do período personalizado (o banco repete o número). */
export const MAX_DIAS_PERIODO = 366;
export const MAX_MESES_PERIODO = 12;

export type Periodo = { de: string; ate: string };
export type ResultadoPeriodo = ({ ok: true } & Periodo) | { ok: false; erro: string };

const FORMATO = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Hoje no calendário de São Paulo, como `AAAA-MM-DD`. */
export function hojeEmSaoPaulo(agora: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit" }).format(agora);
}

/** A data existe no calendário? ("2026-02-30" não). */
export function dataValida(texto: string): boolean {
  const m = FORMATO.exec(texto);
  if (!m) return false;
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  return d.getUTCFullYear() === Number(m[1]) && d.getUTCMonth() === Number(m[2]) - 1 && d.getUTCDate() === Number(m[3]);
}

const dois = (n: number) => String(n).padStart(2, "0");
const texto = (ano: number, mes: number, dia: number) => `${ano}-${dois(mes)}-${dois(dia)}`;
const ultimoDia = (ano: number, mes: number) => new Date(Date.UTC(ano, mes, 0)).getUTCDate();

/** Quantos dias separam duas datas válidas (a segunda menos a primeira). */
export function diasEntre(de: string, ate: string): number {
  const a = FORMATO.exec(de)!;
  const b = FORMATO.exec(ate)!;
  return Math.round((Date.UTC(+b[1], +b[2] - 1, +b[3]) - Date.UTC(+a[1], +a[2] - 1, +a[3])) / 86_400_000);
}

/** O período escolhido vira `de` e `ate` (inclusive). `hoje` entra como parâmetro para o cálculo ser testável. */
export function calcularPeriodo(chave: string, hoje: string, personalizado?: { de?: string; ate?: string }): ResultadoPeriodo {
  const h = FORMATO.exec(hoje);
  if (!h) return { ok: false, erro: "Data de hoje inválida." };
  const ano = Number(h[1]);
  const mes = Number(h[2]);

  if (chave === "este-mes") return { ok: true, de: texto(ano, mes, 1), ate: texto(ano, mes, ultimoDia(ano, mes)) };
  if (chave === "mes-passado") {
    const a = mes === 1 ? ano - 1 : ano;
    const m = mes === 1 ? 12 : mes - 1;
    return { ok: true, de: texto(a, m, 1), ate: texto(a, m, ultimoDia(a, m)) };
  }
  if (chave === "ultimos-3-meses") {
    // O mês atual e os dois anteriores.
    const total = ano * 12 + (mes - 1) - 2;
    const a = Math.floor(total / 12);
    const m = (total % 12) + 1;
    return { ok: true, de: texto(a, m, 1), ate: texto(ano, mes, ultimoDia(ano, mes)) };
  }
  if (chave === "personalizado") return validarPersonalizado(personalizado?.de ?? "", personalizado?.ate ?? "");
  return { ok: false, erro: "Escolha um período válido." };
}

/** Período personalizado: datas existentes, em ordem e com no máximo 12 meses. A mensagem diz o limite. */
export function validarPersonalizado(de: string, ate: string): ResultadoPeriodo {
  if (!dataValida(de) || !dataValida(ate)) return { ok: false, erro: "Escolha a data inicial e a data final." };
  if (de > ate) return { ok: false, erro: "A data inicial precisa ser anterior ou igual à data final." };
  if (diasEntre(de, ate) > MAX_DIAS_PERIODO) return { ok: false, erro: `O período pode ter no máximo ${MAX_MESES_PERIODO} meses.` };
  return { ok: true, de, ate };
}

/** `2026-12-01` → `01/12/2026`, para mostrar na tela. */
export function formatarData(iso: string): string {
  const m = FORMATO.exec(iso);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : iso;
}
