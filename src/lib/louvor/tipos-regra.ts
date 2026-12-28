// CATÁLOGO ÚNICO DOS TIPOS DE REGRA do Louvor (006, research.md decisão 2).
//
// É o único lugar que diz o que o app sabe fazer com cada tipo de regra. Dele saem: o formulário (campos
// em português com ajuda), a validação dos parâmetros, o texto em português da regra, as diferenças
// entre versões, o aviso de consequência ao afrouxar uma obrigatória e o prompt para a IA externa. Como
// tudo sai da mesma descrição, o texto mostrado ao líder sempre corresponde ao que o motor executa.
//
// Para acrescentar um TIPO novo (exige desenvolvimento): descreva-o aqui, ensine o motor a executá-lo
// (`regras.ts`, `gerar.ts`, `verificar.ts`) e escreva os testes. O líder não cria tipos.
//
// Este arquivo não importa `regras.ts` (que importa este), para não haver ciclo.
import { z } from "zod";
import type { ClassificacaoRegra, Regra, RegraDoConjunto, TipoRegra } from "./tipos";

// ===== Termos da ordem de prioridade em caso de conflito =====

/** Termos do custo, em ordem de prioridade (as obrigatórias vêm antes de tudo, sempre). */
export const TERMOS_DA_ORDEM = [
  "vagas_principais",
  "audio_minimo",
  "limite_e_equilibrio",
  "audio_segunda_vaga",
  "afinidade_familiar",
] as const;
export type TermoDaOrdem = (typeof TERMOS_DA_ORDEM)[number];

export const NOME_DO_TERMO: Record<TermoDaOrdem, string> = {
  vagas_principais: "o preenchimento das vagas principais",
  audio_minimo: "ao menos uma pessoa no Áudio",
  limite_e_equilibrio: "o limite de participações e o equilíbrio",
  audio_segunda_vaga: "a segunda vaga de Áudio",
  afinidade_familiar: "a afinidade familiar",
};

// ===== Limites numéricos (única fonte) =====

const LIMITE_DE_PARTICIPACOES = { minimo: 0, maximo: 10 };
const POR_SEXO = { minimo: 0, maximo: 3 };
const VAGAS_POR_CULTO = { minimo: 1, maximo: 3 };
const AUDIO_DESEJADO = { minimo: 1, maximo: 5 };
const AUDIO_MINIMO = { minimo: 0, maximo: 5 };

// ===== Esquemas Zod dos parâmetros (estritos: campo desconhecido é recusado) =====

const texto = z.string().min(1);
const inteiroEntre = ({ minimo, maximo }: { minimo: number; maximo: number }) => z.number().int().min(minimo).max(maximo);
const OPCOES_DE_ULTRAPASSAR = z.enum(["vaga_principal", "audio_minimo"]);

export const esquemaElegibilidade = z.strictObject({
  somente_resposta: z.literal("disponivel"),
  exigir_participante_ativo: z.literal(true),
  exigir_aptidao: z.literal(true),
});

export const esquemaComposicao = z.strictObject({
  vagas: z.array(texto).min(2),
  feminino: inteiroEntre(POR_SEXO),
  masculino: inteiroEntre(POR_SEXO),
  funcao_excluida: texto,
});

// `vaga_opcional` e `pode_ultrapassar_para` são da 006. Os PADRÕES reproduzem o comportamento da 005 (o único
// limite por função era o do Vocal 3, com a vaga opcional), então as regras já gravadas continuam válidas.
export const esquemaLimiteFuncao = z.strictObject({
  escopo: z.literal("funcao"),
  funcao: texto,
  maximo_por_mes: inteiroEntre(LIMITE_DE_PARTICIPACOES),
  nao_ocupa_vagas: z.array(texto),
  completa_composicao: z.literal(false),
  vaga_opcional: z.boolean().default(true),
  pode_ultrapassar_para: z.array(OPCOES_DE_ULTRAPASSAR).default([]),
});

export const esquemaLimitePessoa = z.strictObject({
  escopo: z.literal("pessoa"),
  preferido: inteiroEntre(LIMITE_DE_PARTICIPACOES),
  pode_ultrapassar_para: z.array(OPCOES_DE_ULTRAPASSAR),
});

export const esquemaAcumulo = z.strictObject({
  maximo_vagas_por_culto: inteiroEntre(VAGAS_POR_CULTO),
  conta_uma_participacao: z.literal(true),
});

export const esquemaDependencia = z.strictObject({ mesmo_culto: z.literal(true) });
export const esquemaAfinidade = z.strictObject({ mesmo_culto: z.literal(true) });

export const esquemaPrioridade = z.discriminatedUnion("variante", [
  z.strictObject({ variante: z.literal("equilibrio"), funcao_sem_igualar: texto }),
  z.strictObject({
    variante: z.literal("audio"),
    funcao: texto,
    desejado: inteiroEntre(AUDIO_DESEJADO),
    minimo: inteiroEntre(AUDIO_MINIMO),
    nao_ultrapassar_limite_para_segunda: z.boolean(),
  }),
  z.strictObject({ variante: z.literal("instrumento_antes_audio"), funcao_audio: texto }),
  z.strictObject({ variante: z.literal("dependente_no_audio"), funcao: texto }),
  z.strictObject({
    variante: z.literal("ordem_de_conflito"),
    ordem: z.tuple([z.literal("obrigatorias")]).rest(z.enum(TERMOS_DA_ORDEM)),
  }),
]);

export const esquemaPorTipo: Record<TipoRegra, z.ZodType> = {
  elegibilidade: esquemaElegibilidade,
  composicao_sexo: esquemaComposicao,
  limite_participacoes: z.union([esquemaLimiteFuncao, esquemaLimitePessoa]),
  excecao_acumulo: esquemaAcumulo,
  dependencia_pessoas: esquemaDependencia,
  afinidade_familiar: esquemaAfinidade,
  prioridade_preenchimento: esquemaPrioridade,
};

// ===== Tipos do catálogo =====

export type ChaveDeRegra =
  | "elegibilidade"
  | "composicao_sexo"
  | "excecao_acumulo"
  | "dependencia_pessoas"
  | "afinidade_familiar"
  | "limite_participacoes/funcao"
  | "limite_participacoes/pessoa"
  | "prioridade_preenchimento/equilibrio"
  | "prioridade_preenchimento/audio"
  | "prioridade_preenchimento/instrumento_antes_audio"
  | "prioridade_preenchimento/dependente_no_audio"
  | "prioridade_preenchimento/ordem_de_conflito";

export type TipoDeCampo = "inteiro" | "sim_nao" | "funcao" | "lista_de_vagas" | "lista_de_opcoes" | "ordem_de_termos";

export type CampoDeRegra = {
  /** Nome do parâmetro (nunca mostrado ao líder). */
  nome: string;
  /** Rótulo em português: "Máximo de participações por mês". */
  rotulo: string;
  /** Explicação em português. */
  ajuda: string;
  tipo: TipoDeCampo;
  minimo?: number;
  maximo?: number;
  opcoes?: { valor: string; rotulo: string }[];
  /**
   * Só aparece (e só vale) para estas classificações; sem o atributo, vale para todas. Fora delas o
   * campo é ESCONDIDO, ignorado na validação e normalizado ao `padrao` ao salvar e exportar, para que
   * trocar a classificação nunca deixe um parâmetro "fantasma" que o motor ignora.
   */
  visivelQuando?: ClassificacaoRegra[];
  /** Valor assumido quando o campo está oculto ou ausente. */
  padrao: unknown;
};

export type DescritorDeRegra = {
  chave: ChaveDeRegra;
  tipo: TipoRegra;
  titulo: string;
  explicacao: string;
  classificacoesPermitidas: ClassificacaoRegra[];
  /** Regra sem a qual a geração não funciona: parâmetros ajustáveis, mas nunca desativada. */
  essencial: { motivo: string } | null;
  /** Só o limite por função admite mais de uma regra por ministério. */
  admiteVarias: boolean;
  prefixoDeCodigo: string;
  /** Parâmetros que o líder edita. */
  campos: CampoDeRegra[];
  /** Parâmetros fixos do tipo (literais do esquema), que o líder não vê. */
  fixos: Record<string, unknown>;
  /**
   * Parâmetros gravados nas regras existentes que NÃO mudam a geração (036): saíram da tela, mas continuam
   * aceitos e preservados como estão, para as versões já publicadas seguirem válidas. O valor é o padrão.
   */
  semEfeito?: Record<string, unknown>;
  /** A regra inteira não muda nada na geração (036): não aparece na tela nem em "Nova regra", só é preservada. */
  foraDaTela?: true;
  esquema: z.ZodType;
  /** Parâmetros de um exemplo completo (usado no prompt e como valores iniciais). */
  exemplo: Record<string, unknown>;
  descrever(parametros: Record<string, unknown>, classificacao: ClassificacaoRegra): string;
  /** Consequência em linguagem simples ao afrouxar uma obrigatória, ou null. Ver `afrouxamento`. */
  afrouxa(antes: RegraDoConjunto, depois: RegraDoConjunto): string | null;
};

// ===== Utilidades de texto =====

const EXTENSO_FEMININO = ["zero", "uma", "duas", "três", "quatro", "cinco", "seis", "sete", "oito", "nove", "dez"];
const EXTENSO_MASCULINO = ["zero", "um", "dois", "três", "quatro", "cinco", "seis", "sete", "oito", "nove", "dez"];

/** "2" vira "duas" (ou "dois"); acima de dez, os próprios dígitos. */
export function extenso(n: number, genero: "f" | "m"): string {
  const lista = genero === "f" ? EXTENSO_FEMININO : EXTENSO_MASCULINO;
  return lista[n] ?? String(n);
}

export function listaEmTexto(itens: string[]): string {
  if (itens.length <= 1) return itens.join("");
  return `${itens.slice(0, -1).join(", ")} e ${itens[itens.length - 1]}`;
}

const num = (v: unknown, padrao = 0): number => (typeof v === "number" ? v : padrao);
const lista = (v: unknown): string[] => (Array.isArray(v) ? v.map(String) : []);
const textoDe = (v: unknown, padrao = ""): string => (typeof v === "string" ? v : padrao);

const OPCOES_ULTRAPASSAR = [
  { valor: "vaga_principal", rotulo: "Preencher vagas principais" },
  { valor: "audio_minimo", rotulo: "Garantir ao menos uma pessoa no Áudio" },
];
const TEXTO_ULTRAPASSAR: Record<string, string> = {
  vaga_principal: "preencher vagas principais",
  audio_minimo: "garantir ao menos uma pessoa no Áudio",
};

const AMBAS: ClassificacaoRegra[] = ["obrigatoria", "preferencia"];

// ===== Descritores =====

const AFROUXAR_OBRIGATORIA_PARA_PREFERENCIA = (antes: RegraDoConjunto, depois: RegraDoConjunto) =>
  antes.classificacao === "obrigatoria" && depois.classificacao === "preferencia";
const DESATIVOU_OBRIGATORIA = (antes: RegraDoConjunto, depois: RegraDoConjunto) =>
  antes.classificacao === "obrigatoria" && antes.ativa && !depois.ativa;

/** Esqueleto comum de "afrouxa": desativar ou virar preferência afrouxam; senão, olha os parâmetros. */
function afrouxamento(
  textos: { desativar: (antes: RegraDoConjunto) => string; preferencia: (antes: RegraDoConjunto) => string },
  parametros: (antes: RegraDoConjunto, depois: RegraDoConjunto) => string | null,
) {
  return (antes: RegraDoConjunto, depois: RegraDoConjunto): string | null => {
    if (antes.classificacao !== "obrigatoria") return null;
    if (DESATIVOU_OBRIGATORIA(antes, depois)) return textos.desativar(antes);
    if (!depois.ativa) return null;
    if (AFROUXAR_OBRIGATORIA_PARA_PREFERENCIA(antes, depois)) return textos.preferencia(antes);
    return parametros(antes, depois);
  };
}

const semParametrosFrouxos = () => null;

export const CATALOGO: readonly DescritorDeRegra[] = [
  // ---------- Elegibilidade ----------
  {
    chave: "elegibilidade", tipo: "elegibilidade",
    titulo: "Quem pode ser escalada",
    explicacao: "Só é escalada a pessoa que marcou “disponível”, é participante ativa do ministério e tem aptidão para a função da vaga. Quem tem a função como principal vem primeiro.",
    classificacoesPermitidas: ["obrigatoria"],
    essencial: { motivo: "Sem ela a geração não saberia quem pode ser escalada: só entra quem marcou “disponível”, é participante ativa e tem aptidão." },
    admiteVarias: false, prefixoDeCodigo: "elegibilidade", campos: [],
    fixos: { somente_resposta: "disponivel", exigir_participante_ativo: true, exigir_aptidao: true },
    esquema: esquemaElegibilidade,
    exemplo: { somente_resposta: "disponivel", exigir_participante_ativo: true, exigir_aptidao: true },
    descrever: () => "Só é escalada a pessoa que marcou “disponível” na data, que é participante ativa do ministério e que tem aptidão para a função da vaga. Quem tem a função como principal vem sempre primeiro; quem a tem como secundária só entra quando ninguém da principal puder ocupar a vaga sem passar do limite de participações. “Sem resposta” e “indisponível” não tornam ninguém elegível.",
    afrouxa: semParametrosFrouxos,
  },
  // ---------- Composição por sexo ----------
  {
    chave: "composicao_sexo", tipo: "composicao_sexo",
    titulo: "Composição vocal por sexo",
    explicacao: "Define quantas mulheres e quantos homens formam o grupo de vagas vocais de cada escala.",
    classificacoesPermitidas: ["obrigatoria"],
    essencial: { motivo: "A geração monta o grupo vocal sempre com essa composição; sem ela não haveria como conferir as escalas." },
    admiteVarias: false, prefixoDeCodigo: "composicao_vocal",
    campos: [
      { nome: "vagas", rotulo: "Vagas do grupo vocal", ajuda: "As vagas da escala que formam o grupo vocal (precisam ser pelo menos duas).", tipo: "lista_de_vagas", padrao: ["Ministro de Louvor", "Vocal 1", "Vocal 2"] },
      { nome: "feminino", rotulo: "Vocais femininos", ajuda: "Quantas mulheres o grupo deve ter.", tipo: "inteiro", ...POR_SEXO, padrao: 2 },
      { nome: "masculino", rotulo: "Vocais masculinos", ajuda: "Quantos homens o grupo deve ter. A soma com os femininos deve ser igual ao número de vagas.", tipo: "inteiro", ...POR_SEXO, padrao: 1 },
    ],
    // Quem não ocupa as vagas do grupo é definido no limite por função ("Vagas que não ocupa").
    semEfeito: { funcao_excluida: "Vocal 3" },
    fixos: {}, esquema: esquemaComposicao,
    exemplo: { vagas: ["Ministro de Louvor", "Vocal 1", "Vocal 2"], feminino: 2, masculino: 1, funcao_excluida: "Vocal 3" },
    descrever: (p) => {
      const feminino = num(p.feminino);
      const masculino = num(p.masculino);
      return `${listaEmTexto(lista(p.vagas))} formam sempre ${extenso(feminino, "m")} ${feminino === 1 ? "vocal feminino" : "vocais femininos"} e ${extenso(masculino, "m")} ${masculino === 1 ? "masculino" : "masculinos"}. Se não for possível, a composição não é apresentada como válida e a limitação é registrada.`;
    },
    afrouxa: afrouxamento(
      { desativar: () => "Com esta mudança, a geração deixará de exigir a composição vocal.", preferencia: () => "Com esta mudança, a geração poderá montar o grupo vocal sem respeitar a composição por sexo." },
      (antes, depois) => (num(depois.parametros.feminino) < num(antes.parametros.feminino) || num(depois.parametros.masculino) < num(antes.parametros.masculino)
        ? "Com esta mudança, a geração passará a exigir menos vozes de um dos sexos no grupo vocal." : null),
    ),
  },
  // ---------- Uma função por culto ----------
  {
    chave: "excecao_acumulo", tipo: "excecao_acumulo",
    titulo: "Vagas por pessoa em cada culto",
    explicacao: "Quantas vagas a mesma pessoa pode ocupar no mesmo culto, salvo as exceções de acúmulo cadastradas.",
    classificacoesPermitidas: ["obrigatoria"],
    essencial: { motivo: "A geração precisa saber quantas vagas, no máximo, uma mesma pessoa pode ocupar no mesmo culto." },
    admiteVarias: false, prefixoDeCodigo: "uma_funcao_por_culto",
    campos: [
      { nome: "maximo_vagas_por_culto", rotulo: "Máximo de vagas por pessoa em cada culto", ajuda: "Normalmente 1. As exceções de acúmulo cadastradas permitem uma vaga a mais para o par de funções autorizado.", tipo: "inteiro", ...VAGAS_POR_CULTO, padrao: 1 },
    ],
    fixos: { conta_uma_participacao: true }, esquema: esquemaAcumulo,
    exemplo: { maximo_vagas_por_culto: 1, conta_uma_participacao: true },
    descrever: (p) => {
      const n = num(p.maximo_vagas_por_culto, 1);
      return `Cada pessoa ocupa no máximo ${extenso(n, "f")} ${n === 1 ? "vaga" : "vagas"} por culto, salvo as exceções de acúmulo cadastradas; quando a exceção é usada, a pessoa conta uma única participação.`;
    },
    afrouxa: afrouxamento(
      { desativar: () => "Com esta mudança, a geração poderá escalar a mesma pessoa em várias vagas no mesmo culto.", preferencia: () => "Com esta mudança, a geração poderá escalar a mesma pessoa em várias vagas no mesmo culto." },
      (antes, depois) => (num(depois.parametros.maximo_vagas_por_culto, 1) > num(antes.parametros.maximo_vagas_por_culto, 1)
        ? "Com esta mudança, a geração poderá escalar a mesma pessoa em duas vagas ou mais no mesmo culto." : null),
    ),
  },
  // ---------- Dependência entre pessoas ----------
  {
    chave: "dependencia_pessoas", tipo: "dependencia_pessoas",
    titulo: "Dependência entre pessoas",
    explicacao: "A pessoa dependente só é escalada quando a pessoa da qual ela depende também estiver escalada no mesmo culto. As dependências são cadastradas na tela de cadastros de apoio.",
    classificacoesPermitidas: ["obrigatoria"],
    essencial: { motivo: "As dependências cadastradas precisam sempre ser respeitadas pela geração e pela conferência." },
    admiteVarias: false, prefixoDeCodigo: "dependencia_pessoas", campos: [],
    fixos: { mesmo_culto: true }, esquema: esquemaDependencia, exemplo: { mesmo_culto: true },
    descrever: () => "A pessoa dependente só é escalada quando a pessoa da qual ela depende também estiver escalada no mesmo culto.",
    afrouxa: semParametrosFrouxos,
  },
  // ---------- Afinidade familiar ----------
  {
    chave: "afinidade_familiar", tipo: "afinidade_familiar",
    titulo: "Afinidade familiar",
    explicacao: "Escalar juntos, no mesmo culto, os integrantes de um grupo familiar. Os grupos são cadastrados na tela de cadastros de apoio.",
    classificacoesPermitidas: ["preferencia"], essencial: null,
    admiteVarias: false, prefixoDeCodigo: "afinidade_familiar", campos: [],
    fixos: { mesmo_culto: true }, esquema: esquemaAfinidade, exemplo: { mesmo_culto: true },
    descrever: () => "Escalar juntos, no mesmo culto, os integrantes de um grupo familiar quando estiverem disponíveis na mesma data e houver funções compatíveis para todos. É permitido separá-los quando só um estiver disponível, quando não houver função adequada para outro ou quando a aplicação prejudicar o equilíbrio de participações; o motivo é sempre registrado.",
    afrouxa: semParametrosFrouxos,
  },
  // ---------- Limite de participações por função ----------
  {
    chave: "limite_participacoes/funcao", tipo: "limite_participacoes",
    titulo: "Limite de participações por função",
    explicacao: "Limita quantas vezes por mês é escalada a pessoa que tem uma função cadastrada (por exemplo, quem é de Vocal 3). Pode haver um limite para cada função.",
    classificacoesPermitidas: AMBAS, essencial: null,
    admiteVarias: true, prefixoDeCodigo: "limite_funcao",
    campos: [
      { nome: "funcao", rotulo: "Função", ajuda: "A função cadastrada no ministério à qual o limite se aplica.", tipo: "funcao", padrao: "Vocal 3" },
      { nome: "maximo_por_mes", rotulo: "Máximo de participações por mês", ajuda: "Quantas vezes por mês a pessoa pode ser escalada.", tipo: "inteiro", ...LIMITE_DE_PARTICIPACOES, padrao: 1 },
      { nome: "nao_ocupa_vagas", rotulo: "Vagas que não ocupa", ajuda: "Vagas da escala em que quem tem essa função nunca entra. Vale só quando o limite é obrigatório.", tipo: "lista_de_vagas", visivelQuando: ["obrigatoria"], padrao: [] },
      { nome: "vaga_opcional", rotulo: "Vaga vazia não é problema", ajuda: "Se marcado, deixar a vaga dessa função em aberto não entra nas limitações da geração.", tipo: "sim_nao", padrao: true },
      { nome: "pode_ultrapassar_para", rotulo: "Pode passar do limite para", ajuda: "Em que casos o limite pode ser ultrapassado, com justificativa no relatório. Vale só quando o limite é preferência.", tipo: "lista_de_opcoes", opcoes: OPCOES_ULTRAPASSAR, visivelQuando: ["preferencia"], padrao: [] },
    ],
    fixos: { escopo: "funcao", completa_composicao: false }, esquema: esquemaLimiteFuncao,
    exemplo: { escopo: "funcao", funcao: "Vocal 3", maximo_por_mes: 1, nao_ocupa_vagas: ["Ministro de Louvor", "Vocal 1", "Vocal 2"], completa_composicao: false, vaga_opcional: true, pode_ultrapassar_para: [] },
    descrever: (p, classificacao) => {
      const funcao = textoDe(p.funcao);
      const max = num(p.maximo_por_mes, 1);
      const naoOcupa = lista(p.nao_ocupa_vagas);
      const rigido = classificacao === "obrigatoria";
      let t = `Quem tem ${funcao} como função${rigido && naoOcupa.length > 0 ? ` não ocupa ${listaEmTexto(naoOcupa)} e` : ""} é escalada no máximo ${extenso(max, "f")} ${max === 1 ? "vez" : "vezes"} por mês.`;
      if (p.vaga_opcional !== false) t += " O preenchimento dessa vaga é opcional: vaga vazia não é limitação.";
      else t += " Se a vaga dessa função ficar vazia, isso entra nas limitações.";
      if (!rigido) {
        const para = lista(p.pode_ultrapassar_para).map((x) => TEXTO_ULTRAPASSAR[x] ?? x);
        t += para.length > 0
          ? ` Por ser uma preferência, o limite pode ser ultrapassado para ${listaEmTexto(para)}; a participação acima do limite é justificada no relatório.`
          : " Por ser uma preferência, o limite só é ultrapassado por decisão do líder ao editar a escala, e isso fica registrado.";
      }
      return t;
    },
    afrouxa: afrouxamento(
      {
        desativar: (a) => `Com esta mudança, quem tem ${textoDe(a.parametros.funcao)} como função poderá ser escalada mais de ${extenso(num(a.parametros.maximo_por_mes, 1), "f")} ${num(a.parametros.maximo_por_mes, 1) === 1 ? "vez" : "vezes"} por mês e ocupar qualquer vaga em que seja apta.`,
        preferencia: (a) => `Com esta mudança, quem tem ${textoDe(a.parametros.funcao)} como função poderá ser escalada mais de ${extenso(num(a.parametros.maximo_por_mes, 1), "f")} ${num(a.parametros.maximo_por_mes, 1) === 1 ? "vez" : "vezes"} por mês, quando isso for necessário.`,
      },
      (antes, depois) => {
        if (num(depois.parametros.maximo_por_mes) > num(antes.parametros.maximo_por_mes)) {
          return `Com esta mudança, quem tem ${textoDe(antes.parametros.funcao)} como função poderá ser escalada mais vezes por mês (até ${extenso(num(depois.parametros.maximo_por_mes), "f")}).`;
        }
        const perdeu = lista(antes.parametros.nao_ocupa_vagas).filter((v) => !lista(depois.parametros.nao_ocupa_vagas).includes(v));
        if (perdeu.length > 0) return `Com esta mudança, quem tem ${textoDe(antes.parametros.funcao)} como função poderá ocupar ${listaEmTexto(perdeu)}.`;
        return null;
      },
    ),
  },
  // ---------- Limite de participações por pessoa ----------
  {
    chave: "limite_participacoes/pessoa", tipo: "limite_participacoes",
    titulo: "Limite de participações por pessoa",
    explicacao: "Quantas vezes por mês cada pessoa é escalada. Como preferência, a geração busca o limite e pode ultrapassá-lo com justificativa; como obrigatório, o limite nunca é ultrapassado (a vaga fica em aberto). A restrição de limite feita para uma pessoa em um mês prevalece sobre esta regra.",
    classificacoesPermitidas: AMBAS, essencial: null, admiteVarias: false, prefixoDeCodigo: "limite_mensal",
    campos: [
      { nome: "preferido", rotulo: "Limite de participações por pessoa no mês", ajuda: "Quantas vezes por mês cada pessoa deve ser escalada, no máximo.", tipo: "inteiro", ...LIMITE_DE_PARTICIPACOES, padrao: 2 },
      { nome: "pode_ultrapassar_para", rotulo: "Pode passar do limite para", ajuda: "Em que casos o limite pode ser ultrapassado, com justificativa no relatório. Vale só quando o limite é preferência.", tipo: "lista_de_opcoes", opcoes: OPCOES_ULTRAPASSAR, visivelQuando: ["preferencia"], padrao: ["vaga_principal", "audio_minimo"] },
    ],
    fixos: { escopo: "pessoa" }, esquema: esquemaLimitePessoa,
    exemplo: { escopo: "pessoa", preferido: 2, pode_ultrapassar_para: ["vaga_principal", "audio_minimo"] },
    descrever: (p, classificacao) => {
      const preferido = num(p.preferido, 2);
      if (classificacao === "obrigatoria") {
        return `O limite é de ${extenso(preferido, "f")} ${preferido === 1 ? "participação" : "participações"} por pessoa no mês e é obrigatório: a geração nunca o ultrapassa e, se ninguém estiver dentro do limite, a vaga fica em aberto. A restrição de limite feita para uma pessoa em um mês prevalece sobre esta regra.`;
      }
      const para = lista(p.pode_ultrapassar_para).map((x) => TEXTO_ULTRAPASSAR[x] ?? x);
      return `O limite é de ${extenso(preferido, "f")} ${preferido === 1 ? "participação" : "participações"} por pessoa no mês. Pode ser ultrapassado ${para.length ? `para ${listaEmTexto(para)}` : "somente com justificativa"}; toda participação acima do limite é justificada no relatório.`;
    },
    afrouxa: afrouxamento(
      {
        desativar: (a) => `Com esta mudança, a geração poderá escalar a mesma pessoa mais de ${extenso(num(a.parametros.preferido, 2), "f")} vezes no mês, sem nenhum limite.`,
        preferencia: (a) => `Com esta mudança, a geração poderá passar do limite de ${extenso(num(a.parametros.preferido, 2), "f")} ${num(a.parametros.preferido, 2) === 1 ? "participação" : "participações"} por pessoa quando precisar preencher vagas.`,
      },
      (antes, depois) => (num(depois.parametros.preferido) > num(antes.parametros.preferido)
        ? `Com esta mudança, cada pessoa poderá ser escalada até ${extenso(num(depois.parametros.preferido), "f")} vezes no mês.` : null),
    ),
  },
  // ---------- Prioridades de preenchimento ----------
  {
    chave: "prioridade_preenchimento/equilibrio", tipo: "prioridade_preenchimento",
    titulo: "Equilíbrio de participações",
    explicacao: "Entre as pessoas aptas e disponíveis, tem prioridade quem tem menos participações no mês.",
    classificacoesPermitidas: ["preferencia"], essencial: null, admiteVarias: false, prefixoDeCodigo: "equilibrio",
    campos: [
      { nome: "funcao_sem_igualar", rotulo: "Função que não é igualada", ajuda: "As pessoas com esta função não têm as participações aumentadas para se igualar às dos demais.", tipo: "funcao", padrao: "Vocal 3" },
    ],
    fixos: { variante: "equilibrio" }, esquema: esquemaPrioridade,
    exemplo: { variante: "equilibrio", funcao_sem_igualar: "Vocal 3" },
    descrever: (p) => `Entre as pessoas aptas e disponíveis para uma função, tem prioridade quem tem menos participações no mês. As pessoas de ${textoDe(p.funcao_sem_igualar)} não têm as participações aumentadas para se igualar às dos demais.`,
    afrouxa: semParametrosFrouxos,
  },
  {
    chave: "prioridade_preenchimento/audio", tipo: "prioridade_preenchimento",
    titulo: "Pessoas no Áudio",
    explicacao: "Quantas pessoas se busca para uma função (normalmente o Áudio) e o mínimo aceito.",
    classificacoesPermitidas: ["preferencia"], essencial: null, admiteVarias: false, prefixoDeCodigo: "audio_duas_pessoas",
    campos: [
      { nome: "funcao", rotulo: "Função", ajuda: "A função cadastrada que tem mais de uma vaga (normalmente Áudio).", tipo: "funcao", padrao: "Áudio" },
      { nome: "desejado", rotulo: "Pessoas desejadas", ajuda: "Quantas pessoas se busca para essa função em cada escala.", tipo: "inteiro", ...AUDIO_DESEJADO, padrao: 2 },
      { nome: "minimo", rotulo: "Pessoas no mínimo", ajuda: "Quantas pessoas se aceita como mínimo, com a limitação registrada. Não pode ser maior que o desejado.", tipo: "inteiro", ...AUDIO_MINIMO, padrao: 1 },
    ],
    // A geração nunca passa do limite só pela segunda vaga: não é um ajuste.
    semEfeito: { nao_ultrapassar_limite_para_segunda: true },
    fixos: { variante: "audio" }, esquema: esquemaPrioridade,
    exemplo: { variante: "audio", funcao: "Áudio", desejado: 2, minimo: 1, nao_ultrapassar_limite_para_segunda: true },
    descrever: (p) => {
      const desejado = num(p.desejado, 2);
      const minimo = num(p.minimo, 1);
      return `Buscar ${extenso(desejado, "f")} pessoas no ${textoDe(p.funcao)}. Admite-se apenas ${extenso(minimo, "f")}, com a limitação registrada; se não houver nenhuma pessoa possível, o problema é apresentado ao líder para decisão. Quando já houver uma pessoa, ninguém passa do limite de participações apenas para preencher a segunda vaga.`;
    },
    afrouxa: semParametrosFrouxos,
  },
  {
    chave: "prioridade_preenchimento/instrumento_antes_audio", tipo: "prioridade_preenchimento",
    titulo: "Instrumento antes do Áudio",
    explicacao: "Quando uma pessoa é disputada entre um instrumento e o Áudio, ela vai para o instrumento.",
    classificacoesPermitidas: ["preferencia"], essencial: null, admiteVarias: false, prefixoDeCodigo: "instrumento_antes_audio",
    // Já é consequência da ordem de prioridade (as vagas principais vêm antes do Áudio): ligar ou desligar não muda nada.
    foraDaTela: true, campos: [], semEfeito: { funcao_audio: "Áudio" },
    fixos: { variante: "instrumento_antes_audio" }, esquema: esquemaPrioridade,
    exemplo: { variante: "instrumento_antes_audio", funcao_audio: "Áudio" },
    descrever: (p) => `Se uma pessoa é disputada entre um instrumento e o ${textoDe(p.funcao_audio)}, ela vai para o instrumento.`,
    afrouxa: semParametrosFrouxos,
  },
  {
    chave: "prioridade_preenchimento/dependente_no_audio", tipo: "prioridade_preenchimento",
    titulo: "Dependente no Áudio",
    explicacao: "Quando a pessoa da qual outra depende está escalada, a preferência é escalar a dependente no Áudio.",
    classificacoesPermitidas: ["preferencia"], essencial: null, admiteVarias: false, prefixoDeCodigo: "dependente_no_audio",
    campos: [], semEfeito: { funcao: "Áudio" },
    fixos: { variante: "dependente_no_audio" }, esquema: esquemaPrioridade,
    exemplo: { variante: "dependente_no_audio", funcao: "Áudio" },
    descrever: () => "Quando a pessoa da qual outra depende estiver escalada e a dependente estiver disponível, a preferência é escalar a dependente no Áudio, respeitando o equilíbrio. A primeira pode ser escalada sem a dependente quando esta estiver indisponível, quando não houver vaga no Áudio ou por equilíbrio, e o motivo é registrado.",
    afrouxa: semParametrosFrouxos,
  },
  {
    chave: "prioridade_preenchimento/ordem_de_conflito", tipo: "prioridade_preenchimento",
    titulo: "Ordem de prioridade em caso de conflito",
    explicacao: "Quando as regras entram em conflito, vale esta ordem. As regras obrigatórias vêm sempre em primeiro lugar e não podem ser movidas.",
    classificacoesPermitidas: ["obrigatoria"],
    essencial: { motivo: "A geração precisa de uma ordem para decidir qual preferência cede primeiro quando duas entram em conflito." },
    admiteVarias: false, prefixoDeCodigo: "ordem_de_conflito",
    campos: [
      { nome: "ordem", rotulo: "Ordem de prioridade", ajuda: "Do mais importante para o menos importante. “Regras obrigatórias” fica sempre em primeiro.", tipo: "ordem_de_termos", padrao: ["obrigatorias", ...TERMOS_DA_ORDEM] },
    ],
    fixos: { variante: "ordem_de_conflito" }, esquema: esquemaPrioridade,
    exemplo: { variante: "ordem_de_conflito", ordem: ["obrigatorias", ...TERMOS_DA_ORDEM] },
    descrever: (p) => {
      const termos = lista(p.ordem).slice(1).map((t) => NOME_DO_TERMO[t as TermoDaOrdem] ?? t);
      return `Quando as regras entram em conflito, vale esta ordem: primeiro as regras obrigatórias, depois ${listaEmTexto(termos)} (nessa sequência).`;
    },
    afrouxa: semParametrosFrouxos,
  },
];

// ===== Consulta ao catálogo =====

/** A chave do catálogo de uma regra (tipo + variante ou escopo), ou `null` se os parâmetros não a identificam. */
export function chaveDaRegra(regra: { tipo: TipoRegra; parametros: Record<string, unknown> }): ChaveDeRegra | null {
  const p = regra.parametros ?? {};
  switch (regra.tipo) {
    case "limite_participacoes":
      return p.escopo === "funcao" || p.escopo === "pessoa" ? `limite_participacoes/${p.escopo}` : null;
    case "prioridade_preenchimento": {
      const chave = `prioridade_preenchimento/${String(p.variante)}` as ChaveDeRegra;
      return CATALOGO.some((d) => d.chave === chave) ? chave : null;
    }
    default:
      return CATALOGO.some((d) => d.chave === regra.tipo) ? (regra.tipo as ChaveDeRegra) : null;
  }
}

export function descritorDaChave(chave: ChaveDeRegra): DescritorDeRegra {
  const d = CATALOGO.find((x) => x.chave === chave);
  if (!d) throw new Error(`Chave de regra desconhecida: ${chave}`);
  return d;
}

/** O descritor da regra, ou `null` se o tipo/variante não é conhecido. */
export function descritorOuNulo(regra: { tipo: TipoRegra; parametros: Record<string, unknown> }): DescritorDeRegra | null {
  const chave = chaveDaRegra(regra);
  return chave ? descritorDaChave(chave) : null;
}

/** A regra aparece para o líder? Só fica de fora a que não muda nada na geração (`foraDaTela`). */
export const apareceNaTela = (regra: { tipo: TipoRegra; parametros: Record<string, unknown> }): boolean => !descritorOuNulo(regra)?.foraDaTela;

/** Campos visíveis para a classificação dada. */
export function camposVisiveis(d: DescritorDeRegra, classificacao: ClassificacaoRegra): CampoDeRegra[] {
  return d.campos.filter((c) => !c.visivelQuando || c.visivelQuando.includes(classificacao));
}

/**
 * Parâmetros completos e normalizados: aplica os fixos do tipo, preenche o que falta com o padrão e
 * volta ao padrão os campos ocultos pela classificação. Usada ao salvar e ao exportar, para o arquivo
 * nunca depender de padrão implícito.
 */
export function normalizarParametros(
  d: DescritorDeRegra, parametros: Record<string, unknown>, classificacao: ClassificacaoRegra,
): Record<string, unknown> {
  const saida: Record<string, unknown> = { ...d.fixos };
  for (const c of d.campos) {
    const visivel = !c.visivelQuando || c.visivelQuando.includes(classificacao);
    saida[c.nome] = visivel && parametros[c.nome] !== undefined ? parametros[c.nome] : c.padrao;
  }
  for (const [nome, padrao] of Object.entries(d.semEfeito ?? {})) saida[nome] = parametros[nome] ?? padrao;
  return saida;
}

/** Texto em português da regra, a partir do tipo, dos parâmetros e da classificação. */
export function descreverRegra(regra: Regra): string {
  const d = descritorOuNulo(regra);
  if (!d) throw new Error(`Tipo de regra desconhecido: ${regra.tipo}`);
  const p = d.esquema.parse(regra.parametros) as Record<string, unknown>;
  return d.descrever(p, regra.classificacao);
}
