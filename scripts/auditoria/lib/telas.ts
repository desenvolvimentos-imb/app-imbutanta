// As telas medidas e a conversão de visitas em medições (feature 009; contrato de medições, item 2).
// Só lógica pura: abrir o navegador e subir o servidor fica no `medir-telas.ts`.
import type { ResumoDeChamadas } from "./chamadas";
import { medicaoDeRepeticoes, medicaoExata, type Medicao } from "./medicao";

export type Ator = "visitante" | "membro" | "lider" | "admin";
export type Estado = "fria" | "quente";

export type DefinicaoDeTela = {
  /** Identificador na medição: `tela.<id>.<estado>.<métrica>`. */
  id: string;
  rota: string;
  ator: Ator;
  /** Só `entrada` e `publica` existem sem login, então só elas podem ser medidas em produção. */
  producao: boolean;
};

// Ministério Louvor do seed (identificador fixo em `supabase/seed.sql`).
const LOUVOR = "22222222-2222-2222-2222-222222222201";

export const TELAS: readonly DefinicaoDeTela[] = [
  { id: "inicio", rota: "/inicio", ator: "membro", producao: false },
  { id: "inicio-admin", rota: "/inicio", ator: "admin", producao: false },
  { id: "escalas", rota: "/minhas-escalas", ator: "membro", producao: false },
  { id: "escalas-lider", rota: `/ministerios/${LOUVOR}/escalas`, ator: "lider", producao: false },
  { id: "disponibilidade", rota: "/disponibilidade", ator: "membro", producao: false },
  { id: "louvor", rota: `/ministerios/${LOUVOR}/louvor`, ator: "lider", producao: false },
  { id: "informativos", rota: "/informativos", ator: "membro", producao: false },
  { id: "publica", rota: "/informativos-publicos", ator: "visitante", producao: true },
  { id: "entrada", rota: "/entrar", ator: "visitante", producao: true },
];

/** Contas do seed local (as senhas são públicas e valem só no Supabase local). `massa010` é uma pessoa da massa fictícia, em 3 ministérios. */
export const CONTAS: Record<Exclude<Ator, "visitante">, { email: string; senha: string }> = {
  membro: { email: "massa010@teste.local", senha: "Senha1234" },
  lider: { email: "lider@teste.local", senha: "Senha1234" },
  admin: { email: "admin@teste.local", senha: "Senha1234" },
};

export type Visita = {
  ttfb: number;
  fcp: number | null;
  lcp: number | null;
  carga: number;
  requisicoes: number;
  bytes: number;
  bytesJs: number;
  /** Ausente em produção (não há registrador no servidor lá). */
  chamadas?: ResumoDeChamadas;
};

/**
 * `prefixo` separa o que foi medido fora do computador (`producao.tela`, `preview.tela`) do local (`tela`): sem isso,
 * `tela.entrada.fria.ttfb` de produção substituiria o do servidor local ao gravar, porque o `id` é a chave.
 */
export type OpcoesDeMedicao = { ambiente: string; minimo?: number; prefixo?: string };

/**
 * Contagens (requisições, chamadas ao banco) que deram o MESMO valor em todas as visitas são exatas e
 * dispensam faixa. Se variaram entre visitas, deixam de ser exatas e passam a valer mediana e faixa,
 * como qualquer tempo.
 */
function contagem(base: Omit<Medicao, "valor" | "repeticoes" | "exata" | "faixa">, valores: number[], minimo?: number): Medicao {
  return new Set(valores).size === 1 ? medicaoExata(base, valores[0]) : medicaoDeRepeticoes(base, valores, minimo);
}

/** Todas as medições de uma tela em um estado, a partir das visitas. */
export function medicoesDeTela(tela: string, estado: Estado, visitas: readonly Visita[], opcoes: OpcoesDeMedicao): Medicao[] {
  const { ambiente, minimo, prefixo = "tela" } = opcoes;
  const base = (metrica: string, unidade: string) => ({ id: `${prefixo}.${tela}.${estado}.${metrica}`, area: "desempenho", unidade, ambiente });
  const tempo = (metrica: string, unidade: string, valores: (number | null)[]) => {
    const validos = valores.filter((v): v is number => v !== null);
    return medicaoDeRepeticoes(base(metrica, unidade), validos, minimo);
  };

  const medicoes: Medicao[] = [
    tempo("ttfb", "ms", visitas.map((v) => v.ttfb)),
    tempo("fcp", "ms", visitas.map((v) => v.fcp)),
    tempo("lcp", "ms", visitas.map((v) => v.lcp)),
    tempo("carga", "ms", visitas.map((v) => v.carga)),
    contagem(base("requisicoes", "requisições"), visitas.map((v) => v.requisicoes), minimo),
    tempo("bytes", "bytes", visitas.map((v) => v.bytes)),
    tempo("bytesJs", "bytes", visitas.map((v) => v.bytesJs)),
  ];

  const comChamadas = visitas.filter((v): v is Visita & { chamadas: ResumoDeChamadas } => v.chamadas !== undefined);
  if (comChamadas.length > 0) {
    for (const campo of ["total", "auth", "tabelas", "funcoes", "sequenciais", "repetidas"] as const) {
      medicoes.push(contagem(base(`chamadas.${campo}`, "chamadas"), comChamadas.map((v) => v.chamadas[campo]), minimo));
    }
  }
  return medicoes;
}

/** Gira a ordem das telas a cada partida do servidor, para a 1ª tela não pagar sozinha o custo do servidor recém-iniciado. */
export function ordemDaPartida<T>(telas: readonly T[], partida: number): T[] {
  if (telas.length === 0) return [];
  const deslocamento = partida % telas.length;
  return [...telas.slice(deslocamento), ...telas.slice(0, deslocamento)];
}
