// Converte o arquivo local de dados (pessoas e funções pelo NOME, para facilitar a escrita e a
// conferência humana) no retrato do motor (identificadores). Formato em
// specs/005-geracao-escalas-louvor/contracts/dados-locais.md. Só roda na máquina de quem tem o
// arquivo: o repositório é público e dados reais nunca entram nele (ADR 0004).
import { z } from "zod";
import { FUNCOES_DO_MODELO_LOUVOR } from "../../src/lib/louvor/modelo-escala";
import { normalizarNome } from "../../src/lib/louvor/modelo-escala";
import { lerRegras } from "../../src/lib/louvor/regras";
import { regrasPadraoParaMotor } from "../../src/lib/louvor/regras-padrao";
import type {
  ConsultaDoMes, DadosLouvor, EscalaDoMes, Pedido, RestricaoMes,
} from "../../src/lib/louvor/tipos";

/** Erro de formato do arquivo, com mensagem clara para quem o escreveu. */
export class ErroArquivoLocal extends Error {
  constructor(mensagem: string) {
    super(mensagem);
    this.name = "ErroArquivoLocal";
  }
}

const data = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "data no formato AAAA-MM-DD");
const nome = z.string().min(1);

const esquema = z.strictObject({
  mes: z.string().regex(/^\d{4}-\d{2}$/, "mês no formato AAAA-MM"),
  hoje: data.optional(),
  funcoes: z.array(nome).optional(),
  regras: z.array(z.unknown()).optional(),
  pessoas: z.array(z.strictObject({
    nome,
    sexo: z.enum(["masculino", "feminino"]).nullable().optional(),
    aptidoes: z.array(z.strictObject({ funcao: nome, tipo: z.enum(["principal", "secundaria"]).default("principal") })).default([]),
  })),
  grupos: z.array(z.strictObject({ nome, integrantes: z.array(nome) })).default([]),
  dependencias: z.array(z.strictObject({ dependente: nome, requerida: nome })).default([]),
  excecoesAcumulo: z.array(z.strictObject({ pessoa: nome, funcoes: z.tuple([nome, nome]) })).default([]),
  consultas: z.array(z.strictObject({
    titulo: z.string().default("Consulta"),
    aberta: z.boolean().default(false),
    datas: z.array(z.strictObject({ data, respostas: z.record(nome, z.enum(["disponivel", "indisponivel"])).default({}) })),
  })).default([]),
  escalasExistentes: z.array(z.strictObject({
    data,
    situacao: z.enum(["rascunho", "publicada"]).default("rascunho"),
    vagas: z.array(z.strictObject({ funcao: nome, rotulo: z.string().default(""), pessoa: nome.nullable() })),
  })).default([]),
  restricoesMes: z.array(z.discriminatedUnion("tipo", [
    z.strictObject({ tipo: z.literal("funcao_proibida"), pessoa: nome, funcao: nome }),
    z.strictObject({ tipo: z.literal("funcao_em_datas"), pessoa: nome, funcao: nome, datas: z.array(data).min(1) }),
    z.strictObject({
      tipo: z.literal("limite_participacoes"), pessoa: nome,
      limitePreferido: z.number().int().min(0), limiteMaximo: z.number().int().min(0).nullable().optional(),
    }),
  ])).default([]),
  excecoesDoLider: z.array(z.strictObject({ data, pessoa: nome, regra: nome })).default([]),
  pedido: z.strictObject({
    datas: z.array(data).min(1),
    evento: z.string().default("Culto"),
    horario: z.string().regex(/^\d{2}:\d{2}$/).default("19:00"),
    ministros: z.array(z.strictObject({ pessoa: nome, data: data.nullable().default(null) })).default([]),
  }),
});

export type ArquivoLocal = z.infer<typeof esquema>;

export function lerArquivoLocal(bruto: unknown): ArquivoLocal {
  const r = esquema.safeParse(bruto);
  if (!r.success) {
    const problema = r.error.issues[0];
    throw new ErroArquivoLocal(`Arquivo com formato inválido em "${problema.path.join(".")}": ${problema.message}.`);
  }
  return r.data;
}

const slug = (texto: string) => normalizarNome(texto).replace(/\s+/g, "-");
export const idDePessoa = (n: string) => `p-${slug(n)}`;
export const idDeFuncao = (n: string) => `f-${slug(n)}`;

export type ArquivoConvertido = { dados: DadosLouvor; pedido: Pedido };

/** Converte o arquivo no retrato do motor e no pedido de geração. */
export function arquivoParaRetrato(arquivo: ArquivoLocal): ArquivoConvertido {
  // Pessoas
  const pessoasPorChave = new Map<string, string>();
  for (const p of arquivo.pessoas) {
    const chave = slug(p.nome);
    if (pessoasPorChave.has(chave)) throw new ErroArquivoLocal(`Há duas pessoas com o mesmo nome: "${p.nome}".`);
    pessoasPorChave.set(chave, p.nome);
  }
  const pessoaId = (n: string, onde: string) => {
    if (!pessoasPorChave.has(slug(n))) throw new ErroArquivoLocal(`Pessoa desconhecida em ${onde}: "${n}".`);
    return idDePessoa(n);
  };

  // Funções: as do arquivo, ou as do modelo mais as citadas nas aptidões (como o Cajon).
  const nomesDeFuncao = new Map<string, string>();
  const adicionar = (n: string) => { if (!nomesDeFuncao.has(slug(n))) nomesDeFuncao.set(slug(n), n); };
  (arquivo.funcoes ?? FUNCOES_DO_MODELO_LOUVOR).forEach(adicionar);
  if (!arquivo.funcoes) arquivo.pessoas.forEach((p) => p.aptidoes.forEach((a) => adicionar(a.funcao)));
  const funcaoId = (n: string, onde: string) => {
    if (!nomesDeFuncao.has(slug(n))) throw new ErroArquivoLocal(`Função inexistente em ${onde}: "${n}".`);
    return idDeFuncao(nomesDeFuncao.get(slug(n))!);
  };

  const mes = `${arquivo.mes}-01`;
  const noMes = (d: string, onde: string) => {
    if (!d.startsWith(arquivo.mes)) throw new ErroArquivoLocal(`Data fora do mês ${arquivo.mes} em ${onde}: ${d}.`);
    return d;
  };

  const consultas: ConsultaDoMes[] = arquivo.consultas.map((c, i) => ({
    id: `consulta-${i + 1}`, titulo: c.titulo, aberta: c.aberta,
    datas: c.datas.map((d) => ({
      data: noMes(d.data, "consultas"),
      respostas: Object.fromEntries(Object.entries(d.respostas).map(([n, r]) => [pessoaId(n, "respostas da consulta"), r])),
    })),
  }));

  const escalas: EscalaDoMes[] = arquivo.escalasExistentes.map((e, i) => ({
    id: `existente-${i + 1}`, data: noMes(e.data, "escalasExistentes"), situacao: e.situacao,
    vagas: e.vagas.map((v) => ({
      funcaoId: funcaoId(v.funcao, "escalasExistentes"), rotulo: v.rotulo,
      pessoaId: v.pessoa === null ? null : pessoaId(v.pessoa, "escalasExistentes"),
    })),
  }));

  const restricoesMes: RestricaoMes[] = arquivo.restricoesMes.map((r) => {
    if (r.tipo === "funcao_proibida") return { tipo: r.tipo, pessoaId: pessoaId(r.pessoa, "restricoesMes"), funcaoId: funcaoId(r.funcao, "restricoesMes") };
    if (r.tipo === "funcao_em_datas") {
      return { tipo: r.tipo, pessoaId: pessoaId(r.pessoa, "restricoesMes"), funcaoId: funcaoId(r.funcao, "restricoesMes"), datas: r.datas.map((d) => noMes(d, "restricoesMes")) };
    }
    return { tipo: r.tipo, pessoaId: pessoaId(r.pessoa, "restricoesMes"), limitePreferido: r.limitePreferido, limiteMaximo: r.limiteMaximo ?? null };
  });

  const dados: DadosLouvor = {
    hoje: arquivo.hoje ?? mes,
    mes,
    regras: arquivo.regras ? lerRegras(arquivo.regras) : regrasPadraoParaMotor(),
    funcoes: [...nomesDeFuncao.values()].map((n) => ({ id: idDeFuncao(n), nome: n })),
    pessoas: arquivo.pessoas.map((p) => ({
      id: idDePessoa(p.nome), nome: p.nome, sexo: p.sexo ?? null,
      aptidoes: p.aptidoes.map((a) => ({ funcaoId: funcaoId(a.funcao, `aptidões de "${p.nome}"`), tipo: a.tipo })),
    })),
    grupos: arquivo.grupos.map((g, i) => ({
      id: `grupo-${i + 1}`, nome: g.nome, integrantes: g.integrantes.map((n) => pessoaId(n, "grupos")),
    })),
    dependencias: arquivo.dependencias.map((d) => ({ dependenteId: pessoaId(d.dependente, "dependencias"), requeridaId: pessoaId(d.requerida, "dependencias") })),
    excecoesAcumulo: arquivo.excecoesAcumulo.map((e) => {
      const [a, b] = [funcaoId(e.funcoes[0], "excecoesAcumulo"), funcaoId(e.funcoes[1], "excecoesAcumulo")].sort();
      return { pessoaId: pessoaId(e.pessoa, "excecoesAcumulo"), funcaoA: a, funcaoB: b };
    }),
    restricoesMes, escalas, consultas,
    excecoesDoLider: arquivo.excecoesDoLider.map((x) => {
      const escala = escalas.find((e) => e.data === x.data);
      if (!escala) throw new ErroArquivoLocal(`Exceção do líder em ${x.data}, mas não há escala existente nessa data.`);
      return { escalaId: escala.id, pessoaId: pessoaId(x.pessoa, "excecoesDoLider"), regra: x.regra };
    }),
  };

  // O pedido usa a consulta que contém todas as datas pedidas.
  const datasPedidas = arquivo.pedido.datas.map((d) => noMes(d, "pedido"));
  const consulta = consultas.find((c) => datasPedidas.every((d) => c.datas.some((x) => x.data === d)));
  if (!consulta) throw new ErroArquivoLocal("Nenhuma consulta contém todas as datas do pedido.");
  const pedido: Pedido = {
    consultaId: consulta.id, datas: datasPedidas, evento: arquivo.pedido.evento, horario: arquivo.pedido.horario,
    ministros: arquivo.pedido.ministros.map((m) => ({ pessoaId: pessoaId(m.pessoa, "pedido.ministros"), data: m.data })),
  };
  return { dados, pedido };
}
