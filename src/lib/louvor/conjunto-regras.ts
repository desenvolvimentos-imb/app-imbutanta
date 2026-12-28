// Validação de um CONJUNTO de regras do Louvor (006, data-model.md "Regras de validação do conteúdo").
//
// Pura: recebe as regras e o contexto do ministério (funções existentes e nomes dos participantes) e
// devolve a lista de erros em português, cada um com a regra (código) e o campo (rótulo). Lista vazia =
// o conjunto pode ser testado e publicado. A mesma função valida a edição, a publicação e o conteúdo
// importado de um arquivo. Os limites numéricos e as classificações permitidas vêm do catálogo.
import { MODELO_LOUVOR, normalizarNome } from "./modelo-escala";
import { citaNomeDePessoa } from "./nomes-em-texto";
import {
  CATALOGO, camposVisiveis, chaveDaRegra, descritorOuNulo, normalizarParametros, TERMOS_DA_ORDEM,
  type CampoDeRegra, type ChaveDeRegra, type DescritorDeRegra,
} from "./tipos-regra";
import type { RegraDoConjunto } from "./tipos";

export type { RegraDoConjunto };

export type ErroDeRegra = {
  /** Código da regra envolvida, ou null quando o erro é do conjunto. */
  codigo: string | null;
  /** Rótulo (em português) do campo envolvido, ou null. */
  campo: string | null;
  mensagem: string;
};

export type ContextoDeValidacao = {
  /** Funções do ministério (as ativas valem para as regras). */
  funcoes: { nome: string; ativa: boolean }[];
  /** Nomes dos participantes do ministério, para recusar nomes nas observações. */
  nomesDePessoas: string[];
};

export const MAXIMO_DE_REGRAS = 60;
export const MAXIMO_DA_OBSERVACAO = 500;
export const FORMATO_DO_CODIGO = /^[a-z][a-z0-9_]{1,59}$/;

const VAGAS_DO_MODELO = new Set(MODELO_LOUVOR.map((v) => normalizarNome(v.rotulo)));

/** Chaves das regras essenciais (as que o catálogo marca como essenciais). */
export const CHAVES_ESSENCIAIS: ChaveDeRegra[] = CATALOGO.filter((d) => d.essencial).map((d) => d.chave);

const textoDaRegra = (codigo: string) => `Regra “${codigo}”`;

function erro(codigo: string | null, campo: string | null, texto: string): ErroDeRegra {
  const prefixo = codigo === null ? "" : `${textoDaRegra(codigo)}${campo ? `, campo “${campo}”` : ""}: `;
  return { codigo, campo, mensagem: `${prefixo}${texto}` };
}

/** Valida UM campo visível; devolve a mensagem do problema (sem o prefixo da regra) ou null. */
function problemaDoCampo(c: CampoDeRegra, valor: unknown, contexto: ContextoDeValidacao): string | null {
  switch (c.tipo) {
    case "inteiro": {
      const faixa = `informe um número de ${c.minimo} a ${c.maximo}.`;
      if (typeof valor !== "number" || !Number.isInteger(valor)) return faixa;
      return valor < (c.minimo ?? -Infinity) || valor > (c.maximo ?? Infinity) ? faixa : null;
    }
    case "sim_nao":
      return typeof valor === "boolean" ? null : "escolha sim ou não.";
    case "funcao": {
      if (typeof valor !== "string" || valor.trim() === "") return "escolha uma função.";
      const achada = contexto.funcoes.find((f) => normalizarNome(f.nome) === normalizarNome(valor));
      if (!achada) return `a função “${valor}” não existe neste ministério.`;
      if (!achada.ativa) return `a função “${valor}” está desativada neste ministério.`;
      return null;
    }
    case "lista_de_vagas": {
      if (!Array.isArray(valor) || valor.some((x) => typeof x !== "string")) return "informe uma lista de vagas.";
      for (const vaga of valor as string[]) {
        if (!VAGAS_DO_MODELO.has(normalizarNome(vaga))) return `“${vaga}” não é uma vaga das escalas do Louvor.`;
      }
      if (new Set((valor as string[]).map(normalizarNome)).size !== valor.length) return "há uma vaga repetida na lista.";
      return null;
    }
    case "lista_de_opcoes": {
      if (!Array.isArray(valor)) return "informe uma lista de opções.";
      const validas = new Set((c.opcoes ?? []).map((o) => o.valor));
      const ruim = (valor as unknown[]).find((x) => typeof x !== "string" || !validas.has(x));
      return ruim === undefined ? null : `a opção “${String(ruim)}” não existe.`;
    }
    case "ordem_de_termos": {
      if (!Array.isArray(valor)) return "informe a lista de prioridades.";
      const termos = valor as unknown[];
      if (termos[0] !== "obrigatorias") return "“regras obrigatórias” deve ficar sempre em primeiro.";
      const resto = termos.slice(1);
      for (const t of resto) {
        if (!(TERMOS_DA_ORDEM as readonly unknown[]).includes(t)) return `a prioridade “${String(t)}” não existe.`;
      }
      const repetido = resto.find((t, i) => resto.indexOf(t) !== i);
      if (repetido !== undefined) return `a lista de prioridades repete “${String(repetido)}”.`;
      if (resto.length !== TERMOS_DA_ORDEM.length) return "a lista de prioridades precisa ter todas as prioridades, cada uma uma vez.";
      return null;
    }
  }
}

/** Erros dos parâmetros de uma regra (campos, fixos, campos desconhecidos e regras entre campos). */
function errosDosParametros(r: RegraDoConjunto, d: DescritorDeRegra, contexto: ContextoDeValidacao): ErroDeRegra[] {
  const erros: ErroDeRegra[] = [];
  const conhecidos = new Set([...d.campos.map((c) => c.nome), ...Object.keys(d.fixos), ...Object.keys(d.semEfeito ?? {})]);
  for (const nome of Object.keys(r.parametros)) {
    if (!conhecidos.has(nome)) erros.push(erro(r.codigo, null, `o campo “${nome}” não existe nesta regra.`));
  }
  for (const [nome, esperado] of Object.entries(d.fixos)) {
    if (r.parametros[nome] !== undefined && r.parametros[nome] !== esperado) {
      erros.push(erro(r.codigo, null, `o campo “${nome}” não pode ser alterado (deve ser ${JSON.stringify(esperado)}).`));
    }
  }
  for (const c of camposVisiveis(d, r.classificacao)) {
    const valor = r.parametros[c.nome] ?? c.padrao;
    const problema = problemaDoCampo(c, valor, contexto);
    if (problema) erros.push(erro(r.codigo, c.rotulo, problema));
  }
  if (erros.length > 0) return erros;

  // Regras entre campos (só quando cada campo está válido).
  const p = normalizarParametros(d, r.parametros, r.classificacao);
  if (d.chave === "composicao_sexo") {
    const soma = Number(p.feminino) + Number(p.masculino);
    const vagas = (p.vagas as unknown[]).length;
    if (soma !== vagas) erros.push(erro(r.codigo, "Vocais masculinos", `a composição deve somar ${vagas} ${vagas === 1 ? "vaga" : "vagas"} (hoje soma ${soma}).`));
    if (vagas < 2) erros.push(erro(r.codigo, "Vagas do grupo vocal", "informe pelo menos duas vagas."));
  }
  if (d.chave === "prioridade_preenchimento/audio" && Number(p.minimo) > Number(p.desejado)) {
    erros.push(erro(r.codigo, "Pessoas no mínimo", "o mínimo de pessoas não pode ser maior que o desejado."));
  }
  if (erros.length === 0 && !d.esquema.safeParse(p).success) {
    erros.push(erro(r.codigo, null, "os parâmetros não estão no formato esperado."));
  }
  return erros;
}

/** Erros de UMA regra isolada (formato do código, tipo, classificação, parâmetros e observação). */
export function validarRegra(r: RegraDoConjunto, contexto: ContextoDeValidacao): ErroDeRegra[] {
  const erros: ErroDeRegra[] = [];
  if (!FORMATO_DO_CODIGO.test(r.codigo)) {
    erros.push(erro(null, null, `O código “${r.codigo}” é inválido: use letras minúsculas, números e sublinhado (começando por letra).`));
  }
  const d = descritorOuNulo(r);
  if (!d) {
    erros.push(erro(r.codigo, null, `o tipo da regra não é conhecido. Um tipo novo de regra exige desenvolvimento do aplicativo e não pode ser criado por aqui.`));
    return erros;
  }
  if (!d.classificacoesPermitidas.includes(r.classificacao)) {
    const unica = d.classificacoesPermitidas[0] === "obrigatoria" ? "obrigatória" : "uma preferência";
    erros.push(erro(r.codigo, "Classificação", `esta regra é sempre ${unica} e a classificação não pode ser trocada.`));
  }
  erros.push(...errosDosParametros(r, d, contexto));
  if (r.observacao !== null) {
    if (r.observacao.length > MAXIMO_DA_OBSERVACAO) {
      erros.push(erro(r.codigo, "Observação", `a observação tem mais de ${MAXIMO_DA_OBSERVACAO} caracteres.`));
    } else {
      const nome = citaNomeDePessoa(r.observacao, contexto.nomesDePessoas, contexto.funcoes.map((f) => f.nome));
      if (nome) erros.push(erro(r.codigo, "Observação", "cita o nome de um participante. Remova-o: as regras não podem trazer nomes de pessoas."));
    }
  }
  return erros;
}

/** Erros do conjunto inteiro; vazio = pode testar e publicar. */
export function validarConjunto(regras: RegraDoConjunto[], contexto: ContextoDeValidacao): ErroDeRegra[] {
  const erros: ErroDeRegra[] = [];
  if (regras.length > MAXIMO_DE_REGRAS) erros.push(erro(null, null, `O conjunto tem regras demais (máximo ${MAXIMO_DE_REGRAS}).`));

  // Códigos repetidos
  const vistos = new Set<string>();
  for (const r of regras) {
    if (vistos.has(r.codigo)) erros.push(erro(null, null, `O código “${r.codigo}” aparece duas vezes.`));
    vistos.add(r.codigo);
  }

  for (const r of regras) erros.push(...validarRegra(r, contexto));

  // Essenciais presentes e ativas
  for (const chave of CHAVES_ESSENCIAIS) {
    const d = CATALOGO.find((x) => x.chave === chave)!;
    const dela = regras.filter((r) => chaveDaRegra(r) === chave);
    if (dela.length === 0) erros.push(erro(null, null, `A regra essencial “${d.titulo}” não está no conjunto.`));
    else if (!dela.some((r) => r.ativa)) {
      erros.push(erro(dela[0].codigo, null, `esta regra é essencial (“${d.titulo}”) e não pode ser desativada.`));
    }
  }
  for (const r of regras) {
    if (r.essencial && !r.ativa && chaveDaRegra(r) !== null && !CHAVES_ESSENCIAIS.includes(chaveDaRegra(r)!)) {
      erros.push(erro(r.codigo, null, "esta regra é essencial e não pode ser desativada."));
    }
  }

  // Uma regra ativa por chave nos tipos que não admitem várias
  const ativasPorChave = new Map<ChaveDeRegra, RegraDoConjunto[]>();
  for (const r of regras) {
    const chave = chaveDaRegra(r);
    if (chave && r.ativa) ativasPorChave.set(chave, [...(ativasPorChave.get(chave) ?? []), r]);
  }
  for (const [chave, lista] of ativasPorChave) {
    const d = CATALOGO.find((x) => x.chave === chave)!;
    if (!d.admiteVarias && lista.length > 1) {
      erros.push(erro(lista[1].codigo, null, `já existe uma regra ativa de “${d.titulo}” (“${lista[0].codigo}”). Edite a existente.`));
    }
  }

  // Dois limites ativos para a mesma função
  const porFuncao = new Map<string, RegraDoConjunto>();
  for (const r of ativasPorChave.get("limite_participacoes/funcao") ?? []) {
    const funcao = normalizarNome(String(r.parametros.funcao ?? ""));
    if (funcao && porFuncao.has(funcao)) {
      erros.push(erro(r.codigo, "Função", `já existe um limite de participações para a função “${String(r.parametros.funcao)}” (“${porFuncao.get(funcao)!.codigo}”).`));
    }
    porFuncao.set(funcao, r);
  }
  return erros;
}
