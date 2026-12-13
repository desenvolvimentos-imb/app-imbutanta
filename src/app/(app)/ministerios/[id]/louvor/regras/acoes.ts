"use server";
// Ações das regras editáveis do Louvor (006). A regra de verdade está nas funções SQL (só o gestor,
// ministério ativo e com regras, edição única, revisão por regra); o CONTEÚDO das regras é validado
// aqui, pelo catálogo (`tipos-regra.ts`), e nunca se confia no que veio do formulário: tudo é relido do
// banco e revalidado a cada ação.
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { traduzirErro } from "@/lib/auth/mensagens-erro";
import type { EstadoForm } from "@/lib/auth/estado-form";
import { validarConjunto } from "@/lib/louvor/conjunto-regras";
import {
  contextoDeValidacao, criarEdicaoNoBanco, criarRegraNoBanco, descartarEdicaoNoBanco, lerCodigosDeRegras, lerConjuntoRegras, lerDadosLouvor,
  publicarEdicaoNoBanco, restaurarVersaoNoBanco, salvarRegraNoBanco, substituirEdicaoNoBanco,
} from "@/lib/louvor/dados";
import { validarArquivo } from "@/lib/louvor/arquivo-regras";
import { prepararCriacao, prepararSalvamento } from "@/lib/louvor/edicao-regra";
import { compararConjuntos, haMudancas } from "@/lib/louvor/diferencas";
import type { EstadoImportar, EstadoPublicar, EstadoRegra, EstadoRestaurar, EstadoTeste, LadoDoTesteParaTela } from "@/lib/louvor/estado";
import type { ResultadoComRelatorio } from "@/lib/louvor/comparar-resultados";
import { dataIsoValida, primeiroDiaDoMes } from "@/lib/louvor/mes";
import { testarRegras } from "@/lib/louvor/teste-regras";
import { validarId } from "@/lib/louvor/validacao";
import type { ClassificacaoRegra, DadosLouvor } from "@/lib/louvor/tipos";

const base = (ministerioId: string) => `/ministerios/${ministerioId}/louvor/regras`;
const texto = (formData: FormData, campo: string) => String(formData.get(campo) ?? "");

function atualizar(ministerioId: string) {
  revalidatePath(base(ministerioId), "layout");
  revalidatePath(`/ministerios/${ministerioId}/ajustes`);
}

/** Cria a versão em edição (cópia da vigente) e volta à tela das regras. */
export async function comecarEdicao(_anterior: EstadoForm, formData: FormData): Promise<EstadoForm> {
  const ministerio = validarId(formData.get("ministerio"));
  if (!ministerio.ok) return { erro: "Ministério não encontrado." };
  const { erro } = await criarEdicaoNoBanco(ministerio.valor);
  if (erro) return { erro: traduzirErro(erro) };
  atualizar(ministerio.valor);
  redirect(base(ministerio.valor));
}

/** Descarta a versão em edição; a vigente não muda. */
export async function descartarEdicao(_anterior: EstadoForm, formData: FormData): Promise<EstadoForm> {
  const ministerio = validarId(formData.get("ministerio"));
  if (!ministerio.ok) return { erro: "Ministério não encontrado." };
  const { erro } = await descartarEdicaoNoBanco(ministerio.valor);
  if (erro) return { erro: traduzirErro(erro) };
  atualizar(ministerio.valor);
  redirect(base(ministerio.valor));
}

/** Lê o JSON dos parâmetros enviado pelo formulário (só os campos visíveis); o catálogo valida o conteúdo. */
function lerParametros(valor: string): Record<string, unknown> | null {
  try {
    const lido: unknown = JSON.parse(valor);
    return lido && typeof lido === "object" && !Array.isArray(lido) ? (lido as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

/**
 * Salva uma regra da versão em edição. Valida pelo catálogo; ao desativar ou afrouxar uma regra
 * obrigatória, devolve a consequência e só grava quando o líder confirma ("Entendi, alterar").
 */
export async function salvarRegra(_anterior: EstadoRegra, formData: FormData): Promise<EstadoRegra> {
  const ministerio = validarId(formData.get("ministerio"));
  const codigo = texto(formData, "codigo");
  const revisao = Number(texto(formData, "revisao"));
  const classificacao = texto(formData, "classificacao");
  const parametros = lerParametros(texto(formData, "parametros"));
  if (!ministerio.ok || !codigo || !Number.isInteger(revisao) || !parametros
      || (classificacao !== "obrigatoria" && classificacao !== "preferencia")) {
    return { erro: "Não foi possível salvar a regra. Recarregue a página e tente de novo." };
  }

  const [conjunto, contexto] = await Promise.all([lerConjuntoRegras(ministerio.valor), contextoDeValidacao(ministerio.valor)]);
  if (!conjunto || !contexto) return { erro: "Ministério não encontrado." };
  if (!conjunto.edicao) return { erro: traduzirErro({ message: "edicao_inexistente" }) };
  const atual = conjunto.edicao.regras.find((r) => r.codigo === codigo);
  if (!atual) return { erro: traduzirErro({ message: "regra_inexistente" }) };
  // Edição simultânea (RF-016): a tela mostrava outra revisão desta regra.
  if (atual.revisao !== revisao) return { erro: traduzirErro({ message: "regra_alterada" }) };

  const preparo = prepararSalvamento(
    atual,
    {
      classificacao: classificacao as ClassificacaoRegra, parametros,
      ativa: atual.essencial ? true : formData.get("ativa") === "on",
      observacao: texto(formData, "observacao"),
    },
    { ...contexto, conjunto: conjunto.edicao.regras },
    formData.get("confirmou") === "1",
  );
  if (!preparo.ok) return { errosDeRegra: preparo.erros.map((e) => ({ campo: e.campo, mensagem: e.mensagem })) };
  if (preparo.confirmacaoNecessaria) return { confirmacao: preparo.confirmacaoNecessaria, assinatura: texto(formData, "assinatura") };

  const { erro } = await salvarRegraNoBanco(ministerio.valor, preparo.regra, revisao);
  if (erro) return { erro: traduzirErro(erro) };
  atualizar(ministerio.valor);
  redirect(base(ministerio.valor));
}

/** Cria uma regra NOVA (hoje, só limite de participações por função). Tipo desconhecido é recusado, com explicação. */
export async function criarRegra(_anterior: EstadoRegra, formData: FormData): Promise<EstadoRegra> {
  const ministerio = validarId(formData.get("ministerio"));
  const classificacao = texto(formData, "classificacao");
  const parametros = lerParametros(texto(formData, "parametros"));
  if (!ministerio.ok || !parametros || (classificacao !== "obrigatoria" && classificacao !== "preferencia")) {
    return { erro: "Não foi possível criar a regra. Recarregue a página e tente de novo." };
  }
  const [conjunto, contexto] = await Promise.all([lerConjuntoRegras(ministerio.valor), contextoDeValidacao(ministerio.valor)]);
  if (!conjunto || !contexto) return { erro: "Ministério não encontrado." };
  if (!conjunto.edicao) return { erro: traduzirErro({ message: "edicao_inexistente" }) };

  const preparo = prepararCriacao(
    { chave: texto(formData, "chave"), classificacao: classificacao as ClassificacaoRegra, parametros, observacao: texto(formData, "observacao") },
    { ...contexto, conjunto: conjunto.edicao.regras },
  );
  if (!preparo.ok) return { errosDeRegra: preparo.erros.map((e) => ({ campo: e.campo, mensagem: e.mensagem })) };

  const { erro } = await criarRegraNoBanco(
    ministerio.valor, preparo.regra.tipo, preparo.prefixoDeCodigo, preparo.regra.classificacao, preparo.regra.parametros, preparo.regra.observacao);
  if (erro) return { erro: traduzirErro(erro) };
  atualizar(ministerio.valor);
  redirect(base(ministerio.valor));
}

// ===== Testar as regras em edição (US3) =====

/** Um lado do teste com nomes no lugar de identificadores. */
function ladoParaTela(lado: ResultadoComRelatorio, dados: DadosLouvor): LadoDoTesteParaTela {
  const nomes = new Map(dados.pessoas.map((p) => [p.id, p.nome]));
  return {
    escalas: lado.escalas.map((e) => ({
      data: e.data, vagas: e.vagas.map((v) => ({ rotulo: v.rotulo, nome: v.pessoaId === null ? null : (nomes.get(v.pessoaId) ?? null) })),
    })),
    limitacoes: lado.limitacoes.map((l) => ({ data: l.data, vaga: l.vaga, motivo: l.motivo, gravidade: l.gravidade })),
    relatorio: lado.relatorio.map((l) => ({ nome: l.nome, participacoes: l.participacoes, observacoes: l.observacoes })),
  };
}

/**
 * Roda a geração com as regras em edição e com as vigentes, SEM gravar nada: só chama leituras
 * (`ler_dados_louvor`, `ler_conjunto_regras`). O resultado vive só na resposta; some ao sair da tela.
 */
export async function executarTeste(_anterior: EstadoTeste, formData: FormData): Promise<EstadoTeste> {
  const ministerio = validarId(formData.get("ministerio"));
  const consulta = validarId(formData.get("consulta"));
  const datas = [...new Set(formData.getAll("datas").map(String))].filter(dataIsoValida).sort();
  if (!ministerio.ok || !consulta.ok) return { erro: "Consulta não encontrada." };
  if (datas.length === 0) return { erro: "Escolha ao menos uma data para testar." };

  const [conjunto, contexto] = await Promise.all([lerConjuntoRegras(ministerio.valor), contextoDeValidacao(ministerio.valor)]);
  if (!conjunto || !contexto) return { erro: "Ministério não encontrado." };
  if (!conjunto.edicao) return { erro: "Não há versão em edição. Comece uma edição para poder testar." };
  // Uma versão com erros não é testada (nem publicada): o líder corrige antes.
  const erros = validarConjunto(conjunto.edicao.regras, contexto);
  if (erros.length > 0) return { erros: erros.map((e) => ({ mensagem: e.mensagem })) };

  const retrato = await lerDadosLouvor(ministerio.valor, primeiroDiaDoMes(datas[0]));
  if (!retrato) return { erro: "Ministério não encontrado." };
  const regrasEmEdicao = conjunto.edicao.regras.filter((r) => r.ativa)
    .map(({ codigo, tipo, classificacao, parametros }) => ({ codigo, tipo, classificacao, parametros }));
  const resposta = testarRegras(retrato.dados, regrasEmEdicao, { consultaId: consulta.valor, datas });
  if (!resposta.ok) return { erros: resposta.erros.map((e) => ({ mensagem: e.mensagem })) };

  const { vigente, edicao, diferencas } = resposta.resultado;
  return {
    resultado: {
      versaoVigente: retrato.versaoRegras.numero,
      vigente: ladoParaTela(vigente, retrato.dados), edicao: ladoParaTela(edicao, retrato.dados), diferencas,
    },
  };
}

// ===== Publicar, histórico e restaurar (US4) =====

/**
 * Publica a versão em edição. Valida de novo (uma versão com erros não publica), avisa quando não há
 * alterações e quando "a base mudou" (a vigente mudou depois que a edição começou), e só então chama o banco,
 * informando a revisão que acabou de validar: se a edição mudou nesse meio tempo, o banco recusa.
 */
export async function publicarEdicao(_anterior: EstadoPublicar, formData: FormData): Promise<EstadoPublicar> {
  const ministerio = validarId(formData.get("ministerio"));
  if (!ministerio.ok) return { erro: "Ministério não encontrado." };
  const nota = texto(formData, "nota").trim();
  if (nota.length > 300) return { erro: traduzirErro({ message: "nota_invalida" }) };

  const [conjunto, contexto] = await Promise.all([lerConjuntoRegras(ministerio.valor), contextoDeValidacao(ministerio.valor)]);
  if (!conjunto || !contexto) return { erro: "Ministério não encontrado." };
  if (!conjunto.edicao) return { erro: traduzirErro({ message: "edicao_inexistente" }) };

  const erros = validarConjunto(conjunto.edicao.regras, contexto);
  if (erros.length > 0) return { erros: erros.map((e) => ({ mensagem: e.mensagem })) };
  const diferencas = compararConjuntos(conjunto.vigente.regras, conjunto.edicao.regras);
  if (!haMudancas(diferencas) && formData.get("confirmarSemAlteracoes") !== "1") return { semAlteracoes: true };

  const { dados, erro } = await publicarEdicaoNoBanco(ministerio.valor, conjunto.edicao.revisao, nota === "" ? null : nota, formData.get("confirmarBase") === "1");
  if (erro) return { erro: traduzirErro(erro) };
  if (dados && !dados.publicada) {
    return { baseMudou: { baseNumero: dados.base_numero, vigenteNumero: dados.vigente_numero, diferencas } };
  }
  atualizar(ministerio.valor);
  redirect(`${base(ministerio.valor)}/historico?publicada=${dados && dados.publicada ? dados.numero : ""}`);
}

/** Restaura uma versão antiga: cria (ou, com confirmação, substitui) a versão em edição igual a ela. */
export async function restaurarVersao(_anterior: EstadoRestaurar, formData: FormData): Promise<EstadoRestaurar> {
  const ministerio = validarId(formData.get("ministerio"));
  const numero = Number(texto(formData, "numero"));
  if (!ministerio.ok || !Number.isInteger(numero) || numero < 1) return { erro: "Versão não encontrada." };
  const { dados, erro } = await restaurarVersaoNoBanco(ministerio.valor, numero, formData.get("confirmou") === "1");
  if (erro) return { erro: traduzirErro(erro) };
  if (dados && !dados.substituida) return { pedirConfirmacao: true };
  atualizar(ministerio.valor);
  redirect(base(ministerio.valor));
}

// ===== Importar o arquivo devolvido pela IA (US6) =====

/**
 * Valida o arquivo de regras colado ou lido e, sem confirmação, mostra as diferenças em texto legível. Com
 * confirmação, substitui a versão em edição (e só ela: a vigente nunca é tocada). O texto é SEMPRE revalidado
 * aqui: não se confia no que a tela mostrou.
 */
export async function importarRegras(_anterior: EstadoImportar, formData: FormData): Promise<EstadoImportar> {
  const ministerio = validarId(formData.get("ministerio"));
  if (!ministerio.ok) return { erro: "Ministério não encontrado." };
  const texto = texto_(formData);
  const [conjunto, contexto, codigos] = await Promise.all([
    lerConjuntoRegras(ministerio.valor), contextoDeValidacao(ministerio.valor), lerCodigosDeRegras(ministerio.valor),
  ]);
  if (!conjunto || !contexto || !codigos) return { erro: "Ministério não encontrado." };

  const base = conjunto.edicao ? conjunto.edicao.regras : conjunto.vigente.regras;
  const validacao = validarArquivo(texto, { ...contexto, base, vigente: conjunto.vigente.regras, codigosJaUsados: codigos });
  if (!validacao.ok) return { erros: validacao.erros.map((e) => ({ mensagem: e.mensagem })), texto };

  const diferencas = compararConjuntos(base, validacao.regras);
  const edicaoTemAlteracoes = !!conjunto.edicao && haMudancas(compararConjuntos(conjunto.vigente.regras, conjunto.edicao.regras));
  if (formData.get("confirmar") !== "1") {
    return { diferencas, origemDaComparacao: conjunto.edicao ? "edicao" : "vigente", substituiEdicao: edicaoTemAlteracoes, texto };
  }

  // O líder viu as diferenças (e o aviso de substituição, se houve edição com alterações) e confirmou.
  const { dados, erro } = await substituirEdicaoNoBanco(ministerio.valor, validacao.regras, true);
  if (erro) return { erro: traduzirErro(erro), texto };
  if (dados && !dados.substituida) return { erro: "Não foi possível importar agora. Tente de novo.", texto };
  atualizar(ministerio.valor);
  redirect(`${base_(ministerio.valor)}?importada=1`);
}

const texto_ = (formData: FormData) => String(formData.get("texto") ?? "");
const base_ = (ministerioId: string) => `/ministerios/${ministerioId}/louvor/regras`;
