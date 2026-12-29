// Quem pode entrar numa vaga (037): a folha que abre ao tocar num nome da tabela do mês. Usa o MESMO verificador da conferência: quem criaria uma
// pendência nova não entra na lista, e a razão aparece em palavras simples.
import { aposAEdicao, chaveDaViolacao, combinadosDesfeitos, fraseDaComposicao, vezesNoMes, type EdicaoDeVaga } from "./alertas-edicao";
import { criarContexto, type Contexto } from "./contexto";
import type { DadosLouvor, Violacao } from "./tipos";
import { verificar } from "./verificar";

export type PodeEntrar = {
  pessoaId: string; nome: string; principal: boolean;
  /** Quantas vezes serviria no mês, contando este culto. */
  vezes: number;
  passaDoLimite: boolean;
  /** O que a troca desfaz para outra pessoa do mesmo culto. */
  avisos: string[];
};
export type NaoPodeEntrar = { pessoaId: string; nome: string; codigo: "indisponivel" | "sem_resposta" | "ocupada" | "composicao" | "outro"; motivo: string };

function motivo(ctx: Contexto, dados: DadosLouvor, v: Violacao, edicao: EdicaoDeVaga): Pick<NaoPodeEntrar, "codigo" | "motivo"> {
  const m = v.dados.motivo;
  if (m === "indisponivel") return { codigo: "indisponivel", motivo: "não está disponível" };
  if (m === "sem_resposta") return { codigo: "sem_resposta", motivo: "não respondeu à consulta" };
  if (v.codigo === "uma_funcao_por_culto") {
    const outra = dados.escalas.find((e) => e.id === edicao.escalaId)?.vagas.find((x) => x.pessoaId === v.pessoaId && x.id !== edicao.vagaId);
    return { codigo: "ocupada", motivo: `já serve neste culto${outra ? ` (${outra.rotulo || ctx.funcaoNomePorId.get(outra.funcaoId)})` : ""}` };
  }
  if (m === "composicao_diferente") return { codigo: "composicao", motivo: `deixaria o culto sem ${fraseDaComposicao(ctx.params.composicao)}` };
  if (m === "sexo_nao_informado") return { codigo: "outro", motivo: "está sem sexo informado no cadastro" };
  if (v.codigo === "dependencia_pessoas") return { codigo: "outro", motivo: `só serve quando ${ctx.nome(String(v.dados.requeridaId))} servir` };
  if (m === "funcao_proibida") return { codigo: "outro", motivo: "não faz esta função neste mês" };
  if (m === "funcao_fora_das_datas") return { codigo: "outro", motivo: "só faz esta função em outras datas do mês" };
  if (m === "vaga_vocal_principal") return { codigo: "outro", motivo: "não ocupa esta vaga, pela função que tem" };
  return { codigo: "outro", motivo: "já chegou ao limite do mês" };
}

export function quemPodeEntrar(dados: DadosLouvor, vaga: EdicaoDeVaga): { podem: PodeEntrar[]; naoPodem: NaoPodeEntrar[] } {
  const ctx = criarContexto(dados);
  // Parte da vaga vazia: a comparação é com o culto sem quem está nela hoje, para não culpar quem entra pelo que já estava errado.
  const vazia = aposAEdicao(dados, { ...vaga, pessoaId: null });
  if (!vazia) return { podem: [], naoPodem: [] };
  const antes = new Set(verificar(vazia).violacoes.map(chaveDaViolacao));
  const podem: PodeEntrar[] = [];
  const naoPodem: NaoPodeEntrar[] = [];
  for (const p of dados.pessoas) {
    if (p.id === vaga.pessoaId || !ctx.aptidoes.get(p.id)?.has(vaga.funcaoId)) continue;
    const edicao = { ...vaga, pessoaId: p.id };
    const depois = aposAEdicao(dados, edicao)!;
    const impede = verificar(depois).violacoes.filter((v) => !antes.has(chaveDaViolacao(v)) && (v.pessoaId === p.id || v.pessoaId === null));
    if (impede.length > 0) {
      naoPodem.push({ pessoaId: p.id, nome: p.nome, ...motivo(ctx, dados, impede[0], vaga) });
      continue;
    }
    const vezes = vezesNoMes(depois).get(p.id) ?? 0;
    const limite = ctx.limitePreferido(p.id);
    podem.push({
      pessoaId: p.id, nome: p.nome, principal: !ctx.ehSecundaria(p.id, vaga.funcaoId), vezes,
      passaDoLimite: limite !== null && vezes > limite && vezes > (vezesNoMes(dados).get(p.id) ?? 0),
      avisos: combinadosDesfeitos(dados, edicao).map((a) => a.texto).filter((t) => !t.startsWith("Seria a ")),
    });
  }
  const chave = (id: string) => ctx.chave(id);
  podem.sort((a, b) => Number(a.passaDoLimite) - Number(b.passaDoLimite) || Number(b.principal) - Number(a.principal)
    || a.vezes - b.vezes || (chave(a.pessoaId) < chave(b.pessoaId) ? -1 : 1));
  naoPodem.sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
  return { podem, naoPodem };
}
