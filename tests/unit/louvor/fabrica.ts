// T015: fábrica de CENÁRIOS FICTÍCIOS para os testes do motor do Louvor.
// Monta o "retrato" do mês (DadosLouvor) e o pedido de geração a partir de descrições curtas, para
// cada teste mostrar só o que importa ("só existe uma baixista e ela já tem 2 participações").
// Nomes são sempre fictícios ("Pessoa 01"); nenhum dado real entra aqui (repositório público).
// Também traz um sorteio de SEMENTE FIXA, usado só nos testes de propriedade: com a mesma semente
// os mesmos cenários são fabricados, então qualquer falha é reproduzível.
import { normalizarNome } from "@/lib/louvor/modelo-escala";
import { regrasPadraoParaMotor } from "@/lib/louvor/regras-padrao";
import type {
  DadosLouvor, EscalaDoMes, Pedido, Regra, RespostaDisponibilidade, RestricaoMes, Sexo, SituacaoEscala, TipoAptidao,
} from "@/lib/louvor/tipos";

export const FUNCOES_DO_MODELO = [
  "Áudio", "Ministro de Louvor", "Vocal", "Vocal 3", "Teclado", "Bateria", "Baixo", "Guitarra", "Violão",
] as const;

/** Domingos de novembro de 2026 (o dia 1 é domingo). */
export const DOMINGOS_NOVEMBRO = ["2026-11-08", "2026-11-15", "2026-11-22", "2026-11-29"];

export type AptidaoFabrica = string | { funcao: string; tipo?: TipoAptidao };

export type PessoaFabrica = {
  nome: string;
  /** Padrão: sexo não informado (null). */
  sexo?: Sexo | null;
  aptidoes?: AptidaoFabrica[];
  /** Datas em que marcou "disponível". Padrão: "todas" as datas da consulta. */
  disponivel?: string[] | "todas";
  /** Datas em que marcou "indisponível" (ganham de `disponivel`). */
  indisponivel?: string[];
  /** Não respondeu nada (nem disponível nem indisponível). */
  semResposta?: boolean;
};

export type RestricaoFabrica =
  | { tipo: "funcao_proibida"; pessoa: string; funcao: string }
  | { tipo: "funcao_em_datas"; pessoa: string; funcao: string; datas: string[] }
  | { tipo: "limite_participacoes"; pessoa: string; limitePreferido: number; limiteMaximo?: number | null };

export type EscalaExistenteFabrica = {
  data: string;
  situacao?: Exclude<SituacaoEscala, "cancelada">;
  vagas: { funcao: string; rotulo?: string; pessoa: string | null }[];
};

export type OpcoesCenario = {
  hoje?: string;
  mes?: string;
  funcoes?: readonly string[];
  pessoas: PessoaFabrica[];
  /** Datas da consulta (padrão: os domingos de novembro de 2026). */
  datas?: string[];
  consultaAberta?: boolean;
  /** Sem consulta nenhuma no mês (a disponibilidade não é avaliada). */
  semConsulta?: boolean;
  grupos?: { nome: string; integrantes: string[] }[];
  dependencias?: [dependente: string, requerida: string][];
  excecoesAcumulo?: [pessoa: string, funcaoA: string, funcaoB: string][];
  restricoes?: RestricaoFabrica[];
  escalasExistentes?: EscalaExistenteFabrica[];
  excecoesDoLider?: { escala: string; pessoa: string; regra: string }[];
  regras?: Regra[];
  evento?: string;
  horario?: string;
  /** Datas do pedido (padrão: todas as da consulta). */
  datasDoPedido?: string[];
  ministros?: { pessoa: string; data?: string | null }[];
};

export type Cenario = {
  dados: DadosLouvor;
  pedido: Pedido;
  idPessoa: (nome: string) => string;
  idFuncao: (nome: string) => string;
  nomeDaPessoa: (id: string) => string;
};

export const idDaPessoa = (nome: string) => `p-${normalizarNome(nome).replace(/\s+/g, "-")}`;
export const idDaFuncao = (nome: string) => `f-${normalizarNome(nome).replace(/\s+/g, "-")}`;

export function criarCenario(o: OpcoesCenario): Cenario {
  const datas = o.datas ?? DOMINGOS_NOVEMBRO;
  const nomes = new Map<string, string>();
  const funcoes = (o.funcoes ?? FUNCOES_DO_MODELO).map((nome) => ({ id: idDaFuncao(nome), nome }));

  const pessoas = o.pessoas.map((p) => {
    nomes.set(idDaPessoa(p.nome), p.nome);
    return {
      id: idDaPessoa(p.nome),
      nome: p.nome,
      sexo: p.sexo ?? null,
      aptidoes: (p.aptidoes ?? []).map((a) => {
        const funcao = typeof a === "string" ? a : a.funcao;
        const tipo: TipoAptidao = typeof a === "string" ? "principal" : (a.tipo ?? "principal");
        return { funcaoId: idDaFuncao(funcao), tipo };
      }),
    };
  });

  const respostasDaData = (data: string): Record<string, RespostaDisponibilidade> => {
    const r: Record<string, RespostaDisponibilidade> = {};
    for (const p of o.pessoas) {
      if (p.semResposta) continue;
      if (p.indisponivel?.includes(data)) {
        r[idDaPessoa(p.nome)] = "indisponivel";
        continue;
      }
      const disponivel = p.disponivel ?? "todas";
      if (disponivel === "todas" || disponivel.includes(data)) r[idDaPessoa(p.nome)] = "disponivel";
    }
    return r;
  };

  const escalas: EscalaDoMes[] = (o.escalasExistentes ?? []).map((e, i) => ({
    id: `escala-existente-${i + 1}`,
    data: e.data,
    situacao: e.situacao ?? "rascunho",
    vagas: e.vagas.map((v, j) => ({
      id: `vaga-${i + 1}-${j + 1}`,
      funcaoId: idDaFuncao(v.funcao),
      rotulo: v.rotulo ?? "",
      pessoaId: v.pessoa === null ? null : idDaPessoa(v.pessoa),
    })),
  }));

  const restricoesMes: RestricaoMes[] = (o.restricoes ?? []).map((r) => {
    if (r.tipo === "funcao_proibida") return { tipo: r.tipo, pessoaId: idDaPessoa(r.pessoa), funcaoId: idDaFuncao(r.funcao) };
    if (r.tipo === "funcao_em_datas") {
      return { tipo: r.tipo, pessoaId: idDaPessoa(r.pessoa), funcaoId: idDaFuncao(r.funcao), datas: r.datas };
    }
    return { tipo: r.tipo, pessoaId: idDaPessoa(r.pessoa), limitePreferido: r.limitePreferido, limiteMaximo: r.limiteMaximo ?? null };
  });

  const dados: DadosLouvor = {
    hoje: o.hoje ?? "2026-11-01",
    mes: o.mes ?? "2026-11-01",
    regras: o.regras ?? regrasPadraoParaMotor(),
    funcoes,
    pessoas,
    grupos: (o.grupos ?? []).map((g, i) => ({
      id: `grupo-${i + 1}`, nome: g.nome, integrantes: g.integrantes.map(idDaPessoa),
    })),
    dependencias: (o.dependencias ?? []).map(([d, r]) => ({ dependenteId: idDaPessoa(d), requeridaId: idDaPessoa(r) })),
    excecoesAcumulo: (o.excecoesAcumulo ?? []).map(([p, a, b]) => {
      const [x, y] = [idDaFuncao(a), idDaFuncao(b)].sort();
      return { pessoaId: idDaPessoa(p), funcaoA: x, funcaoB: y };
    }),
    restricoesMes,
    escalas,
    consultas: o.semConsulta
      ? []
      : [{
          id: "consulta-1",
          titulo: "Escala do mês",
          aberta: o.consultaAberta ?? false,
          datas: datas.map((data) => ({ data, respostas: respostasDaData(data) })),
        }],
    excecoesDoLider: (o.excecoesDoLider ?? []).map((e) => ({
      escalaId: e.escala, pessoaId: idDaPessoa(e.pessoa), regra: e.regra,
    })),
  };

  const pedido: Pedido = {
    consultaId: "consulta-1",
    datas: o.datasDoPedido ?? datas,
    evento: o.evento ?? "Culto",
    horario: o.horario ?? "19:00",
    ministros: (o.ministros ?? []).map((m) => ({ pessoaId: idDaPessoa(m.pessoa), data: m.data ?? null })),
  };

  return {
    dados, pedido,
    idPessoa: idDaPessoa,
    idFuncao: idDaFuncao,
    nomeDaPessoa: (id) => nomes.get(id) ?? id,
  };
}

// ===== Sorteio de semente fixa (só para testes de propriedade e desempenho) =====

export type Sorteio = {
  /** Número em [0, 1). */
  proximo(): number;
  /** Inteiro em [0, n). */
  inteiro(n: number): number;
  /** Inteiro em [min, max]. */
  entre(min: number, max: number): number;
  chance(probabilidade: number): boolean;
  escolher<T>(lista: readonly T[]): T;
  embaralhar<T>(lista: readonly T[]): T[];
};

/** mulberry32: gerador pequeno e determinístico. */
export function criarSorteio(semente: number): Sorteio {
  let estado = semente >>> 0;
  const proximo = () => {
    estado = (estado + 0x6d2b79f5) >>> 0;
    let t = estado;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const inteiro = (n: number) => Math.floor(proximo() * n);
  return {
    proximo,
    inteiro,
    entre: (min, max) => min + inteiro(max - min + 1),
    chance: (p) => proximo() < p,
    escolher: (lista) => lista[inteiro(lista.length)],
    embaralhar: (lista) => {
      const copia = [...lista];
      for (let i = copia.length - 1; i > 0; i--) {
        const j = inteiro(i + 1);
        [copia[i], copia[j]] = [copia[j], copia[i]];
      }
      return copia;
    },
  };
}

export type ParametrosAleatorios = {
  pessoas?: [min: number, max: number];
  datas?: [min: number, max: number];
};

/**
 * Fabrica um cenário FICTÍCIO variado: poucas ou muitas pessoas, datas escassas, sem homem, sem
 * Áudio, famílias, dependências, acúmulos, restrições e escalas já existentes. É o insumo do teste de
 * propriedade ("para qualquer cenário, nenhuma regra obrigatória é violada").
 */
export function cenarioAleatorio(sorteio: Sorteio, p: ParametrosAleatorios = {}): Cenario {
  const quantidade = sorteio.entre(...(p.pessoas ?? [6, 30]));
  const todasDatas = ["2026-11-08", "2026-11-15", "2026-11-22", "2026-11-29", "2026-11-01"];
  const datas = todasDatas.slice(0, sorteio.entre(...(p.datas ?? [1, 4]))).sort();

  // Cada cenário tem "apetite" diferente: pode faltar homem, Áudio ou qualquer função.
  const chanceHomem = sorteio.escolher([0, 0.15, 0.35, 0.5]);
  const instrumentos = ["Teclado", "Bateria", "Baixo", "Guitarra", "Violão"];
  const pessoas: PessoaFabrica[] = [];
  for (let i = 1; i <= quantidade; i++) {
    const sexo: Sexo | null = sorteio.chance(0.05) ? null : sorteio.chance(chanceHomem) ? "masculino" : "feminino";
    const aptidoes: AptidaoFabrica[] = [];
    if (sorteio.chance(0.45)) aptidoes.push({ funcao: "Vocal", tipo: sorteio.chance(0.7) ? "principal" : "secundaria" });
    if (sorteio.chance(0.2)) aptidoes.push("Ministro de Louvor");
    if (sorteio.chance(0.12)) aptidoes.push("Vocal 3");
    if (sorteio.chance(0.3)) aptidoes.push("Áudio");
    if (sorteio.chance(0.45)) aptidoes.push(sorteio.escolher(instrumentos));
    if (sorteio.chance(0.1)) aptidoes.push(sorteio.escolher(instrumentos));
    if (sorteio.chance(0.05)) aptidoes.push("Cajon");
    const nome = `Pessoa ${String(i).padStart(2, "0")}`;
    const disponivel: string[] = [];
    const indisponivel: string[] = [];
    const semResposta = sorteio.chance(0.1);
    for (const d of datas) {
      const x = sorteio.proximo();
      if (x < 0.6) disponivel.push(d);
      else if (x < 0.8) indisponivel.push(d);
    }
    pessoas.push({ nome, sexo, aptidoes, disponivel, indisponivel, semResposta });
  }
  const nomes = pessoas.map((x) => x.nome);

  const grupos: { nome: string; integrantes: string[] }[] = [];
  const livres = sorteio.embaralhar(nomes);
  const quantidadeGrupos = sorteio.entre(0, Math.min(3, Math.floor(quantidade / 4)));
  for (let g = 0; g < quantidadeGrupos; g++) {
    const tamanho = sorteio.entre(2, 3);
    const integrantes = livres.splice(0, tamanho);
    if (integrantes.length >= 2) grupos.push({ nome: `Família ${g + 1}`, integrantes });
  }

  const dependencias: [string, string][] = [];
  if (sorteio.chance(0.5) && quantidade >= 4) {
    const [a, b] = sorteio.embaralhar(nomes);
    dependencias.push([a, b]);
  }

  const excecoes: [string, string, string][] = [];
  if (sorteio.chance(0.4)) {
    const quem = sorteio.escolher(nomes);
    const pessoa = pessoas.find((x) => x.nome === quem)!;
    const aptas = (pessoa.aptidoes as { funcao?: string }[]).map((a) => (typeof a === "string" ? a : a.funcao ?? ""));
    const [f1, f2] = ["Ministro de Louvor", sorteio.escolher(instrumentos)];
    if (!aptas.includes(f1)) pessoa.aptidoes = [...(pessoa.aptidoes ?? []), f1];
    if (!aptas.includes(f2)) pessoa.aptidoes = [...(pessoa.aptidoes ?? []), f2];
    excecoes.push([quem, f1, f2]);
  }

  const restricoes: RestricaoFabrica[] = [];
  if (sorteio.chance(0.4)) {
    restricoes.push({ tipo: "funcao_proibida", pessoa: sorteio.escolher(nomes), funcao: "Ministro de Louvor" });
  }
  if (sorteio.chance(0.3)) {
    restricoes.push({
      tipo: "limite_participacoes", pessoa: sorteio.escolher(nomes),
      limitePreferido: sorteio.entre(0, 2), limiteMaximo: sorteio.chance(0.5) ? sorteio.entre(2, 3) : null,
    });
  }

  // Escalas já existentes fora das datas pedidas (contam participações).
  const escalasExistentes: EscalaExistenteFabrica[] = [];
  const foraDasDatas = todasDatas.filter((d) => !datas.includes(d));
  for (const d of foraDasDatas.slice(0, sorteio.entre(0, 2))) {
    const vagas = sorteio.embaralhar(nomes).slice(0, sorteio.entre(1, 4)).map((n) => ({
      funcao: sorteio.escolher([...FUNCOES_DO_MODELO]), pessoa: n,
    }));
    escalasExistentes.push({ data: d, situacao: sorteio.chance(0.5) ? "publicada" : "rascunho", vagas });
  }

  return criarCenario({ pessoas, datas, grupos, dependencias, excecoesAcumulo: excecoes, restricoes, escalasExistentes,
    funcoes: [...FUNCOES_DO_MODELO, "Cajon"], datasDoPedido: datas });
}
