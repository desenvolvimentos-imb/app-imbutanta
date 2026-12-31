// Textos em pt-BR do motor, centralizados: limitações, motivos de vaga em aberto e (nas histórias
// seguintes) flexibilizações, ausências e violações. Os módulos que decidem produzem CAUSAS
// estruturadas; só aqui elas viram frase. Regra de ouro (RF-037): quem não respondeu NUNCA é
// descrito como indisponível.
import { dataCurta } from "./mes";
import type { Flexibilizacao, Regra, Violacao } from "./tipos";

/** "A", "A e B", "A, B e C"; com mais de três, "A, B, C e mais N". */
export function listarNomes(nomes: string[]): string {
  const unicos = [...new Set(nomes)];
  if (unicos.length <= 1) return unicos.join("");
  if (unicos.length <= 3) return `${unicos.slice(0, -1).join(", ")} e ${unicos[unicos.length - 1]}`;
  return `${unicos.slice(0, 3).join(", ")} e mais ${unicos.length - 3}`;
}

const plural = (n: number, singular: string, pluralTexto: string) => (n === 1 ? singular : pluralTexto);

/** "uma vez", "2 vezes" (o texto de 1 é o da 005). */
const vezes = (n: number) => (n === 1 ? "uma vez" : `${n} vezes`);

// ===== Motivo de uma vaga em aberto =====

export type CausaDeBloqueio =
  | { codigo: "restricao_mes"; nomes: string[] }
  | { codigo: "vocal3_vaga"; nomes: string[]; funcao?: string }
  | { codigo: "sem_sexo"; nomes: string[] }
  | { codigo: "vocal3_limite"; nomes: string[]; funcao?: string; maximo?: number }
  | { codigo: "limite_maximo"; nomes: string[] }
  | { codigo: "limite_preferido"; nomes: string[] }
  | { codigo: "dependencia"; nomes: string[]; requeridas: string[] }
  | { codigo: "ocupada"; nomes: string[] }
  | { codigo: "composicao"; faltaSexo: "masculino" | "feminino" | null }
  | { codigo: "outro"; nomes: string[] };

export type CausaDaVaga =
  | { tipo: "ministro_definido"; nome: string; motivo: string }
  | { tipo: "sem_apto" }
  | { tipo: "sem_disponivel" }
  | { tipo: "bloqueadas"; quantidade: number; causas: CausaDeBloqueio[] };

function textoDoBloqueio(c: CausaDeBloqueio): string {
  switch (c.codigo) {
    case "restricao_mes":
      return `a restrição do mês impede ${listarNomes(c.nomes)}`;
    case "vocal3_vaga":
      return `${listarNomes(c.nomes)} ${plural(c.nomes.length, "tem", "têm")} ${c.funcao ?? "Vocal 3"} como função e não ${plural(c.nomes.length, "ocupa", "ocupam")} esta vaga`;
    case "sem_sexo":
      return `${listarNomes(c.nomes)} ${plural(c.nomes.length, "está", "estão")} sem sexo informado`;
    case "vocal3_limite":
      return `${listarNomes(c.nomes)} ${plural(c.nomes.length, "já foi escalada", "já foram escaladas")} neste mês (${c.funcao ?? "Vocal 3"}: no máximo ${vezes(c.maximo ?? 1)})`;
    case "limite_maximo":
      return `${listarNomes(c.nomes)} ${plural(c.nomes.length, "já atingiu", "já atingiram")} o limite máximo de participações`;
    case "limite_preferido":
      return `${listarNomes(c.nomes)} ${plural(c.nomes.length, "já está", "já estão")} no limite de participações, que não é ultrapassado só para esta vaga`;
    case "dependencia":
      return `${listarNomes(c.nomes)} ${plural(c.nomes.length, "depende", "dependem")} de ${listarNomes(c.requeridas)}, que não ${plural(c.requeridas.length, "está escalada", "estão escaladas")} neste culto`;
    case "ocupada":
      return `${listarNomes(c.nomes)} já ${plural(c.nomes.length, "ocupa", "ocupam")} outra vaga neste culto`;
    case "composicao":
      return c.faltaSexo === null
        ? "a composição de dois vocais femininos e um masculino não permite mais ninguém aqui"
        : `a composição vocal exige um vocal ${c.faltaSexo}, e nenhum está disponível`;
    case "outro":
      return `${listarNomes(c.nomes)} não ${plural(c.nomes.length, "coube", "couberam")} nesta combinação de vagas`;
  }
}

/** Motivo concreto de uma vaga em aberto, ex.: "nenhuma pessoa apta e disponível". */
export function motivoDaVaga(causa: CausaDaVaga): string {
  switch (causa.tipo) {
    case "ministro_definido":
      return `o ministro definido pelo líder, ${causa.nome}, não pode ministrar nesta data: ${causa.motivo}`;
    case "sem_apto":
      return "nenhuma pessoa tem aptidão para esta função";
    case "sem_disponivel":
      return "nenhuma pessoa apta e disponível";
    case "bloqueadas": {
      const n = causa.quantidade;
      const partes = causa.causas.map(textoDoBloqueio).join("; ");
      return `${n} ${plural(n, "pessoa apta e disponível, mas", "pessoas aptas e disponíveis, mas")} ${partes}`;
    }
  }
}

/** "15/11, Bateria: nenhuma pessoa apta e disponível" (a forma usada nas listagens). */
export function textoDaLimitacao(data: string, vagaOuRegra: string, motivo: string): string {
  return `${dataCurta(data)}, ${vagaOuRegra}: ${motivo}`;
}

/** Limitação da composição vocal, no nível da regra (além das vagas em aberto). */
export function motivoComposicaoNaoFormada(faltaramMasculino: number, faltaramFeminino: number): string {
  const partes: string[] = [];
  if (faltaramFeminino > 0) partes.push(`${faltaramFeminino} ${plural(faltaramFeminino, "vocal feminino", "vocais femininos")}`);
  if (faltaramMasculino > 0) partes.push(`${faltaramMasculino} ${plural(faltaramMasculino, "vocal masculino", "vocais masculinos")}`);
  return `a composição de dois vocais femininos e um masculino não pôde ser formada: ${partes.length ? `faltou ${partes.join(" e ")} apto e disponível` : "faltou gente apta e disponível"}`;
}

// ===== Preferências que cederam (relatório, conferência e resultado da geração) =====

const MOTIVO_DA_AUSENCIA_NO_GRUPO: Record<string, string> = {
  indisponivel: "marcou indisponível nesta data",
  sem_resposta: "não marcou disponibilidade nesta data",
  sem_funcao: "não havia função adequada livre para a pessoa",
  equilibrio: "a inclusão prejudicaria o equilíbrio de participações",
  funcao_principal: "as vagas ficaram com quem tem a função como principal",
  outro: "as outras regras do mês não permitiram",
};

const MOTIVO_DO_DEPENDENTE: Record<string, string> = {
  indisponivel: "a outra pessoa marcou indisponível nesta data",
  sem_resposta: "a outra pessoa não marcou disponibilidade nesta data",
  sem_vaga_audio: "não havia vaga livre no Áudio",
  equilibrio: "para manter o equilíbrio de participações",
};

/** Frase de uma preferência que cedeu. `nomeDe` traduz o identificador da pessoa em nome. */
export function textoDaFlexibilizacao(f: Flexibilizacao, nomeDe: (pessoaId: string) => string): string {
  const quando = f.data ? ` em ${dataCurta(f.data)}` : "";
  const nome = f.pessoaId ? nomeDe(f.pessoaId) : "";
  const d = f.dados;
  switch (f.codigo) {
    case "acima_do_limite": {
      const motivo = d.motivo === "vaga_principal"
        ? `necessária para preencher a vaga de ${String(d.vaga)}`
        : d.motivo === "audio_minimo"
          ? "necessária para garantir ao menos uma pessoa no Áudio"
          : "sem justificativa pelas regras; confira a escala";
      const daFuncao = d.funcao ? ` de ${String(d.funcao)}` : "";
      return `${nome}: ${d.participacao}ª participação no mês (o limite${daFuncao} é ${d.limite})${quando}, ${motivo}.`;
    }
    case "familia_separada": {
      const motivo = MOTIVO_DA_AUSENCIA_NO_GRUPO[String(d.motivo)] ?? MOTIVO_DA_AUSENCIA_NO_GRUPO.outro;
      const escalados = Array.isArray(d.escalados) ? d.escalados.join(", ") : "";
      return `Grupo “${String(d.grupo)}” escalado só em parte${quando} (${escalados}): ${nome} ficou de fora porque ${motivo}.`;
    }
    case "audio_incompleto": {
      const n = Number(d.preenchidas);
      return `Áudio com ${n === 0 ? "nenhuma pessoa" : n === 1 ? "uma pessoa" : `${n} pessoas`}${quando} (o desejado é ${d.desejado}).`;
    }
    case "requerida_sem_dependente": {
      const motivo = MOTIVO_DO_DEPENDENTE[String(d.motivo)] ?? MOTIVO_DO_DEPENDENTE.equilibrio;
      return `${nome} escalada(o) sem ${String(d.dependente)}${quando}: ${motivo}.`;
    }
  }
}

// ===== Violações das regras obrigatórias (conferência do mês) =====

/** Frase de uma regra obrigatória descumprida, com a pessoa, a data e o motivo. */
export function textoDaViolacao(
  v: Violacao, nomeDe: (pessoaId: string) => string, regras: Regra[] = [],
): string {
  const nome = v.pessoaId ? nomeDe(v.pessoaId) : "";
  const quando = dataCurta(v.data);
  const d = v.dados;
  // Limites de participações: o código é o da REGRA (pode ser criada pelo líder), então a frase se
  // escolhe pelo motivo e a função/máximo vêm da regra. Sem a regra (chamada antiga), vale o Vocal 3 da 005.
  if (d.motivo === "vaga_vocal_principal" || d.motivo === "segunda_participacao") {
    const parametros = regras.find((r) => r.codigo === v.codigo)?.parametros ?? {};
    const funcao = typeof parametros.funcao === "string" ? parametros.funcao : "Vocal 3";
    const maximo = typeof parametros.maximo_por_mes === "number" ? parametros.maximo_por_mes : 1;
    if (d.motivo === "vaga_vocal_principal") return `${nome} tem ${funcao} como função e ocupa ${d.vaga} em ${quando}.`;
    return `${nome} (${funcao}) está na ${d.participacao}ª participação do mês em ${quando}; o limite é de ${maximo === 1 ? "uma" : maximo} por mês.`;
  }
  if (d.motivo === "acima_do_limite_rigido") {
    return `${nome} está na ${d.participacao}ª participação do mês em ${quando}, e o limite obrigatório é de ${d.limite} por mês.`;
  }
  switch (v.codigo) {
    case "elegibilidade":
      if (d.motivo === "indisponivel") return `${nome} marcou indisponível em ${quando}, mas está escalada(o) (${d.vaga}).`;
      if (d.motivo === "sem_resposta") return `${nome} não marcou disponibilidade em ${quando}, mas está escalada(o) (${d.vaga}).`;
      return `${nome} não tem aptidão para ${d.funcao}, mas está escalada(o) nessa vaga em ${quando}.`;
    case "composicao_vocal":
      if (d.motivo === "sexo_nao_informado") return `${nome} está sem sexo informado e ocupa ${d.vaga} (composição vocal) em ${quando}.`;
      if (d.motivo === "composicao_incompleta") {
        return `Composição vocal incompleta em ${quando} (${d.feminino} ${Number(d.feminino) === 1 ? "feminino" : "femininos"} e ${d.masculino} ${Number(d.masculino) === 1 ? "masculino" : "masculinos"}): o ministro e os dois vocais precisam ser dois femininos e um masculino.`;
      }
      return `Composição vocal fora de dois vocais femininos e um masculino em ${quando} (${d.feminino} ${Number(d.feminino) === 1 ? "feminino" : "femininos"} e ${d.masculino} ${Number(d.masculino) === 1 ? "masculino" : "masculinos"}).`;
    case "uma_funcao_por_culto": {
      const funcoes = Array.isArray(d.funcoes) ? d.funcoes.join(" e ") : "";
      return `${nome} ocupa ${d.vagas} vagas no culto de ${quando} (${funcoes}) sem exceção de acúmulo cadastrada.`;
    }
    case "dependencia_pessoas":
      return `${nome} está escalada(o) em ${quando} sem ${nomeDe(String(d.requeridaId))}, de quem depende.`;
    case "restricao_mes":
      if (d.motivo === "funcao_proibida") return `${nome} não pode exercer ${d.funcao} neste mês, mas está nessa função em ${quando}.`;
      if (d.motivo === "funcao_fora_das_datas") return `${nome} só pode exercer ${d.funcao} em datas específicas, e ${quando} não é uma delas.`;
      return `${nome} passou do limite máximo de ${d.maximo} participações no mês (${d.participacao}ª, em ${quando}).`;
    default:
      return `${nome ? `${nome}: ` : ""}regra “${v.codigo}” descumprida em ${quando}.`;
  }
}
